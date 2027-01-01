import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveAction, statusChip, handoffUrl, isAllowedHandoff, priceDisplay, audienceTabs, pricingFreshness, lintPlan, estimateModelCost, entryPlan } from '../dist/commerce/index.js';

test('12.4: calls to action derive from the billing status', () => {
  assert.equal(deriveAction('purchasable', true).primary, 'cta.start_free');
  assert.equal(deriveAction('purchasable', false).primary, 'cta.choose_plan');
  assert.equal(deriveAction('pilot').primary, 'cta.join_pilot');
  assert.equal(deriveAction('contact_sales').primary, 'cta.talk_sales');
  assert.equal(deriveAction('not_yet_sold').primary, 'cta.notify');
  assert.equal(deriveAction('deprecated').primary, 'cta.replacement');
});
test('D-026: a product that is sold carries no chip', () => {
  assert.equal(statusChip('purchasable'), null);
  assert.equal(statusChip('not_yet_sold').key, 'chip.not_yet_sold');
});
test('hand-off URLs carry allowlisted parameters only (23.6)', () => {
  const u = handoffUrl('https://console.example.test', 'checkout', { plan: 'hq_free', interval: 'month', locale: 'de', source: 'pricing' });
  assert.equal(isAllowedHandoff(u), true);
  assert.throws(() => handoffUrl('https://console.example.test', 'checkout', { email: 'a@b.c' }), /not allowed/);
  assert.equal(isAllowedHandoff('https://console.example.test/checkout?plan=x&email=a@b.c'), false);
});
test('price display: tax note comes from the record, gross toggle computes 19 percent', () => {
  const t = (k) => ({ 'pricing.vat.net': 'excl. VAT', 'pricing.vat.gross': 'incl. VAT', 'pricing.perMonth': 'per month' }[k] ?? k);
  const plan = { plan_id: 'p', product_id: 'x', name: 'P', audience: 'business', billing_status: 'purchasable', price: { amount: 10000, currency: 'EUR', interval: 'month', tax: 'net' }, limits: [] };
  const net = priceDisplay(plan, 'en', t, (v) => v);
  assert.equal(net.note, 'excl. VAT'); assert.match(net.amount, /€100/);
  const gross = priceDisplay(plan, 'en', t, (v) => v, 'gross');
  assert.equal(gross.note, 'incl. VAT'); assert.match(gross.amount, /€119/);
});
test('audience tabs derive from plan audience (LND-DDR-06)', () => {
  const p = (a) => ({ plan_id: a, product_id: 'x', name: a, audience: a, billing_status: 'purchasable', price: null, limits: [] });
  const tabs = audienceTabs([p('personal'), p('team'), p('enterprise'), p('api')], 'audience');
  assert.deepEqual(tabs.map((t) => t.id), ['personal', 'team', 'enterprise_api']);
  assert.equal(tabs[2].plans.length, 2);
});
test('staleness: 24 h banner, 72 h removes prices (LND-TRT-09)', () => {
  const now = new Date('2026-10-08T12:00:00Z');
  assert.equal(pricingFreshness('2026-10-08T00:00:00Z', now), 'fresh');
  assert.equal(pricingFreshness('2026-10-06T23:00:00Z', now), 'as-of-banner');
  assert.equal(pricingFreshness('2026-10-04T00:00:00Z', now), 'contact-sales');
});
test('plan lint rejects "unlimited" and expired discounts', () => {
  const base = { plan_id: 'p', product_id: 'x', name: 'P', audience: 'business', billing_status: 'purchasable', price: null };
  assert.equal(lintPlan({ ...base, limits: ['Unlimited AI'] }).length, 1);
  assert.equal(lintPlan({ ...base, limits: [], discount: { percent: 10, valid_until: '2020-01-01' } }).length, 1);
});
test('model cost estimate is deterministic and visible', () => {
  const r = estimateModelCost({ price: { input: 100, output: 400, cached_input: 10, currency: 'EUR', tax: 'net' } }, { inputTokens: 1_000_000, outputTokens: 500_000, cacheHitRate: 0.5 });
  assert.equal(r.minor, Math.round((500_000 * 100 + 500_000 * 10 + 500_000 * 400) / 1_000_000));
});
test('entry plan prefers the free plan', () => {
  const pricing = { revision: 1, as_of: 'x', currency_default: 'EUR', plans: [{ plan_id: 'b', product_id: 'x', billing_status: 'purchasable', price: { amount: 100 } }, { plan_id: 'a', product_id: 'x', billing_status: 'purchasable', free: true }] };
  assert.equal(entryPlan(pricing, 'x').plan_id, 'a');
});
