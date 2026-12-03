const fs = require("fs");
const root = "C:/Users/Gowtham_Sravya/Documents/deepseek-harness/default-workspace/paisaclear";
const code = fs.readFileSync(root + "/site/assets/js/gold.js", "utf8");

function bar(x, label, o, h, l, c, usd, fx) {
  return { dataset: { x, label, o, h, l, c, usd, fx }, cls: [], classList: { toggle(k, on) { this.owner.cls.push([k, on]); } } };
}
const bars = [];
const months = [["Aug 2026","127698","146838","125808","138392","4482","96.05"],
                ["Jan 2026","140000","142000","138000","139866","4745","91.68"]];
months.forEach((m, i) => {
  const b = bar(String(85 + i * 25), m[0], m[1], m[2], m[3], m[4], m[5], m[6]);
  b.classList.owner = b;
  bars.push(b);
});

const handlers = {};
const svg = {
  querySelectorAll: () => bars,
  getBoundingClientRect: () => ({ left: 0, width: 900 }),
  viewBox: { baseVal: { width: 900 } },
  addEventListener: (t, f) => { handlers[t] = f; }
};
const readout = { innerHTML: "Touch or hover a candle to see that month's prices." };
const compareBox = { getAttribute: (k) => (k === "data-spot" ? "112766" : null) };
const input = { value: "131350", listeners: {}, addEventListener(t, f) { this.listeners[t] = f; } };
const out = { innerHTML: "" };

global.document = {
  querySelector: (sel) => sel === ".gold-chart svg" ? svg : (sel === ".gold-compare" ? compareBox : null),
  getElementById: (id) => id === "gold-readout" ? readout : (id === "gc-retail" ? input : (id === "gc-out" ? out : null))
};

new Function(code)();

console.log("initial readout:", readout.innerHTML.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 90));
handlers.touchstart({ touches: [{ clientX: 20 }] });
console.log("after tap left :", readout.innerHTML.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 95));
handlers.touchstart({ touches: [{ clientX: 120 }] });
console.log("after tap right:", readout.innerHTML.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 95));
console.log("retail calc     :", out.innerHTML.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 130));
