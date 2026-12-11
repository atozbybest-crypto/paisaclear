#!/usr/bin/env python3
"""Fact-check the numbers we publish against the places they came from.

No language model touches this. It compares stored values with freshly fetched
sources and fails when they disagree, because a wrong rate on this site is worse
than a missing one.

    python tools/factcheck.py            # report only
    python tools/factcheck.py --strict   # exit 1 on any mismatch
"""

from __future__ import annotations

import json
import re
import ssl
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RATES = ROOT / "content" / "rates.json"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0"
CTX = ssl.create_default_context()

mismatches: list[str] = []
unverified: list[str] = []


def fetch(url: str, timeout: int = 30) -> str | None:
    try:
        request = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(request, timeout=timeout, context=CTX) as response:
            return response.read().decode("utf-8", "replace")
    except Exception:
        return None


def check_navs(stored: dict) -> None:
    """Every published NAV should still appear in AMFI's bulk feed."""
    text = fetch("https://www.amfiindia.com/spages/NAVAll.txt")
    if not text:
        unverified.append("AMFI bulk feed unreachable")
        return

    latest: dict[str, tuple[str, float]] = {}
    for line in text.splitlines():
        parts = line.split(";")
        if len(parts) < 6:
            continue
        code = parts[0].strip()
        if not code.isdigit():
            continue
        try:
            # AMFI columns: code;isin;isin;name;plan;option;NAV;date
            latest[code] = (parts[7].strip(), float(parts[6]))
        except (ValueError, IndexError):
            continue

    checked = matched = skipped = 0
    for key, entry in stored.items():
        if not key.startswith("nav-"):
            continue
        code = key[4:]
        if code not in latest:
            continue
        amfi_date, amfi_value = latest[code]
        # only compare when both describe the same day
        stored_day = str(entry.get("asOf", ""))
        try:
            from datetime import datetime
            amfi_iso = datetime.strptime(amfi_date, "%d-%b-%Y").date().isoformat()
        except ValueError:
            amfi_iso = amfi_date
        if stored_day and amfi_iso != stored_day:
            skipped += 1
            continue
        checked += 1
        stored_value = float(re.sub(r"[^\d.]", "", str(entry.get("value", "0"))) or 0)
        if abs(stored_value - amfi_value) <= 0.011:
            matched += 1
        else:
            mismatches.append(
                f"NAV {code}: we publish {stored_value} (as of {entry.get('asOf')}), "
                f"AMFI says {amfi_value} (as of {amfi_date})"
            )
    print(f"  NAVs: {matched}/{checked} match AMFI ({skipped} on a different date, skipped)")


def check_small_savings(stored: dict, pages: dict[str, str]) -> None:
    """Small-savings rates come from the government notification; re-read it."""
    text = fetch("https://www.indiapost.gov.in/VAS/Pages/DepositScheme.aspx")
    if not text:
        text = fetch("https://www.nsiindia.gov.in/(S())/Interest.aspx")
    if not text:
        unverified.append("small-savings rates: official page unreachable")
        return

    flat = re.sub(r"<[^>]+>", " ", text)
    flat = re.sub(r"\s+", " ", flat)
    for key, label in (("ppf", "PPF"), ("ssy", "Sukanya"), ("scss", "Senior Citizens"), ("nsc", "National Savings")):
        entry = stored.get(key)
        if not entry:
            continue
        value = str(entry.get("value", "")).replace("%", "").strip()
        if not value:
            continue
        near = re.search(re.escape(label[:12]) + r".{0,120}?(\d\.\d{1,2})\s*%", flat, re.I)
        if not near:
            unverified.append(f"{label}: rate not present on the official page")
            continue
        if abs(float(near.group(1)) - float(value)) > 0.001:
            mismatches.append(f"{label}: we publish {value}%, source shows {near.group(1)}%")
        else:
            print(f"  {label}: {value}% matches the source")


def check_internal(stored: dict) -> None:
    """Values that must be internally consistent."""
    for key, entry in stored.items():
        value = str(entry.get("value", ""))
        if not entry.get("asOf"):
            mismatches.append(f"{key}: no as-of date")
        number = re.sub(r"[^\d.]", "", value.split(" ")[0])
        if number and float(number or 0) < 0:
            mismatches.append(f"{key}: negative value")


def main() -> int:
    data = json.loads(RATES.read_text(encoding="utf-8"))
    stored = data.get("values", {})
    print(f"fact-check: {len(stored)} stored values")

    check_internal(stored)
    check_navs(stored)
    check_small_savings(stored, {})

    print()
    for note in unverified:
        print(f"  unverified: {note}")
    for bad in mismatches:
        print(f"  MISMATCH:   {bad}")

    strict = "--strict" in sys.argv
    if mismatches:
        print(f"\n{len(mismatches)} mismatch(es)")
        return 1 if strict else 0
    print("\nno mismatches")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
