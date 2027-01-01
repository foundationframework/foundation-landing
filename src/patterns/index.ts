/**
 * Pattern engines (10.2): Ledger (ottili) and Void (alran), tier glyphs (10.3) and logo marks (30.7).
 * Pattern elements are decorative: aria-hidden, pointer-events none, data-pattern (LND-IMG-01).
 * Generation is deterministic: the same seed yields identical bytes (LND-IMG-02).
 */
import { html, raw, type SafeHtml } from '../render/html.js';
import { ALRAN_MARK } from './mark-alran.js';

export { ALRAN_MARK };

/** mulberry32 */
export function rng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type VoidLevel = 'off' | 'calm' | 'dense';

export interface DustOptions {
  seed?: number;
  /** Specks per 1440 by 720 px at the calm level (about 54 to 60) */
  count?: number;
  level?: VoidLevel;
  /** clear zone behind text as [x0, y0, x1, y1] in viewBox units */
  clear?: [number, number, number, number];
}

/** Star-white specks, 0.5 to 1.1 px, 12 to 42 % opacity, no accent tint (10.2). */
export function dustSpecks(o: DustOptions = {}): string {
  const level = o.level ?? 'calm';
  if (level === 'off') return '';
  const mult = level === 'dense' ? 2.4 : 1;
  const r = rng((o.seed ?? 7) * 7919 + 13);
  const N = Math.round((o.count ?? 54) * mult);
  const c = o.clear ?? [0, 0, 0, 0];
  let out = '';
  let n = 0; let guard = 0;
  while (n < N && guard++ < N * 30) {
    const x = r() * 1440; const y = r() * 720;
    if (x > c[0] && x < c[2] && y > c[1] && y < c[3]) continue;
    const rad = 0.5 + r() * 1.1;
    const op = 0.12 + r() * 0.3;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(2)}" fill="#EFF4FA" opacity="${op.toFixed(2)}"/>`;
    n++;
  }
  return out;
}

/** The shared dust symbol, defined once per page (D-027: one fixed layer, referenced by every dark section). */
export function dustSymbol(o: DustOptions = {}): SafeHtml {
  if ((o.level ?? 'calm') === 'off') return raw('');
  return raw(`<svg width="0" height="0" class="v-defs" aria-hidden="true" focusable="false" data-pattern="dust-defs"><symbol id="ol-dust" viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice">${dustSpecks(o)}</symbol></svg>`);
}

/** Fixed dust layer for a dark section: a clip window onto the page-wide specks, no parallax (D-027). */
export function dustWindow(): SafeHtml {
  return raw('<div class="dust-fx" data-pattern="dust" aria-hidden="true"><svg class="v-dust" focusable="false" preserveAspectRatio="xMidYMid slice"><use href="#ol-dust"/></svg></div>');
}

export interface VoidFieldOptions {
  /** hero fields may carry the optional beam and play the haze-in signature */
  hero?: boolean;
  haze?: VoidLevel;
  beam?: boolean;
  seam?: boolean;
  grain?: boolean;
  /** play the haze-in signature once (11.2) */
  play?: boolean;
  dust?: boolean;
}

/** Haze + dust + grain + seam for one dark section. One void field per dark section. */
export function voidField(o: VoidFieldOptions = {}): SafeHtml {
  const haze = o.haze ?? 'calm';
  let h = `<div class="void" data-pattern="void" data-haze="${haze}" aria-hidden="true"${o.play ? ' data-play="1"' : ''}>`;
  if (haze !== 'off') h += '<div class="v-haze-a"></div><div class="v-haze-b"></div>';
  if (o.dust !== false) h += dustWindow().value;
  if (o.grain !== false) h += '<div class="v-grain"></div>';
  if (o.beam && o.hero) h += '<div class="v-beam"></div>';
  if (o.seam !== false) h += '<div class="v-seam"></div>';
  return raw(h + '</div>');
}

/** Lighter field for dark sections that have no haze of their own: only the shared dust. */
export function voidLite(): SafeHtml {
  return raw(`<div class="void-lite" data-pattern="void-lite" aria-hidden="true">${dustWindow().value}</div>`);
}

/** Ledger column guides for the home hero only (10.2, 4 % ink). */
export function ledgerGuides(): SafeHtml {
  return raw('<div class="guides" data-pattern="ledger-guides" aria-hidden="true"></div>');
}

