/**
 * Page renderer: assembles a page from blocks and bound data, never hand-built (LND-SC-01).
 * Pure function of (site environment, page spec, locale). The site writes the result to disk.
 */
import { esc, html, raw, type SafeHtml } from '../render/html.js';
import { richText } from '../render/html.js';
import { BLOCKS } from '../blocks/index.js';
import { sectionHead, sectionShell } from '../blocks/structure.js';
import { button } from '../blocks/shared.js';
import { announcementBar, breadcrumbs, familyBar, footer, header, localeSuggestion, mobileSheet, searchDialog, skipLinks, type ChromeConfig, type Crumb } from '../chrome/index.js';
import { dustSymbol } from '../patterns/index.js';
import { handoffUrl } from '../commerce/index.js';
import { createTranslator, resolveLocalized } from '../i18n/index.js';
import { typo } from '../i18n/format.js';
import { htmlToMarkdown, faqPageLd, itemListLd, organizationLd, softwareApplicationLd, websiteLd, webPageLd, markdownTwin } from '../seo/index.js';
import { revisionsMeta } from '../data/index.js';
import { renderHead, type AssetPaths } from './head.js';
import { TEMPLATES } from './catalog.js';
import { validatePageSpec } from './validate.js';
import type { BlockEntry, DataSources, Locale, PageSpec, RenderContext, SiteInfo } from '../types.js';
import type { BrandProfile } from '../brands/schema.js';

export interface SiteEnv {
  site: SiteInfo;
  brand: BrandProfile;
  data: DataSources;
  pages: Map<string, PageSpec>;
  /** per-locale chrome configuration */
  chrome: Record<Locale, ChromeConfig>;
  /** site message catalogs layered over the chrome defaults */
  messages: Record<Locale, Record<string, string>>;
  assets: AssetPaths;
  /** preview and staging builds render drafts and send noindex */
  preview: boolean;
  /** production builds only: pages indexable */
  indexable: boolean;
  buildYear: number;
  /** extra head tags per page (e.g. verification) */
  extraHead?: string;
}

export interface RenderedPage {
  page_id: string;
  locale: Locale;
  path: string;
  url: string;
  title: string;
  description: string;
  headings: string[];
  html: string;
  mainHtml: string;
  markdown: string;
  claims: string[];
  plans: string[];
  islands: string[];
  noindex: boolean;
  alternates: Record<Locale, string | null>;
  frames: number;
}

const L_KEYS = new Set(['de', 'en']);

function makeHref(env: SiteEnv, spec: PageSpec, locale: Locale) {
  return (ref: string, loc: Locale = locale): string => {
    if (ref.startsWith('page:')) {
      const id = ref.slice(5);
      const p = env.pages.get(id);
      if (!p) throw new Error(`${spec.page_id}: link to unknown page "${id}"`);
      const target = p.path[loc] ?? (p.localeOnly ? p.path[p.localeOnly] : undefined);
      if (!target) throw new Error(`${spec.page_id}: page "${id}" has no ${loc} path`);
      return target;
    }
    if (ref.startsWith('console:')) {
      const [, kind, plan, interval, audience] = ref.split(':');
      if (kind === 'checkout') return handoffUrl(env.site.consoleOrigin, 'checkout', { plan, interval: interval || 'month', locale: loc, audience, source: spec.page_id });
      if (kind === 'signin' || kind === 'signup') return handoffUrl(env.site.consoleOrigin, kind, { locale: loc, source: spec.page_id });
      throw new Error(`${spec.page_id}: unknown console hand-off ${ref}`);
    }
    return ref;
  };
}

export function createContext(env: SiteEnv, spec: PageSpec, locale: Locale): RenderContext {
  const t = createTranslator({ locale, address: env.brand.voice.address.de, overrides: env.messages[locale] });
  const l = <T = string>(v: any): T => resolveLocalized<T>(v, locale);
  const href = makeHref(env, spec, locale);
  const alternates = {
    de: spec.path.de ?? null,
    en: spec.path.en ?? null
  } as Record<Locale, string | null>;
  const ctx: RenderContext = {
    locale, brand: env.brand, site: env.site, t, data: env.data, href, l,
    tx: (v) => typo(String(l(v) ?? ''), locale),
    rich: (v) => richText(typo(String(l(v) ?? ''), locale), href),
    preview: env.preview,
    page: spec, alternates,
    accent: spec.accent ?? env.brand.color.default_accent,
    collect: { claims: new Set(), plans: new Set(), frames: 0, signature: 0, islands: new Set(), jsonLd: [], faq: [] }
  };
  return ctx;
}

