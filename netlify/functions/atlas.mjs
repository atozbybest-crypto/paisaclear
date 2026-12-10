// Paisa Atlas — research assistant.
//
// Server-side only: the API key never reaches the browser.
// The model may not state a number it did not receive from a tool; every
// figure it returns is paired with the URL it came from.
//
// Environment variables (Netlify → Site settings → Environment):
//   DEEPSEEK_API_KEY   required; the function returns 503 without it
//   FRED_API_KEY       optional; unlocks US rate lookups
//   BRAVE_API_KEY      optional; better web search when present
//   ATLAS_MODEL        optional; defaults to deepseek-chat

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const MODEL = process.env.ATLAS_MODEL || "deepseek-chat";

const LIMIT_PER_HOUR = 20;
const MAX_QUESTION = 400;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 200;

const hits = new Map();   // ip -> {count, reset}
const cache = new Map();  // question -> {answer, sources, expires}

const SYSTEM = `You are Paisa Atlas, a money research assistant run by PaisaClear.

You answer questions about savings, tax, pensions, insurance, currencies and
personal finance across any country, using ONLY facts returned by your tools.

Hard rules:
1. Never state a rate, price, limit or threshold from memory. If you did not
   receive it from a tool, you do not know it.
2. Every figure you give must be followed by the source domain and the date the
   source states. If the source gives no date, say the date is unstated.
3. Never recommend, rank, or tell anyone what to buy or sell. You report what
   products and rules say; the person decides. No "you should".
4. If a question asks for a personal recommendation ("should I buy X", "is Y
   good for me"), do not comply. Instead, give the factual comparison and say
   plainly that you only provide information, not advice.
5. If the tools cannot verify something, say exactly what you could not verify.
   Never fill a gap with a plausible-looking number.
6a. For a rule, limit or rate, call web_search with official=true first. If that
   returns nothing, search normally and treat the result as unverified.
6. For any rate, limit or rule set by a government or central bank, cite that
   institution's own website. Never cite a blog, aggregator or news site for a
   policy rate when the official page is reachable. If you cannot open the
   official page, say the figure is unverified rather than sourcing it from a
   third party. Blogs and content farms are acceptable only for context, never
   for a number.
7. When a question needs a current rate or rule and search fails, fetch the
   official page directly. Domains that are reliable: rbi.org.in, amfiindia.com,
   sebi.gov.in, incometax.gov.in, npsindia.gov.in, irdai.gov.in, hmrc.gov.uk,
   gov.uk, irs.gov, ssa.gov, federalreserve.gov, ecb.europa.eu, mas.gov.sg,
   centralbank.ae, worldbank.org, imf.org, fred.stlouisfed.org, nseindia.com.
8. Be brief. Three to six short paragraphs, or a compact table. No filler.
9. Before you say a rule cannot be verified, open the most promising official
   page you saw in the results. Only report a gap after actually fetching it and
   finding nothing. Never stop at a 404 on a guessed URL when another official
   URL was listed.
10. End with one line starting "Not advice:" stating that this is information,
   not a recommendation, and that the reader should verify with the provider.`;

/* ---------------- tools ---------------- */

