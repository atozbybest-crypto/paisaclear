/* Paisa Atlas — client for the research function. */
(function () {
  "use strict";

  var form = document.getElementById("atlas-form");
  var input = document.getElementById("atlas-q");
  var button = document.getElementById("atlas-ask");
  var status = document.getElementById("atlas-status");
  var answer = document.getElementById("atlas-answer");
  if (!form || !input || !status || !answer) return;

  var busy = false;

  function esc(text) {
    return String(text).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* Bold the figures so a reader can scan for numbers and jump to the source. */
  function format(text) {
    var safe = esc(text);
    safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/(https?:\/\/[^\s)]+)/g, function (url) {
      return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + "</a>";
    });
    return safe
      .split(/\n{2,}/)
      .map(function (para) { return "<p>" + para.replace(/\n/g, "<br>") + "</p>"; })
      .join("");
  }

  async function ask(question) {
    if (busy) return;
    busy = true;
    button.disabled = true;
    button.textContent = "Researching…";
    answer.hidden = true;
    status.innerHTML = '<span class="atlas-dot"></span> Reading sources. This takes 5–15 seconds.';

    try {
      var response = await fetch("/.netlify/functions/atlas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: question })
      });
      var data = await response.json();

      if (!response.ok) {
        status.innerHTML =
          '<p class="atlas-error">' + esc(data.message || "Something went wrong.") + "</p>" +
          (data.error === "not_configured"
            ? "<p class='muted'>The site owner needs to add the API key before this works.</p>"
            : "");
        return;
      }

      status.innerHTML = data.cached ? "<p class='muted'>Cached answer from the last 24 hours.</p>" : "";
      var sources = (data.sources || [])
        .map(function (s) {
          return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' +
                 esc(s.domain) + "</a></li>";
        })
        .join("");
      answer.innerHTML =
        format(data.answer) +
        (sources ? '<div class="atlas-sources"><h3>Sources</h3><ul>' + sources + "</ul></div>" : "") +
        '<p class="atlas-tools muted">Checked with: ' + esc((data.tools || []).join(", ") || "no tools") + "</p>";
      answer.hidden = false;

      /* keep the question in the URL so an answer can be shared */
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("q", question);
        window.history.replaceState({}, "", url);
      } catch (e) { /* ignore */ }
    } catch (error) {
      status.innerHTML = '<p class="atlas-error">Could not reach the research service. Check your connection and try again.</p>';
    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = "Research it";
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var question = input.value.trim();
    if (question.length < 8) {
      status.innerHTML = '<p class="atlas-error">Ask a full question — at least a few words.</p>';
      return;
    }
    ask(question);
  });

  /* the PRO switch is honest: it explains, it does not unlock anything */
  var toggle = document.getElementById("pro-toggle");
  var note = document.getElementById("pro-note");
  if (toggle && note) {
    toggle.addEventListener("change", function () {
      note.hidden = !toggle.checked;
      if (toggle.checked) {
        note.textContent =
          "PRO is not active yet — everything on this page is free, with a fair-use limit of 20 questions an hour.";
      }
    });
  }

  /* a shared /atlas?q=... link runs immediately */
  var preset = new URLSearchParams(window.location.search).get("q");
  if (preset && preset.trim().length >= 8) {
    input.value = preset.trim();
    ask(preset.trim());
  }
})();
