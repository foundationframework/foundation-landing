# @ottili/foundation-landing

The website design language of the Ottili Foundation Framework as a package: design tokens, two brand profiles (Ottili ONE and alran), 33 content blocks, the page chrome, 35 page templates, product frames, forms, commerce, SEO and the content rules. Framework-free, zero runtime dependencies, runs unchanged in Node and Cloudflare Workers.

It does not know a site. A site passes **data** (registry, pricing, models, claims, trust and legal records) and **page specs** (a list of blocks per page) and gets back static HTML, a Markdown twin, structured data and the files around them.

```
npm i @ottili/foundation-landing
```

Status: `2.0.0-alpha.1`. Licensed under the Ottili Proprietary License (see `LICENSE.md`); the bundled fonts are OFL 1.1.

## What is in the box

| Export | What it gives you |
| --- | --- |
| `.` | `renderPage`, `createContext`, `validatePageSpec`, `TEMPLATES`, `getBrand`, `createTranslator` |
| `./tokens`, `./tokens.json` | Neutral, accent, intent, void and type tokens, `contrastGate()` (151 pairs), CSS builders |
| `./brand-profiles` | `ottili` (Solid Enterprise) and `alran` (Deep Dark) profiles and `validateBrandProfile` |
| `./blocks` | The block registry: heroes, story, proof, commerce, action and docs blocks plus `stack` |
| `./chrome` | Skip links, Family Bar, header (solid bar or floating pill), mega menu, mobile sheet, search dialog, breadcrumbs, footer |
| `./templates` | The 35-template catalog, spec validation, page assembly, head and structured data |
| `./product-frame` | Ten synthetic, inert product scenes with annotation list and text version |
| `./patterns` | Ledger guides (Ottili), void haze and dust (alran), tier glyphs, the alran mark, social image SVG |
| `./forms` | Form catalog, validation, HMAC form tokens, rate-limit hook, `handleFormRequest` for Workers |
| `./commerce` | Derived actions and status chips, plan selection, price display, hand-off URLs, `lintPlan` |
| `./seo` | JSON-LD builders, sitemaps, robots, TDM files, `security.txt`, feeds, `llms.txt`, Markdown twin, search index |
| `./i18n` | ICU subset, `Intl` formatting, 339 chrome strings in German and English (formal and informal address) |
| `./content` | Markdown subset renderer and the content lint (banned phrases, sentence length, readability, brand rules) |
| `./data` | Projection envelopes (Ed25519), claim lifecycle, trust and status helpers |
| `./testing` | `checkHtml` and `internalLinks` for the static gates of a site |
| `./styles.css`, `./brands/*.css`, `./fonts.css` | One layered stylesheet (about 16 KB gzip), per-brand tokens, self-hosted subset fonts |
| `./client/*.js` | Five small islands: chrome (2.8 KB gzip), search (1.4 KB), forms (1.3 KB), frames (0.4 KB), reveal (0.7 KB) |

## A page in a few lines

```js
import { getBrand, renderPage } from '@ottili/foundation-landing';

const html = renderPage(env, {
  page_id: 'hq', template: 'T03', path: { de: '/de/hq', en: '/en/hq' },
  title: { de: 'Ottili HQ: CRM und ERP mit KI-Agenten', en: 'Ottili HQ: CRM and ERP with AI agents' },
  description: { /* 120 to 155 characters per locale */ },
  blocks: [
    { type: 'heroProduct', tone: 'canvas', props: { product: 'hq', title: { de: '…', en: '…' }, lede: { de: '…', en: '…' }, actions: { derive: 'hq' } } },
    { type: 'chain', props: { chain: 'hq.lead-to-cash' } },
    // … the template names the blocks it needs and their order
  ],
  updated: '2026-10-08'
}, 'en');
```

`env` carries the brand, the data projections, the chrome configuration per locale and the asset paths; `@ottili/site-kit` builds it for the two sites in this repository.

## Rules the package enforces

- **Blocks take typed, serializable props.** They never fetch data, accept no raw HTML and escape everything (`SafeHtml`).
- **Templates are contracts.** `validatePageSpec` checks required blocks and their order, one h1, the rhythm of tones (two neighbours never share a tone unless one is sunken), no inverse section on reading templates, at most three product frames per page.
- **Commerce comes from projections only.** A price, a limit or a status chip is never typed; actions (“Start free”, “Join the pilot”, “Notify me”) are derived from the billing status.
- **Honest trust.** Nothing renders as attested or certified unless a trust record says so; claims carry status, evidence and expiry; draft legal documents render only on preview builds.
- **Buyer language.** The content lint rejects hype and machinery words, over-long sentences, a capital letter in `alran` and legacy names.
- **No third parties, no cookies.** One stylesheet, hashed first-party scripts, one inline bootstrap (CSP by hash, 394 bytes), no inline styles or handlers.
- **Accessibility by construction.** WCAG 2.2 AA contrast for all 151 token pairs, native `details`, `dialog` and form controls, a skip link first, reduced motion and high contrast honoured.

## Scripts

```
npm run build       # tsc, CSS concatenation with token expansion, esbuild for the islands, tokens.json, build-report.json
npm test            # 56 tests: tokens and contrast, i18n parity, brand profiles, rendering, forms, data, commerce, templates
npm run typecheck
```

## Decisions that shape the code

The normative source is the repository's `Ottili Foundation Framework Website Design Language.md` (D-001 to D-028, LND-* requirements, gates G01 to G22). Where an open decision exists the package ships a stand-in and says so: Inter 600 for the alran display face (OD-01), a monogram placeholder for the Ottili logo (OD-22), a rough trace of the supplied alran master (OD-02).
