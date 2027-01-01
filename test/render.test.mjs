import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html, esc, raw, richText, safeUrl, attrs } from '../dist/render/html.js';
import { renderMarkdown } from '../dist/content/markdown.js';
import { lintText, lintLength, readability, isTitleCase } from '../dist/content/lint.js';

test('html escapes interpolations and passes SafeHtml through', () => {
  const evil = '<img src=x onerror=alert(1)>';
  assert.equal(html`<p>${evil}</p>`.toString(), '<p>&lt;img src=x onerror=alert(1)&gt;</p>');
  assert.equal(html`<p>${raw('<b>x</b>')}</p>`.toString(), '<p><b>x</b></p>');
  assert.equal(html`${[html`<i>a</i>`, 'b<']}`.toString(), '<i>a</i>b&lt;');
});
test('unsafe URLs are neutralised', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '#');
  assert.equal(safeUrl('JaVaScRiPt:alert(1)'), '#');
  assert.equal(safeUrl('/de/hq'), '/de/hq');
  assert.equal(attrs({ href: 'javascript:x' }).toString(), ' href="#"');
});
test('richText supports bold, code and links only', () => {
  const out = richText('**a** `b` [c](https://example.com) <script>', (r) => r).toString();
  assert.match(out, /<strong>a<\/strong>/);
  assert.match(out, /rel="noopener"/);
  assert.doesNotMatch(out, /<script>/);
});
test('markdown subset never emits raw HTML', () => {
  const r = renderMarkdown('# T\n\n<script>alert(1)</script>\n\n- [x](javascript:alert(1))\n\n| a | b |\n|---|---|\n| 1 | 2 |', {});
  assert.doesNotMatch(r.html.toString(), /<script>/);
  assert.doesNotMatch(r.html.toString(), /href="javascript/);
  assert.match(r.html.toString(), /<table/);
  assert.equal(r.toc.length, 1);
});
test('content lint flags banned phrases, legacy names, brand case and jargon', () => {
  const f = lintText('Our seamless Rooke database. Alran is great!', { locale: 'en', brand: 'alran' });
  const rules = new Set(f.map((x) => x.rule));
  for (const r of ['banned-phrase', 'legacy-name', 'brand-case', 'jargon']) assert.ok(rules.has(r), r);
});
test('length limits: meta description is a hard limit', () => {
  assert.equal(lintLength('x'.repeat(100), 'meta-description')[0].severity, 'error');
  assert.equal(lintLength('x'.repeat(130), 'meta-description').length, 0);
  assert.equal(lintLength('x'.repeat(80), 'h1')[0].severity, 'warning');
});
test('readability and title case helpers', () => {
  assert.ok(readability('Short text. It is easy to read.', 'en').grade < 8);
  assert.equal(isTitleCase('Your Business And Your Content In One System'), true);
  assert.equal(isTitleCase('Your business and your content in one system'), false);
});
