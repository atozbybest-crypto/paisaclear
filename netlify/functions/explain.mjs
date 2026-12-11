// "Explain this in plain English" for any product page.
//
// Reads the page we already published, then says what it is, what it pays, what
// the catch is and what to check. Cached per product for 30 days, so the first
// visitor pays the 15 paise and everyone after them is free.

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const MODEL = process.env.ATLAS_MODEL || "deepseek-chat";
const SITE = "https://paisaclear.co.in";
const TTL = 30 * 24 * 3600 * 1000;

const cache = new Map();

const strip = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "no-store": true } });

export default async (request) => {
  if (request.method !== "POST") return json({ error: "POST only" }, 405);
  if (!process.env.DEEPSEEK_API_KEY) return json({ error: "not_configured", message: "Explainer needs an API key." }, 503);

  let slug = "";
  try {
    slug = String((await request.json()).slug || "").replace(/[^a-z0-9-]/gi, "");
  } catch { return json({ error: "bad_request" }, 400); }
  if (!slug) return json({ error: "bad_request" }, 400);

  const hit = cache.get(slug);
  if (hit && hit.expires > Date.now()) return json({ ...hit.value, cached: true });

  let page;
  try {
    const res = await fetch(`${SITE}/products/${slug}.html`);
    if (!res.ok) return json({ error: "not_found" }, 404);
    page = strip(await res.text()).slice(0, 7000);
  } catch {
    return json({ error: "upstream", message: "Could not read the product page." }, 502);
  }

  const prompt = `Here is the text of one product page from PaisaClear:

${page}

Write exactly four short paragraphs for a person who has never heard of this product:
1. What it actually is, in one or two sentences, no jargon.
2. What it pays or returns, and what that depends on — quote the figures as the page gives them, with their dates.
3. The catch: the main risk, lock-in, or cost the reader needs to know.
4. What to check before acting, as a short list of things to look up.

Rules: British English. No recommendation, no "you should", no ranking. Do not invent a figure — if the page does not state something, say the page does not state it. Under 160 words total.`;

  try {
    const res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: "You explain financial products plainly. You never advise and never invent numbers." },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 420,
      }),
    });
    if (!res.ok) return json({ error: "upstream", message: `Model error (${res.status})` }, 502);
    const payload = await res.json();
    const explain = payload.choices?.[0]?.message?.content || "";
    const value = { explain, slug };
    cache.set(slug, { value, expires: Date.now() + TTL });
    return json(value);
  } catch {
    return json({ error: "upstream", message: "The explainer is unreachable right now." }, 502);
  }
};
