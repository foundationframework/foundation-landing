import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrastGate } from '../dist/tokens/contrast.js';
import { buildBrandCss, buildTokenJson, expandAliases } from '../dist/tokens/css.js';
import { DISPLAY_BOOTSTRAP, bootstrapCspHash } from '../dist/client/display-bootstrap.js';

test('G03: every pairing meets its contrast threshold', () => {
  const g = contrastGate();
  assert.equal(g.failures.length, 0, JSON.stringify(g.failures.slice(0, 3)));
  assert.ok(g.total > 100);
});
test('G02: token output is deterministic', () => {
  assert.equal(buildBrandCss('ottili'), buildBrandCss('ottili'));
  assert.equal(buildBrandCss('alran'), buildBrandCss('alran'));
  assert.deepEqual(buildTokenJson(), buildTokenJson());
});
test('brand css re-binds the dark set on inverse sections in the brand view', () => {
  const css = buildBrandCss('alran');
  assert.match(css, /\[data-theme="brand"\] \[data-tone="inverse"\]\{--ot-color-surface-canvas:#050A16/);
  assert.match(css, /--ot-color-text-primary:#050A16/); // light set ink
});
test('shipped CSS has no unexpanded aliases and no colour literals outside tokens', () => {
  const css = readFileSync(new URL('../dist/styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /var\(--canvas[,)]/);
  assert.doesNotMatch(css, /var\(--text-primary[,)]/);
  const literals = css.replace(/url\([^)]*\)/g, '').match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
  assert.ok(literals.length === 0, 'colour literals in component CSS: ' + literals.slice(0, 5).join(', '));
});
test('display bootstrap is at most 400 bytes and hashable for CSP', async () => {
  assert.ok(new TextEncoder().encode(DISPLAY_BOOTSTRAP).length <= 400);
  assert.match(await bootstrapCspHash(), /^'sha256-[A-Za-z0-9+/=]+'$/);
});
test('expandAliases rewrites only known names', () => {
  assert.equal(expandAliases('a{color:var(--text-primary);--x:var(--local)}'), 'a{color:var(--ot-color-text-primary);--x:var(--local)}');
});
