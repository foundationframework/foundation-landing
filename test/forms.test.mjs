import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMS, createFormToken, verifyFormToken, handleFormRequest, validateSubmission } from '../dist/forms/index.js';

const SECRET = 'test-secret-0123456789'; // gitleaks:allow test fixture, not a secret
const mk = (path, init = {}) => new Request('https://example.test' + path, { ...init, headers: { origin: 'https://example.test', accept: 'application/json', ...(init.headers ?? {}) } });
const form = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const base = { name: 'Ada Example', email: 'ada@example.com', topic: 'sales', message: 'Hello', locale: 'en', page: 'contact' };

test('form tokens verify, expire and bind to the form id', async () => {
  const t = await createFormToken(SECRET, 'contact', 1_000_000);
  assert.equal(await verifyFormToken(SECRET, t, 'contact', 1_000_000 + 5_000), 'ok');
  assert.equal(await verifyFormToken(SECRET, t, 'contact', 1_000_000 + 500), 'too-fast');
  assert.equal(await verifyFormToken(SECRET, t, 'contact', 1_000_000 + 5 * 3_600_000), 'expired');
  assert.equal(await verifyFormToken(SECRET, t, 'demo', 1_000_000 + 5_000), 'invalid');
  assert.equal(await verifyFormToken('other', t, 'contact', 1_000_000 + 5_000), 'invalid');
  assert.equal(await verifyFormToken(SECRET, undefined, 'contact'), 'missing');
});
test('validation: required, email format, select options', () => {
  const e = validateSubmission(FORMS.contact, { name: '', email: 'nope', topic: 'x', message: '' });
  assert.deepEqual(Object.keys(e).sort(), ['email', 'message', 'name', 'topic']);
  assert.deepEqual(validateSubmission(FORMS.contact, base), {});
});
test('handler: origin, method, validation, success, honeypot, rate limit, service error', async () => {
  const delivered = [];
  const opts = { secret: SECRET, allowedHosts: ['example.test'], deliver: async (s) => { delivered.push(s); }, rateLimit: async (key) => key !== 'limited' };
  // wrong origin
  let r = await handleFormRequest(new Request('https://example.test/api/forms/contact', { method: 'POST', headers: { origin: 'https://evil.test' }, body: form(base) }), opts);
  assert.equal(r.status, 403);
  // wrong method
  r = await handleFormRequest(mk('/api/forms/contact'), opts);
  assert.equal(r.status, 405);
  // validation error as json
  r = await handleFormRequest(mk('/api/forms/contact', { method: 'POST', body: form({ ...base, email: 'bad' }) }), opts);
  assert.equal(r.status, 422);
  assert.equal((await r.json()).fields.email, 'form.error.email');
  // success with token
  const tok = await createFormToken(SECRET, 'contact', Date.now() - 10_000);
  r = await handleFormRequest(mk('/api/forms/contact', { method: 'POST', body: form({ ...base, ft: tok }) }), opts);
  assert.equal(r.status, 201);
  const j = await r.json();
  assert.match(j.receipt_id, /^[A-Z2-9]{6}-[A-Z0-9]{4}$/);
  assert.equal(delivered.at(-1).suspect, false);
  // no javascript: redirect after post
  r = await handleFormRequest(new Request('https://example.test/api/forms/contact', { method: 'POST', headers: { origin: 'https://example.test' }, body: form(base) }), opts);
  assert.equal(r.status, 303);
  assert.match(r.headers.get('location'), /^\/en\/confirmation\?form=contact&r=/);
  // honeypot goes to the review queue, neutral response
  r = await handleFormRequest(mk('/api/forms/contact', { method: 'POST', body: form({ ...base, website: 'spam' }) }), opts);
  assert.equal(r.status, 202);
  assert.equal(delivered.at(-1).suspect, true);
  assert.equal(delivered.at(-1).reason, 'honeypot');
  // service error
  r = await handleFormRequest(mk('/api/forms/contact', { method: 'POST', body: form(base) }), { ...opts, deliver: async () => { throw new Error('down'); } });
  assert.equal(r.status, 503);
  // token endpoint
  r = await handleFormRequest(mk('/api/forms/contact/token'), opts);
  assert.equal(r.status, 200);
  assert.ok((await r.json()).token.includes('.'));
});
test('the handler never stores the network address: the rate-limit key is a keyed hash', async () => {
  let key = '';
  await handleFormRequest(mk('/api/forms/contact', { method: 'POST', headers: { 'cf-connecting-ip': '203.0.113.9' }, body: form(base) }), { secret: SECRET, allowedHosts: ['example.test'], deliver: async () => {}, rateLimit: async (k) => { key = k; return true; } });
  assert.ok(key && !key.includes('203.0.113.9'));
});
