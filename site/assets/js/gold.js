/* Gold page: candle readout (works on touch) and the retail-quote comparison.
   Written as a real file rather than an inline string so quotes cannot break it. */

(function () {
  "use strict";

  /* ---------- candle readout ---------- */

  var svg = document.querySelector(".gold-chart svg");
  var out = document.getElementById("gold-readout");

  function money(v) {
    var s = String(Math.round(v)), last = s.slice(-3), rest = s.slice(0, -3);
    if (rest) rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    return "\u20b9" + (rest ? rest + "," + last : last);
  }

  if (svg && out) {
    var bars = Array.prototype.slice.call(svg.querySelectorAll("g[data-x]"));

    function show(bar) {
      var d = bar.dataset;
      out.innerHTML =
        "<strong>" + d.label + "</strong> \u00b7 open " + money(d.o) +
        " \u00b7 high " + money(d.h) + " \u00b7 low " + money(d.l) +
        " \u00b7 close " + money(d.c) +
        ' <span class="muted">($' + d.usd + "/oz at " + d.fx + ")</span>";
      bars.forEach(function (b) { b.classList.toggle("is-active", b === bar); });
    }

    function nearest(clientX) {
      var rect = svg.getBoundingClientRect();
      var width = svg.viewBox.baseVal.width || 900;
      var x = ((clientX - rect.left) / rect.width) * width;
      var best = bars[0], bestGap = Infinity;
      bars.forEach(function (b) {
        var gap = Math.abs(parseFloat(b.dataset.x) - x);
        if (gap < bestGap) { bestGap = gap; best = b; }
      });
      return best;
    }

    if (bars.length) {
      svg.addEventListener("pointermove", function (e) { show(nearest(e.clientX)); });
      svg.addEventListener("pointerdown", function (e) { show(nearest(e.clientX)); });
      svg.addEventListener("touchstart", function (e) {
        if (e.touches && e.touches[0]) show(nearest(e.touches[0].clientX));
      }, { passive: true });
      svg.addEventListener("touchmove", function (e) {
        if (e.touches && e.touches[0]) show(nearest(e.touches[0].clientX));
      }, { passive: true });
      /* start on the latest month so the line is never empty on a phone */
      show(bars[bars.length - 1]);
    }
  }

  /* ---------- retail quote comparison ---------- */

  var input = document.getElementById("gc-retail");
  var result = document.getElementById("gc-out");
  var box = document.querySelector(".gold-compare");
  var spot = parseFloat((box && box.getAttribute("data-spot")) || "0");

  function compare() {
    if (!input || !result) return;
    var retail = parseFloat(input.value) || 0;
    if (retail <= 0 || spot <= 0) {
      result.innerHTML = "<p class='muted'>Enter a quote to compare.</p>";
      return;
    }
    var gap = (retail / spot - 1) * 100;
    var withDuty = spot * 1.15 * 1.03;
    var extra = retail - withDuty;
    result.innerHTML =
      "<p><strong>" + gap.toFixed(1) + "% above spot.</strong> Today's spot value is " +
      money(spot) + " per 10 g.</p>" +
      "<p class='muted'>Import duty at 15% plus 3% GST would put a fair retail quote near " +
      money(withDuty) + ". Your quote is " + money(Math.abs(extra)) +
      (extra >= 0
        ? " higher than that \u2014 the rest is likely making charges and margin."
        : " lower than that, which is unusual for 24k.") + "</p>";
  }

  if (input && result) {
    input.addEventListener("input", compare);
    compare();
  }
})();
