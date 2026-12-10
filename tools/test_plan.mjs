import fs from "node:fs";
const mod = await import("file:///C:/Users/Gowtham_Sravya/Documents/deepseek-harness/default-workspace/paisaclear/netlify/functions/plan.mjs");
const index = JSON.parse(fs.readFileSync("C:/Users/Gowtham_Sravya/Documents/deepseek-harness/default-workspace/paisaclear/site/assets/data/plan-index.json", "utf8"));
console.log("index:", index.count, "products\n");

const profiles = [
  { name: "58, wants income, low risk", profile: { age: 58, gender: "female", country: "India", income: 900000, monthly: 15000, dependents: 0, goal: "income", horizon: 5, risk: "low", liquidity: "no", tax: 20, cover: "yes" } },
  { name: "27, wants growth, high risk", profile: { age: 27, gender: "male", country: "India", income: 1800000, monthly: 25000, dependents: 0, goal: "growth", horizon: 15, risk: "high", liquidity: "no", tax: 30, cover: "no" } },
  { name: "34, wants tax saving, 2 kids", profile: { age: 34, gender: "female", country: "India", income: 1200000, monthly: 10000, dependents: 2, goal: "tax", horizon: 10, risk: "moderate", liquidity: "no", tax: 30, cover: "yes" } },
  { name: "45, emergency fund, needs liquidity", profile: { age: 45, gender: "male", country: "India", income: 1500000, monthly: 8000, dependents: 1, goal: "emergency", horizon: 1, risk: "low", liquidity: "yes", tax: 20, cover: "yes" } },
];
for (const { name, profile } of profiles) {
  const picks = mod.shortlist(index, profile);
  console.log(`${name} — ${picks.length} matches`);
  for (const p of picks.slice(0, 5)) {
    console.log(`  ${String(p.score).padStart(3)} ${p.category.padEnd(16)} ${p.name.slice(0, 42).padEnd(42)} ${p.why[0] ? "· " + p.why[0].slice(0, 50) : ""}`);
  }
  console.log();
}
