/**
 * Proof family (B15 to B20). Nothing renders as attested, certified or approved unless an evidence record says so (chapter 19).
 * Customer content renders only with a permission record that names source and date (LND-TPL-05).
 */
import { esc, html, raw, type SafeHtml } from '../render/html.js';
import { claimStatusAt } from '../data/index.js';
import { formatDate } from '../i18n/format.js';
import type { BlockProps, ClaimRecord, RenderContext, TrustRecord } from '../types.js';
import { chipFor, needClaims } from './shared.js';

function claim(ctx: RenderContext, id: string): ClaimRecord | undefined { return ctx.data.claims?.[id]; }

/** B16 Receipt: evidence line with source, as-of date and owner. */
export function receipt(ctx: RenderContext, p: BlockProps): SafeHtml {
  const c = p.claim ? claim(ctx, p.claim) : undefined;
  if (p.claim && !c) throw new Error(`${ctx.page.page_id}: unknown claim ${p.claim}`);
  const source = p.source ? ctx.tx(p.source) : c ? c.evidence_refs.join(', ') : '';
  const date = p.asOf ?? c?.verified_at ?? '';
  const owner = p.owner ?? c?.owner;
  return html`<p class="receipt t-cap muted"${c ? html` data-claim-id="${c.claim_id}"` : ''}><span class="rc-k">${ctx.t('claim.receipt')}:</span> ${source}${date ? html` · ${formatDate(date, ctx.locale)}` : ''}${owner ? html` · ${ctx.t('claim.owner', { owner })}` : ''}</p>`;
}

/** B15 ProofStrip: three or four metrics, each with a receipt. Expired or unverified claims are omitted; no verified claim, no section. */
export function proofStrip(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = (p.items ?? []) as Array<{ claim: string; value: any; label: any }>;
  const ok = items.filter((i) => {
    const c = claim(ctx, i.claim);
    if (!c) throw new Error(`${ctx.page.page_id}: unknown claim ${i.claim}`);
    ctx.collect.claims.add(i.claim);
    return ctx.preview ? true : claimStatusAt(c) === 'verified';
  });
  if (ok.length < 3 && !ctx.preview) return raw('');
  if (!ok.length) return raw('');
  return html`<ul class="proofstrip">${ok.map((i) => html`<li data-claim-id="${i.claim}"><span class="t-met">${ctx.tx(i.value)}</span><span class="pl">${ctx.tx(i.label)}</span>${receipt(ctx, { claim: i.claim })}</li>`)}</ul>`;
}

/** B17 LogoRow: monochrome logos with permission flag and source. Without permission records nothing renders. */
export function logoRow(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = ((p.items ?? []) as Array<{ name: string; src: string; permission: { source: string; date: string } | null }>).filter((i) => i.permission);
  if (!items.length) return raw('');
  return html`<ul class="logorow">${items.map((i) => html`<li><img src="${i.src}" alt="${i.name}" height="28" loading="lazy"></li>`)}</ul>`;
}

/** B18 CaseHighlight: customer outcome and quote with permission, date and link to the story. */
export function caseHighlight(ctx: RenderContext, p: BlockProps): SafeHtml {
  if (!p.permission) return raw('');
  return html`<figure class="case"><blockquote class="quote"><p>${ctx.tx(p.quote)}</p></blockquote><figcaption>${p.name}${p.role ? html`, ${p.role}` : ''} · ${formatDate(p.permission.date, ctx.locale)}</figcaption></figure>`;
}

