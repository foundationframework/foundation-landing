/**
 * Storytelling family (B09 to B14) plus generic content blocks used by templates:
 * Chain, FeatureSplit, FeatureList, Steps, Demo, Statement, LinkCards, Table, Definition list.
 */
import { attrs, cx, esc, html, raw, type SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import { productFrame } from '../product-frame/index.js';
import { waypoint } from '../patterns/index.js';
import type { BlockProps, ChainDefinition, RenderContext } from '../types.js';
import { arrowLink, marker, needClaims, uid } from './shared.js';

const nn = (i: number) => String(i + 1).padStart(2, '0');

function chainNodes(ctx: RenderContext, p: BlockProps): Array<{ label: string; caption?: string; status?: string }> {
  if (p.nodes) return (p.nodes as any[]).map((n) => ({ label: ctx.tx(n.label ?? n), caption: n.caption ? ctx.tx(n.caption) : undefined, status: n.status }));
  const def: ChainDefinition | undefined = ctx.data.registry?.chains.find((c) => c.id === p.chain);
  if (!def) throw new Error(`${ctx.page.page_id}: unknown chain ${p.chain} (definitions come from the registry, 10.4)`);
  if (def.nodes.length > 7) throw new Error(`chain ${def.id} has more than seven nodes`);
  return def.nodes.map((n) => ({ label: ctx.tx(n.label), caption: n.caption ? ctx.tx(n.caption) : undefined, status: n.status }));
}

/** B09 Chain: an ordered list with an accessible name; status is text as well as mark. On alran.ai it is a light trail. */
export function chain(ctx: RenderContext, p: BlockProps): SafeHtml {
  const nodes = chainNodes(ctx, p);
  const cur = p.current ?? Math.min(2, nodes.length - 1);
  const trail = ctx.brand.id === 'alran' || p.variant === 'trail';
  const label = p.label ? ctx.tx(p.label) : ctx.t('chain.label');
  const play = p.play ? (ctx.collect.signature++, ' data-play="1"') : '';
  const items = nodes.map((n, i) => {
    const state = i < cur ? 'done' : i === cur ? 'cur' : '';
    const status = i < cur ? ctx.t('chain.done') : i === cur ? ctx.t('chain.current') : ctx.t('chain.pending');
    return `<li class="${state}" data-i="${i}"><span class="cn" aria-hidden="true">${nn(i)}</span>${trail ? waypoint().value : ''}<span class="cl">${esc(n.label)}</span>${n.caption ? `<span class="cc">${esc(n.caption)}</span>` : ''}<span class="vh"> (${esc(status)})</span></li>`;
  }).join('');
  return raw(`<ol class="chain${trail ? ' trail' : ''} n${nodes.length}" aria-label="${esc(label)}"${play}>${items}</ol>`);
}

/** B11 FeatureSplit: text beside a frame, with an annotation list. */
export function featureSplit(ctx: RenderContext, p: BlockProps): SafeHtml {
  needClaims(ctx, p.claims);
  const side = p.side === 'start' ? ' rev-side' : '';
  const body = html`<div class="fs-text stack g16">
    ${p.title ? raw(`<h3 class="t-h2">${esc(ctx.tx(p.title))}</h3>`) : ''}
    ${p.text ? html`<p class="t-bl two-tone">${ctx.rich(p.text)}</p>` : ''}
    ${p.items ? html`<ul class="ticks">${(p.items as any[]).map((i) => html`<li>${icon('check')}<span>${ctx.rich(i)}</span></li>`)}</ul>` : ''}
    ${p.href ? arrowLink(ctx, p.href, ctx.tx(p.cta) || ctx.t('u.learnMore')) : ''}
  </div>`;
  const visual = p.frame ? productFrame(ctx, p.frame) : p.visual ?? '';
  return html`<div class="fsplit${side}">${body}<div class="fs-visual">${visual}</div></div>`;
}

/** B12 FeatureList: features grouped by outcome. Title of at most six words and one sentence of at most 22 (12.8). */
export function featureList(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = (p.items ?? []) as BlockProps[];
  const variant = p.variant ?? 'caps';
  needClaims(ctx, items.map((i) => i.claim).filter(Boolean).flat());
  if (variant === 'cards') {
    return html`<div class="cards3">${items.map((it) => html`<article class="card" data-claim-id="${Array.isArray(it.claim) ? it.claim.join(' ') : it.claim ?? ''}">
      ${it.icon ? html`<span class="ic">${icon(it.icon)}</span>` : ''}
      <h3 class="t-h4">${ctx.tx(it.title)}</h3>
      <p class="muted">${ctx.rich(it.text)}</p>
      ${it.href ? arrowLink(ctx, it.href, ctx.tx(it.cta) || ctx.t('u.learnMore')) : ''}
    </article>`)}</div>`;
  }
  if (variant === 'rows') {
    return html`<ul class="rows">${items.map((it) => html`<li class="row-item" data-claim-id="${Array.isArray(it.claim) ? it.claim.join(' ') : it.claim ?? ''}"><div class="ri-t">${it.mark ? marker(it.mark) : ''}<h3 class="t-h4">${it.href ? html`<a href="${ctx.href(it.href)}">${ctx.tx(it.title)}</a>` : ctx.tx(it.title)}</h3></div><p class="muted">${ctx.rich(it.text)}</p></li>`)}</ul>`;
  }
  // caps: numbered grid with hairline rules, the Lab's capability layout; paragraphs use two tones (37.5)
  return html`<div class="caps">${items.map((it, i) => html`<article class="cap" data-claim-id="${Array.isArray(it.claim) ? it.claim.join(' ') : it.claim ?? ''}">
    <span class="n">${nn(i)}</span>
    <h3 class="tt">${it.href ? html`<a href="${ctx.href(it.href)}">${ctx.tx(it.title)}</a>` : ctx.tx(it.title)}</h3>
    ${it.text ? html`<p>${ctx.rich(it.text)}</p>` : ''}
  </article>`)}</div>`;
}

/** B13 Steps: three to six numbered steps, each with an outcome. */
export function steps(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = (p.items ?? []) as BlockProps[];
  if (items.length < 3 || items.length > 6) throw new Error(`${ctx.page.page_id}: Steps needs three to six items (B13)`);
  needClaims(ctx, items.map((i) => i.claim).filter(Boolean).flat());
  return html`<ol class="stepgrid${p.alt ? ' alt' : ''}">${items.map((it, i) => html`<li data-claim-id="${Array.isArray(it.claim) ? it.claim.join(' ') : it.claim ?? ''}"><span class="cn" aria-hidden="true">${nn(i)}</span><h3 class="t-h4">${ctx.tx(it.title)}</h3><p>${ctx.rich(it.text)}</p>${it.evidence ? html`<p class="t-cap faint">${ctx.rich(it.evidence)}</p>` : ''}</li>`)}</ol>`;
}

/**
 * B14 Demo: a scripted transcript for alran AI, Work and Code. Static by default; the step-through island
 * (frames.js, at most 1 KiB) reveals one step at a time. It calls no model.
 */
export function demo(ctx: RenderContext, p: BlockProps): SafeHtml {
  const script = (p.script ?? []) as Array<{ kind: string; label?: any; text: any }>;
  ctx.collect.islands.add('frames');
  const id = uid(ctx, 'demo');
  const steps = script.map((s, i) => html`<li class="demo-step k-${s.kind}" data-i="${i}"><span class="dk">${ctx.tx(s.label)}</span><p>${ctx.rich(s.text)}</p></li>`);
  return html`<div class="demo" data-demo id="${id}" aria-label="${ctx.tx(p.label)}">
    <ol class="demo-steps">${steps}</ol>
    <div class="demo-ctl" hidden><button type="button" class="btn btn-secondary btn-sm" data-demo-next>${ctx.tx(p.nextLabel)}</button><span class="t-cap muted" data-demo-count aria-live="polite"></span></div>
  </div>`;
}

/** Statement band: heading left, one paragraph and one link right (Lab). */
export function statement(ctx: RenderContext, p: BlockProps): SafeHtml {
  needClaims(ctx, p.claims);
  return html`<div class="statement"><h2 class="t-h1">${ctx.tx(p.title)}</h2><div class="stack g16"><p class="t-bl lede">${ctx.rich(p.text)}</p>${p.href ? arrowLink(ctx, p.href, ctx.tx(p.cta) || ctx.t('u.learnMore')) : ''}</div></div>`;
}

/** Link cards: hubs and indexes. Each card links to a page and names its destination. */
export function linkCards(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = (p.items ?? []) as BlockProps[];
  return html`<div class="lcards cols-${p.columns ?? 3}">${items.map((it) => html`<a class="card lcard mo-hv" href="${ctx.href(it.href)}" data-ac="${it.accent ?? ''}">
    <span class="lc-t">${it.accent ? marker(it.accent) : ''}<span class="t-h4">${ctx.tx(it.title)}</span></span>
    <span class="muted">${ctx.rich(it.text)}</span>
    <span class="arrow">${ctx.tx(it.cta) || ctx.t('u.learnMore')}${icon('arrow')}</span>
  </a>`)}</div>`;
}

/** Plain data table with scrolling inside its own container (LND-LAY-04). */
export function table(ctx: RenderContext, p: BlockProps): SafeHtml {
  const cols = (p.columns ?? []) as Array<{ key: string; label: any; align?: string }>;
  const rows = (p.rows ?? []) as Array<Record<string, any>>;
  const cap = p.caption ? html`<caption class="vh">${ctx.tx(p.caption)}</caption>` : '';
  return html`<div class="tbl-w" tabindex="0" role="region" aria-label="${ctx.tx(p.caption)}"><table class="tbl">${cap}<thead><tr>${cols.map((c) => html`<th scope="col" class="a-${c.align ?? 'start'}">${ctx.tx(c.label)}</th>`)}</tr></thead><tbody>${rows.map((r) => html`<tr>${cols.map((c, i) => (i === 0 ? html`<th scope="row" class="a-${c.align ?? 'start'}">${ctx.rich(r[c.key])}</th>` : html`<td class="a-${c.align ?? 'start'}">${ctx.rich(r[c.key])}</td>`))}</tr>`)}</tbody></table></div>`;
}

/** Definition list: label and value pairs. */
export function definitions(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = (p.items ?? []) as Array<{ term: any; text: any }>;
  return html`<dl class="kv">${items.map((i) => html`<dt>${ctx.tx(i.term)}</dt><dd>${ctx.rich(i.text)}</dd>`)}</dl>`;
}
