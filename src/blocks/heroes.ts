/**
 * Heroes (B04 to B08). A hero shows the product directly below the headline (D-019). No brand-name eyebrow (D-026).
 * The ottili.one headline uses the h1 token and is left-aligned; the alran headline uses display-xl and is centered.
 */
import { attrs, cx, esc, html, raw, type SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import { ledgerGuides, panelLight, voidField, waypoint } from '../patterns/index.js';
import { productFrame } from '../product-frame/index.js';
import { formatDate } from '../i18n/format.js';
import { deriveAction, entryPlan, productBilling, statusChip } from '../commerce/index.js';
import type { BlockEntry, BlockProps, RenderContext } from '../types.js';
import { actions, arrowLink, button, chipFor, marker, needClaims, type ActionProp } from './shared.js';
import { sectionShell } from './structure.js';

/** Hero actions: either authored catalog keys (L-05) or derived from the billing status of a registry product (12.4). */
export function heroActions(ctx: RenderContext, p: BlockProps): ActionProp[] {
  if (Array.isArray(p.actions)) return p.actions as ActionProp[];
  if (p.actions && typeof p.actions === 'object' && p.actions.derive) {
    const prod = ctx.data.registry?.products.find((x) => x.id === p.actions.derive);
    if (!prod) throw new Error(`${ctx.page.page_id}: unknown product ${p.actions.derive} for derived actions`);
    const pb = productBilling(ctx.data.pricing, prod.id, prod.billing_status, !!prod.free);
    const d = deriveAction(pb.status, pb.free);
    const plan = p.actions.plan ? { plan_id: p.actions.plan as string } : entryPlan(ctx.data.pricing, prod.id);
    const primaryHref = p.actions.primaryHref ?? (pb.status === 'purchasable' && plan ? `console:checkout:${plan.plan_id}` : pb.status === 'not_yet_sold' || pb.status === 'pilot' ? `page:notify-${prod.id}` : p.actions.contactHref ?? 'page:contact');
    return [
      { key: d.primary, href: primaryHref, kind: 'primary', event: 'cta_click' },
      { key: d.secondary, href: p.actions.secondaryHref ?? (d.secondary === 'cta.request_demo' ? 'page:demo' : 'page:pricing'), kind: 'secondary' }
    ];
  }
  return [];
}

function headline(ctx: RenderContext, p: BlockProps, cls: string): SafeHtml {
  const t = ctx.tx(p.title);
  if (Array.isArray(p.titleTone)) {
    return raw(`<h1 class="${cls} hl rev"><span class="tt1">${esc(ctx.tx(p.titleTone[0]))}</span> <span class="tt2">${esc(ctx.tx(p.titleTone[1]))}</span></h1>`);
  }
  return raw(`<h1 class="${cls} hl rev">${esc(t)}</h1>`);
}

/** B04 Hero.Outcome */
export function heroOutcome(ctx: RenderContext, p: BlockProps, entry: BlockEntry): SafeHtml {
  needClaims(ctx, p.claims);
  const alran = ctx.brand.id === 'alran';
  const dark = (entry.tone ?? (alran ? 'inverse' : 'canvas')) === 'inverse';
  const cls = alran ? 't-dxl' : p.size === 'display' ? 't-dlg' : 't-h1';
  const doors = p.doors ? dualDoor(ctx, p.doors) : '';
  const acts = heroActions(ctx, p);
  const frame = p.frame ? html`<div class="hero-fx rev">${productFrame(ctx, { ...p.frame, crop: p.frame.crop !== false, floaters: p.floaters })}</div>` : '';
  const pre = raw(
    (dark && alran ? voidField({ hero: true, play: !!ctx.page.signature && ctx.page.signature === 'haze-in', beam: false }).value : '') +
    (!alran && p.guides ? ledgerGuides().value : '') +
    (dark && alran && p.frame ? panelLight().value : ''));
  const copy = html`<div class="hero-copy${alran ? ' center' : ''}">
    ${headline(ctx, p, cls)}
    <p class="t-bl lede rev">${ctx.rich(p.lede)}</p>
    ${p.buyer ? html`<p class="t-b buyer rev">${ctx.rich(p.buyer)}</p>` : ''}
    ${doors}
    ${acts.length ? html`<div class="actions rev">${acts.map((a, i) => button(ctx, a, 'lg'))}</div>` : ''}
  </div>`;
  return sectionShell(ctx, { ...entry, tone: entry.tone ?? (alran ? 'inverse' : 'canvas'), space: entry.space ?? 'xl' }, html`${copy}${frame}`, { cls: cx('hero', alran && 'hero-alran'), pre, hasVoid: dark && alran, data: { 'data-block': 'hero-outcome' } });
}

/** B07 DualDoor: two equal entrances on one product spine (chapter 17). */
export function dualDoor(ctx: RenderContext, doors: BlockProps[]): SafeHtml {
  if (doors.length !== 2) throw new Error('DualDoor renders exactly two entrances (LND-DDR-01)');
  return html`<div class="doors rev" role="group" aria-label="${ctx.t('persona.you')} / ${ctx.t('persona.team')}">${doors.map((d) => html`<a class="door" href="${ctx.href(d.href)}" data-event="dualdoor_select" data-persona="${d.persona ?? ''}"><span class="dl">${ctx.tx(d.label)}${icon('arrow')}</span><span class="dt">${ctx.rich(d.text)}</span></a>`)}</div>`;
}

/** B05 Hero.Product: job headline, buyer line, one action, status chip only while the product is not on sale (D-026). */
export function heroProduct(ctx: RenderContext, p: BlockProps, entry: BlockEntry): SafeHtml {
  needClaims(ctx, p.claims);
  const alran = ctx.brand.id === 'alran';
  const prod = p.product ? ctx.data.registry?.products.find((x) => x.id === p.product) : undefined;
  const pb = prod ? productBilling(ctx.data.pricing, prod.id, prod.billing_status, !!prod.free) : undefined;
  const chipDef = pb ? statusChip(pb.status) : null;
  const acts = heroActions(ctx, p);
  const dark = (entry.tone ?? 'canvas') === 'inverse';
  const frame = p.frame ? html`<div class="hero-fx rev">${productFrame(ctx, { ...p.frame, crop: p.frame.crop !== false, floaters: p.floaters })}</div>` : '';
  const pre = raw((dark && alran ? voidField({ hero: true }).value : '') + (dark && alran && p.frame ? panelLight().value : ''));
  const copy = html`<div class="hero-copy">
    ${chipDef ? html`<p class="rev">${chipFor(ctx, chipDef.key, chipDef.intent)}</p>` : ''}
    ${headline(ctx, p, alran ? 't-dlg' : 't-h1')}
    <p class="t-bl lede rev">${ctx.rich(p.lede)}</p>
    ${p.buyer ? html`<p class="t-b buyer rev">${ctx.rich(p.buyer)}</p>` : ''}
    ${acts.length ? html`<div class="actions rev">${acts.map((a) => button(ctx, a, 'lg'))}</div>` : ''}
  </div>`;
  const accent = p.accent ?? prod?.accent ?? undefined;
  return sectionShell(ctx, { ...entry, tone: entry.tone ?? 'canvas', space: entry.space ?? 'lg' }, html`${copy}${frame}`, { cls: cx('hero', alran && 'hero-alran'), pre, hasVoid: dark && alran, data: { 'data-block': 'hero-product', 'data-ac': accent ?? false } });
}

/** B06 Hero.Compact: utility, docs, legal and pricing pages. */
export function heroCompact(ctx: RenderContext, p: BlockProps, entry: BlockEntry): SafeHtml {
  const alran = ctx.brand.id === 'alran';
  const dark = (entry.tone ?? 'canvas') === 'inverse';
  const meta: SafeHtml[] = [];
  if (p.asOf) meta.push(html`<span>${ctx.t('u.asOf', { date: formatDate(p.asOf, ctx.locale) })}</span>`);
  if (p.meta) for (const m of p.meta as any[]) meta.push(html`<span>${ctx.tx(m)}</span>`);
  const chipDef = p.status ? statusChip(p.status) : null;
  const copy = html`<div class="hero-copy">
    ${chipDef ? html`<p>${chipFor(ctx, chipDef.key, chipDef.intent)}</p>` : ''}
    ${headline(ctx, p, 't-h1')}
    ${p.lede ? html`<p class="t-bl lede">${ctx.rich(p.lede)}</p>` : ''}
    ${meta.length ? html`<p class="asof">${meta}</p>` : ''}
    ${p.receipt ? html`<p class="asof" data-receipt-line hidden>${ctx.t('confirm.reference')}: <strong data-receipt></strong></p>` : ''}
    ${p.actions ? actions(ctx, p.actions, 'lg') : ''}
    ${p.glyphs ? html`<div class="glyph-row">${p.glyphs}</div>` : ''}
  </div>`;
  const pre = dark && alran ? voidField({ hero: true }) : raw('');
  return sectionShell(ctx, { ...entry, tone: entry.tone ?? 'canvas', space: entry.space ?? 'md' }, copy, { cls: cx('hero', 'hero-compact'), pre, hasVoid: dark && alran, data: { 'data-block': 'hero-compact' } });
}

/** B08 PathCards: at most three entries with outcome headline, mini chain and derived action (Business 54). */
export function pathCards(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = (p.items ?? []) as BlockProps[];
  if (items.length > 3) throw new Error('PathCards shows at most three entries (Business 54)');
  needClaims(ctx, p.claims);
  const cards = items.map((it) => {
    const prod = ctx.data.registry?.products.find((x) => x.id === it.product);
    const acc = it.accent ?? prod?.accent ?? null;
    const chip = prod ? statusChip(productBilling(ctx.data.pricing, prod.id, prod.billing_status, !!prod.free).status) : null;
    return html`<article class="card topb entry" data-ac="${acc ?? ''}">
      <div class="eh">${marker(acc)}<span class="t-eb eyebrow-plain">${prod ? ctx.tx(prod.name) : ctx.tx(it.name)}</span>${chip ? chipFor(ctx, chip.key, chip.intent) : ''}</div>
      <h3 class="t-h3">${ctx.tx(it.lead)}</h3>
      <p>${ctx.rich(it.body)}</p>
      ${arrowLink(ctx, it.href, ctx.tx(it.cta) || ctx.t('u.learnMore'))}
    </article>`;
  });
  return html`<div class="entries">${cards}</div>`;
}
