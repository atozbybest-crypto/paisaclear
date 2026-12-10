"""Paisa Atlas — the research assistant page."""

from __future__ import annotations

from .site import esc, icon


def page() -> str:
    return """
<section class="page-head">
  <div class="shell">
    <nav class="crumbs" aria-label="Breadcrumb"><ol>
      <li><a href="index.html">Home</a></li><li aria-current="page">Paisa Atlas</li>
    </ol></nav>

    <div class="atlas-head">
      <h1>Paisa Atlas</h1>
      <label class="pro-toggle" title="Pro features are not active yet">
        <input type="checkbox" id="pro-toggle" role="switch" aria-labelledby="pro-label">
        <span class="pro-track" aria-hidden="true"><span class="pro-knob"></span></span>
        <span class="pro-label" id="pro-label">PRO <span class="pro-badge pro-badge-sm">blinking</span></span>
      </label>
    </div>
    <p class="pro-note" id="pro-note" hidden>
      PRO is not active yet — everything on this page is free, with a fair-use limit of 20 questions an hour.
    </p>
    <p class="page-lede">
      Ask a money question about any country. Paisa Atlas reads the source, does the arithmetic, and answers with
      the date and the link behind every figure — so you can check it yourself.
    </p>

    <div class="atlas-bar">
      <form class="atlas-form" id="atlas-form" autocomplete="off">
        <label class="visually-hidden" for="atlas-q">Your question</label>
        <input id="atlas-q" name="q" type="text" maxlength="400" required
               placeholder="e.g. How does the UK ISA compare with NPS for a UK resident?">
        <button type="submit" class="btn-primary" id="atlas-ask">Research it</button>
      </form>
      <p class="atlas-hint">
        Try: “India vs US 10-year government bond yields today” · “NRI in UAE — where does NPS stand” ·
        “Inflation in Japan over the last five years”
      </p>
    </div>
  </div>
</section>

<section class="section">
  <div class="shell">
    <div id="atlas-status" class="atlas-status" role="status" aria-live="polite"></div>
    <article id="atlas-answer" class="atlas-answer" hidden></article>
  </div>
</section>

<section class="section section-tint">
  <div class="shell shell-narrow">
    <h2 class="subhead">What it actually does</h2>
    <p class="guide-p">
      Four tools, chosen by the question: <strong>this site's catalogue</strong>, <strong>official statistics</strong>
      (World Bank, central bank series, exchange rates), <strong>a live web search</strong>, and a page reader that
      fetches the official document itself.
    </p>
    <p class="guide-p">
      The rule that decides whether an answer is worth reading: <strong>the model may not state a number it did
      not receive from a tool.</strong> If a rate came from the RBI, the answer carries the RBI link and the date.
      If it could not be verified, the answer says so instead of guessing.
    </p>

    <h2 class="guide-h2">What it will not do</h2>
    <ul class="check-list">
      <li>""" + icon("alert", "icon icon-sm") + """<span>It will not tell you what to buy. Ask “should I buy X” and it gives you the comparison, then says plainly that it does not give advice.</span></li>
      <li>""" + icon("alert", "icon icon-sm") + """<span>It will not rank products or funds, and it takes no commission from anyone.</span></li>
      <li>""" + icon("alert", "icon icon-sm") + """<span>It will not build a personal plan. Personalised investment advice is a regulated activity in India, and this is not that.</span></li>
    </ul>

    <h2 class="guide-h2">About PRO</h2>
    <p class="guide-p">
      Everything on this page is free and unlimited within a fair-use limit of 20 questions an hour. <strong>PRO</strong>
      is a planned tier — saved questions, side-by-side country comparisons and an exportable report. Nothing is
      charged today, and nothing is hidden behind it.
    </p>
  </div>
</section>
"""


def home_tile() -> str:
    """The homepage card that opens Paisa Atlas."""
    return """
    <a class="crosslink crosslink-atlas" href="atlas.html">
      <span class="crosslink-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18z"/>
        </svg>
      </span>
      <span class="crosslink-body">
        <span class="crosslink-title">Paisa Atlas <span class="pro-badge pro-badge-sm" aria-label="Pro coming soon">PRO</span></span>
        <span class="crosslink-line">Ask a money question about any country — answered from the source, dated and linked.</span>
      </span>
      <span class="crosslink-cta">Ask anything →</span>
    </a>
"""
