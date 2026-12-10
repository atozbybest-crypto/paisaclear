#!/usr/bin/env python3
"""Word-by-word audit: every page, every link, every script, every figure.

Prints a scorecard and a list of anything wrong. Exit code 1 if a hard check
fails, so it can gate a release.

    python tools/deep_audit.py
"""

from __future__ import annotations

import html as htmllib
import json
import re
import subprocess
import sys
import urllib.error
import urllib.request
import ssl
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
CONTENT = ROOT / "content"
UA = "Mozilla/5.0 (compatible; PaisaClearDeepAudit)"
BASE = "https://paisaclear.co.in"

problems: list[str] = []
notes: list[str] = []
checks = 0


def check(ok: bool, message: str, hard: bool = True) -> None:
    global checks
    checks += 1
    if not ok:
        (problems if hard else notes).append(message)


def load(name: str):
    path = CONTENT / name
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def strip(html: str) -> str:
    html = re.sub(r"<script.*?</script>|<style.*?</style>", " ", html, flags=re.S)
    return re.sub(r"[ \t\r\n]+", " ", re.sub(r"<[^>]+>", " ", html))


def main() -> int:
    pages = {p.relative_to(SITE).as_posix(): p.read_text(encoding="utf-8", errors="replace")
             for p in SITE.rglob("*.html")}
    check(bool(pages), "no pages built")
    print(f"pages: {len(pages)}")

    # ---------- page-level structure and copy ----------
    titles, descs = Counter(), Counter()
    h1_issues, meta_issues, leftovers, double_spaces = [], [], [], []
    noindexed = 0
    for rel, html in pages.items():
        if 'name="robots" content="noindex' in html:
            noindexed += 1
        h1s = re.findall(r"<h1[^>]*>", html)
        if len(h1s) != 1 and rel not in ("404.html",):
            h1_issues.append(f"{rel} ({len(h1s)} h1)")
        t = re.search(r"<title>(.*?)</title>", html, re.S)
        d = re.search(r'<meta name="description" content="([^"]*)"', html)
        title = htmllib.unescape(t.group(1).strip()) if t else ""
        desc = htmllib.unescape(d.group(1).strip()) if d else ""
        titles[title] += 1
        descs[desc] += 1
        indexable = 'name="robots" content="noindex' not in html
        if not title or not desc:
            meta_issues.append(rel)
        elif indexable and (len(title) > 70 or len(desc) > 175):
            meta_issues.append(f"{rel} (long)")
        if 'rel="canonical"' not in html or 'property="og:image"' not in html:
            meta_issues.append(f"{rel} (canonical/og)")
        text = strip(html)
        for bad in ("TODO", "lorem ipsum", "undefined", "NaN", "None</p>", "{{", "}}", "â€", "Ã¢"):
            if bad in text:
                leftovers.append(f"{rel}: '{bad}'")
        if re.search(r"[a-z]\.  [A-Z]", text):
            double_spaces.append(rel)

    check(not h1_issues, f"pages without exactly one h1: {h1_issues[:3]}")
    check(not meta_issues, f"metadata issues: {meta_issues[:3]}")
    check(not leftovers, f"leftover tokens: {leftovers[:3]}")
    check(all(v == 1 for v in titles.values()), "duplicate titles")
    check(all(v == 1 for v in descs.values()), "duplicate descriptions")
    notes.append(f"noindexed pages: {noindexed}")
    if double_spaces:
        notes.append(f"double spaces after full stop on {len(double_spaces)} pages")

    # ---------- links ----------
    broken = []
    external = Counter()
    for rel, html in pages.items():
        page = SITE / rel
        for href in re.findall(r'(?:href|src)="([^"]+)"', html):
            if href.startswith(("mailto:", "tel:", "#", "data:", "javascript:")):
                continue
            if href.startswith("http"):
                host = urlsplit(href).netloc
                external[host] += 1
                continue
            target = (page.parent / urlsplit(href).path).resolve()
            if not target.exists():
                broken.append(f"{rel} -> {href}")
    check(not broken, f"broken internal links: {broken[:3]}")
    notes.append(f"external link hosts: {len(external)} (most: {external.most_common(3)})")

    # ---------- javascript parses ----------
    node = None
    candidates = ["node", "node.exe"]
    runtime = Path.home() / ".dsh/dsh-runtimes"
    if runtime.exists():
        candidates += [str(p) for p in runtime.rglob("node.exe")]
    for candidate in candidates:
        try:
            subprocess.run([candidate, "--version"], capture_output=True, check=True)
            node = candidate
            break
        except Exception:
            continue
    js_failures = []
    if node:
        for js in sorted((SITE / "assets" / "js").glob("*.js")):
            result = subprocess.run([node, "--check", str(js)], capture_output=True)
            if result.returncode != 0:
                js_failures.append(js.name)
        check(not js_failures, f"javascript does not parse: {js_failures}")
        notes.append(f"javascript files checked: {len(list((SITE / 'assets/js').glob('*.js')))}")
    else:
        notes.append("node not found — javascript syntax not checked")

    # ---------- data sanity ----------
    rates = (load("rates.json") or {}).get("values", {})
    check(len(rates) > 100, "rates file looks empty")
    bad_rates = []
    for key, entry in rates.items():
        value = str(entry.get("value", ""))
        num = float(re.sub(r"[^\d.]", "", value) or 0)
        if num <= 0:
            bad_rates.append(f"{key}: {value}")
        if key.startswith("nav-") and num < 1:
            bad_rates.append(f"{key}: nav {value}")
        if key in ("ppf", "ssy", "scss", "nsc", "kvp", "mis") and not 4 <= num <= 12:
            bad_rates.append(f"{key}: implausible {value}")
        try:
            age = (date.today() - date.fromisoformat(entry["asOf"])).days
            if key.startswith("nav-") and age > 10:
                bad_rates.append(f"{key}: {age} days old")
        except (KeyError, ValueError):
            bad_rates.append(f"{key}: bad date")
    check(not bad_rates, f"implausible or stale rates: {bad_rates[:5]}")

    gold = load("gold.json") or {}
    per10 = (gold.get("per10g") or {}).get("value")
    check(bool(per10) and 40_000 <= per10 <= 250_000, f"gold per 10g implausible: {per10}")
    check(len(gold.get("months", [])) > 24, "gold history too short")
    check(all(m["inr"]["h"] >= m["inr"]["c"] >= 0 for m in gold.get("months", [])), "gold candle high < close")

    funds = (load("us_funds.json") or {}).get("records", [])
    check(len(funds) >= 50, f"US funds too few: {len(funds)}")
    check(all(f["price"] > 0 for f in funds), "US fund with non-positive price")

    products = load("products.json") or []
    dupes = [n for n, c in Counter(p["name"].lower() for p in products).items() if c > 1]
    check(not dupes, f"duplicate product names: {dupes[:3]}")
    missing = [p["name"] for p in products if not p.get("oneLiner")]
    check(not missing, f"products without a description: {missing[:3]}")

    news = (load("news.json") or {}).get("items", [])
    if news:
        newest = max(i.get("published", "") for i in news)
        age = (date.today() - date.fromisoformat(newest[:10])).days if newest else 99
        check(age <= 3, f"news is {age} days old")

    # ---------- facts that must agree with each other ----------
    ssy = next((p for p in products if p["slug"].startswith("sukanya")), None)
    rate = rates.get("ssy", {}).get("value", "")
    page_ssy = pages.get("plans/sukanya-samriddhi.html", "")
    if ssy and rate:
        check(rate in page_ssy, f"SSY rate {rate} not shown on the SSY page")
    ppf = rates.get("ppf", {}).get("value", "")
    check(ppf in pages.get("plans/public-provident-fund.html", ""), f"PPF rate {ppf} not on its page")

    # ---------- live ----------
    ctx = ssl.create_default_context()

    def live(path: str):
        try:
            req = urllib.request.Request(BASE + path, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=25, context=ctx) as r:
                return r.status, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            return e.code, ""
        except Exception as e:
            return type(e).__name__, ""

    sm_status, sitemap = live("/sitemap.xml")
    locs = re.findall(r"<loc>([^<]+)</loc>", sitemap)
    check(sm_status == 200 and len(locs) > 40, f"live sitemap: {sm_status}, {len(locs)} urls")

    down = []
    for loc in locs:
        path = loc.replace(BASE, "") or "/"
        status, _ = live(path)
        if status != 200:
            down.append(f"{path} ({status})")
    check(not down, f"live pages failing: {down[:5]}")
    notes.append(f"live pages crawled: {len(locs)}")

    status, home = live("/")
    check("ca-pub-5410211984862594" in home, "AdSense tag missing live")
    check("G-4MM1NBFKCT" in home, "GA4 tag missing live")
    check("AW-18529393816" in home, "Google Ads tag missing live")

    status, product = live("/products/hdfc-focused-fund-118950")
    check('content="noindex' in product, "product page is not noindexed")
    status, ads = live("/ads.txt")
    check("pub-5410211984862594" in ads, "ads.txt missing the publisher id")

    # ---------- report ----------
    print()
    print("=" * 64)
    print(f"DEEP AUDIT — {checks} checks")
    print("=" * 64)
    for item in notes:
        print(f"  note  {item}")
    for item in problems:
        print(f"  FAIL  {item}")
    print("-" * 64)
    print(f"{len(problems)} problem(s), {len(notes)} note(s), {checks} checks run")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
