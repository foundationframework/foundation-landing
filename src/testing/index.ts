/**
 * Conformance helpers for consuming sites (31.9): static checks on rendered HTML that need no browser,
 * plus the contrast gate. Browser-based gates (axe, keyboard, performance) live in the site tooling.
 */
export { contrastGate, pairingMatrix } from '../tokens/contrast.js';
export { validatePageSpec } from '../templates/validate.js';

export interface HtmlFinding { severity: 'error' | 'warning'; rule: string; message: string }

export interface HtmlCheckOptions {
  /** absolute site origin; links to it count as internal */
  origin: string;
  /** hosts that may be linked (not requested). Everything else is a third-party request when loaded. */
  allowedLinkHosts?: string[];
}

const LOADED_ATTRS = /<(?:script|img|iframe|link|source|video|audio|embed|object)\b[^>]*?\b(?:src|href|data|poster|srcset)="(https?:)?\/\/([^"\/]+)[^"]*"/gi;

/** Per-page static gate: one h1, language, landmarks, no inline style or event handlers, no third-party loads, alt text, unique ids. */
export function checkHtml(page: string, o: HtmlCheckOptions): HtmlFinding[] {
  const f: HtmlFinding[] = [];
  const add = (severity: 'error' | 'warning', rule: string, message: string) => f.push({ severity, rule, message });
  const originHost = new URL(o.origin).host;
  if (!/^<!doctype html>/i.test(page)) add('error', 'doctype', 'missing doctype');
  if (!/<html[^>]*\blang="(de|en)"/.test(page)) add('error', 'lang', 'html lang missing');
  const h1 = (page.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) add('error', 'h1', `exactly one h1 required, found ${h1}`);
  if ((page.match(/<main\b/g) ?? []).length !== 1) add('error', 'landmark', 'exactly one main landmark required');
  if ((page.match(/<header\b/g) ?? []).length !== 1) add('error', 'landmark', 'exactly one banner (header) required');
  if (!/<footer\b[^>]*id="site-footer"/.test(page)) add('error', 'landmark', 'contentinfo footer missing');
  if (/\sstyle="/.test(page)) add('error', 'inline-style', 'inline style attributes are not allowed (strict CSP)');
  if (/\son[a-z]+="/.test(page)) add('error', 'inline-handler', 'inline event handlers are not allowed');
  const scripts = [...page.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]);
  for (const s of scripts) if (!/type="(module|application\/ld\+json)"/.test(s) && !/^\s*$/.test(s)) add('error', 'script', `unexpected script attributes: ${s.trim()}`);
  const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (inline.length > 1) add('error', 'script', 'more than one inline script');
  let m: RegExpExecArray | null;
  const re = new RegExp(LOADED_ATTRS.source, 'gi');
  while ((m = re.exec(page))) {
    const host = m[2];
    if (host !== originHost && !(o.allowedLinkHosts ?? []).includes(host) && !/rel="(canonical|alternate)"/.test(m[0]) && !/<a\b/.test(m[0])) {
      if (/rel="(alternate|canonical|icon|manifest|apple-touch-icon)"/.test(m[0])) continue;
      add('error', 'third-party', `third-party request to ${host}`);
    }
  }
  for (const img of page.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt="/.test(img[0])) add('error', 'alt', 'image without alt attribute');
    if (!/\bwidth="/.test(img[0]) || !/\bheight="/.test(img[0])) add('warning', 'img-size', 'image without intrinsic dimensions');
  }
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) add('error', 'duplicate-id', `duplicate ids: ${[...new Set(dup)].join(', ')}`);
  for (const a of page.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) if (!/rel="[^"]*noopener/.test(a[0])) add('error', 'noopener', 'target=_blank without rel=noopener');
  for (const a of page.matchAll(/<a\b[^>]*href="https?:\/\/(?!(?:[^"/]*\.)?(?:ottili\.one|alran\.ai))[^"]*"[^>]*>/g)) if (!/rel="[^"]*noopener/.test(a[0])) add('warning', 'noopener', 'external link without rel=noopener');
  if (!/<link rel="canonical" href="https?:\/\//.test(page)) add('error', 'canonical', 'absolute canonical missing');
  if (/(?:^|[>\s])(?:Rooke|CodeHelm|Ottili Coder)(?:[\s<.,])/.test(page.replace(/<script[\s\S]*?<\/script>/g, ''))) add('error', 'legacy-name', 'legacy product name in visible HTML');
  const ldBlocks = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const b of ldBlocks) { try { JSON.parse(b[1]); } catch { add('error', 'json-ld', 'invalid JSON-LD'); } }
  return f;
}

/** Collect internal link targets (paths) from a page, without fragments and queries. */
export function internalLinks(page: string, origin: string): string[] {
  const out = new Set<string>();
  for (const m of page.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
    let h = m[1].replace(/&amp;/g, '&');
    if (h.startsWith(origin)) h = h.slice(origin.length) || '/';
    if (!h.startsWith('/') || h.startsWith('//')) continue;
    out.add(h.split('#')[0].split('?')[0]);
  }
  return [...out].filter(Boolean);
}
