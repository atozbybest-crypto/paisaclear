"""Paisa Atlas — the planner.

A profile in, a shortlist out. The page carries the form; the matching happens in
a Netlify function so the scoring rules stay in one place and the catalogue is
never trusted to the browser.
"""

from __future__ import annotations

from .site import icon

GOALS = [
    ("safety", "Keep the money safe"),
    ("income", "Regular income"),
    ("growth", "Grow it over time"),
    ("tax", "Save tax"),
    ("retirement", "Retirement"),
    ("protection", "Protect my family"),
    ("emergency", "Emergency fund"),
]

COUNTRIES = ["India", "United States", "United Kingdom", "UAE", "Canada",
             "Australia", "Singapore", "Other"]


def _options(pairs, selected=None) -> str:
    out = []
    for value, label in pairs:
        mark = " selected" if value == selected else ""
        out.append(f'<option value="{value}"{mark}>{label}</option>')
    return "".join(out)


def page() -> str:
    goal_options = _options([("any", "Not sure yet")] + GOALS, "any")
    country_options = _options([(c, c) for c in COUNTRIES], "India")
    return f"""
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
        <span class="pro-label" id="pro-label">PRO</span>
      </label>
    </div>
    <p class="page-lede">
      Tell it who you are and what you are trying to do. It screens all
      <strong>409 products on this site</strong> against your answers and shows what fits, with the reason for
      each — then tells you what to check before you act.
    </p>
    <p class="atlas-fence">
      <strong>Educational screening only — not investment advice.</strong> Paisa Atlas matches the answers
      you choose to the published terms of products on this site. It does not know your full circumstances,
      does not recommend or rank a product for you, and earns no commission. Check the terms with the
      provider before acting.
    </p>
    <p class="pro-note" id="pro-note" hidden>
      PRO is not active yet — everything on this page is free.
    </p>
  </div>
</section>

<section class="section">
  <div class="shell">
    <form class="atlas-plan" id="plan-form">
      <fieldset class="plan-set">
        <legend>About you</legend>
        <div class="plan-grid">
          <label class="field"><span class="field-label">Age</span>
            <span class="field-input"><input id="p-age" name="age" type="number" min="16" max="100" value="30" placeholder="optional"></span></label>
          <label class="field"><span class="field-label">Gender</span>
            <span class="field-input"><select id="p-gender" name="gender">
              <option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
            </select></span></label>
          <label class="field"><span class="field-label">Marital status</span>
            <span class="field-input"><select id="p-marital" name="marital">
              <option value="single">Single</option><option value="married">Married</option>
            </select></span></label>
          <label class="field"><span class="field-label">Dependents</span>
            <span class="field-input"><select id="p-dependents" name="dependents">
              <option value="0">None</option><option value="1">1</option><option value="2" selected>2</option>
              <option value="3">3</option><option value="4">4+</option>
            </select></span></label>
          <label class="field"><span class="field-label">You live in</span>
            <span class="field-input"><select id="p-country" name="country">{country_options}</select></span></label>
          <label class="field"><span class="field-label">Annual income (₹)</span>
            <span class="field-input"><input id="p-income" name="income" type="number" min="0" step="10000" value="1200000"></span></label>
        </div>
      </fieldset>

      <fieldset class="plan-set">
        <legend>Your money</legend>
        <div class="plan-grid">
          <label class="field"><span class="field-label">You can set aside each month (₹)</span>
            <span class="field-input"><input id="p-monthly" name="monthly" type="number" min="0" step="500" value="15000" placeholder="optional"></span></label>
          <label class="field"><span class="field-label">Tax slab</span>
            <span class="field-input"><select id="p-tax" name="tax">
              <option value="0">No tax</option><option value="5">5%</option><option value="10">10%</option>
              <option value="15">15%</option><option value="20">20%</option><option value="30" selected>30%</option>
            </select></span></label>
          <label class="field"><span class="field-label">Health or life cover in place?</span>
            <span class="field-input"><select id="p-cover" name="cover">
              <option value="yes" selected>Yes</option><option value="no">No</option>
            </select></span></label>
          <label class="field"><span class="field-label">Might you need this money early?</span>
            <span class="field-input"><select id="p-liquidity" name="liquidity">
              <option value="no" selected>No, I can leave it</option><option value="yes">Yes, keep it reachable</option>
            </select></span></label>
        </div>
      </fieldset>

      <fieldset class="plan-set">
        <legend>What it is for</legend>
        <div class="plan-grid">
          <label class="field"><span class="field-label">Main goal</span>
            <span class="field-input"><select id="p-goal" name="goal">{goal_options}</select></span></label>
          <label class="field"><span class="field-label">How long can it stay invested?</span>
            <span class="field-input"><select id="p-horizon" name="horizon">
              <option value="1">Under 1 year</option><option value="3">1–3 years</option>
              <option value="5">3–5 years</option><option value="0" selected>Not sure</option><option value="10">5–10 years</option>
              <option value="15">10–15 years</option><option value="20">15–20 years</option>
              <option value="25">20+ years</option>
            </select></span></label>
          <label class="field"><span class="field-label">If it fell 20% in a year, you would…</span>
            <span class="field-input"><select id="p-risk" name="risk">
              <option value="low">Sell — I cannot take that</option>
              <option value="moderate">Hold and wait</option>
              <option value="any" selected>Not sure</option><option value="high">Buy more</option>
            </select></span></label>
        </div>
      </fieldset>

      <div class="plan-actions">
        <button type="submit" class="btn-primary" id="plan-run">Show what fits</button>
        <button type="button" class="btn-ghost" id="plan-reset">Reset</button>
        <span class="plan-count muted">All answers optional · screens 409 products</span>
      </div>
    </form>
  </div>
</section>

<section class="section" id="plan-results-section" hidden>
  <div class="shell">
    <div id="plan-summary" class="atlas-answer"></div>
    <h2 class="subhead" id="plan-heading">What fits your answers</h2>
    <h3 class="guide-h3" id="plan-own-heading">From PaisaClear</h3>
    <div id="plan-results" class="plan-results"></div>
    <h3 class="guide-h3" id="plan-outside-heading">From the wider web</h3>
    <div id="plan-outside" class="plan-results"></div>
    <p class="guide-src" id="plan-outside-note"></p>
    <p class="guide-src" id="plan-disclaimer"></p>
  </div>
</section>

<section class="section section-tint">
  <div class="shell shell-narrow">
    <h2 class="subhead">How the matching works</h2>
    <p class="guide-p">
      Ten rules, applied in code — not by a language model. Each product is scored on whether its
      <strong>category</strong> suits your goal, its <strong>risk band</strong>, whether its <strong>lock-in fits
      your horizon</strong>, whether its <strong>minimum</strong> is reachable on your monthly amount, its payout,
      its tax treatment, and rules you must pass like the age floor on the Senior Citizens' Scheme.
    </p>
    <p class="guide-p">
      The shortlist keeps variety: no more than three per category, two per provider, and one entry per product
      family — so you see choices, not five tenures of the same deposit.
    </p>

    <h2 class="guide-h2">What this is not</h2>
    <ul class="check-list">
      <li>{icon("alert", "icon icon-sm")}<span>It is not a recommendation. These products match the criteria you entered; whether they suit your life is a judgement it cannot make.</span></li>
      <li>{icon("alert", "icon icon-sm")}<span>It is not a registered investment adviser. PaisaClear earns nothing from any product listed here, and the order is the scoring, not a commission.</span></li>
      <li>{icon("alert", "icon icon-sm")}<span>It does not predict returns. Every rate on a product page carries the date it applied.</span></li>
    </ul>

    </section>

"""