/** B19 Comparison: sourced table with verified and expiry dates. A cell without a source reads as not substantiated. */
export function comparison(ctx: RenderContext, p: BlockProps): SafeHtml {
  const rows = (p.rows ?? []) as Array<{ criterion: any; us: { v: string; source?: string }; them: { v: string; source?: string } }>;
  if (rows.length > 15) throw new Error('Comparison has at most 15 criteria (C4)');
  const expired = p.expires_at && new Date(p.expires_at) < new Date();
  const label = (c: { v: string; source?: string }) => (c.source ? ctx.t(c.v === 'yes' ? 'u.yes' : c.v === 'no' ? 'u.no' : 'u.of', { a: '', b: '' }) : ctx.l(p.unsubstantiated));
  void label;
  return html`${expired ? html`<p class="callout callout-warning" role="note">${ctx.tx(p.expiredNotice)}</p>` : ''}
  <div class="tbl-w" tabindex="0" role="region" aria-label="${ctx.tx(p.caption)}"><table class="tbl"><caption class="vh">${ctx.tx(p.caption)}</caption><thead><tr><th scope="col">${ctx.tx(p.criterionLabel)}</th><th scope="col">${ctx.tx(p.usLabel)}</th><th scope="col">${ctx.tx(p.themLabel)}</th></tr></thead><tbody>
  ${rows.map((r) => html`<tr><th scope="row">${ctx.tx(r.criterion)}</th><td>${r.us.source ? ctx.tx(r.us.v) : ctx.tx(p.unsubstantiated)}</td><td>${r.them.source ? ctx.tx(r.them.v) : ctx.tx(p.unsubstantiated)}</td></tr>`)}
  </tbody></table></div>`;
}

const STATE_INTENT: Record<string, string> = { not_started: 'pending', in_preparation: 'info', attested: 'success', certified: 'success', not_applicable: 'pending' };

function trustRecords(ctx: RenderContext, ids: string[] | undefined): TrustRecord[] {
  const all = ctx.data.trust ?? [];
  if (!ids) return all;
  return ids.map((id) => {
    const r = all.find((x) => x.trust_id === id);
    if (!r) throw new Error(`${ctx.page.page_id}: unknown trust record ${id}`);
    return r;
  });
}

/**
 * B20 TrustGrid. `band` is the home and product form: three or four plain statements (D-026);
 * `table` is the trust-center form with state, as-of date and evidence link.
 */
export function trustGrid(ctx: RenderContext, p: BlockProps): SafeHtml {
  const variant = p.variant ?? 'band';
  if (variant === 'band') {
    const items = (p.items ?? []) as Array<{ title: any; text: any; trust?: string }>;
    if (items.length < 3 || items.length > 4) throw new Error(`${ctx.page.page_id}: the trust band shows three or four statements (B20)`);
    needClaims(ctx, p.claims);
    return html`<ul class="stmts n${items.length}">${items.map((i) => {
      const r = i.trust ? trustRecords(ctx, [i.trust])[0] : undefined;
      return html`<li${r ? html` data-trust-id="${r.trust_id}"` : ''}><h3 class="t-h4">${ctx.tx(i.title)}</h3><p>${ctx.rich(i.text)}</p>${r ? html`<p class="t-cap">${chipFor(ctx, 'trust.state.' + r.state, STATE_INTENT[r.state])} <span class="faint">${ctx.t('trust.asOf', { date: formatDate(r.as_of, ctx.locale) })}</span></p>` : ''}</li>`;
    })}</ul>`;
  }
  const recs = trustRecords(ctx, p.records);
  return html`<div class="trust" role="table" aria-label="${ctx.tx(p.caption)}">
    <div class="trow thead" role="row"><span role="columnheader">${ctx.t('trust.topic')}</span><span role="columnheader">${ctx.t('trust.statement')}</span><span role="columnheader">${ctx.t('trust.state')}</span></div>
    ${recs.map((r) => html`<div class="trow" role="row" data-trust-id="${r.trust_id}">
      <span class="tn" role="cell">${ctx.tx(r.topic)}</span>
      <span class="td" role="cell">${ctx.rich(r.statement)}<br><span class="t-cap faint">${r.evidence_refs?.length ? ctx.t('trust.evidence') + ': ' + r.evidence_refs.join(', ') : ctx.tx(r.evidence_note) || ctx.t('trust.evidenceOnRequest')}</span></span>
      <span role="cell">${chipFor(ctx, 'trust.state.' + r.state, STATE_INTENT[r.state])}<br><span class="t-cap faint">${ctx.t('trust.asOf', { date: formatDate(r.as_of, ctx.locale) })}</span></span>
    </div>`)}
  </div>`;
}
