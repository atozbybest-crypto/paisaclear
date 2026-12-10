/* Paisa Atlas — planner form, and the research box below it. */
(function () {
  "use strict";

  /* ---------------- planner ---------------- */

  var form = document.getElementById("plan-form");
  var section = document.getElementById("plan-results-section");
  var results = document.getElementById("plan-results");
  var summary = document.getElementById("plan-summary");
  var disclaimer = document.getElementById("plan-disclaimer");
  var runButton = document.getElementById("plan-run");
  var resetButton = document.getElementById("plan-reset");

  function esc(text) {
    return String(text == null ? "" : text).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function money(n) {
    if (!n) return "—";
    return "₹" + Number(n).toLocaleString("en-IN");
  }

  function readProfile() {
    var val = function (id) { var el = document.getElementById(id); return el ? el.value : ""; };
    return {
      age: Number(val("p-age")) || 0,
      gender: val("p-gender"),
      marital: val("p-marital"),
      dependents: Number(val("p-dependents")) || 0,
      country: val("p-country"),
      income: Number(val("p-income")) || 0,
      monthly: Number(val("p-monthly")) || 0,
      tax: Number(val("p-tax")) || 0,
      cover: val("p-cover"),
      liquidity: val("p-liquidity"),
      goal: val("p-goal"),
      horizon: Number(val("p-horizon")) || 0,
      risk: val("p-risk")
    };
  }

  function renderMatches(matches) {
    return matches.map(function (m) {
      var why = (m.why || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("");
      return '' +
        '<article class="plan-card">' +
          '<div class="plan-card-top">' +
            '<span class="plan-tag">' + esc(m.category) + '</span>' +
            '<span class="plan-risk plan-risk-' + esc(m.risk) + '">' + esc(m.risk) + ' risk</span>' +
          '</div>' +
          '<h3 class="plan-name">' + esc(m.name) + '</h3>' +
          '<p class="plan-provider">' + esc(m.provider) + ' · minimum ' + money(m.min) + '</p>' +
          (why ? '<ul class="plan-why">' + why + '</ul>' : "") +
          '<a class="plan-link" href="' + esc(m.url) + '">See the full record →</a>' +
        '</article>';
    }).join("");
  }

  function paragraphs(text) {
    return String(text || "").split(/\n{2,}/).filter(Boolean)
      .map(function (p) { return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>"; }).join("");
  }

  if (form && results) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      var profile = readProfile();
      if (!profile.age || !profile.monthly) {
        alert("Please give an age and a monthly amount.");
        return;
      }

      runButton.disabled = true;
      runButton.textContent = "Screening 409 products…";
      section.hidden = false;
      results.innerHTML = "";
      summary.innerHTML = '<p class="muted">Reading your answers…</p>';
      section.scrollIntoView({ behavior: "smooth", block: "start" });

      try {
        var response = await fetch("/.netlify/functions/plan", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ profile: profile })
        });
        var data = await response.json();
        if (!response.ok) {
          summary.innerHTML = '<p class="atlas-error">' + esc(data.message || "Could not build the shortlist.") + "</p>";
          return;
        }
        summary.innerHTML = data.summary
          ? paragraphs(data.summary)
          : '<p class="muted">Shortlist built from your answers. Add an AI key for the written summary.</p>';
        results.innerHTML = renderMatches(data.matches || []) ||
          '<p class="muted">Nothing on PaisaClear matches those answers yet.</p>';

        var outside = data.outside || [];
        var outsideBox = document.getElementById("plan-outside");
        var outsideNote = document.getElementById("plan-outside-note");
        if (outside.length) {
          outsideBox.innerHTML = outside.map(function (o) {
            return '<article class="plan-card plan-card-outside">' +
              '<div class="plan-card-top"><span class="plan-tag">' + esc(o.domain) + '</span></div>' +
              '<h3 class="plan-name"><a href="' + esc(o.url) + '" target="_blank" rel="noopener noreferrer">' +
                esc(o.title) + '</a></h3>' +
              (o.snippet ? '<p class="plan-provider">' + esc(o.snippet) + '</p>' : "") +
              '</article>';
          }).join("");
          outsideNote.textContent = "These come from outside PaisaClear — check the terms on each page before relying on them.";
        } else {
          outsideBox.innerHTML = "";
          outsideNote.textContent = data.outsideNote
            ? "Outside results unavailable: " + data.outsideNote
            : "No outside results for those answers.";
        }

        document.getElementById("plan-heading").textContent =
          "What fits — " + (data.matches || []).length + " on PaisaClear, " + outside.length + " elsewhere";
        disclaimer.textContent = data.disclaimer || "";
      } catch (error) {
        summary.innerHTML = '<p class="atlas-error">Could not reach the planner. Check your connection and try again.</p>';
      } finally {
        runButton.disabled = false;
        runButton.textContent = "Show what fits";
      }
    });

    if (resetButton) {
      resetButton.addEventListener("click", function () {
        form.reset();
        section.hidden = true;
      });
    }
  }

  /* ---------------- PRO switch ---------------- */

  var toggle = document.getElementById("pro-toggle");
  var note = document.getElementById("pro-note");
  if (toggle && note) {
    toggle.addEventListener("change", function () {
      note.hidden = !toggle.checked;
    });
  }

})();