/** Panel light behind a product frame in a dark section (Glacier haze, at most 8 %). */
export function panelLight(): SafeHtml {
  return raw('<div class="panel-light" data-pattern="panel-light" aria-hidden="true"></div>');
}

export const TIER_RINGS: Record<string, number[]> = {
  pico: [3.5], vale: [3.5, 7.5], cairn: [3.5, 7.5, 11.5], spire: [3.5, 7.5, 11.5, 15]
};

/** Tier glyph (10.3): concentric rings, 1.4 px stroke, no centre dot. Always paired with the tier name. */
export function tierGlyph(tier: string, size = 32): SafeHtml {
  const radii = TIER_RINGS[tier] ?? [];
  const circles = radii.map((r) => `<circle cx="16" cy="16" r="${r}"/>`).join('');
  return raw(`<svg class="tier-glyph" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" focusable="false">${circles}</svg>`);
}

/** Waypoint (10.3): a 10 px ring with a 4 px centre dot. */
export function waypoint(): SafeHtml {
  return raw('<svg class="waypoint" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><circle cx="5" cy="5" r="4.2" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5" cy="5" r="2" fill="currentColor"/></svg>');
}

/** alran flat mark (30.7). */
export function alranMark(cls = 'mark'): SafeHtml {
  return raw(`<svg viewBox="${ALRAN_MARK.viewBox}" fill="currentColor" aria-hidden="true" focusable="false" class="${cls}"><path fill-rule="evenodd" d="${ALRAN_MARK.d}"/></svg>`);
}

/** Ottili placeholder monogram (OD-22: a new logo is commissioned; the text wordmark stays until then). */
export function ottiliMonogram(): SafeHtml {
  return raw('<span class="mk-ph" aria-hidden="true"></span>');
}

/** Social-image card as SVG text (25.3). Rendered to PNG by the site build. */
export function socialImageSvg(o: { brand: 'ottili' | 'alran'; title: string; kicker: string; host: string }): string {
  const dark = o.brand === 'alran';
  const bg = dark ? '#050A16' : '#FBFAF7';
  const fg = dark ? '#EFF4FA' : '#161421';
  const muted = dark ? '#AFB8C4' : '#605D57';
  const line = dark ? '#273042' : '#D2CFC8';
  const accent = dark ? '#45BCD6' : '#674EB0';
  const words = o.title.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 26) { lines.push(cur.trim()); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const tspans = lines.slice(0, 4).map((l, i) => `<tspan x="80" dy="${i === 0 ? 0 : 76}">${esc(l)}</tspan>`).join('');
  const haze = dark
    ? '<defs><radialGradient id="h1" cx="78%" cy="30%" r="60%"><stop offset="0" stop-color="#45BCD6" stop-opacity="0.14"/><stop offset="1" stop-color="#45BCD6" stop-opacity="0"/></radialGradient><radialGradient id="h2" cx="20%" cy="100%" r="70%"><stop offset="0" stop-color="#214092" stop-opacity="0.26"/><stop offset="1" stop-color="#214092" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="630" fill="url(#h1)"/><rect width="1200" height="630" fill="url(#h2)"/>'
    : '';
  const rules = dark ? '' : `<path d="M80 540H1120M80 64H1120" stroke="${line}" stroke-width="1"/>`;
  const mark = dark
    ? `<g transform="translate(80 70) scale(0.27)" fill="${fg}"><path fill-rule="evenodd" d="${ALRAN_MARK.d}"/></g>`
    : `<rect x="80" y="76" width="44" height="44" rx="8" fill="${fg}"/><text x="102" y="108" font-family="Inter, Arial, sans-serif" font-weight="700" font-size="28" text-anchor="middle" fill="${bg}">O</text>`;
  const word = dark ? 'alran' : 'Ottili ONE';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${bg}"/>${haze}${rules}${mark}<text x="${dark ? 140 : 140}" y="108" font-family="Inter, Arial, sans-serif" font-weight="600" font-size="30" fill="${fg}">${word}</text><text x="80" y="260" font-family="Inter, Arial, sans-serif" font-weight="600" font-size="64" letter-spacing="-1.8" fill="${fg}">${tspans}</text><text x="80" y="580" font-family="'JetBrains Mono', monospace" font-size="22" fill="${muted}">${esc(o.host)}</text><text x="1120" y="580" font-family="Inter, Arial, sans-serif" font-size="22" text-anchor="end" fill="${accent}">${esc(o.kicker)}</text></svg>`;
}
