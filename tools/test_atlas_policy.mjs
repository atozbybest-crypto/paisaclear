import { curate, rankHost } from "file:///C:/Users/Gowtham_Sravya/Documents/deepseek-harness/default-workspace/paisaclear/netlify/functions/atlas.mjs";

const input = [
  { title: "RBI rate blog", url: "https://taxguru.in/rbi-repo.html" },
  { title: "LinkedIn post", url: "https://www.linkedin.com/posts/x" },
  { title: "RBI official", url: "https://www.rbi.org.in/" },
  { title: "Squawkdeck", url: "https://squawkdeck.com/x" },
  { title: "Fed", url: "https://www.federalreserve.gov/monetarypolicy.htm" },
  { title: "News", url: "https://economictimes.indiatimes.com/x" },
];
console.log("order:", curate(input).map((r) => new URL(r.url).hostname));
console.log("blocked dropped:", curate(input).length, "of", input.length);
console.log("ranks:", ["rbi.org.in", "linkedin.com", "economictimes.indiatimes.com", "fred.stlouisfed.org"].map((h) => `${h}=${rankHost(h)}`));
