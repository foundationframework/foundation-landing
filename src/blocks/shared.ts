import { attrs, cx, esc, html, raw, SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import type { BlockProps, Localized, RenderContext } from '../types.js';

export type ActionKind = 'primary' | 'secondary' | 'tertiary';
export interface ActionProp {
  /** catalog key (cta.*) or a localized label from a catalog-bound source */
  key?: string;
  label?: Localized;
  href: string;
  kind?: ActionKind;
  /** only for hand-offs to Console */
  external?: boolean;
  event?: string;
}

export function actionLabel(ctx: RenderContext, a: ActionProp): string {
  if (a.key) return ctx.t(a.key);
  return ctx.tx(a.label);
}

export function button(ctx: RenderContext, a: ActionProp, size: '' | 'lg' | 'sm' = '', extraCls = ''): SafeHtml {
  const kind = a.kind ?? 'primary';
  const ext = /^https?:\/\//.test(a.href) && !a.href.startsWith(ctx.site.origin);
  return html`<a${attrs({ class: cx('btn', 'btn-' + kind, size && 'btn-' + size, extraCls), href: ctx.href(a.href), rel: ext ? 'noopener' : false, 'data-event': a.event ?? false })}>${actionLabel(ctx, a)}</a>`;
}

export function actions(ctx: RenderContext, list: ActionProp[] | undefined, size: '' | 'lg' | 'sm' = ''): SafeHtml {
  if (!list || !list.length) return raw('');
  return html`<div class="actions">${list.map((a) => button(ctx, a, size))}</div>`;
}

export function arrowLink(ctx: RenderContext, href: string, label: string): SafeHtml {
  return html`<a class="arrow" href="${ctx.href(href)}">${label}${icon('arrow')}</a>`;
}

/** Heading with a level and a type class. Exactly one h1 per page is enforced by the page renderer. */
export function heading(level: number, cls: string, text: string, id?: string): SafeHtml {
  return raw(`<h${level} class="${cls}"${id ? ` id="${esc(id)}"` : ''}>${esc(text)}</h${level}>`);
}

export function chipFor(ctx: RenderContext, key: string, intent: string): SafeHtml {
  return html`<span class="chip c-${intent}">${ctx.t(key)}</span>`;
}

/** Product accent marker dot (small marker, never a colored card, 6.8 rule 1). */
export function marker(accent: string | null | undefined): SafeHtml {
  return accent ? raw(`<span class="mk mk-${esc(accent)}" aria-hidden="true"></span>`) : raw('');
}

export function claimAttr(props: BlockProps): Record<string, unknown> {
  return props.claim ? { 'data-claim-id': Array.isArray(props.claim) ? props.claim.join(' ') : props.claim } : {};
}

export function needClaims(ctx: RenderContext, ids: string | string[] | undefined): void {
  if (!ids) return;
  for (const id of Array.isArray(ids) ? ids : [ids]) ctx.collect.claims.add(id);
}

export function uid(ctx: RenderContext, prefix: string): string {
  const n = (ctx.collect as any)._uid = ((ctx.collect as any)._uid ?? 0) + 1;
  return `${prefix}-${n}`;
}
