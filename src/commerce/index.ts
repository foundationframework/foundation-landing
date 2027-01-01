/**
 * Commerce logic (chapter 18): derived calls to action, plan selection, price display, checkout hand-off,
 * usage estimates and staleness rules. Pure functions of the pricing projection; no payment fields (LND-COM-06).
 */
import type { BillingStatus, Locale, ModelRecord, Plan, PricingProjection } from '../types.js';
import { formatMoney } from '../i18n/format.js';

export interface DerivedAction { primary: string; secondary: string }

/** 12.4: the label is derived from the billing status; authors never type a CTA label (LND-VOI-04). Returns catalog keys. */
export function deriveAction(status: BillingStatus, free = false): DerivedAction {
  switch (status) {
    case 'purchasable': return { primary: free ? 'cta.start_free' : 'cta.choose_plan', secondary: 'cta.see_pricing' };
    case 'pilot': return { primary: 'cta.join_pilot', secondary: 'cta.learn_more' };
    // 12.4 names "Demo ansehen" (plays a video). No demo video is published, so the form-based demo request stands in.
    case 'contact_sales': return { primary: 'cta.talk_sales', secondary: 'cta.request_demo' };
    case 'not_yet_sold': return { primary: 'cta.notify', secondary: 'cta.learn_more' };
    case 'deprecated': return { primary: 'cta.replacement', secondary: 'cta.migration_guide' };
  }
}

/** 18.2: a product that is sold needs no chip (D-026). Returns a catalog key and an intent, or null. */
export function statusChip(status: BillingStatus): { key: string; intent: 'info' | 'pending' | 'warning' } | null {
  switch (status) {
    case 'purchasable': return null;
    case 'pilot': return { key: 'chip.pilot', intent: 'info' };
    case 'contact_sales': return { key: 'chip.contact_sales', intent: 'info' };
    case 'not_yet_sold': return { key: 'chip.not_yet_sold', intent: 'pending' };
    case 'deprecated': return { key: 'chip.deprecated', intent: 'warning' };
  }
}

export function plansOf(pricing: PricingProjection | undefined, productId: string): Plan[] {
  return (pricing?.plans ?? []).filter((p) => p.product_id === productId);
}

/** The plan a header or hero action points at: the free plan if there is one, otherwise the cheapest purchasable plan. */
export function entryPlan(pricing: PricingProjection | undefined, productId: string): Plan | undefined {
  const plans = plansOf(pricing, productId).filter((p) => p.billing_status === 'purchasable');
  const free = plans.find((p) => p.free);
  if (free) return free;
  return plans.slice().sort((a, b) => (a.price?.amount ?? Infinity) - (b.price?.amount ?? Infinity))[0];
}

/** Billing status of a product derived from its plans: purchasable if any plan is, otherwise the first plan's status. */
export function productBilling(pricing: PricingProjection | undefined, productId: string, fallback: BillingStatus, fallbackFree = false): { status: BillingStatus; free: boolean } {
  const plans = plansOf(pricing, productId);
  if (!plans.length) return { status: fallback, free: fallbackFree };
  const buy = plans.filter((p) => p.billing_status === 'purchasable');
  if (buy.length) return { status: 'purchasable', free: buy.some((p) => p.free) };
  return { status: plans[0].billing_status, free: false };
}

export type AudienceTab = 'personal' | 'team' | 'business' | 'enterprise_api';

/** Tabs derive from the audience field of each plan (LND-DDR-06). Enterprise and API share one tab on alran.ai. */
export function audienceTabs(plans: Plan[], mode: 'one' | 'audience'): Array<{ id: string; plans: Plan[] }> {
  if (mode === 'one') return [{ id: 'all', plans }];
  const order: Array<[string, Plan['audience'][]]> = [['personal', ['personal']], ['team', ['team', 'business']], ['enterprise_api', ['enterprise', 'api']]];
  return order.map(([id, auds]) => ({ id, plans: plans.filter((p) => auds.includes(p.audience)) })).filter((t) => t.plans.length > 0);
}

const ALLOWED_HANDOFF = new Set(['plan', 'interval', 'locale', 'audience', 'source']);

/** 18.6 / 23.6: Console hand-off with allowlisted parameters only and no personal data. */
export function handoffUrl(consoleOrigin: string, path: 'checkout' | 'signin' | 'signup', params: Record<string, string | undefined>): string {
  const u = new URL('/' + path, consoleOrigin);
  for (const [k, v] of Object.entries(params)) {
    if (!v) continue;
    if (!ALLOWED_HANDOFF.has(k)) throw new Error(`Hand-off parameter not allowed: ${k}`);
    u.searchParams.set(k, v);
  }
  return u.toString();
}

