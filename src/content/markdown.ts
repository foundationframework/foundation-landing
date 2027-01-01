/**
 * Sanitized Markdown subset (B02, LND-BLK-05). No raw HTML. Supports headings with anchors, paragraphs,
 * lists, tables, block quotes, fenced code, callouts (:::note|tip|warning|deprecation) and inline
 * **bold**, `code` and [links](url). Everything is escaped; links are validated.
 */
import { esc, raw, richText, safeUrl, slugify, stripRich, type SafeHtml } from '../render/html.js';

export interface TocEntry { level: number; id: string; text: string }
export interface MarkdownResult { html: SafeHtml; toc: TocEntry[]; text: string; words: number }

export interface MarkdownOptions {
  /** resolve page: references */
  resolve?: (ref: string) => string;
  /** heading level of `#` (default 2, so the page keeps one h1) */
  baseLevel?: number;
  /** localized label for callout kinds */
  calloutLabels?: Record<string, string>;
  /** resolve {{claim:id}} to text */
  claim?: (id: string) => string;
  idPrefix?: string;
}

const CALLOUT_KINDS = ['note', 'tip', 'warning', 'deprecation'];

function inline(src: string, o: MarkdownOptions): string {
  let s = src;
  if (o.claim) s = s.replace(/\{\{claim:([a-z0-9._-]+)\}\}/gi, (_m, id: string) => o.claim!(id));
  return richText(s, o.resolve).value;
}

export function renderMarkdown(md: string, o: MarkdownOptions = {}): MarkdownResult {
  const lines = String(md).replace(/\r\n?/g, '\n').split('\n');
  const base = o.baseLevel ?? 2;
  const toc: TocEntry[] = [];
  const used = new Set<string>();
  const textParts: string[] = [];
  let out = '';
  let i = 0;

  const anchor = (text: string) => {
    let id = (o.idPrefix ?? '') + (slugify(text) || 'section');
    let n = 2; const root = id;
    while (used.has(id)) id = root + '-' + n++;
    used.add(id);
    return id;
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    // fenced code
    const fence = /^```(\w+)?\s*$/.exec(line);
    if (fence) {
      const code: string[] = []; i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      i++;
      out += `<pre class="code" tabindex="0"><code${fence[1] ? ` data-lang="${esc(fence[1])}"` : ''}>${esc(code.join('\n'))}</code></pre>`;
      textParts.push(code.join('\n'));
      continue;
    }
    // callout
    const co = /^:::(\w+)(?:\s+(.*))?$/.exec(line);
    if (co && CALLOUT_KINDS.includes(co[1])) {
      const body: string[] = []; i++;
      while (i < lines.length && !/^:::\s*$/.test(lines[i])) body.push(lines[i++]);
      i++;
      const kind = co[1];
      const label = co[2] || o.calloutLabels?.[kind] || kind;
      const inner = renderMarkdown(body.join('\n'), { ...o, baseLevel: base + 1 });
      out += `<aside class="callout callout-${kind}" role="note"><p class="callout-t">${esc(label)}</p>${inner.html.value}</aside>`;
      textParts.push(label + ' ' + inner.text);
      continue;
    }
    // heading
    const h = /^(#{1,4})\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) {
      const level = Math.min(6, h[1].length + base - 1);
      const text = stripRich(h[2]);
      const id = anchor(text);
      if (level <= base + 1) toc.push({ level, id, text });
      out += `<h${level} id="${esc(id)}">${inline(h[2], o)}<a class="anchor" href="#${esc(id)}" aria-label="${esc(text)}">#</a></h${level}>`;
      textParts.push(text);
      i++; continue;
    }
    // rule
    if (/^(?:---|\*\*\*|___)\s*$/.test(line)) { out += '<hr class="hair">'; i++; continue; }
    // table
    if (/^\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
      const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(line);
      const align = cells(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-+:$/.test(c) ? 'end' : 'start'));
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out += '<div class="tbl-w" tabindex="0" role="region" aria-label="' + esc(head.join(', ')) + '"><table class="tbl"><thead><tr>' + head.map((c, k) => `<th scope="col" class="a-${align[k] ?? 'start'}">${inline(c, o)}</th>`).join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c, k) => (k === 0 ? `<th scope="row" class="a-${align[k] ?? 'start'}">${inline(c, o)}</th>` : `<td class="a-${align[k] ?? 'start'}">${inline(c, o)}</td>`)).join('') + '</tr>').join('') + '</tbody></table></div>';
      textParts.push(head.join(' ') + ' ' + rows.map((r) => r.join(' ')).join(' '));
      continue;
    }
    // list
    const li = /^(\s*)([-*]|\d+[.)])\s+(.*)$/.exec(line);
    if (li) {
      const ordered = /\d/.test(li[2]);
      const items: string[] = [];
      while (i < lines.length) {
        const m = /^(\s*)([-*]|\d+[.)])\s+(.*)$/.exec(lines[i]);
        if (!m || /\d/.test(m[2]) !== ordered) break;
        let item = m[3]; i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+[.)])\s/.test(lines[i])) item += ' ' + lines[i++].trim();
        items.push(item);
      }
      const tag = ordered ? 'ol' : 'ul';
      out += `<${tag} class="${ordered ? 'ol' : 'ul'}">${items.map((x) => `<li>${inline(x, o)}</li>`).join('')}</${tag}>`;
      textParts.push(items.map(stripRich).join(' '));
      continue;
    }
    // quote
    if (/^>\s?/.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
      out += `<blockquote class="quote"><p>${inline(q.join(' '), o)}</p></blockquote>`;
      textParts.push(q.join(' '));
      continue;
    }
    // paragraph
    const p: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|:::|>\s?|\|.*\||\s*([-*]|\d+[.)])\s|(?:---|\*\*\*|___)\s*$)/.test(lines[i])) p.push(lines[i++].trim());
    const para = p.join(' ');
    out += `<p>${inline(para, o)}</p>`;
    textParts.push(stripRich(para));
  }
  const text = textParts.join('\n');
  return { html: raw(out), toc, text, words: text.split(/\s+/).filter(Boolean).length };
}

/** Resolve a link target safely (exported for blocks). */
export { safeUrl };
