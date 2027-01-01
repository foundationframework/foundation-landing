/**
 * Action family (B26 to B29): FAQ, CTABand, FormBlock, StatusPulse.
 */
import { attrs, cx, esc, html, raw, stripRich, type SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import { statusIsStale } from '../data/index.js';
import { formatDate, formatTime } from '../i18n/format.js';
import { FORMS, type FormField } from '../forms/index.js';
import type { BlockEntry, BlockProps, RenderContext } from '../types.js';
import { actions, button, needClaims, type ActionProp } from './shared.js';
import { sectionShell } from './structure.js';
import { voidField } from '../patterns/index.js';

/** B26 FAQ: native details and summary, at most ten items. Structured data only for visible items (25.2). */
export function faq(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = (p.items ?? []) as Array<{ q: any; a: any; claim?: string | string[] }>;
  if (items.length > 10) throw new Error(`${ctx.page.page_id}: FAQ has at most ten items (B26)`);
  needClaims(ctx, items.map((i) => i.claim).filter(Boolean).flat() as string[]);
  for (const i of items) ctx.collect.faq.push({ q: ctx.tx(i.q), a: stripRich(ctx.tx(i.a)) });
  return html`<div class="faq">${items.map((i) => html`<details${i.claim ? html` data-claim-id="${Array.isArray(i.claim) ? i.claim.join(' ') : i.claim}"` : ''}><summary><span>${ctx.tx(i.q)}</span>${icon('plus')}</summary><div class="ans"><p>${ctx.rich(i.a)}</p></div></details>`)}</div>`;
}

/** B27 CTABand: closing action, one primary and one secondary action. On ottili.one the accent band (D-020), on alran an inverse band. */
export function ctaBand(ctx: RenderContext, p: BlockProps, entry: BlockEntry): SafeHtml {
  needClaims(ctx, p.claims);
  const alran = ctx.brand.id === 'alran';
  const variant = p.variant ?? (alran ? 'dark' : ctx.brand.bold?.final_band === 'accent' ? 'accent' : 'raised');
  const tone = entry.tone ?? (variant === 'raised' ? 'raised' : 'inverse');
  const acts = (p.actions ?? []) as ActionProp[];
  if (acts.length > 2) throw new Error('CTABand has at most two actions (B27)');
  const content = html`<div class="band-in">
    <h2 class="t-h1">${ctx.tx(p.title)}</h2>
    ${p.lede ? html`<p class="t-bl lede">${ctx.rich(p.lede)}</p>` : ''}
    <div class="actions">${acts.map((a, i) => button(ctx, { ...a, kind: a.kind ?? (i === 0 ? 'primary' : 'secondary') }, 'lg'))}</div>
  </div>`;
  const dark = tone === 'inverse';
  const pre = dark && alran ? voidField({ haze: 'calm', grain: true, seam: true }) : raw('');
  return sectionShell(ctx, { ...entry, tone, space: entry.space ?? 'lg' }, content, { cls: cx('band-final', variant === 'accent' && 'band-accent'), pre, hasVoid: dark && alran, data: { 'data-block': 'cta-band', 'data-band': variant } });
}

function fieldControl(ctx: RenderContext, f: FormField, id: string, override?: Array<{ value: string; label: string }>): SafeHtml {
  const label = ctx.t(f.label);
  const req = f.required ? html` <span class="req">(${ctx.t('form.required')})</span>` : html` <span class="opt">(${ctx.t('form.optional')})</span>`;
  const common = { id, name: f.name, autocomplete: f.autocomplete ?? false, 'aria-required': f.required ? 'true' : false, 'aria-describedby': `${id}-help ${id}-err`, 'data-field': f.name, inputmode: f.inputmode ?? false, maxlength: f.max ?? false };
  let control: SafeHtml;
  if (f.type === 'textarea') control = html`<textarea${attrs({ ...common, class: 'in', rows: 5 })}></textarea>`;
  else if (f.type === 'select') control = html`<select${attrs({ ...common, class: 'in' })}>${(override ?? f.options ?? []).map((o) => html`<option value="${o.value}">${ctx.t.has(o.label) ? ctx.t(o.label) : o.label}</option>`)}</select>`;
  else control = html`<input${attrs({ ...common, class: 'in', type: f.type })}>`;
  return html`<div class="field" data-for="${f.name}"><label for="${id}">${label}${req}</label>${control}<p class="err-msg" id="${id}-err" hidden></p></div>`;
}

/** B28 FormBlock: lead capture from the form catalog (chapter 23). At most six visible fields. Works without JavaScript. */
export function formBlock(ctx: RenderContext, p: BlockProps): SafeHtml {
  const def = FORMS[p.form];
  if (!def) throw new Error(`${ctx.page.page_id}: unknown form ${p.form}`);
  const visible = def.fields.filter((f) => f.type !== 'hidden');
  if (visible.length > 6) throw new Error(`form ${def.id} has more than six visible fields (LND-FRM-03)`);
  ctx.collect.islands.add('forms');
  const idp = `f-${def.id}`;
  const privacy = ctx.href('page:privacy');
  const email = ctx.site.supportEmail ?? 'support@ottili.one';
  const consent = def.marketingConsent
    ? html`<div class="check"><input type="checkbox" id="${idp}-mk" name="marketing" value="1"><label for="${idp}-mk">${ctx.t('form.consent.marketing')}</label></div>`
    : '';
  return html`<form class="form" method="post" action="/api/forms/${def.id}" data-form="${def.id}" data-locale="${ctx.locale}" data-m-required="${ctx.t('form.error.required')}" data-m-email="${ctx.t('form.error.email')}" data-m-service="${ctx.t('form.error.service', { email })}" data-m-rate="${ctx.t('form.error.rate')}" data-m-success="${ctx.t('form.success.title')} ${ctx.t('form.success.body', { receipt: '{receipt}' })}" data-m-confirm="${ctx.t('form.success.title')} ${ctx.t('form.success.confirm')}" novalidate>
    <div class="error-summary" role="alert" tabindex="-1" hidden data-error-summary><p class="b">${ctx.t('form.error.summary')}</p><ul></ul></div>
    <div class="status" role="status" aria-live="polite" data-form-status></div>
    <input type="hidden" name="locale" value="${ctx.locale}"><input type="hidden" name="page" value="${ctx.page.page_id}"><input type="hidden" name="ft" value="" data-ft>
    ${(p.hidden ? Object.entries(p.hidden) : []).map(([k, v]) => html`<input type="hidden" name="${k}" value="${v as string}">`)}
    <div class="hp" aria-hidden="true"><label>${ctx.t('form.honeypot')}<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    ${visible.map((f) => fieldControl(ctx, f, `${idp}-${f.name}`, p.options?.[f.name]))}
    ${consent}
    <p class="help" id="${idp}-help">${raw(esc(ctx.t('form.consent.processing')))} <a class="link" href="${privacy}">${ctx.t('form.privacyLink')}</a></p>
    <div class="row"><button class="btn btn-primary btn-lg" type="submit" data-label="${ctx.t(def.submit)}" data-busy="${ctx.t('form.sending')}">${ctx.t(def.submit)}</button></div>
    <p class="help form-alt">${ctx.t('form.alt', { email })}</p>
  </form>`;
}

/** B29 StatusPulse: latest release and system status. Renders nothing while neither projection has data. */
export function statusPulse(ctx: RenderContext, p: BlockProps): SafeHtml {
  const st = ctx.data.status;
  const rel = ctx.data.releases?.[0];
  if ((!st || !st.as_of) && !rel) return raw('');
  const stale = !st || statusIsStale(st.as_of);
  return html`<div class="pulse">${st && st.as_of ? html`<span class="pulse-i"><span class="sdot ${stale ? 'stale' : st.state}" aria-hidden="true"></span>${stale ? ctx.t('st.stale') : ctx.t('st.' + st.state)} <span class="faint">${ctx.t('st.updated', { time: formatTime(st.as_of, ctx.locale) })}</span></span>` : ''}${rel ? html`<span class="pulse-i">${rel.version} · ${formatDate(rel.date, ctx.locale)} · ${ctx.tx(rel.summary)}</span>` : ''}${ctx.site.hasStatusPage ? html`<a class="link" href="${ctx.href('page:status')}">${ctx.t('st.link')}</a>` : ''}</div>`;
}
