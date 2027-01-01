/**
 * Docs and legal family (B30 to B33): CodeSample, Callout, ChangelogEntry, LegalDocument.
 */
import { esc, html, raw, type SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import { renderMarkdown } from '../content/markdown.js';
import { formatDate } from '../i18n/format.js';
import type { BlockProps, LegalDocument, RenderContext } from '../types.js';
import { uid } from './shared.js';

/** B30 CodeSample: every snippet is marked verified or illustrative (LND-DOC-03). Highlighting is done at build by the site when available. */
export function codeSample(ctx: RenderContext, p: BlockProps): SafeHtml {
  if (p.mark !== 'verified' && p.mark !== 'illustrative') throw new Error(`${ctx.page.page_id}: a code sample is verified or illustrative (LND-DOC-03)`);
  const id = uid(ctx, 'code');
  ctx.collect.islands.add('chrome');
  return html`<figure class="codefig"><figcaption class="t-cap"><span class="mono">${p.file ?? p.lang}</span> <span class="chip c-${p.mark === 'verified' ? 'success' : 'pending'} plain">${p.mark}</span></figcaption>
  <pre class="code" tabindex="0" id="${id}"><code data-lang="${p.lang}">${p.code}</code></pre>
  <button type="button" class="btn btn-secondary btn-sm copy" data-copy="#${id}" data-copied="${ctx.t('u.copied')}">${ctx.t('u.copy')}</button></figure>`;
}

/** B31 Callout */
export function callout(ctx: RenderContext, p: BlockProps): SafeHtml {
  const kind = p.kind ?? 'note';
  const label = ctx.t('callout.' + kind);
  return html`<aside class="callout callout-${kind}" role="note"><p class="callout-t">${label}</p><p>${ctx.rich(p.text)}</p></aside>`;
}

/** B32 ChangelogEntry */
export function changelogEntry(ctx: RenderContext, p: BlockProps): SafeHtml {
  const r = p.release as BlockProps;
  return html`<article class="clog"><header><h3 class="t-h3">${r.version}</h3><time datetime="${r.date}">${formatDate(r.date, ctx.locale)}</time></header>
  <p class="tags">${(r.tags ?? []).map((t: string) => html`<span class="chip c-${t === 'security' ? 'warning' : 'neutral'} plain">${ctx.t('changelog.tag.' + t)}</span> `)}</p>
  <p>${ctx.rich(r.summary)}</p>${r.details ? html`<p class="muted">${ctx.rich(r.details)}</p>` : ''}</article>`;
}

/**
 * B33 LegalDocument: versioned legal text with table of contents, version, effective date and print styles.
 * Only approved documents render in production; superseded documents carry a banner; drafts render on preview builds only (LND-TRU-03).
 */
export function legalDocument(ctx: RenderContext, p: BlockProps): SafeHtml {
  const doc = p.document as LegalDocument;
  if (!doc) throw new Error(`${ctx.page.page_id}: legal page without a document`);
  if (doc.status !== 'approved' && doc.status !== 'superseded' && !ctx.preview) {
    throw new Error(`${ctx.page.page_id}: document ${doc.doc_id} is ${doc.status} and must not render on a production build (LND-TRU-03)`);
  }
  const md = renderMarkdown(doc.body, { resolve: (ref) => ctx.href(ref), baseLevel: 2 });
  const banner = doc.status === 'approved' ? ''
    : doc.status === 'superseded' ? html`<aside class="callout callout-warning" role="note"><p>${ctx.t('legal.supersededBanner')}</p></aside>`
    : html`<aside class="callout callout-warning" role="note" data-legal-draft><p class="callout-t">${ctx.t('legal.status.' + doc.status)}</p><p>${ctx.t('legal.draftBanner')}</p></aside>`;
  const toc = md.toc.filter((t) => t.level === 2);
  return html`<div class="legal">
    <h1 class="t-h1">${doc.title}</h1>
    ${banner}
    <p class="legal-meta t-cap muted">${ctx.t('legal.version', { version: doc.version })} · ${ctx.t('legal.effective', { date: formatDate(doc.effective_from, ctx.locale) })} · ${ctx.t('legal.status.' + doc.status)}</p>
    ${toc.length > 3 ? html`<nav class="toc-inline" aria-label="${ctx.t('legal.toc')}"><p class="b">${ctx.t('legal.toc')}</p><ol>${toc.map((t) => html`<li><a class="link" href="#${t.id}">${t.text}</a></li>`)}</ol></nav>` : ''}
    <div class="prose-body">${md.html}</div>
    ${p.alternate ? html`<p class="t-cap"><a class="link" href="${ctx.href(p.alternate.href, p.alternate.locale)}" hreflang="${p.alternate.locale}" lang="${p.alternate.locale}">${ctx.t('legal.alternate', { language: ctx.t('lang.' + p.alternate.locale) })}</a> (${ctx.t('legal.version', { version: p.alternate.version })})</p>` : ''}
    <p class="t-cap faint">${ctx.t('legal.owner', { owner: doc.owner })}</p>
  </div>`;
}