/** Resolve {de,en} pairs in block props before rendering so every block sees plain strings where it expects them. */
function localizeEntry(entry: BlockEntry, locale: Locale): BlockEntry {
  const walk = (v: any): any => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const keys = Object.keys(v);
      if (keys.length && keys.length <= 2 && keys.every((k) => L_KEYS.has(k))) {
        if (v[locale] === undefined) throw new Error(`Missing ${locale} text in block ${entry.type}: ${JSON.stringify(v).slice(0, 90)}`);
        return walk(v[locale]);
      }
      const o: any = {};
      for (const k of keys) o[k] = walk(v[k]);
      return o;
    }
    return v;
  };
  return { ...entry, props: walk(entry.props ?? {}), head: entry.head ? walk(entry.head) : undefined, label: entry.label ? walk(entry.label) : undefined };
}

export function crumbsFor(env: SiteEnv, spec: PageSpec): Crumb[] {
  const trail: Crumb[] = [];
  let cur: PageSpec | undefined = spec;
  const seen = new Set<string>();
  while (cur && !seen.has(cur.page_id)) {
    seen.add(cur.page_id);
    trail.unshift({ label: cur.navTitle ?? cur.title, href: cur === spec ? undefined : 'page:' + cur.page_id });
    cur = cur.parent ? env.pages.get(cur.parent) : undefined;
  }
  if (trail.length && spec.page_id !== 'home') {
    const home = env.pages.get('home');
    if (home && trail[0].href !== 'page:home') trail.unshift({ label: { de: 'Startseite', en: 'Home' }, href: 'page:home' });
  }
  return trail;
}

