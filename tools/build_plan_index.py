#!/usr/bin/env python3
"""Build the compact product index the planner filters against.

409 products is small enough to ship to the browser and to the matching
function, but not in full: this keeps only the fields a match depends on.

    python tools/build_plan_index.py
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "content" / "products.json"
OUT = ROOT / "site" / "assets" / "data" / "plan-index.json"

CATEGORY_LABEL = {
    "mutual-funds": "Mutual fund",
    "etfs": "ETF",
    "bank-deposits": "Bank deposit",
    "government-schemes": "Government scheme",
    "bonds": "Bond",
    "lic-life-insurance": "Life insurance",
    "health-insurance": "Health insurance",
    "dividend-champions": "Listed company",
}

# what each category is actually for, so the matcher can reason instead of guess
GOALS = {
    "safety": ["bank-deposits", "government-schemes", "bonds"],
    "income": ["government-schemes", "bank-deposits", "bonds", "dividend-champions"],
    "growth": ["mutual-funds", "etfs", "dividend-champions"],
    "tax": ["government-schemes", "mutual-funds", "lic-life-insurance"],
    "retirement": ["government-schemes", "mutual-funds", "lic-life-insurance"],
    "protection": ["health-insurance", "lic-life-insurance"],
    "emergency": ["bank-deposits", "government-schemes"],
}


def main() -> int:
    products = json.loads(SRC.read_text(encoding="utf-8"))
    records = []
    for p in products:
        records.append({
            "s": p["slug"],
            "n": p["name"],
            "p": p.get("providerShort") or p.get("provider") or "",
            "c": p["category"],
            "cl": CATEGORY_LABEL.get(p["category"], p["category"]),
            "rt": p.get("returnType") or "",
            "rl": p.get("riskLevel") or "",
            "mi": p.get("minInvestment") or 0,
            "tm": p.get("tenureMonths") or 0,
            "lk": (p.get("lockIn") or "None"),
            "pay": p.get("payout") or "",
            "li": (p.get("liquidity") or "")[:150],
            "tx": (p.get("tax") or "")[:200],
            "pr": (p.get("protection") or "")[:140],
            "us": (p.get("commonUses") or [])[:4],
            "el": (p.get("eligibility") or "")[:180],
            "ol": (p.get("oneLiner") or "")[:200],
        })

    payload = {"count": len(records), "goals": GOALS, "products": records}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"plan index: {len(records)} products, {OUT.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
