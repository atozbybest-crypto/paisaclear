import { runTool } from "file:///C:/Users/Gowtham_Sravya/Documents/deepseek-harness/default-workspace/paisaclear/netlify/functions/atlas.mjs";
for (const q of ["rbi repo rate", "uk isa allowance 2026", "uae nri nps rules"]) {
  const started = Date.now();
  const out = await runTool("web_search", { query: q });
  console.log(`${String(Date.now()-started).padStart(5)}ms  ${q}\n   ${JSON.stringify(out).slice(0, 190)}`);
}
const fx = await runTool("fx_rate", { from: "USD", to: "INR" });
console.log("fx:", JSON.stringify(fx).slice(0, 120));