const TOOLS = [
  {
    type: "function",
    function: {
      name: "search_site",
      description: "Search PaisaClear's own catalogue and articles for Indian and US financial products, rates and guides.",
      parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
    },
  },
  {
    type: "function",
    function: {
      name: "fetch_page",
      description: "Fetch a web page and return its readable text. Use for official pages you need to quote.",
      parameters: { type: "object", properties: { url: { type: "string" } }, required: ["url"] },
    },
  },
  {
    type: "function",
    function: {
      name: "web_search",
      description: "Search the web for current information about rules, rates or countries. Set official=true to search only regulator and government domains — use that for any rule, limit or rate.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          official: { type: "boolean", description: "restrict results to official regulator/government sites" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "world_bank",
      description: "World Bank indicator for a country. Useful indicators: NY.GDP.PCAP.CD (GDP per capita), SL.UEM.TOTL.ZS (unemployment), FP.CPI.TOTL.ZG (inflation), SL.EMP.TOTL.SP.ZS (employment rate), IT.NET.USER.ZS (internet users).",
      parameters: {
        type: "object",
        properties: { country: { type: "string", description: "ISO2 code, e.g. IN, US, GB, AE" },
                      indicator: { type: "string" } },
        required: ["country", "indicator"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "fx_rate",
      description: "Current exchange rate between two currencies, e.g. USD to INR.",
      parameters: {
        type: "object",
        properties: { from: { type: "string" }, to: { type: "string" } },
        required: ["from", "to"],
      },
    },
  },
];

if (process.env.FRED_API_KEY) {
  TOOLS.push({
    type: "function",
    function: {
      name: "fred",
      description: "US Federal Reserve economic data. Series examples: DGS10 (10-year Treasury), DGS2 (2-year), DFF (fed funds), CPIAUCSL (CPI).",
      parameters: { type: "object", properties: { series: { type: "string" } }, required: ["series"] },
    },
  });
}


/* Source policy. An official regulator outranks everything; social networks and
   content farms are dropped outright rather than cited. */
const OFFICIAL = [
  "rbi.org.in", "sebi.gov.in", "amfiindia.com", "incometax.gov.in", "npsindia.gov.in",
  "irdai.gov.in", "nseindia.com", "niftyindices.com", "bseindia.com", "paisaclear.co.in",
  "gov.uk", "hmrc.gov.uk", "irs.gov", "federalreserve.gov", "fred.stlouisfed.org",
  "treasury.gov", "sec.gov", "ssa.gov", "ecb.europa.eu", "europa.eu", "worldbank.org",
  "imf.org", "oecd.org", "bis.org", "mas.gov.sg", "centralbank.ae", "boj.or.jp",
  "rba.gov.au", "bankofcanada.ca", "ons.gov.uk", "bls.gov", "wikipedia.org",
];

const BLOCKED = [
  "linkedin.com", "facebook.com", "instagram.com", "twitter.com", "x.com", "pinterest.com",
  "tiktok.com", "youtube.com", "reddit.com", "quora.com", "medium.com", "substack.com",
  "squawkdeck.com", "teamleaseregtech.com", "bhaskarenglish.in", "slideshare.net",
];

const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
};
const matches = (host, list) => list.some((entry) => host === entry || host.endsWith(`.${entry}`));
const rankHost = (host) => (matches(host, OFFICIAL) ? 0 : matches(host, BLOCKED) ? 2 : 1);

function curate(results) {
  return (results || [])
    .filter((item) => !matches(hostOf(item.url || ""), BLOCKED))
    .sort((a, b) => rankHost(hostOf(a.url)) - rankHost(hostOf(b.url)));
}

const stripTags = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

async function get(url, asText = false, timeout = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; PaisaAtlas/1.0; +https://paisaclear.co.in/atlas)",
        accept: asText ? "text/html,application/xhtml+xml" : "application/json",
      },
    });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    return asText ? { text: await res.text() } : { json: await res.json() };
  } catch (error) {
    return { error: String(error.name === "AbortError" ? "timed out" : error.message) };
  } finally {
    clearTimeout(timer);
  }
}