export function isAllowedHandoff(url: string): boolean {
  try {
    const u = new URL(url);
    for (const k of u.searchParams.keys()) if (!ALLOWED_HANDOFF.has(k)) return false;
    return !/@|token|password|email/i.test(u.search);
  } catch { return false; }
}

export interface PriceDisplay { amount: string; per: string; note: string; free: boolean; custom: boolean }

/** Price as text from the plan record. The tax note comes from the record, never from authored copy (18.4). */
export function priceDisplay(plan: Plan, locale: Locale, t: (k: string, v?: Record<string, string | number>) => string, l: (v: any) => string, tax: 'record' | 'net' | 'gross' = 'record'): PriceDisplay {
  if (plan.free) return { amount: t('pricing.free'), per: '', note: '', free: true, custom: false };
  if (!plan.price) return { amount: t('pricing.custom'), per: '', note: t('pricing.noPrice'), free: false, custom: true };
  const p = plan.price;
  const per = p.unit ? l(p.unit) : p.interval === 'month' ? t('pricing.perMonth') : p.interval === 'year' ? t('pricing.perYear') : t('pricing.perMillionTokens');
  const mode = tax === 'record' ? p.tax : tax;
  let amount = p.amount;
  if (tax !== 'record' && tax !== p.tax) amount = Math.round(tax === 'gross' ? p.amount * 1.19 : p.amount / 1.19);
  return { amount: formatMoney(amount, p.currency, locale), per, note: t(mode === 'gross' ? 'pricing.vat.gross' : 'pricing.vat.net'), free: false, custom: false };
}

/** Deterministic model cost estimate (18.5). Prices are in minor units per 1 million tokens. */
export function estimateModelCost(model: Pick<ModelRecord, 'price'>, usage: { inputTokens: number; outputTokens: number; cacheHitRate?: number }): { minor: number; formula: string } | null {
  const p = model.price;
  if (!p) return null;
  const hit = Math.min(1, Math.max(0, usage.cacheHitRate ?? 0));
  const cachedRate = p.cached_input ?? p.input;
  const cachedIn = usage.inputTokens * hit;
  const freshIn = usage.inputTokens - cachedIn;
  const minor = (freshIn * p.input + cachedIn * cachedRate + usage.outputTokens * p.output) / 1_000_000;
  return { minor: Math.round(minor), formula: '(fresh input × input price + cached input × cached price + output × output price) ÷ 1,000,000' };
}

export type Freshness = 'fresh' | 'as-of-banner' | 'contact-sales';

/** Degradation matrix (24.6, LND-TRT-09): older than 24 hours shows an as-of banner, older than 72 hours removes prices. */
export function pricingFreshness(issuedAt: string, now: Date = new Date()): Freshness {
  const hours = (now.getTime() - new Date(issuedAt).getTime()) / 3_600_000;
  if (hours > 72) return 'contact-sales';
  if (hours > 24) return 'as-of-banner';
  return 'fresh';
}

/** G13 helper: compare displayed prices with the projection. Returns mismatches. */
export function priceParity(displayed: Array<{ plan_id: string; amount: number; currency: string }>, pricing: PricingProjection): string[] {
  const errors: string[] = [];
  for (const d of displayed) {
    const plan = pricing.plans.find((p) => p.plan_id === d.plan_id);
    if (!plan) { errors.push(`plan ${d.plan_id} is not in the pricing projection`); continue; }
    if (!plan.price || plan.price.amount !== d.amount || plan.price.currency !== d.currency) errors.push(`plan ${d.plan_id}: displayed ${d.amount} ${d.currency}, catalog ${plan.price?.amount} ${plan.price?.currency}`);
  }
  return errors;
}

/** LND-COM-05 / LND-COM-08: no strikethrough without a dated discount; no unlimited for compute-bound features. */
export function lintPlan(plan: Plan, now: Date = new Date()): string[] {
  const errors: string[] = [];
  const text = JSON.stringify(plan).toLowerCase();
  if (/unlimited|unbegrenzt/.test(text)) errors.push(`${plan.plan_id}: "unlimited" is not allowed for compute-bound features`);
  if (plan.discount && new Date(plan.discount.valid_until) < now) errors.push(`${plan.plan_id}: discount expired on ${plan.discount.valid_until}`);
  if (plan.recommended && !plan.recommended.reason) errors.push(`${plan.plan_id}: recommended plans need a recorded reason`);
  return errors;
}
