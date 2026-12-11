// "Today in three lines" — reads the headlines we already publish and says what
// moved. One model call per six hours, so the cost is a few rupees a month.

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const MODEL = process.env.ATLAS_MODEL || "deepseek-chat";
const SITE = "https://paisaclear.co.in";
const TTL = 6 * 3600 * 1000;

let cache = null;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "no-store": true } });

export default async () => {
  if (cache && cache.expires > Date.now()) return json({ ...cache.value, cached: true });
  if (!process.env.DEEPSEEK_API_KEY) return json({ error: "not_configured" }, 503);

  let news;
  try {
    const res = await fetch(`${SITE}/assets/data/news.json?x=${Date.now()}`);
    if (!res.ok) return json({ error: "no_news" }, 503);
    news = await res.json();
  } catch {
    return json({ error: "no_news" }, 503);
  }

  const items = (news.items || []).slice(0, 40);
  if (!items.length) return json({ error: "no_news" }, 503);

  const list = items.map((i, n) => `${n + 1}. [${i.source || "?"}] ${i.title}`).join("\n");
  const prompt = `Headlines published on this site today:

${list}

Write three one-sentence lines summarising what actually moved in Indian personal finance today.
Each line must name the publisher in square brackets, exactly as given above, at the end.
Only use facts these headlines state. If a line cannot be supported by a headline, omit it.
No advice. No predictions. British English. Return only the three lines, each starting with "• ".`;

  try {
    const res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: "You summarise news headlines without adding facts." },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 300,
      }),
    });
    if (!res.ok) return json({ error: "upstream" }, 502);
    const payload = await res.json();
    const text = payload.choices?.[0]?.message?.content || "";
    const lines = text.split("\n").map((l) => l.replace(/^[•\-*]\s*/, "").trim()).filter(Boolean).slice(0, 3);
    const value = { lines, generatedAt: new Date().toISOString().slice(0, 10) };
    cache = { value, expires: Date.now() + TTL };
    return json(value);
  } catch {
    return json({ error: "upstream" }, 502);
  }
};
