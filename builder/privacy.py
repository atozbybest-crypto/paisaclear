"""Privacy page — written around what the site actually does, not boilerplate."""

from __future__ import annotations


def privacy(ctx: dict) -> str:
    return """
<section class="page-head">
  <div class="shell">
    <nav class="crumbs" aria-label="Breadcrumb"><ol>
      <li><a href="index.html">Home</a></li><li aria-current="page">Privacy</li>
    </ol></nav>
    <h1>Privacy</h1>
    <p class="page-lede">
      This site has no accounts and takes no payments. It is supported by Google AdSense, measured with Google
      Analytics and the Google tag, and its Paisa Atlas research tool sends the question you type to a language
      model so it can be answered. This page says exactly what is collected and why.
    </p>
    <p class="page-meta">Last updated 29 December 2026</p>
  </div>
</section>

<section class="section">
  <div class="shell shell-narrow">
    <div class="privacy-body">

      <h2>The short version</h2>
      <ul class="check-list">
        <li><span>No account, no sign-in, no newsletter signup.</span></li>
        <li><span>We set no cookies ourselves. Google's analytics and advertising tags — Google Analytics 4,
        the Google Ads tag and Google AdSense — may set their own cookies and read identifiers. See below.</span></li>
        <li><span>The calculators run in your browser. The answers you pick in <strong>Paisa Atlas</strong>
        (age, goal, monthly amount) are sent to our server and to the model provider that writes the summary.
        <strong>AskPaisa</strong> answers from a fixed index in your browser — what you type there does not
        leave the page.</span></li>
        <li><span>If you send feedback, we get your message and — only if you type it — your email.</span></li>
      </ul>

      <h2>What is collected, and why</h2>

      <h3>Feedback you send us</h3>
      <p>
        The feedback form asks for your name, your email, what the message is about, which page it concerns and
        the message itself. Name, email and the page field are optional. The message is required.
      </p>
      <p>
        That submission is stored by our hosting provider, Netlify, and sent to the site owner by email. We use
        it for one purpose: to check the report and, where you asked for a reply, to answer you. We do not use
        it for marketing and we do not sell it. Submissions are kept until the report is resolved, and for up to
        twelve months afterwards.
      </p>

      <h3>Visit statistics</h3>
      <p>
        We use <strong>Netlify Analytics</strong>, which is built from the hosting provider's own server logs
        rather than from a script in the page. It records the pages requested, the time, an approximate
        location derived from the network address, the referring site and the browser type. It sets no
        cookies and does not track you across other websites.
      </p>
      <p>
        We also use <strong>Google Analytics 4</strong> (measurement ID G-4MM1NBFKCT) to see which pages are
        read, how long people stay and which country they arrive from. It sets cookies unless you block them.
        If you would rather not be counted, your browser's tracking protection or an extension such as
        uBlock Origin will stop the tag, and the site works normally without it.
      </p>

      <h3>Advertising: Google AdSense and the Google tag</h3>
      <p>
        This site shows ads served by <strong>Google AdSense</strong> (publisher ID
        <code>ca-pub-5410211984862594</code>). We also use the <strong>Google tag</strong>
        (<code>gtag.js</code>, ID AW-18529393816) to measure whether our own search and social advertising
        works.
      </p>
      <p>
        When a page loads, these tags send Google your IP address, the page you are on, the referring site and
        identifiers stored in cookies. Google may link that to your Google account if you are signed in. We
        see aggregate results — visits, clicks, impressions, cost — not your identity. Google's handling of
        that data is governed by
        <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google's
        privacy policy</a>.
      </p>

      <h3>Paisa Atlas — the planner and the explainer</h3>
      <p>
        <strong>Paisa Atlas</strong> (<a href="atlas.html">paisaclear.co.in/atlas</a>) is a product screener.
        The answers you choose — age, goal, monthly amount and the other optional fields — are sent to our
        hosting provider's function, which scores the products in code. The same function sends a short
        profile summary to DeepSeek, a language-model provider, to write the explanatory paragraph, and (when
        outside results are shown) a search query to Tavily. Neither company is given your name or email,
        because we do not have them. We do not use the answers to identify you.
      </p>
      <p>
        Our server keeps the plan request and reply in memory for up to 24 hours so it is not re-processed,
        and counts requests per IP address in memory to stop abuse. Neither is written to a database, and both
        disappear when the function restarts. Please do not type personal information — names, account
        numbers, PAN or Aadhaar — into the optional fields.
      </p>
      <p>
        <strong>Explain this in plain English</strong> on a product page sends only the product's page
        address (its slug) to the same function, which reads the page and asks the model for a summary. The
        result is cached for 30 days. <strong>Today in three lines</strong> on the news page is generated from
        the published headlines, not from anything you type.
      </p>
      <p>
        <strong>AskPaisa</strong>, the chat bubble at the bottom of the page, is different: it searches a
        static index that ships with the site, in your browser only. Nothing you type there is sent anywhere.
      </p>

      <h3>The planners and calculators</h3>
      <p>
        The salary, savings, loan, emergency-fund and retirement calculators do their arithmetic in your
        browser. Nothing you type is sent to us, and nothing is stored once you close the page.
      </p>
      <p>
        The spending planner is the one exception, and it is deliberate: what you log is saved in your
        browser's local storage <em>on your device</em> so the list survives a reload. It is never transmitted.
        Clearing your browser data deletes it, and we cannot recover it because we never had it.
      </p>
      <p>
        The Paisa Atlas planner (age, goal, monthly amount and the rest) is the part that sends your
        answers to our function to build a shortlist; they are not stored by us.
      </p>

      <h3>Search and hosting</h3>
      <p>
        The site is served by Netlify, which necessarily processes the request when you load a page. Search
        Console is used to see which queries bring people here from Google — that data is aggregate search
        performance, not a record of individual visitors.
      </p>

      <h2>Cookies and advertising</h2>
      <p>
        We set no cookies of our own. Cookies on this site come from Google, in three roles: measuring visits
        (Google Analytics 4), measuring our advertising (the Google tag), and <strong>serving ads through
        Google AdSense</strong>.
      </p>
      <p>
        <strong>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits
        to this website or other websites.</strong> Google's use of advertising cookies enables it and its
        partners to serve ads to you based on your visit to this site and/or other sites on the internet.
      </p>
      <p>
        You can opt out of personalised advertising in
        <a href="https://myadcenter.google.com" target="_blank" rel="noopener noreferrer">Google My Ad Center</a>
        or <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads
        Settings</a>. You can also opt out of a third-party vendor's use of cookies for personalised
        advertising at
        <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>
        or, in Europe,
        <a href="https://www.youronlinechoices.eu/" target="_blank" rel="noopener noreferrer">youronlinechoices.eu</a>.
        Blocking cookies does not stop the site working; the calculators and the pages are unaffected.
      </p>
      <p>
        If you are in the European Economic Area, the United Kingdom or Switzerland, Google requires your
        consent before personalised advertising cookies are set. Visitors elsewhere, including in India, see
        ads served under Google's standard settings. We never receive your name, contact details or browsing
        history from Google — only aggregate numbers such as how many times an ad was shown.
      </p>

      <h2>Your choices</h2>
      <ul class="check-list">
        <li><span><strong>Ask what we hold.</strong> Send a feedback message and we will tell you what was received from you.</span></li>
        <li><span><strong>Ask us to delete it.</strong> We will remove any feedback submission and anything derived from it.</span></li>
        <li><span><strong>Correct it.</strong> Tell us which field is wrong and we will fix or delete the record.</span></li>
        <li><span><strong>Withdraw.</strong> Any reply you asked for stops when you ask us to stop.</span></li>
        <li><span><strong>Block the tags.</strong> Your browser or an extension can block Google's scripts; the pages still work.</span></li>
      </ul>
      <p>
        Use the <a href="feedback.html">feedback form</a> for any of these, and mention that your message is a
        privacy request so it is handled separately from corrections.
      </p>

      <h2>What this site does not do</h2>
      <ul class="check-list">
        <li><span>No selling or renting of personal data.</span></li>
        <li><span>No advertising profiles built by us. Google may personalise ads for you; that happens inside Google's systems, not ours.</span></li>
        <li><span>No third-party trackers other than Google's analytics and advertising tags described above.</span></li>
        <li><span>No payments, so no card or bank details are ever collected.</span></li>
        <li><span>No accounts, so there are no passwords for us to hold.</span></li>
      </ul>

      <h2>Children</h2>
      <p>
        The site explains financial products for adults considering them. It is not directed at children, and we
        do not knowingly collect information from anyone under 18.
      </p>

      <h2>Changes to this page</h2>
      <p>
        If what the site collects changes — for example, if a newsletter is ever added — this page is updated
        before the change goes live, and the date at the top changes with it.
      </p>

      <p class="privacy-foot">
        Questions about any of this can go through the <a href="feedback.html">feedback form</a>, or by email
        to <a href="mailto:atozbybest@gmail.com">atozbybest@gmail.com</a>.
      </p>
    </div>
  </div>
</section>
"""
