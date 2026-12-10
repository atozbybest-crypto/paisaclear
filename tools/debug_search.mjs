const targets = [
  "https://searx.be/search?q=rbi+repo+rate&format=json",
  "https://search.bus-hit.me/search?q=rbi+repo+rate&format=json",
  "https://priv.au/search?q=rbi+repo+rate&format=json",
  "https://searxng.site/search?q=rbi+repo+rate&format=json",
  "https://api.search.brave.com/res/v1/web/search?q=test",
];
for (const url of targets) {
  try {
    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0", accept: "application/json" } });
    const text = await r.text();
    console.log(r.status, url.slice(0, 46), "|", text.slice(0, 70).replace(/\s+/g, " "));
  } catch (e) {
    console.log("ERR", url.slice(0, 46), e.message);
  }
}