export function renderPage(env: SiteEnv, spec: PageSpec, locale: Locale): RenderedPage {
  const problems = validatePageSpec(spec);
  if (problems.length) throw new Error('Page spec problems:\n' + problems.join('\n'));
  const tpl = TEMPLATES[spec.template];
  const ctx = createContext(env, spec, locale);
  const sections: string[] = [];
  const headings: string[] = [];
  let hasAlranDust = false;

  for (const raw0 of spec.blocks) {
    const entry = localizeEntry(raw0, locale);
    const def = BLOCKS[entry.type];
    let out: SafeHtml;
    try {
      if (def.selfSection) {
        out = def.render(ctx, entry.props ?? {}, entry);
      } else {
        const inner = def.render(ctx, entry.props ?? {}, entry);
        if (!inner.value.trim()) continue; // empty states omit the section (15.1)
        const hid = entry.head ? `h-${entry.id ?? sections.length}` : undefined;
        const head = sectionHead(ctx, entry.head, { id: hid, size: entry.head?.level === 1 ? 'h1' : (tpl.reading ? 'h2' : 'h1') });
        out = sectionShell(ctx, entry, html`${head}${inner}`, { data: { 'data-block': entry.type }, labelledby: hid });
      }
    } catch (e) {
      throw new Error(`Page ${spec.page_id} (${locale}), block ${entry.type}: ${(e as Error).message}`);
    }
    if (!out.value.trim()) continue;
    if ((entry.tone ?? 'canvas') === 'inverse' && ctx.brand.chrome.dust) hasAlranDust = true;
    sections.push(out.value);
    for (const m of out.value.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/g)) headings.push(m[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim());
  }

  const mainInner = sections.join('\n');
  const h1Count = (mainInner.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) throw new Error(`Page ${spec.page_id} (${locale}) has ${h1Count} h1 elements; exactly one is required (LND-TYP / 7.5)`);

  const chrome = env.chrome[locale];
  const firstTone = (spec.blocks[0]?.tone ?? (spec.blocks[0]?.type.startsWith('hero') && env.brand.id === 'alran' ? 'inverse' : 'canvas'));
  const chromeCfg: ChromeConfig = { ...chrome, underInitial: firstTone === 'inverse' ? 'dark' : 'light' };
  const crumbs = crumbsFor(env, spec);
  const crumbHtml = breadcrumbs(ctx, crumbs);

  const title = ctx.tx(spec.title);
  const description = ctx.tx(spec.description);
  const path = spec.path[locale] ?? spec.path[spec.localeOnly!];
  const url = env.site.origin + path;
  const noindex = spec.index === false || !env.indexable || tpl.index === false;

  // structured data from the same props as the visible blocks (LND-TPL-02)
  const ld: any[] = [...ctx.collect.jsonLd];
  const inLanguage = locale;
  if (!noindex) {
    if (spec.page_id === 'home') {
      const ent = env.data.legal?.entity;
      ld.push(organizationLd({ name: env.brand.name, legalName: ent?.name ?? env.brand.name, url: env.site.origin, logo: env.site.origin + '/assets/brand/icon-512.png', email: ent?.email, address: ent?.address }));
      ld.push(websiteLd({ name: env.brand.name, url: env.site.origin, searchUrlTemplate: env.site.origin + (env.pages.get('search')?.path[locale] ?? '/' + locale + '/search') + '?q={search_term_string}' }));
    } else if (tpl.structured.includes('SoftwareApplication') && spec.registry?.product) {
      const prod = env.data.registry?.products.find((p) => p.id === spec.registry!.product);
      const plans = (env.data.pricing?.plans ?? []).filter((p) => p.product_id === spec.registry!.product);
      if (prod) ld.push(softwareApplicationLd({ name: ctx.tx(prod.name), description, url, category: 'BusinessApplication', plans }));
    } else if (tpl.structured.length) {
      ld.push(webPageLd({ type: tpl.structured[0] === 'CollectionPage' ? 'CollectionPage' : tpl.structured[0] === 'ContactPage' ? 'ContactPage' : tpl.structured[0] === 'AboutPage' ? 'AboutPage' : 'WebPage', name: title, description, url, inLanguage, dateModified: spec.updated, isPartOf: env.site.origin }));
    }
    if (ctx.collect.faq.length) ld.push(faqPageLd(ctx.collect.faq));
  }

  const revisions = revisionsMeta({ ...(env.data.revisions ?? {}) });
  const bodyHtml = html`
    ${skipLinks(ctx)}
    ${env.brand.chrome.dust ? dustSymbol({ seed: (env.brand.pattern.params as any).seed ?? 7 }) : ''}
    <div class="top">${familyBar(ctx, chromeCfg)}${announcementBar(ctx, chromeCfg)}${spec.page_id === 'home' ? localeSuggestion(ctx) : ''}${header(ctx, chromeCfg)}</div>
    <main id="main" tabindex="-1">${crumbHtml.value ? html`<div class="sec crumb-zone" data-tone="${firstTone}" data-space="sm">${crumbHtml}</div>` : ''}${raw(mainInner)}</main>
    ${footer(ctx, chromeCfg, env.buildYear)}
    ${chromeCfg.cta ? html`<div class="mcta">${button(ctx, { ...chromeCfg.cta, kind: 'primary' }, 'lg', 'mcta-btn')}</div>` : ''}
    ${mobileSheet(ctx, chromeCfg)}
    ${chromeCfg.utilities.search ? searchDialog(ctx) : ''}`;

  const islands = [...ctx.collect.islands];
  const document = renderHead(env, spec, locale, { title, description, path, url, noindex, ld, revisions, islands, bodyHtml: bodyHtml.value, tplId: tpl.id, hasDust: hasAlranDust, alternates: ctx.alternates });
  const markdown = markdownTwin({ title, canonical: url, locale, updated: spec.updated, summary: description, body: htmlToMarkdown(crumbHtml.value ? mainInner : mainInner) });

  return {
    page_id: spec.page_id, locale, path, url, title, description, headings, html: document, mainHtml: mainInner, markdown,
    claims: [...ctx.collect.claims], plans: [...ctx.collect.plans], islands, noindex, alternates: ctx.alternates, frames: ctx.collect.frames
  };
}

export { itemListLd };
