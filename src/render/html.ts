/**
 * Minimal, auto-escaping HTML rendering core.
 *
 * Every block returns SafeHtml. Interpolated values are escaped unless they are SafeHtml themselves,
 * so no block can emit arbitrary markup from props (LND-BLK-05). The code runs unchanged in Node,
 * Cloudflare Workers and browsers: no DOM, no fs, no environment access (LND-PKG-04).
 */

export class SafeHtml {
  readonly value: string;
  constructor(value: string) { this.value = value; }
  toString(): string { return this.value; }
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value: unknown): string {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof SafeHtml) return value.value;
  return String(value).replace(/[&<>"']/g, (c) => ESC[c]);
}

/** Mark a string as already safe markup. Use only for build-time constants such as SVG paths. */
export function raw(value: string): SafeHtml { return new SafeHtml(value); }

function render(value: unknown): string {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return esc(value);
}

/** Tagged template: html`<p>${text}</p>` escapes `text`; nested SafeHtml and arrays pass through. */
export function html(strings: TemplateStringsArray, ...values: unknown[]): SafeHtml {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += render(values[i]) + strings[i + 1];
  return new SafeHtml(out);
}

export function join(items: unknown[], sep = ''): SafeHtml {
  return new SafeHtml(items.map(render).filter((s) => s !== '').join(sep));
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

const SAFE_URL = /^(?:[a-z][a-z0-9+.-]*:|\/|#|\.\.?\/|\?)/i;
const BLOCKED_SCHEME = /^(?:javascript|data|vbscript):/i;

/** Returns the URL when it is safe to put into href/src, otherwise '#'. */
export function safeUrl(url: string): string {
  const u = String(url).trim();
  if (BLOCKED_SCHEME.test(u)) return '#';
  if (SAFE_URL.test(u) || !/^[a-z][a-z0-9+.-]*:/i.test(u)) return u;
  return '#';
}

/** Serialize attributes. false/null/undefined skip, true renders a bare attribute. */
export function attrs(obj: Record<string, unknown>): SafeHtml {
  let out = '';
  for (const [k, v] of Object.entries(obj)) {
    if (v === false || v === null || v === undefined) continue;
    if (!/^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/.test(k)) continue;
    if (v === true) { out += ' ' + k; continue; }
    const val = (k === 'href' || k === 'src' || k === 'action' || k === 'poster') ? safeUrl(String(v)) : String(v);
    out += ' ' + k + '="' + esc(val) + '"';
  }
  return new SafeHtml(out);
}

/**
 * Inline rich text (LND-BLK-05): the only markup content authors can use.
 * **bold**, `code`, [text](url). Everything else is escaped. Links must be internal, https, mailto or tel.
 * `href` resolution (page: references) is done by the caller through `resolve`.
 */
export function richText(input: string, resolve?: (ref: string) => string): SafeHtml {
  const src = String(input ?? '');
  const tokens: Array<{ t: 'text' | 'b' | 'code' | 'a'; v: string; href?: string }> = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m.index > last) tokens.push({ t: 'text', v: src.slice(last, m.index) });
    if (m[1] !== undefined) tokens.push({ t: 'b', v: m[1] });
    else if (m[2] !== undefined) tokens.push({ t: 'code', v: m[2] });
    else tokens.push({ t: 'a', v: m[3], href: m[4] });
    last = m.index + m[0].length;
  }
  if (last < src.length) tokens.push({ t: 'text', v: src.slice(last) });
  let out = '';
  for (const tk of tokens) {
    if (tk.t === 'text') out += esc(tk.v);
    else if (tk.t === 'b') out += '<strong>' + esc(tk.v) + '</strong>';
    else if (tk.t === 'code') out += '<code>' + esc(tk.v) + '</code>';
    else {
      const href = safeUrl(resolve ? resolve(tk.href as string) : (tk.href as string));
      const ext = /^https?:\/\//i.test(href);
      out += '<a class="link" href="' + esc(href) + '"' + (ext ? ' rel="noopener"' : '') + '>' + esc(tk.v) + '</a>';
    }
  }
  return new SafeHtml(out);
}

/** Plain text of a rich string (markers removed). Used for meta descriptions, markdown twins, search. */
export function stripRich(input: string): string {
  return String(input ?? '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1');
}

/** Slug for anchors: lowercase ASCII, hyphen separated. */
export function slugify(input: string): string {
  return String(input).toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
