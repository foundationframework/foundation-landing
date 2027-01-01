/**
 * Structure family (B01 to B03): Section wrapper, Prose, Media. Plus the section shell used by self-sectioning blocks.
 */
import { attrs, cx, esc, html, raw, type SafeHtml } from '../render/html.js';
import { renderMarkdown } from '../content/markdown.js';
import { voidLite } from '../patterns/index.js';
import type { BlockEntry, BlockProps, RenderContext, SectionHead, Space, Tone, Width } from '../types.js';
import { actions, type ActionProp } from './shared.js';

export interface ShellOptions {
  cls?: string;
  /** decorative layers rendered before the content (void field, guides) */
  pre?: SafeHtml;
  /** the block brings its own void field */
  hasVoid?: boolean;
  wrap?: boolean;
  data?: Record<string, unknown>;
  labelledby?: string;
}

export function widthClass(w: Width | undefined): string { return w && w !== 'content' ? w : ''; }

/** B01 shell: tone, space, width, optional dust window on dark alran sections (D-027). */
export function sectionShell(ctx: RenderContext, entry: Partial<BlockEntry>, inner: SafeHtml, o: ShellOptions = {}): SafeHtml {
  const tone: Tone = entry.tone ?? 'canvas';
  const space: Space = entry.space ?? 'md';
  const dark = tone === 'inverse';
  const lite = dark && ctx.brand.chrome.dust && !o.hasVoid ? voidLite() : raw('');
  const wrapCls = cx('wrap', widthClass(entry.width));
  const label = entry.label ? ctx.tx(entry.label) : undefined;
  return html`<section${attrs({ class: cx('sec', o.cls), 'data-tone': tone, 'data-space': space, id: entry.id ?? false, 'aria-label': label && !o.labelledby ? label : false, 'aria-labelledby': o.labelledby ?? false, ...(o.data ?? {}) })}>${o.pre ?? ''}${lite}${o.wrap === false ? inner : html`<div class="${wrapCls}">${inner}</div>`}</section>`;
}

/** Section heading anatomy (8.4): optional eyebrow (off by default, D-026), heading, lede of at most two lines, at most two actions. */
export function sectionHead(ctx: RenderContext, head: SectionHead | undefined, o: { id?: string; size?: string } = {}): SafeHtml {
  if (!head) return raw('');
  const level = head.level ?? 2;
  const cls = o.size ?? 'h1';
  const align = head.align === 'center' ? ' center' : '';
  const title = ctx.tx(head.title);
  const lede = head.lede ? html`<p class="t-bl lede">${ctx.rich(head.lede)}</p>` : '';
  const act = head.actions ? actions(ctx, head.actions as ActionProp[]) : '';
  return raw(`<div class="sec-h rev${head.split ? ' split' : ''}${align}"><div class="stack g12"><h${level} class="t-${cls}"${o.id ? ` id="${esc(o.id)}"` : ''}>${esc(title)}</h${level}></div>${lede.toString()}${act.toString()}</div>`);
}

/** B02 Prose */
export function prose(ctx: RenderContext, p: BlockProps): SafeHtml {
  const md = ctx.l<string>(p.markdown);
  const r = renderMarkdown(md, {
    resolve: (ref) => ctx.href(ref),
    baseLevel: p.baseLevel ?? 3,
    calloutLabels: { note: ctx.t('callout.note'), tip: ctx.t('callout.tip'), warning: ctx.t('callout.warning'), deprecation: ctx.t('callout.deprecation') },
    claim: (id) => { ctx.collect.claims.add(id); return ctx.data.claims?.[id] ? ctx.l(ctx.data.claims[id].text) : ''; }
  });
  return html`<div class="prose-body ${p.cls ?? ''}">${r.html}</div>`;
}

/** B03 Media: image with explicit dimensions and alt text, or a decorative image. No third-party embeds. */
export function media(ctx: RenderContext, p: BlockProps): SafeHtml {
  const alt = p.decorative ? '' : ctx.tx(p.alt);
  if (!p.decorative && !alt) throw new Error(`${ctx.page.page_id}: media needs alt text or decorative: true (LND-IMG-06)`);
  const img = html`<img${attrs({ src: p.src, alt, width: p.width, height: p.height, loading: p.lazy === false ? false : 'lazy', decoding: 'async' })}>`;
  const cap = p.caption ? html`<figcaption class="t-cap muted">${ctx.rich(p.caption)}</figcaption>` : '';
  return html`<figure class="media">${img}${cap}</figure>`;
}
