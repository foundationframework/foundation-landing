# Changelog

All notable changes to `@ottili/foundation-landing`. The package follows semantic versioning once it leaves alpha.

## Unreleased

Visual and motion pass.

- New style layer `45-premium.css` (cascade layer `brand`): hero light and aurora, gradient headlines, card depth and cursor spotlight, gradient edge on the recommended plan, button sheen, numbered capability cards, accent band with texture, glass floating cards. Uses tokens only; the second accent is the new token `--ol-accent-2`.
- Scroll motion in CSS: `animation-timeline: view()` for reveals with a staggered start, a perspective rise of the hero product, parallax for the floating cards, lines that draw as they enter, a reading progress bar and cross-document view transitions. Everything uses opacity, transform and the individual `translate` and `scale` properties, so hover transforms keep working.
- `reveal` island: paints the card spotlight and, in browsers without view timelines, gives the same reveal through classes. It is on for both brands now (it was alran only) and stays under 1 KiB gzip.
- New optional hero prop `floaters` (up to three decorative status cards over the product frame, synthetic, hidden from assistive technology and from the lint text and Markdown twins).
- `.hero` clips instead of hiding overflow, so view timelines of its children follow the page scroll.
- Verify gates: revealed content must be fully visible after scrolling to it, and everything must be visible without animation under reduced motion; axe runs on the settled page.

## 2.0.0-alpha.1 — 2026-10-08

First release.

- Tokens: neutrals, accents (Ink Violet, Emerald, Glacier), intents, void field, type scale and motion tokens; contrast gate over 151 pairs, all passing.
- Brand profiles `ottili` (Solid Enterprise) and `alran` (Deep Dark) with schema validation.
- 33 blocks plus `stack`, the chrome (solid bar and floating pill), 35 page templates with validation of order, rhythm and reading rules.
- Product frames: ten synthetic scenes (HQ cockpit and order, LD3 review and queue, alran conversation, mission, work package, code review, usage, approval).
- Forms with HMAC tokens, honeypot, rate-limit hook and a Workers-ready request handler.
- Commerce helpers, SEO builders (JSON-LD, sitemaps, `llms.txt`, TDM, `security.txt`, Markdown twins), search index.
- German (formal and informal) and English chrome catalogs with parity validation.
- Five client islands, each within its byte budget; one layered stylesheet of about 16 KB gzip.
