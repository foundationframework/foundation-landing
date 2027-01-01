/**
 * Global chrome (chapter 14): skip links, Family Bar, announcement bar, header (solid bar on ottili.one,
 * floating pill on alran.ai), mega menu, mobile dialog, language switch, display settings, search dialog,
 * breadcrumbs and footer. It renders and works without JavaScript; the chrome island only enhances it (LND-CHR-01).
 */
import { attrs, cx, esc, html, raw, type SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import { alranMark, ottiliMonogram, voidLite } from '../patterns/index.js';
import { statusIsStale } from '../data/index.js';
import { formatTime } from '../i18n/format.js';
import { LOCALE_NAMES } from '../i18n/index.js';
import { statusChip, productBilling } from '../commerce/index.js';
import type { Localized, Locale, RenderContext } from '../types.js';
import { button, chipFor, marker, type ActionProp } from '../blocks/shared.js';

export interface MegaItem { label: Localized; description?: Localized; href: string; accent?: string | null; product?: string; icon?: string }
export interface NavEntry {
  id: string;
  label: Localized;
  href: string;
  mega?: { kind: 'products' | 'resources'; items: MegaItem[]; featured?: { title: Localized; text: Localized; href: string; cta?: Localized }; all?: { label: Localized; href: string } };
  /** stays visible in the pill (OD-21); the rest moves under More */
  keep?: boolean;
  /** Section of the current page: prefix match on the page path */
  match?: string[];
}
export interface FooterColumn { title: Localized; links: Array<{ label: Localized; href: string }> }
export interface ChromeConfig {
  nav: NavEntry[];
  family: Array<{ id: string; label: Localized; href: string; current?: boolean }>;
  footer: { columns: FooterColumn[]; legal: Array<{ label: Localized; href: string }> };
  utilities: { search: boolean; language: boolean; display: boolean; signin: boolean };
  cta: ActionProp | null;
  signin: { href: string } | null;
  announcement?: { id: string; text: Localized; href?: string; cta?: Localized; expires_at?: string } | null;
  entityLine?: SafeHtml | string;
  /** tone of the first section: decides the initial glass fill (L-09) */
  underInitial?: 'dark' | 'light';
  statusHref?: string;
  /** The page id of the section the current page belongs to, for aria-current */
  currentIds?: string[];
}

const SKIP_ID = 'main';

/** alran chrome sits on the dark set in the brand view (Family Bar inverse, glass pill, dark sheet and palette). */
function darkChrome(ctx: RenderContext): boolean { return ctx.brand.header.family_bar_tone === 'inverse'; }

export function skipLinks(ctx: RenderContext): SafeHtml {
  return html`<a class="skip" href="#${SKIP_ID}">${ctx.t('u.skip')}</a><a class="skip skip2" href="#site-footer">${ctx.t('u.skipFooter')}</a>`;
}

function logo(ctx: RenderContext, chrome: ChromeConfig): SafeHtml {
  const alran = ctx.brand.id === 'alran';
  const word = alran ? 'alran' : 'Ottili';
  const label = `${ctx.brand.name} ${ctx.t('u.home')}`;
  return html`<a class="logo" href="${ctx.href('page:home')}" aria-label="${label}">${alran ? alranMark('mark') : ottiliMonogram()}<span class="wm">${word}</span>${alran ? '' : html` <span class="tag">ONE</span>`}</a>`;
}

/** Family Bar (14.1): 36 px, not sticky. The dot goes neutral when the status projection is older than five minutes. */
export function familyBar(ctx: RenderContext, chrome: ChromeConfig): SafeHtml {
  const st = ctx.data.status;
  const known = !!st && !!st.as_of;
  const stale = !known || statusIsStale(st!.as_of);
  const state = stale ? 'stale' : st!.state;
  const label = !known ? ctx.t('st.unknown') : stale ? ctx.t('st.stale') : ctx.t('st.' + st!.state);
  const links = chrome.family.map((f) => html`<a${attrs({ href: ctx.href(f.href), 'aria-current': f.current ? 'true' : false })}>${ctx.tx(f.label)}</a>`);
  return html`<div class="fam" data-tone="${ctx.brand.chrome.dust ? 'inverse' : 'sunken'}">
    <nav class="fam-in" aria-label="${ctx.t('nav.family')}">
      <span class="fam-links">${links}</span>
      <button type="button" class="fm" data-fam-toggle aria-expanded="false" aria-controls="fam-menu">${ctx.t('fam.menu')}${icon('chev')}</button>
      <span class="grow"></span>
      ${chrome.statusHref ? html`<a class="fam-status" href="${ctx.href(chrome.statusHref)}"><span class="sdot ${state}" aria-hidden="true"></span><span class="st-t">${label}</span>${known && !stale ? html`<span class="faint st-u">${ctx.t('st.updated', { time: formatTime(st!.as_of!, ctx.locale) })}</span>` : ''}</a>` : ''}
    </nav>
    <div class="fam-menu" id="fam-menu" hidden>${links}</div>
  </div>`;
}

export function announcementBar(ctx: RenderContext, chrome: ChromeConfig): SafeHtml {
  const a = chrome.announcement;
  if (!a) return raw('');
  if (a.expires_at && new Date(a.expires_at) < new Date()) return raw('');
  return html`<div class="ann" role="region" aria-label="${ctx.t('ann.region')}" data-announcement="${a.id}"><div class="ann-in"><span class="txt">${ctx.tx(a.text)}</span>${a.href ? html`<a href="${ctx.href(a.href)}">${ctx.tx(a.cta) || ctx.t('u.readMore')}</a>` : ''}</div><button type="button" class="x" data-ann-close aria-label="${ctx.t('ann.close')}">${icon('close')}</button></div>`;
}

/** Dismissible suggestion of the other language, shown by the chrome island only when the browser language matches it (13.1). It never redirects. */
export function localeSuggestion(ctx: RenderContext): SafeHtml {
  const other: Locale = ctx.locale === 'de' ? 'en' : 'de';
  const target = ctx.alternates[other];
  if (!target) return raw('');
  return html`<div class="locsug" data-tone="${ctx.brand.chrome.dust ? 'inverse' : 'sunken'}" data-locale-suggest data-suggest="${other}" lang="${other}" hidden><div class="locsug-in"><span>${ctx.t('loc.to_' + other + '.text')}</span><a href="${target}" hreflang="${other}" class="link">${ctx.t('loc.to_' + other + '.link')}</a><button type="button" class="x" data-locale-dismiss aria-label="${ctx.t('u.close')}">${icon('close')}</button></div></div>`;
}

function isCurrent(ctx: RenderContext, chrome: ChromeConfig, n: NavEntry): boolean {
  const path = ctx.alternates[ctx.locale] ?? '';
  if (chrome.currentIds?.includes(n.id)) return true;
  return !!n.match?.some((m) => path === m || path.startsWith(m + '/'));
}

/** Product tile in the mega menu and in the mobile sheet: the icon of the product, otherwise the accent dot. */
function megaMark(ctx: RenderContext, it: MegaItem): SafeHtml {
  if (it.icon) return html`<span class="mk mk-${esc(it.accent ?? 'alran')}" aria-hidden="true">${icon(it.icon)}</span>`;
  return it.accent ? marker(it.accent) : html`<span class="mk"></span>`;
}

function megaPanel(ctx: RenderContext, n: NavEntry): SafeHtml {
  const m = n.mega!;
  const items = m.items.map((it) => {
    let chip: SafeHtml | string = '';
    if (it.product) {
      const prod = ctx.data.registry?.products.find((p) => p.id === it.product);
      if (prod) {
        const c = statusChip(productBilling(ctx.data.pricing, prod.id, prod.billing_status, !!prod.free).status);
        if (c) chip = chipFor(ctx, c.key, c.intent);
      }
    }
    return html`<a class="me" href="${ctx.href(it.href)}">${megaMark(ctx, it)}<span><span class="nm">${ctx.tx(it.label)}</span>${it.description ? html`<span class="ds">${ctx.tx(it.description)}</span>` : ''}</span>${chip}</a>`;
  });
  return html`<div class="mega" id="mega-${n.id}" data-mega-panel="${n.id}"><div class="mega-p${m.featured ? '' : ' one'}">
    <div class="mega-l">${items}</div>
    ${m.featured ? html`<div class="mf"><p class="t-eb">${ctx.t('u.featured')}</p><p class="tt">${ctx.tx(m.featured.title)}</p><p>${ctx.tx(m.featured.text)}</p><a class="arrow" href="${ctx.href(m.featured.href)}">${ctx.tx(m.featured.cta) || ctx.t('u.readMore')}${icon('arrow')}</a></div>` : ''}
    ${m.all ? html`<div class="mall"><a class="arrow" href="${ctx.href(m.all.href)}">${ctx.tx(m.all.label)}${icon('arrow')}</a></div>` : ''}
  </div></div>`;
}

function langLinks(ctx: RenderContext, cls = ''): SafeHtml {
  const locales = ctx.site.locales;
  return html`${locales.map((l) => {
    const href = ctx.alternates[l];
    const target = href ?? ctx.href('page:home', l);
    return html`<a${attrs({ href: target, hreflang: l, lang: l, 'aria-current': l === ctx.locale ? 'true' : false, class: cls || false, 'data-lang': l })}>${LOCALE_NAMES[l]}</a>`;
  })}`;
}

function displayForm(ctx: RenderContext, idp: string): SafeHtml {
  const group = (name: string, legend: string, opts: Array<[string, string]>) => html`<fieldset><legend>${legend}</legend><div class="rad">${opts.map(([v, l], i) => html`<label><input type="radio" name="${idp}-${name}" value="${v}" data-display="${name}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`)}</div></fieldset>`;
  return html`${group('theme', ctx.t('s.theme'), [['auto', ctx.t('s.auto')], ['light', ctx.t('s.light')], ['dark', ctx.t('s.dark')]])}
    ${group('contrast', ctx.t('s.contrast'), [['auto', ctx.t('s.auto')], ['more', ctx.t('s.more')]])}
    ${group('motion', ctx.t('s.motion'), [['auto', ctx.t('s.auto')], ['reduce', ctx.t('s.reduce')]])}
    <p class="hint">${ctx.t('s.hint')}</p>`;
}

/** Header (14.2). `pill` is the alran.ai form: at most 560 by 48 px, 12 px from the top, becomes a normal 56 px bar below md. */
export function header(ctx: RenderContext, chrome: ChromeConfig): SafeHtml {
  const pill = ctx.brand.header.form === 'pill';
  const keepAll = ctx.brand.header.keep_visible >= chrome.nav.length;
  const visible = chrome.nav.filter((n) => keepAll || n.keep);
  const more = chrome.nav.filter((n) => !keepAll && !n.keep);
  const navItem = (n: NavEntry) => {
    const cur = isCurrent(ctx, chrome, n);
    const label = ctx.tx(n.label);
    return html`<li><a${attrs({ class: 'ni', href: ctx.href(n.href), 'aria-current': cur ? 'page' : false, 'data-mega': n.mega ? n.id : false, 'aria-controls': n.mega ? 'mega-' + n.id : false, 'aria-expanded': n.mega ? 'false' : false })}><span class="lbl" data-t="${label}">${label}</span>${n.mega ? icon('chev', 'chev') : ''}</a></li>`;
  };
  // the pill is at most 560 px wide: language and sign-in move into the More menu, display settings stay in the footer and the mobile sheet
  const pillExtras = pill ? html`${chrome.signin && chrome.utilities.signin ? html`<a href="${chrome.signin.href}">${ctx.t('u.signin')}</a>` : ''}${chrome.utilities.language ? html`<p class="ph">${ctx.t('u.language')}</p>${langLinks(ctx)}` : ''}` : '';
  const moreMenu = more.length || pill
    ? html`<li class="more"><button type="button" class="ni more-btn" aria-expanded="false" aria-controls="more-menu" data-pop="more-menu"><span class="lbl" data-t="${ctx.t('u.more')}">${ctx.t('u.more')}</span>${icon('chev', 'chev')}</button>
        <div class="pop left" id="more-menu" hidden>${more.map((n) => n.mega
          ? html`<p class="ph">${ctx.tx(n.label)}</p>${n.mega.items.map((it) => html`<a href="${ctx.href(it.href)}">${ctx.tx(it.label)}</a>`)}`
          : html`<a${attrs({ href: ctx.href(n.href), 'aria-current': isCurrent(ctx, chrome, n) ? 'page' : false })}>${ctx.tx(n.label)}</a>`)}${pillExtras}</div></li>`
    : '';
  const u = chrome.utilities;
  const util = html`<div class="util">
    ${u.search ? html`<a class="srch" href="${ctx.href('page:search')}" data-search-open aria-label="${ctx.t('u.search')}" aria-haspopup="dialog">${icon('search')}<span class="srch-t">${ctx.t('u.search')}</span><kbd aria-hidden="true">/</kbd></a>` : ''}
    ${u.language && !pill ? html`<div class="rel hide-menu"><button type="button" class="ib" aria-label="${ctx.t('u.language')}: ${ctx.locale.toUpperCase()}" aria-expanded="false" aria-controls="lang-pop" data-pop="lang-pop"><span class="lc">${ctx.locale.toUpperCase()}</span></button><div class="pop" id="lang-pop" hidden>${langLinks(ctx)}</div></div>` : ''}
    ${u.display && !pill ? html`<div class="rel hide-menu"><button type="button" class="ib" aria-label="${ctx.t('u.display')}" aria-expanded="false" aria-controls="disp-pop" data-pop="disp-pop">${icon('display')}</button><div class="pop pop-set" id="disp-pop" hidden>${displayForm(ctx, 'dh')}</div></div>` : ''}
    ${u.signin && chrome.signin && !pill ? html`<a class="signin hide-menu" href="${chrome.signin.href}">${ctx.t('u.signin')}</a>` : ''}
    ${chrome.cta ? button(ctx, { ...chrome.cta, kind: 'primary' }, '', 'hdr-cta') : ''}
    <button type="button" class="menu-btn" aria-haspopup="dialog" aria-controls="sheet" data-sheet-open>${icon('menu')}<span>${ctx.t('u.menu')}</span></button>
  </div>`;
  return html`<div class="hz"${darkChrome(ctx) ? raw(' data-tone="inverse"') : ''} data-form="${pill ? 'pill' : 'bar'}" data-mat="${ctx.brand.header.material}" data-under="${chrome.underInitial ?? 'dark'}" data-scrolled="false" data-header-zone>
    <header class="hdr"><div class="hdr-in">
      ${logo(ctx, chrome)}
      <nav class="nav" aria-label="${ctx.t('nav.primary')}">${pill ? html`<span class="nav-hl" aria-hidden="true"></span>` : ''}<ul class="nav-list">${visible.map(navItem)}${moreMenu}</ul></nav>
      ${util}
    </div></header>
    ${chrome.nav.filter((n) => n.mega).map((n) => megaPanel(ctx, n))}
  </div>`;
}

/** Mobile navigation (14.3): native dialog, accordion sections, pinned primary action, language and display inside. */
export function mobileSheet(ctx: RenderContext, chrome: ChromeConfig): SafeHtml {
  const sections = chrome.nav.map((n, i) => n.mega
    ? html`<div class="acc"${attrs({ 'data-tier': n.keep ? false : '2' })}><button type="button" aria-expanded="false" aria-controls="acc-${n.id}">${ctx.tx(n.label)}${icon('chev')}</button><div class="acc-p" id="acc-${n.id}" hidden>${n.mega.items.map((it) => html`<a href="${ctx.href(it.href)}">${megaMark(ctx, it)}<span>${ctx.tx(it.label)}${it.description ? html`<span class="ds">${ctx.tx(it.description)}</span>` : ''}</span></a>`)}${n.mega.all ? html`<a href="${ctx.href(n.mega.all.href)}"><span></span><span>${ctx.tx(n.mega.all.label)}</span></a>` : ''}</div></div>`
    : html`<div class="acc"${attrs({ 'data-tier': n.keep ? false : '2' })}><a class="row1" href="${ctx.href(n.href)}"${isCurrent(ctx, chrome, n) ? raw(' aria-current="page"') : ''}>${ctx.tx(n.label)}</a></div>`);
  return html`<dialog class="sheet" id="sheet"${darkChrome(ctx) ? raw(' data-tone="inverse"') : ''} aria-label="${ctx.t('nav.mobile')}">
    <div class="sheet-h">${logo(ctx, chrome)}<button type="button" class="ib" data-sheet-close aria-label="${ctx.t('u.close')}">${icon('close')}</button></div>
    <div class="sheet-b"><nav aria-label="${ctx.t('nav.mobile')}">${sections}</nav>
      <div class="sheet-set"><div class="lr"><span>${ctx.t('u.language')}</span><span class="langs">${langLinks(ctx)}</span></div>
        <details class="sheet-disp"><summary>${ctx.t('u.display')}</summary><div class="pop-set">${displayForm(ctx, 'ds')}</div></details></div></div>
    <div class="sheet-f">${chrome.cta ? button(ctx, { ...chrome.cta, kind: 'primary' }, 'lg') : ''}${chrome.signin ? html`<a class="btn btn-secondary btn-lg" href="${chrome.signin.href}">${ctx.t('u.signin')}</a>` : ''}</div>
  </dialog>`;
}

/** Search dialog (14.1): ARIA 1.2 combobox with listbox; the index is first-party and loaded on first open. Queries are never sent or stored. */
export function searchDialog(ctx: RenderContext): SafeHtml {
  return html`<dialog class="pal" id="pal"${darkChrome(ctx) ? raw(' data-tone="inverse"') : ''} aria-label="${ctx.t('pal.label')}" data-empty="${ctx.t('pal.empty', { q: '{q}' })}" data-g-pages="${ctx.t('pal.pages')}" data-g-docs="${ctx.t('pal.docs')}" data-g-models="${ctx.t('pal.models')}" data-g-changelog="${ctx.t('pal.changelog')}" data-count-one="${ctx.t('pal.results', { n: 1 }).replace('1', '#')}" data-count-other="${ctx.t('pal.results', { n: 2 }).replace('2', '#')}">
    <div class="pal-top">${icon('search')}<input type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" aria-label="${ctx.t('pal.label')}" placeholder="${ctx.t('pal.placeholder')}" autocomplete="off" spellcheck="false" id="pal-q"><kbd>esc</kbd></div>
    <div class="pal-list" id="pal-list" role="listbox" aria-label="${ctx.t('pal.label')}"><p class="pal-empty">${ctx.t('pal.loading')}</p></div>
    <div class="pal-f"><span>↑↓ ${ctx.t('pal.nav')}</span><span>↵ ${ctx.t('pal.open')}</span><span>esc ${ctx.t('pal.esc')}</span><span class="grow"></span><span>${ctx.t('pal.priv')}</span></div>
    <p class="vh" role="status" aria-live="polite" id="pal-live"></p>
  </dialog><div class="pal-scrim" data-pal-scrim></div>`;
}

export interface Crumb { label: Localized; href?: string }

/** Breadcrumbs from depth three; structured data equals the visible trail (25.2). */
export function breadcrumbs(ctx: RenderContext, crumbs: Crumb[]): SafeHtml {
  if (crumbs.length < 3) return raw('');
  const items = crumbs.map((c, i) => {
    const last = i === crumbs.length - 1;
    return last ? html`<li><span aria-current="page">${ctx.tx(c.label)}</span></li>` : html`<li><a href="${ctx.href(c.href!)}">${ctx.tx(c.label)}</a></li>`;
  });
  ctx.collect.jsonLd.push({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: ctx.tx(c.label), ...(c.href ? { item: ctx.site.origin + ctx.href(c.href) } : {}) }))
  });
  return html`<nav class="crumbs wrap" aria-label="${ctx.t('nav.breadcrumbs')}"><ol>${items}</ol></nav>`;
}

