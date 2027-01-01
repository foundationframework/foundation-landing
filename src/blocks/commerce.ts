/**
 * Commerce and models family (B21 to B25). Prices, limits, status and terms render only from the pricing and model projections.
 */
import { attrs, cx, esc, html, raw, type SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import { audienceTabs, deriveAction, estimateModelCost, plansOf, priceDisplay, statusChip } from '../commerce/index.js';
import { formatDate, formatMoney, formatNumber } from '../i18n/format.js';
import { tierGlyph } from '../patterns/index.js';
import type { BlockProps, ModelRecord, Plan, RenderContext } from '../types.js';
import { chipFor, uid } from './shared.js';

function planHref(ctx: RenderContext, plan: Plan, kind: 'checkout' | 'contact' | 'notify'): string {
  if (kind === 'checkout') return `console:checkout:${plan.plan_id}:${plan.price?.interval === 'year' ? 'year' : 'month'}:${plan.audience === 'personal' ? 'personal' : 'team'}`;
  if (kind === 'notify') return `page:notify-${plan.product_id}`;
  return 'page:contact';
}

function planCard(ctx: RenderContext, plan: Plan, o: { compact?: boolean; taxToggle?: boolean }): SafeHtml {
  const net = plan.price?.tax === 'net';
  const pd = priceDisplay(plan, ctx.locale, ctx.t, (v) => ctx.l(v));
  const pdGross = net && plan.price ? priceDisplay(plan, ctx.locale, ctx.t, (v) => ctx.l(v), 'gross') : undefined;
  const d = deriveAction(plan.billing_status, !!plan.free);
  const href = plan.billing_status === 'purchasable' ? planHref(ctx, plan, 'checkout') : plan.billing_status === 'not_yet_sold' || plan.billing_status === 'pilot' ? planHref(ctx, plan, 'notify') : planHref(ctx, plan, 'contact');
  const chip = statusChip(plan.billing_status);
  ctx.collect.plans.add(plan.plan_id);
  const price = pd.free || pd.custom
    ? html`<span class="big">${pd.amount}</span>`
    : o.taxToggle && pdGross
      ? html`<span class="big px px-net">${pd.amount}</span><span class="big px px-gross">${pdGross.amount}</span>`
      : html`<span class="big">${pd.amount}</span>`;
  const note = pd.free || pd.custom ? pd.note : o.taxToggle && pdGross ? html`<span class="px px-net">${pd.note}</span><span class="px px-gross">${pdGross.note}</span>` : pd.note;
  const lim = plan.limits.map((x) => html`<li>${icon('minus')}<span>${ctx.rich(x)}</span></li>`);
  const caps = (plan.capabilities ?? []).map((x) => html`<li>${icon('check')}<span>${ctx.rich(x)}</span></li>`);
  const useBox = plan.usage?.included ? html`<p class="use"><span class="sub">${ctx.t('pricing.included')}</span>${ctx.rich(plan.usage.included)}${plan.usage.hard_cap ? html`<span class="cap-line">${ctx.t('pricing.hardCap')}: ${ctx.rich(plan.usage.hard_cap)}</span>` : ''}</p>` : '';
  const details = o.compact ? '' : html`${caps.length ? html`<div><p class="sub">${ctx.t('pricing.capabilities')}</p><ul class="cp">${caps}</ul></div>` : ''}`;
  return html`<article class="plan${plan.recommended ? ' rec' : ''}" data-plan-id="${plan.plan_id}" data-product-id="${plan.product_id}" data-billing="${plan.billing_status}" data-price="${plan.price?.amount ?? ''}" data-currency="${plan.price?.currency ?? ''}" aria-labelledby="pl-${plan.plan_id}">
    ${plan.recommended ? html`<span class="rec-chip chip c-accent">${ctx.t('chip.recommended')}</span>` : ''}
    <div class="ph"><h3 class="pn" id="pl-${plan.plan_id}"><span>${ctx.tx(plan.name)}</span>${chip ? chipFor(ctx, chip.key, chip.intent) : ''}</h3>
      ${plan.summary ? html`<p class="pa">${ctx.rich(plan.summary)}</p>` : ''}</div>
    <div class="pr">${price}${pd.per ? html`<span class="per">${pd.per}</span>` : ''}</div>
    <p class="bill">${note}</p>
    ${plan.discount ? html`<p class="chip c-warning">${ctx.t('pricing.discount', { percent: plan.discount.percent, date: formatDate(plan.discount.valid_until, ctx.locale) })}</p>` : ''}
    ${useBox}
    <div><p class="sub">${ctx.t('pricing.limits')}</p><ul class="lim">${lim}</ul></div>
    ${details}
    <div class="pact"><a class="btn ${plan.recommended ? 'btn-primary' : plan.billing_status === 'purchasable' ? 'btn-primary' : 'btn-secondary'}" href="${ctx.href(href)}" data-event="cta_click" data-plan-id="${plan.plan_id}">${ctx.t(d.primary)}</a></div>
  </article>`;
}

/** B21 PlanLadder: plans per audience tab (alran.ai) or per product (ottili.one), billing status chips, limits and derived actions. All tab panels stay in the DOM. */
export function planLadder(ctx: RenderContext, p: BlockProps): SafeHtml {
  const pricing = ctx.data.pricing;
  if (!pricing) return raw('');
  const ids: string[] = p.products ?? (p.product ? [p.product] : []);
  const plans = pricing.plans.filter((x) => ids.includes(x.product_id));
  if (!plans.length) return raw('');
  type Tab = { id: string; label: string; plans: Plan[]; accent?: string };
  let tabs: Tab[];
  if (p.tabs === 'product') {
    tabs = ids.map((pid) => {
      const prod = ctx.data.registry?.products.find((x) => x.id === pid);
      return { id: pid, label: prod ? ctx.tx(prod.name) : pid, plans: plansOf(ctx.data.pricing, pid), accent: prod?.accent ?? undefined };
    }).filter((t) => t.plans.length);
  } else if (p.tabs === 'audience') {
    tabs = audienceTabs(plans, 'audience').map((t) => ({ id: t.id, label: ctx.t('pricing.audience.' + t.id), plans: t.plans }));
  } else tabs = [{ id: 'all', label: '', plans }];
  const taxToggle = !!p.taxToggle && plans.some((x) => x.price?.tax === 'net');
  const id = uid(ctx, 'plans');
  const body = (list: Plan[]) => html`<div class="plans">${list.map((pl) => planCard(ctx, pl, { compact: p.compact, taxToggle }))}</div>`;
  const mkToggle = (key: string) => html`<fieldset class="rad taxrad" data-tax-toggle><legend class="vh">${ctx.t('pricing.vatToggle')}</legend><label><input type="radio" name="${key}-tax" value="net" checked><span>${ctx.t('pricing.vatNet')}</span></label><label><input type="radio" name="${key}-tax" value="gross"><span>${ctx.t('pricing.vatGross')}</span></label></fieldset>`;
  // with audience tabs the switch sits in the panels that hold net prices; personal prices are always gross
  const perPanel = taxToggle && p.tabs === 'audience';
  const toggle = taxToggle && !perPanel ? mkToggle(id) : '';
  ctx.collect.islands.add('chrome');
  if (tabs.length <= 1) {
    return html`<div class="planbox" id="${id}" data-planbox${taxToggle ? raw(' data-tax="net"') : ''}>${toggle ? html`<div class="ptabs">${toggle}</div>` : ''}${body(tabs[0]?.plans ?? plans)}</div>`;
  }
  const defaultTab = p.defaultTab ?? tabs[0].id;
  return html`<div class="planbox" id="${id}" data-planbox data-tabs${taxToggle ? raw(' data-tax="net"') : ''}>
    <div class="ptabs">
      <div class="segp" role="tablist" aria-label="${ctx.tx(p.tabsLabel)}">
        ${tabs.map((t) => html`<a role="tab" id="${id}-t-${t.id}" href="#${id}-p-${t.id}" aria-controls="${id}-p-${t.id}" aria-selected="${t.id === defaultTab ? 'true' : 'false'}" tabindex="${t.id === defaultTab ? 0 : -1}">${t.label}</a>`)}
      </div>
      ${toggle}
    </div>
    ${tabs.map((t) => html`<div class="tabpanel" role="tabpanel" id="${id}-p-${t.id}" aria-labelledby="${id}-t-${t.id}"${t.accent ? html` data-ac="${t.accent}"` : ''}${t.id === defaultTab ? '' : ' data-inactive'}><h3 class="vh">${t.label}</h3>${perPanel && t.plans.some((x) => x.price?.tax === 'net') ? html`<div class="ptabs">${mkToggle(id + '-' + t.id)}</div>` : ''}${body(t.plans)}</div>`)}
  </div>`;
}

/** Plan comparison table from the projection: every limit listed (T08). */
export function planTable(ctx: RenderContext, p: BlockProps): SafeHtml {
  const pricing = ctx.data.pricing;
  if (!pricing) return raw('');
  const ids: string[] = p.products ?? [p.product];
  const plans = pricing.plans.filter((x) => ids.includes(x.product_id));
  if (!plans.length) return raw('');
  const rows: Array<[string, (pl: Plan) => SafeHtml]> = [
    [ctx.t('common.price'), (pl) => { const d = priceDisplay(pl, ctx.locale, ctx.t, (v) => ctx.l(v)); return html`${d.amount} ${d.per} <span class="faint">${d.note}</span>`; }],
    [ctx.t('pricing.included'), (pl) => (pl.usage?.included ? ctx.rich(pl.usage.included) : raw('—'))],
    [ctx.t('pricing.hardCap'), (pl) => (pl.usage?.hard_cap ? ctx.rich(pl.usage.hard_cap) : raw('—'))],
    ...(plans.some((pl) => pl.usage?.overage) ? [[ctx.t('pricing.overage'), (pl: Plan) => (pl.usage?.overage ? ctx.rich(pl.usage.overage) : raw('—'))] as [string, (pl: Plan) => SafeHtml]] : []),
    [ctx.t('pricing.limits'), (pl) => html`<ul class="plain">${pl.limits.map((x) => html`<li>${ctx.rich(x)}</li>`)}</ul>`]
  ];
  return html`<div class="tbl-w" tabindex="0" role="region" aria-label="${ctx.t('pricing.compare')}"><table class="tbl"><caption class="vh">${ctx.t('pricing.compare')}</caption><thead><tr><th scope="col">${ctx.t('pricing.plan')}</th>${plans.map((pl) => html`<th scope="col">${ctx.tx(pl.name)}</th>`)}</tr></thead><tbody>${rows.map(([k, f]) => html`<tr><th scope="row">${k}</th>${plans.map((pl) => html`<td>${f(pl)}</td>`)}</tr>`)}</tbody></table></div>`;
}

/**
 * B22 UsageCalculator. `meter` shows allowance, estimate and hard cap in one bar from numbers in the plan record;
 * `models` estimates a token bill from priced models and renders its formula as a receipt. Without priced models it renders
 * the `empty` state (15.1). Stores nothing.
 */
export function usageCalculator(ctx: RenderContext, p: BlockProps): SafeHtml {
  if (p.variant === 'models') {
    const models = (ctx.data.models?.models ?? []).filter((m) => m.price);
    if (!models.length) return html`<p class="muted">${ctx.rich(p.emptyText)}</p>`;
    ctx.collect.islands.add('calc');
    const m0 = models[0];
    const est = estimateModelCost(m0, { inputTokens: 1_000_000, outputTokens: 200_000, cacheHitRate: 0.5 });
    return html`<form class="calc" data-calc><output aria-live="polite">${est ? formatMoney(est.minor, m0.price!.currency, ctx.locale) : ''}</output></form>`;
  }
  const { used = 0, included = 0, estimate = 0, cap = 0 } = p as Record<string, number>;
  const max = Math.max(cap, estimate, included, used) || 1;
  const pc = (n: number) => Math.round((n / max) * 20) * 5;
  return html`<div class="meter" role="group" aria-label="${ctx.tx(p.label)}">
    <div class="m-track"><span class="m-inc w${pc(included)}"></span><span class="m-use w${pc(used)}${used > included ? ' over' : ''}"></span><span class="m-cap"></span></div>
    <div class="m-row">
      <div class="k"><span>${ctx.tx(p.usedLabel)}</span><strong>${formatNumber(used, ctx.locale)}</strong></div>
      <div class="k"><span>${ctx.tx(p.estimateLabel)}</span><strong>${formatNumber(estimate, ctx.locale)}</strong></div>
      <div class="k"><span>${ctx.t('pricing.hardCap')}</span><strong>${formatNumber(cap, ctx.locale)}</strong></div>
    </div>
  </div>`;
}

/** B23 ModelTable: alran tiers with glyph, role, context, price per million tokens and status. Tier glyphs imply no performance claim (LND-MOD-07). */
export function modelTable(ctx: RenderContext, p: BlockProps): SafeHtml {
  const models = ctx.data.models?.models ?? [];
  if (!models.length) return raw('');
  const order = ['pico', 'vale', 'cairn', 'spire'];
  const rows = models.slice().sort((a, b) => order.indexOf(a.tier) - order.indexOf(b.tier));
  const name = (m: ModelRecord) => m.tier.charAt(0).toUpperCase() + m.tier.slice(1);
  const status = (m: ModelRecord) => {
    const chip = statusChip(m.billing_status);
    return chip ? chipFor(ctx, chip.key, chip.intent) : html`<span class="chip c-success">${ctx.t('chip.' + m.status)}</span>`;
  };
  const price = (m: ModelRecord) => (m.price ? html`<span class="tab">${formatMoney(m.price.input, m.price.currency, ctx.locale)} / ${formatMoney(m.price.output, m.price.currency, ctx.locale)}</span>` : html`<span class="faint">—</span>`);
  const link = (m: ModelRecord) => (p.detailPages ? html`<a class="link" href="${ctx.href('page:model-' + m.tier)}">${ctx.t('model.card')}</a>` : '');
  return html`<div class="tiers-wrap"><table class="tiers tbl" aria-label="${ctx.tx(p.caption)}"><thead><tr><th scope="col">${ctx.t('model.tier')}</th><th scope="col">${ctx.t('model.role')}</th><th scope="col" class="a-end">${ctx.t('model.context')}</th><th scope="col" class="a-end">${ctx.t('model.price')}</th><th scope="col">${ctx.t('model.status')}</th></tr></thead><tbody>
  ${rows.map((m) => html`<tr data-model-id="${m.model_id}"><th scope="row"><span class="tier-name">${tierGlyph(m.tier, 28)}<span>${name(m)}</span></span></th><td>${ctx.tx(m.role)}</td><td class="a-end tab">${m.context_tokens ? formatNumber(m.context_tokens, ctx.locale) : html`<span class="faint">—</span>`}</td><td class="a-end">${price(m)}</td><td>${status(m)} ${link(m)}</td></tr>`)}
  </tbody></table></div><p class="t-cap faint tier-cap">${ctx.t('model.glyphNote')}</p>`;
}

/** B24 ModelCard: a model card without Limitations or a base-model disclosure fails the build (LND-MOD-02). */
export function modelCard(ctx: RenderContext, p: BlockProps): SafeHtml {
  if (!p.limitations) throw new Error(`${ctx.page.page_id}: a model card needs an authored Limitations section (LND-MOD-02)`);
  if (!p.baseModel) throw new Error(`${ctx.page.page_id}: a model card needs a base-model disclosure (LND-MOD-02)`);
  const m = ctx.data.models?.models.find((x) => x.model_id === p.model);
  if (!m) throw new Error(`${ctx.page.page_id}: unknown model ${p.model}`);
  return html`<div class="mcard"><dl class="kv"><dt>${ctx.t('model.tier')}</dt><dd>${m.tier}</dd><dt>${ctx.t('model.context')}</dt><dd>${m.context_tokens ? formatNumber(m.context_tokens, ctx.locale) : '—'}</dd></dl>
  <h3 class="t-h3">${ctx.tx(p.limitationsLabel)}</h3><p>${ctx.rich(p.limitations)}</p>
  <h3 class="t-h3">${ctx.tx(p.baseModelLabel)}</h3><p>${ctx.rich(p.baseModel)}</p></div>`;
}

/** B25 IntegrationGrid: integration families by registry entry. Third-party logos only with a permission flag (LND-IMG-07); no count without a claim (OD-25). */
export function integrationGrid(ctx: RenderContext, p: BlockProps): SafeHtml {
  const items = (p.items ?? ctx.data.integrations ?? []) as Array<{ id: string; family: any; description: any; status: string; icon?: string }>;
  if (!items.length) return raw('');
  return html`<ul class="intgrid">${items.map((i) => html`<li class="card sunk" data-integration-id="${i.id}"><span class="ic">${icon(i.icon ?? 'plug')}</span><h3 class="t-h4">${ctx.tx(i.family)}</h3><p class="muted">${ctx.rich(i.description)}</p>${i.status && i.status !== 'live' ? chipFor(ctx, i.status === 'planned' ? 'chip.planned' : 'chip.' + i.status, 'pending') : ''}</li>`)}</ul>`;
}
