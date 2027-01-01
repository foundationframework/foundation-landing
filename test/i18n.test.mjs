import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromeCatalogs, chromeCatalogDu, validateCatalogs, createTranslator, formatIcu, formatMoney, typo, pseudoLocalize, resolveDeep } from '../dist/i18n/index.js';

test('G08: German and English catalogs have the same keys and variables, and valid ICU', () => {
  assert.deepEqual(validateCatalogs(chromeCatalogs.en, chromeCatalogs.de), []);
});
test('informal overrides only touch existing keys', () => {
  for (const k of Object.keys(chromeCatalogDu)) assert.ok(k in chromeCatalogs.de, k);
});
test('translator throws on a missing key (no production fallback)', () => {
  const t = createTranslator({ locale: 'en' });
  assert.throws(() => t('does.not.exist'), /Missing message key/);
  assert.equal(t('u.search'), 'Search');
});
test('du overrides apply for alran in German', () => {
  const sie = createTranslator({ locale: 'de', address: 'sie' });
  const du = createTranslator({ locale: 'de', address: 'du' });
  assert.notEqual(sie('pal.try'), du('pal.try'));
});
test('ICU plural', () => {
  assert.equal(formatIcu('{n, plural, one {# result} other {# results}}', { n: 1 }, 'en'), '1 result');
  assert.equal(formatIcu('{n, plural, one {# result} other {# results}}', { n: 3 }, 'en'), '3 results');
  assert.throws(() => formatIcu('{x}', {}, 'en'));
});
test('money: German 29 € after the number, English €29 before', () => {
  assert.match(formatMoney(2900, 'EUR', 'de'), /^29\s€$/);
  assert.match(formatMoney(2900, 'EUR', 'en'), /^€29$/);
  assert.match(formatMoney(2950, 'EUR', 'en'), /^€29\.50$/);
});
test('typography: non-breaking space before units and in abbreviations', () => {
  assert.equal(typo('12 % mehr, 5 MB, z. B. so', 'de'), '12 % mehr, 5 MB, z. B. so');
});
test('resolveDeep picks the locale and fails on a missing one', () => {
  assert.deepEqual(resolveDeep({ a: { de: 'x', en: 'y' }, b: [{ de: '1', en: '2' }] }, 'en'), { a: 'y', b: ['2'] });
  assert.throws(() => resolveDeep({ a: { de: 'x' } }, 'en'), /Missing en/);
});
test('pseudo-localization adds about 40 percent', () => {
  const s = 'Choose a plan today';
  assert.ok(pseudoLocalize(s).length >= s.length * 1.35);
});
