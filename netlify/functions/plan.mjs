// Paisa Atlas — planner.
//
// Turns a profile into a shortlist from PaisaClear's 409 products, scored on the
// criteria the person actually entered. It reports fit, never a recommendation,
// and it never sorts by anything commercial.
//
// POST { profile: {...} }  →  { matches, summary, notes }

const INDEX_URL = "https://paisaclear.co.in/assets/data/plan-index.json";
const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const MODEL = process.env.ATLAS_MODEL || "deepseek-chat";

let indexCache = null;
let indexAt = 0;

async function loadIndex() {
  if (indexCache && Date.now() - indexAt < 3600_000) return indexCache;
  const res = await fetch(INDEX_URL);
  if (!res.ok) throw new Error(`index ${res.status}`);
  indexCache = await res.json();
  indexAt = Date.now();
  return indexCache;
}

const ARTICLE = (word) => (/^[aeiou]/i.test(word) ? "an" : "a");

/* "Post Office Time Deposit (5 years)" and "(3 years)" are the same product
   family for a shortlist — show one, not five. */
const family = (name) =>
  String(name)
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\b(direct|regular|growth|idcw|plan|option)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const YEARS = (p) => {
  const lock = String(p.lk || "").toLowerCase();
  const match = /(\d+)\s*(year|month)/.exec(lock);
  if (!match) return 0;
  const n = Number(match[1]);
  return match[2] === "year" ? n : Math.round(n / 12);
};

