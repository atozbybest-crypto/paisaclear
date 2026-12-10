const r = await fetch("https://html.duckduckgo.com/html/?q=rbi+repo+rate", {
  headers: { "user-agent": "Mozilla/5.0 (compatible; PaisaAtlas/1.0; +https://paisaclear.co.in/atlas)" }
});
const text = await r.text();
console.log("status", r.status, "bytes", text.length);
console.log("has result__a:", text.includes("result__a"), "| has anomaly:", /anomaly|captcha|blocked/i.test(text));
const i = text.indexOf("result__a");
console.log(i > 0 ? text.slice(Math.max(0, i - 200), i + 300) : text.slice(0, 400));