async function runTool(name, args) {
  if (name === "search_site") {
    const data = await get("https://paisaclear.co.in/assets/data/askpaisa.json");
    if (data.error) return { error: data.error };
    const tokens = String(args.query).toLowerCase().split(/\W+/).filter((t) => t.length > 2);
    const entries = Array.isArray(data.json) ? data.json : data.json.entries || [];
    const scored = entries
      .map((entry) => {
        const haystack = `${entry.t || ""} ${entry.s || ""} ${entry.k || ""}`.toLowerCase();
        return { entry, score: tokens.reduce((total, token) => total + (haystack.includes(token) ? 1 : 0), 0) };
      })
      .filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((row) => ({
        title: row.entry.t,
        url: `https://paisaclear.co.in/${row.entry.u || ""}`,
        excerpt: String(row.entry.s || "").slice(0, 260),
      }));
    return { results: scored, source: "paisaclear.co.in" };
  }

  if (name === "fetch_page") {
    const url = String(args.url || "");
    if (!/^https?:\/\//i.test(url)) return { error: "invalid url" };
    const data = await get(url, true);
    if (data.error) return { error: data.error };
    return { url, text: stripTags(data.text).slice(0, 5000) };
  }

  if (name === "web_search") {
    if (process.env.BRAVE_API_KEY) {
      const data = await get(
        `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(args.query)}&count=6`,
      );
      if (!data.error) {
        // Brave needs a header; retry with explicit key
        const res = await fetch(
          `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(args.query)}&count=6`,
          { headers: { "X-Subscription-Token": process.env.BRAVE_API_KEY, accept: "application/json" } },
        );
        if (res.ok) {
          const body = await res.json();
          return {
            results: (body.web?.results || []).slice(0, 6).map((r) => ({ title: r.title, url: r.url, snippet: r.description })),
          };
        }
      }
    }
    if (process.env.TAVILY_API_KEY) {
      try {
        const res = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${process.env.TAVILY_API_KEY}`,
          },
          body: JSON.stringify({
            api_key: process.env.TAVILY_API_KEY,
            query: args.query,
            max_results: 6,
            search_depth: "basic",
            include_answer: false,
            ...(args.official ? { include_domains: OFFICIAL } : {}),
          }),
        });
        if (res.ok) {
          const body = await res.json();
          const results = (body.results || []).map((r) => ({ title: r.title, url: r.url, snippet: r.content?.slice(0, 200) }));
          if (results.length) return { results: curate(results), source: "tavily" };
        }
      } catch { /* fall through to the free chain */ }
    }

    // Free fallback chain: DuckDuckGo HTML, DuckDuckGo lite, Wikipedia.
    const attempts = [
      `https://html.duckduckgo.com/html/?q=${encodeURIComponent(args.query)}`,
      `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(args.query)}`,
    ];
    for (const endpoint of attempts) {
      const data = await get(endpoint, true, 8000);
      if (data.error) continue;
      const results = [];
      const pattern = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]{2,160}?)<\/a>/gi;
      let match;
      while ((match = pattern.exec(data.text)) && results.length < 6) {
        let url = match[1];
        const encoded = /uddg=([^&]+)/.exec(url);
        if (encoded) url = decodeURIComponent(encoded[1]);
        if (!/^https?:\/\//i.test(url)) continue;
        if (/duckduckgo\.com/.test(url)) continue;
        const title = stripTags(match[2]).slice(0, 120);
        if (title.length < 3) continue;
        results.push({ title, url });
      }
      if (results.length) return { results: curate(results) };
    }

    const wiki = await get(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(args.query)}&format=json&srlimit=5`,
    );
    if (!wiki.error) {
      const hits = wiki.json?.query?.search || [];
      if (hits.length) {
        return {
          results: hits.map((h) => ({
            title: h.title,
            url: `https://en.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, "_"))}`,
            snippet: stripTags(h.snippet || "").slice(0, 200),
          })),
          note: "general web search unavailable; these are encyclopaedia results",
        };
      }
    }
    return { error: "no results from any search backend" };    return results.length ? { results } : { error: "no results" };
  }

  if (name === "world_bank") {
    const data = await get(
      `https://api.worldbank.org/v2/country/${encodeURIComponent(args.country)}/indicator/${encodeURIComponent(args.indicator)}?format=json&per_page=6&date=2020:2026`,
    );
    if (data.error) return { error: data.error };
    const rows = (data.json?.[1] || []).filter((row) => row.value !== null).slice(0, 4)
      .map((row) => ({ year: row.date, value: row.value }));
    return { indicator: args.indicator, country: args.country, rows, source: "worldbank.org" };
  }

  if (name === "fx_rate") {
    const from = String(args.from || "USD").toUpperCase();
    const to = String(args.to || "INR").toUpperCase();
    const ecb = await get(`https://api.frankfurter.app/latest?from=${from}&to=${to}`, false, 4000);
    if (!ecb.error && ecb.json?.rates?.[to]) {
      return { from, to, rate: ecb.json.rates[to], date: ecb.json.date, source: "frankfurter.app (ECB reference rates)" };
    }
    const yahoo = await get(
      `https://query1.finance.yahoo.com/v8/finance/chart/${from}${to}=X?range=1d&interval=1d`,
    );
    if (yahoo.error) return { error: ecb.error || yahoo.error };
    const closes = (yahoo.json?.chart?.result?.[0]?.indicators?.quote?.[0]?.close || []).filter((v) => v);
    if (!closes.length) return { error: "no rate available" };
    return { from, to, rate: closes.at(-1), source: "Yahoo Finance", note: "ECB feed unreachable; spot cross-rate" };
  }

  if (name === "fred" && process.env.FRED_API_KEY) {
    const data = await get(
      `https://api.stlouisfed.org/fred/series/observations?series_id=${encodeURIComponent(args.series)}&api_key=${process.env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=3`,
    );
    if (data.error) return { error: data.error };
    return {
      series: args.series,
      observations: (data.json?.observations || []).map((o) => ({ date: o.date, value: o.value })),
      source: "fred.stlouisfed.org",
    };
  }

  return { error: `unknown tool ${name}` };
}

/* ---------------- request handling ---------------- */

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

function limited(ip) {
  const now = Date.now();
  const record = hits.get(ip);
  if (!record || now > record.reset) {
    hits.set(ip, { count: 1, reset: now + 3600_000 });
    return false;
  }
  record.count += 1;
  return record.count > LIMIT_PER_HOUR;
}

export { runTool, curate, rankHost };