function score(product, profile, goals) {
  let total = 0;
  const reasons = [];

  const wanted = goals[profile.goal] || [];
  const insurance = product.c === "health-insurance" || product.c === "lic-life-insurance";
  if (insurance && !["protection", "tax", "retirement"].includes(profile.goal) && profile.cover !== "no") {
    total -= 60;
  }

  if (wanted.includes(product.c)) {
    total += 40;
    reasons.push(`${ARTICLE(product.cl)} ${product.cl.toLowerCase()} is one of the categories built for “${profile.goal}”`);
  } else if (product.c === "health-insurance" && profile.goal !== "protection") {
    total -= 25;
  }

  const risk = profile.risk;
  if (risk === "low") {
    if (product.rl === "low") { total += 25; reasons.push("low risk band, which matches what you chose"); }
    else if (product.rl === "moderate") total += 8;
    else total -= 35;
  } else if (risk === "moderate") {
    if (product.rl === "moderate") { total += 20; reasons.push("moderate risk band"); }
    else if (product.rl === "low") total += 10;
    else total += 4;
  } else {
    if (product.rl === "high") { total += 22; reasons.push("higher risk band, consistent with your answer"); }
    else if (product.rl === "moderate") total += 10;
    else total -= 20;
  }

  const horizon = Number(profile.horizon) || 0;
  const lock = YEARS(product);
  if (lock && horizon && lock > horizon) {
    total -= 45;
    reasons.push(`locked for ${lock} years, longer than your ${horizon}-year horizon`);
  } else if (lock && horizon && lock <= horizon) {
    total += 8;
    reasons.push(`lock-in of ${lock} years fits inside your horizon`);
  }
  if (horizon && product.tm) {
    const gap = Math.abs(product.tm / 12 - horizon);
    if (gap <= 1) { total += 12; reasons.push(`tenure of about ${Math.round(product.tm / 12)} years lines up with your timeline`); }
    else if (gap > 5) total -= 10;
  }

  const budget = Number(profile.monthly) || 0;
  const min = Number(product.mi) || 0;
  if (budget && min) {
    if (min <= budget * 3) { total += 15; }
    else if (min <= budget * 12) { total += 4; reasons.push(`minimum of ₹${min.toLocaleString("en-IN")} is within reach of your monthly amount`); }
    else { total -= 40; reasons.push(`minimum investment is ₹${min.toLocaleString("en-IN")}, well above what you set aside monthly`); }
  }

  if (profile.goal === "income" && /interest|pension|dividend|payout/i.test(product.pay)) {
    total += 18;
    reasons.push(`pays out as ${product.pay.toLowerCase()}`);
  }
  if (profile.goal === "safety" && /guaranteed/i.test(product.rt)) {
    total += 12;
    reasons.push("the return is contractual, not market-linked");
  }
  if (profile.goal === "tax") {
    const text = `${product.n} ${product.tx} ${product.ol}`;
    if (/elss|tax saver|tax-saving|80c|80 c/i.test(text)) {
      total += 22;
      reasons.push("carries a deduction under section 80C — check it against your slab");
    }
    if (/kisan vikas|kvp/i.test(product.n)) total -= 30;
    if (/public provident|sukanya|elss|national savings|senior citizens/i.test(product.n)) total += 14;
    if (/wealth builder|index plus|pension plus|siip|smart wealth/i.test(product.n)) total -= 12;
  }
  if (profile.cover === "no" && (product.c === "health-insurance" || /life/i.test(product.cl))) {
    total += 20;
    reasons.push("you said you have no cover in place");
  }
  if (profile.dependents > 0 && /life insurance/i.test(product.cl)) {
    total += 8;
    reasons.push(`${profile.dependents} dependent(s) counted`);
  }
  if (profile.liquidity === "yes" && /premature|anytime|withdraw|redeem/i.test(product.li)) {
    total += 10;
    reasons.push("money can be taken out early, with the conditions noted");
  }
  if (profile.liquidity === "yes" && lock >= 3) total -= 12;
  if (profile.goal === "emergency" && /bima|insurance|jeevan|suraksha/i.test(product.n)) total -= 55;
  if (profile.goal === "emergency") {
    if (["bank-deposits", "government-schemes"].includes(product.c)) total += 15;
    if (product.rl === "high" || lock >= 2) total -= 40;
  }

  /* eligibility the scorer can actually check from the name and text */
  const age = Number(profile.age) || 0;
  if (/senior citizens/i.test(product.n) && age < 60) { total -= 70; reasons.length = 0; }
  if (/atal pension/i.test(product.n) && (age < 18 || age > 40)) { total -= 70; reasons.length = 0; }
  if (/sukanya/i.test(product.n) && age > 60) total -= 30;

  if (profile.age >= 55 && /pension|retirement|annuity/i.test(`${product.pay} ${product.ol}`)) {
    total += 12;
    reasons.push("payout structure suits someone nearer retirement");
  }
  if (profile.age < 30 && profile.goal === "growth" && product.rl === "high") total += 6;

  return { total, reasons: reasons.slice(0, 3) };
}

function shortlist(index, profile) {
  const scored = index.products
    .map((product) => ({ product, ...score(product, profile, index.goals) }))
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total);

  const perCategory = new Map();
  const perProvider = new Map();
  const seenFamilies = new Set();
  const picked = [];
  for (const row of scored) {
    const key = family(row.product.n);
    if (seenFamilies.has(key)) continue;
    const used = perCategory.get(row.product.c) || 0;
    if (used >= 3) continue;
    const provider = row.product.p || "";
    if ((perProvider.get(provider) || 0) >= 2) continue;
    perProvider.set(provider, (perProvider.get(provider) || 0) + 1);
    seenFamilies.add(key);
    perCategory.set(row.product.c, used + 1);
    picked.push(row);
    if (picked.length >= 10) break;
  }
  return picked.map((row) => ({
    slug: row.product.s,
    name: row.product.n,
    provider: row.product.p,
    category: row.product.cl,
    risk: row.product.rl,
    min: row.product.mi,
    url: `https://paisaclear.co.in/products/${row.product.s}.html`,
    why: row.reasons,
    score: Math.round(row.total),
  }));
}

