import { runTool } from "file:///C:/Users/Gowtham_Sravya/Documents/deepseek-harness/default-workspace/paisaclear/netlify/functions/atlas.mjs";

const cases = [
  ["search_site", { query: "sukanya samriddhi" }],
  ["fx_rate", { from: "USD", to: "INR" }],
  ["world_bank", { country: "IN", indicator: "FP.CPI.TOTL.ZG" }],
  ["web_search", { query: "rbi repo rate december 2026" }],
  ["fetch_page", { url: "https://paisaclear.co.in/rates" }],
];
for (const [name, args] of cases) {
  const started = Date.now();
  try {
    const out = await runTool(name, args);
    const text = JSON.stringify(out);
    console.log(`${name.padEnd(12)} ${String(Date.now() - started).padStart(5)}ms  ${text.slice(0, 150)}`);
  } catch (e) {
    console.log(`${name.padEnd(12)} FAILED: ${e.message}`);
  }
}
