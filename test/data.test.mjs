import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalize, seedEnvelope, signEnvelope, verifyEnvelope, claimStatusAt, claimsExpiringWithin, validateTrustRecords, statusIsStale } from '../dist/data/index.js';

test('canonicalize is key-order independent', () => {
  assert.equal(canonicalize({ b: 1, a: [2, { d: 1, c: 2 }] }), canonicalize({ a: [2, { c: 2, d: 1 }], b: 1 }));
});
test('an unsigned seed is reported as a seed, never as valid', async () => {
  const env = await seedEnvelope({ x: 1 }, 'ottili.projection.pricing/v1', 1, '2026-10-08T00:00:00Z', '2099-01-01T00:00:00Z');
  const r = await verifyEnvelope(env, {});
  assert.equal(r.health, 'unsigned-seed');
  assert.equal(r.ok, false);
});
test('signed envelopes verify; tampering and expiry fail (LND-TRT-01)', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const priv = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const pub = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const meta = { schema_version: 'ottili.projection.pricing/v1', revision: 7, issued_at: '2026-10-08T00:00:00Z', expires_at: '2099-01-01T00:00:00Z', key_id: 'k1' };
  const env = await signEnvelope({ plans: [1, 2] }, meta, priv);
  const ok = await verifyEnvelope(env, { trustRoot: pub, schema: meta.schema_version });
  assert.equal(ok.health, 'signed'); assert.equal(ok.ok, true);
  const tampered = { ...env, payload: { plans: [1, 3] } };
  assert.equal((await verifyEnvelope(tampered, { trustRoot: pub })).ok, false);
  const expired = await signEnvelope({ plans: [] }, { ...meta, expires_at: '2020-01-01T00:00:00Z' }, priv);
  assert.equal((await verifyEnvelope(expired, { trustRoot: pub })).ok, false);
});
test('claims expire by kind and are flagged before they do', () => {
  const c = { claim_id: 'a', kind: 'metric', text: 'x', evidence_refs: ['r'], status: 'verified', verified_at: '2026-01-01' };
  assert.equal(claimStatusAt(c, new Date('2026-02-01')), 'verified');
  assert.equal(claimStatusAt(c, new Date('2026-06-01')), 'expired');
  assert.equal(claimsExpiringWithin([c], 30, new Date('2026-03-15')).length, 1);
  assert.equal(claimStatusAt({ ...c, status: 'draft' }), 'draft');
});
test('attested and certified trust states need evidence (LND-TRU-01)', () => {
  assert.equal(validateTrustRecords([{ trust_id: 't', topic: 'x', state: 'attested', statement: 's', as_of: '2026-10-08' }]).length, 1);
  assert.equal(validateTrustRecords([{ trust_id: 't', topic: 'x', state: 'in_preparation', statement: 's', as_of: '2026-10-08' }]).length, 0);
});
test('status older than five minutes is stale', () => {
  assert.equal(statusIsStale('2026-10-08T10:00:00Z', new Date('2026-10-08T10:04:00Z')), false);
  assert.equal(statusIsStale('2026-10-08T10:00:00Z', new Date('2026-10-08T10:06:00Z')), true);
  assert.equal(statusIsStale(null), true);
});