async function summarise(profile, matches) {
  if (!process.env.DEEPSEEK_API_KEY || !matches.length) return "";
  const lines = matches.map((m) => `- ${m.name} (${m.category}, ${m.risk} risk, min ₹${m.min}) — ${m.why.join("; ")}`);
  const prompt = `Profile: age ${profile.age}, ${profile.gender}, ${profile.country}, annual income ₹${profile.income}, saves ₹${profile.monthly} a month, ${profile.dependents} dependents, goal ${profile.goal}, horizon ${profile.horizon} years, risk tolerance ${profile.risk}, needs liquidity: ${profile.liquidity}, tax slab ${profile.tax}%, existing cover: ${profile.cover}.

Candidates found by rules:
${lines.join("\n")}

Write 3 short paragraphs for this person:
1. What their answers imply they need (one sentence per answer that matters).
2. How the candidates differ — group them by role, do not rank them as "best".
3. What they must check before acting.

Never say "you should buy". Never predict returns. Never mention commission. Plain British English.`;

  try {
    const res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: "You explain a shortlist of financial products. You do not advise, rank, or predict returns." },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 600,
      }),
    });
    if (!res.ok) return "";
    const payload = await res.json();
    return payload.choices?.[0]?.message?.content || "";
  } catch {
    return "";
  }
}

/* Results from outside PaisaClear. Titles and links only — nothing is inferred
   about a product that the linked page does not say. */
async function outerWorld(profile, wanted) {
  if (!process.env.TAVILY_API_KEY || wanted <= 0) return { results: [], note: process.env.TAVILY_API_KEY ? "" : "no search key configured" };
  const goalWord = { safety: "safe savings", income: "regular income", growth: "long term growth", tax: "tax saving",
                     retirement: "retirement", protection: "health and life cover", emergency: "emergency fund" }[profile.goal] || "savings";
  const where = profile.country && profile.country !== "India" ? profile.country : "India";
  const query = `${goalWord} products available to residents of ${where} ${profile.horizon ? profile.horizon + " year horizon" : ""}`.trim();
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
      body: JSON.stringify({ api_key: process.env.TAVILY_API_KEY, query, max_results: wanted + 6, search_depth: "basic" }),
    });
    if (!res.ok) return { results: [], note: `search ${res.status}` };
    const body = await res.json();
    const seen = new Set();
    const results = [];
    for (const item of body.results || []) {
      let host = "";
      try { host = new URL(item.url).hostname.replace(/^www\./, ""); } catch { continue; }
      if (/linkedin|facebook|instagram|twitter|x\.com|pinterest|tiktok|youtube|reddit|quora|medium|substack|slideshare/i.test(host)) continue;
      if (seen.has(host)) continue;
      seen.add(host);
      results.push({ title: item.title, url: item.url, domain: host, snippet: (item.content || "").slice(0, 180) });
      if (results.length >= wanted) break;
    }
    return { results, note: "" };
  } catch (error) {
    return { results: [], note: String(error.message || error) };
  }
}

export { shortlist, score, outerWorld };

export default async (request) => {
  if (request.method !== "POST") return new Response("POST only", { status: 405 });
  let profile;
  try {
    const body = await request.json();
    profile = body.profile || body;
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  profile = profile || {};
  profile.goal = profile.goal || "any";
  profile.risk = profile.risk || "moderate";
  profile.age = Number(profile.age) || 30;
  profile.monthly = Number(profile.monthly) || 0;

  let index;
  try {
    index = await loadIndex();
  } catch (error) {
    return json({ error: "index_unavailable", message: "Product index could not be loaded." }, 503);
  }

  const matches = shortlist(index, profile);
  const needOuter = 20 - matches.length;
  const outer = await outerWorld(profile, Math.max(10, needOuter));
  const summary = await summarise(profile, matches);

  return json({
    matches,
    outside: outer.results,
    outsideNote: outer.note,
    totalOffered: matches.length + outer.results.length,
    summary,
    screened: index.count,
    disclaimer:
      "These are products that match the criteria you entered, not a recommendation. PaisaClear is not a registered investment adviser and receives no commission from any product on this list.",
  });
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "no-store": true } });