/** Footer (14.1): link columns, the legal entity block, language and display settings, status link, copyright with the build year. */
export function footer(ctx: RenderContext, chrome: ChromeConfig, buildYear: number): SafeHtml {
  const alran = ctx.brand.id === 'alran';
  const cols = chrome.footer.columns.map((c) => html`<div class="ft-col"><h2>${ctx.tx(c.title)}</h2><ul>${c.links.map((l) => html`<li><a href="${ctx.href(l.href)}">${ctx.tx(l.label)}</a></li>`)}</ul></div>`);
  const entity = ctx.data.legal?.entity;
  const entityName = entity?.name ?? ctx.brand.name;
  return html`<footer class="ft sec" id="site-footer" tabindex="-1" data-tone="${alran ? 'inverse' : 'sunken'}">${alran ? voidLite() : ''}
    <div class="wrap wide">
      <div class="ft-grid">
        <div class="ft-brand">${logo(ctx, chrome)}${chrome.entityLine ? html`<address class="ft-legal">${chrome.entityLine}</address>` : ''}</div>
        ${cols}
      </div>
      <div class="ft-bot">
        <ul aria-label="${ctx.t('nav.legal')}">${chrome.footer.legal.map((l) => html`<li><a href="${ctx.href(l.href)}">${ctx.tx(l.label)}</a></li>`)}</ul>
        <div class="ft-ctl"><span class="langs" role="group" aria-label="${ctx.t('u.language')}">${langLinks(ctx)}</span>
          <details class="ft-disp"><summary class="lb-s">${icon('display')}${ctx.t('u.display')}</summary><div class="pop pop-set pop-up">${displayForm(ctx, 'df')}</div></details></div>
        <p class="copy">${ctx.t('ft.copy', { year: buildYear, entity: entityName })}</p>
      </div>
    </div></footer>`;
}
