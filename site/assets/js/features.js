/* Product explainer and the daily brief. Loaded on every page; each part only
   runs where its markup exists. */
(function () {
  "use strict";

  function esc(text) {
    return String(text == null ? "" : text).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- product explainer ---------- */

  var explainBtn = document.getElementById("explain-btn");
  var explainOut = document.getElementById("explain-out");
  var holder = document.querySelector(".explain");

  if (explainBtn && explainOut && holder) {
    explainBtn.addEventListener("click", async function () {
      var slug = holder.getAttribute("data-slug");
      explainBtn.disabled = true;
      explainBtn.textContent = "Reading the page…";
      explainOut.hidden = false;
      explainOut.innerHTML = "<p class='muted'>Writing a plain-English explanation — about 5 seconds.</p>";
      try {
        var res = await fetch("/.netlify/functions/explain", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ slug: slug })
        });
        var data = await res.json();
        if (!res.ok) {
          explainOut.innerHTML = "<p class='atlas-error'>" + esc(data.message || "Explainer unavailable.") + "</p>";
          return;
        }
        explainOut.innerHTML = String(data.explain || "")
          .split(/\n{2,}/).filter(Boolean)
          .map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
          "<p class='explain-note'>Written from this page only. It is not advice — check the terms with the provider.</p>";
      } catch (error) {
        explainOut.innerHTML = "<p class='atlas-error'>Could not reach the explainer.</p>";
      } finally {
        explainBtn.disabled = false;
        explainBtn.textContent = "Explain this in plain English";
      }
    });
  }

  /* ---------- daily brief ---------- */

  var briefBox = document.getElementById("brief-box");
  var briefLines = document.getElementById("brief-lines");

  if (briefBox && briefLines) {
    fetch("/.netlify/functions/brief")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !(data.lines || []).length) return;
        briefLines.innerHTML = data.lines.map(function (line) {
          return "<li>" + esc(line) + "</li>";
        }).join("");
        briefBox.hidden = false;
      })
      .catch(function () { /* the page works without it */ });
  }
})();
