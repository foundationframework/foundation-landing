import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ottili, alran, validateBrandProfile } from '../dist/brands/index.js';

test('both profiles validate against the schema', () => {
  assert.deepEqual(validateBrandProfile(ottili), []);
  assert.deepEqual(validateBrandProfile(alran), []);
});
test('unknown keys are rejected', () => {
  assert.ok(validateBrandProfile({ ...ottili, extra: 1 }).some((e) => /unknown key/.test(e)));
});
test('alran is lowercase and glass belongs to alran only (D-017, D-023)', () => {
  assert.equal(alran.name, 'alran');
  assert.ok(validateBrandProfile({ ...alran, name: 'Alran' }).some((e) => /lowercase/.test(e)));
  assert.ok(validateBrandProfile({ ...ottili, chrome: { ...ottili.chrome, glass_header: true } }).some((e) => /alran.ai only/.test(e)));
});
test('rhythm ranges follow the blueprint', () => {
  assert.deepEqual(ottili.rhythm.dark_share, { min: 0.25, max: 0.35 });
  assert.deepEqual(alran.rhythm.dark_share, { min: 0.45, max: 0.55 });
});