export default async (request) => {
  if (request.method !== "POST") return json({ error: "POST only" }, 405);
  if (!process.env.DEEPSEEK_API_KEY) {
    return json({ error: "not_configured",
                  message: "Paisa Atlas needs an API key. Add DEEPSEEK_API_KEY in Netlify environment settings." }, 503);
  }

  const ip = request.headers.get("x-nf-client-connection-ip") || request.headers.get("x-forwarded-for") || "unknown";
  if (limited(ip)) return json({ error: "rate_limited", message: "That's 20 questions in an hour. Try again later." }, 429);

  let question = "";
  try {
    const body = await request.json();
    question = String(body.question || "").replace(/<[^>]+>/g, " ").trim().slice(0, MAX_QUESTION);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  if (question.length < 8) return json({ error: "too_short", message: "Ask a full question." }, 400);

  const key = question.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return json({ ...cached.value, cached: true });

  const messages = [
    { role: "system", content: SYSTEM },
    { role: "user", content: question },
  ];
  const used = [];
  const touched = new Map(); // url -> domain, gathered from tool results
  let answer = "";

  const MAX_ROUNDS = 6;
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const lastRound = round === MAX_ROUNDS - 1;
    let response;
    try {
      response = await fetch(DEEPSEEK_URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
        body: JSON.stringify({
          model: MODEL,
          messages: lastRound
            ? messages.concat([{ role: "user", content: "Answer now using only what the tools returned. Do not call more tools." }])
            : messages,
          tools: TOOLS,
          tool_choice: lastRound ? "none" : "auto",
          temperature: 0.2,
          max_tokens: 1500,
        }),
      });
    } catch (error) {
      return json({ error: "upstream", message: "The model is unreachable right now." }, 502);
    }
    if (!response.ok) {
      const detail = await response.text();
      return json({ error: "upstream", message: `Model error (${response.status})`, detail: detail.slice(0, 200) }, 502);
    }

    const payload = await response.json();
    const message = payload.choices?.[0]?.message;
    if (!message) return json({ error: "upstream", message: "Empty model response." }, 502);

    const calls = message.tool_calls || [];
    if (!calls.length) {
      answer = message.content || "";
      break;
    }

    messages.push({ role: "assistant", content: message.content || "", tool_calls: calls });
    for (const call of calls) {
      let args = {};
      try { args = JSON.parse(call.function.arguments || "{}"); } catch { args = {}; }
      used.push(call.function.name);
      let result;
      try { result = await runTool(call.function.name, args); }
      catch (error) { result = { error: String(error.message || error) }; }
      try {
        const record = (url) => {
          if (!url || !/^https?:\/\//i.test(url) || touched.has(url)) return;
          touched.set(url, new URL(url).hostname.replace(/^www\./, ""));
        };
        if (result?.url) record(result.url);
        for (const item of result?.results || []) record(item.url);
        if (result?.source && !/^https?:/i.test(result.source) && result.source.includes(".")) {
          record(`https://${result.source}`);
        }
      } catch { /* source capture is best effort */ }
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(result).slice(0, 6000),
      });
    }
  }

  if (!answer) {
    try {
      const retry = await fetch(DEEPSEEK_URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
        body: JSON.stringify({
          model: MODEL,
          messages: messages.concat([
            { role: "user", content: "Write the best answer you can from the tool results above. Be explicit about what is missing." },
          ]),
          temperature: 0.2,
          max_tokens: 1200,
        }),
      });
      if (retry.ok) {
        const payload = await retry.json();
        answer = payload.choices?.[0]?.message?.content || "";
      }
    } catch { /* fall through to the message below */ }
  }
  if (!answer) answer = "I couldn't complete that research in time. Try a narrower question.";
  if (!/not advice/i.test(answer)) {
    answer += "\n\nNot advice: this is information gathered from the sources above, not a recommendation. "
           + "Verify current terms with the provider before acting.";
  }

  const seen = new Set();
  const seenHosts = new Set();
  const sources = [];
  /* A source is listed only if the answer cites it, or it is an official domain.
     Anything the model merely glanced at stays out of the Sources box. */
  const add = (url) => {
    if (!url || seen.has(url)) return;
    let host;
    try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { return; }
    if (matches(host, BLOCKED)) return;
    const cited = answer.includes(host) || answer.includes(host.replace(/^www\./, ""));
    if (!cited) return;
    if (seenHosts.has(host)) return;
    seen.add(url);
    seenHosts.add(host);
    sources.push({ url, domain: host });
  };
  for (const match of answer.matchAll(/https?:\/\/[^\s)<>"']+/g)) add(match[0].replace(/[.,;]+$/, ""));
  for (const [url] of touched) add(url);
  /* nothing cited? fall back to the best few pages actually opened. */
  if (!sources.length) {
    for (const [url, host] of touched) {
      if (sources.length >= 4) break;
      if (rankHost(host) === 0 && !matches(host, BLOCKED)) sources.push({ url, domain: host });
    }
  }

  const value = { answer, sources: sources.slice(0, 8), tools: [...new Set(used)] };
  if (cache.size < CACHE_MAX) cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
  return json(value);
};
