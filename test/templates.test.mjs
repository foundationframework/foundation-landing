import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPage, validatePageSpec, TEMPLATES } from '../dist/templates/index.js';
import { checkHtml, internalLinks } from '../dist/testing/index.js';
import { htmlToMarkdown } from '../dist/seo/index.js';
import { renderScene, SCENE_IDS, checkSyntheticData } from '../dist/product-frame/index.js';
import { makeEnv, ottili, alran } from './helpers.mjs';

test('catalog has 35 templates', () => { assert.equal(Object.keys(TEMPLATES).length, 35); });

for (const [name, brand] of [['ottili', ottili], ['alran', alran]]) {
  for (const locale of ['de', 'en']) {
    test(`renders home and pricing for ${name} in ${locale} without static findings`, () => {
      const env = makeEnv(brand);
      for (const id of ['home', 'pricing']) {
        const page = renderPage(env, env.pages.get(id), locale);
        const findings = checkHtml(page.html, { origin: env.site.origin }).filter((f) => f.severity === 'error');
        assert.deepEqual(findings, [], `${id}: ` + JSON.stringify(findings));
        assert.match(page.html, new RegExp(`<html lang="${locale}" data-brand="${brand.id}"`));
        assert.match(page.html, /<link rel="canonical" href="https:\/\/example\.test\/(de|en)/);
        assert.match(page.html, /hreflang="x-default"/);
        assert.ok(page.markdown.includes('---\ntitle:'));
        // every internal link resolves to a known page path
        const known = new Set([...env.pages.values()].flatMap((p) => Object.values(p.path)));
        for (const l of internalLinks(page.html, env.site.origin)) assert.ok(known.has(l) || l.endsWith('.md') || l.startsWith('/assets') || l.startsWith('/favicon') || l.startsWith('/apple') || l.startsWith('/manifest') || l.startsWith('/search') || l === '/' + locale + '/search', `${id}: unresolved link ${l}`);
      }
    });
  }
}

test('ottili has a solid bar and no glass; alran has the pill and glass (D-023)', () => {
  const o = renderPage(makeEnv(ottili), makeEnv(ottili).pages.get('home'), 'en');
  const a = renderPage(makeEnv(alran), makeEnv(alran).pages.get('home'), 'en');
  assert.match(o.html, /data-form="bar" data-mat="solid"/);
  assert.match(a.html, /data-form="pill" data-mat="frosted"/);
  assert.match(a.html, /class="dust-fx"/);
  assert.doesNotMatch(o.html, /dust-fx/);
  assert.match(a.html, /<symbol id="ol-dust"/);
});
test('hero primary action: derived chip rules, plan prices come from the projection', () => {
  const env = makeEnv(ottili);
  const page = renderPage(env, env.pages.get('pricing'), 'de');
  assert.match(page.html, /data-plan-id="hq_growth"[^>]*data-price="11900"/);
  assert.match(page.html, /zzgl\. USt\./);
  assert.match(page.html, /console\.example\.test\/checkout\?plan=hq_growth/);
});
test('validatePageSpec: missing required block, rhythm violation, reading page with inverse', () => {
  const env = makeEnv(ottili);
  const home = env.pages.get('home');
  const missing = { ...home, blocks: home.blocks.filter((b) => b.type !== 'ctaBand') };
  assert.ok(validatePageSpec(missing).some((e) => /requires block ctaBand/.test(e)));
  const same = { ...home, blocks: [home.blocks[0], { ...home.blocks[1], tone: 'canvas' }, ...home.blocks.slice(2)] };
  assert.ok(validatePageSpec(same).some((e) => /share the tone canvas/.test(e)));
  const bad = { ...home, blocks: [...home.blocks.slice(0, 3), { ...home.blocks[3], tone: 'canvas' }] };
  assert.ok(validatePageSpec(bad).some((e) => /sections 3 .* and 4 .* share the tone canvas|share the tone canvas/.test(e)));
});
test('a draft legal document does not render on a production build (LND-TRU-03)', () => {
  const env = makeEnv(ottili);
  env.preview = false;
  const spec = { page_id: 'imprint', template: 'T26', path: { de: '/de/imprint', en: '/en/imprint' }, title: { de: 'Impressum', en: 'Imprint' }, description: { de: 'x'.repeat(130), en: 'x'.repeat(130) }, updated: '2026-10-08', reading: true,
    blocks: [{ type: 'legalDocument', tone: 'canvas', props: { document: { doc_id: 'imprint', type: 'imprint', locale: 'de', version: '0.1', effective_from: '2026-10-08', status: 'in_review', owner: 'Owner', title: 'Impressum', body: '## A\n\ntext' } } }] };
  env.pages.set('imprint', spec);
  assert.throws(() => renderPage(env, spec, 'de'), /must not render on a production build/);
  env.preview = true;
});
test('all synthetic scenes render in both locales, are inert and synthetic (LND-PFR-02)', () => {
  for (const id of SCENE_IDS) for (const loc of ['de', 'en']) {
    const s = renderScene(id, loc, { markers: true });
    assert.ok(s.label.length > 20, id);
    assert.doesNotMatch(s.html, /<(a|button|input|select|textarea)\b/, id + ' must be inert');
    assert.doesNotMatch(s.html, /\sstyle="/, id);
    assert.deepEqual(checkSyntheticData(s.html.replace(/<[^>]+>/g, ' ')), [], id);
  }
});
test('markdown twin reads list items, numbered steps and link cards as text, not as run-together words', () => {
  const li = htmlToMarkdown('<ul class="rows"><li class="row-item"><div class="ri-t"><h3 class="t-h4">Shared inbox</h3></div><p>Emails become tickets.</p></li></ul>');
  assert.match(li, /- \*\*Shared inbox\.\*\* Emails become tickets\./);
  const ol = htmlToMarkdown('<ol class="stepgrid"><li><span class="cn">01</span><h3>Contact</h3><p>A request arrives.</p></li><li><h3>Offer</h3><p>Prices come from the catalog.</p></li></ol>');
  assert.match(ol, /1\. \*\*Contact\.\*\* A request arrives\./); assert.match(ol, /2\. \*\*Offer\.\*\* Prices/);
  const cards = htmlToMarkdown('<div class="lcards"><a class="card lcard mo-hv" href="/de/hq" data-ac="hq"><span class="lc-t"><span class="t-h4">HQ</span></span><span class="muted">One system.</span><span class="arrow">More</span></a><a class="card lcard mo-hv" href="/de/ld3"><span class="lc-t"><span class="t-h4">LD3</span></span><span class="muted">Proof.</span><span class="arrow">More</span></a></div>');
  assert.match(cards, /- \[HQ\]\(\/de\/hq\): One system\.\n- \[LD3\]\(\/de\/ld3\): Proof\./);
  assert.doesNotMatch(htmlToMarkdown('<h2 id="x">Title<a class="anchor" href="#x">#</a></h2>'), /Title#/);
});
test('markdown twin keeps headings, links and tables', () => {
  const md = htmlToMarkdown('<h2 id="x">Title<a class="anchor" href="#x">#</a></h2><p>A <a href="/de/hq">link</a> and <strong>bold</strong>.</p><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table><ul><li>one</li></ul>');
  assert.match(md, /## Title/); assert.match(md, /\[link\]\(\/de\/hq\)/); assert.match(md, /\*\*bold\*\*/); assert.match(md, /\| A \| B \|/); assert.match(md, /- one/);
});
