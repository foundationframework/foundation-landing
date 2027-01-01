/**
 * Compiles tokens into CSS custom properties (chapter 5). Output is deterministic (G02): the same input
 * always yields identical bytes. All brand, theme and accent combinations are compiled ahead of time
 * into static selectors; the browser never computes a palette.
 *
 * Root contract (5): <html data-brand data-theme data-accent data-contrast data-motion data-density>,
 * sections carry data-tone. The dark token set applies to the whole page in theme "dark" and to
 * inverse sections in theme "brand" (8.4).
 */
import type { AccentId, BrandId } from '../types.js';
import { ACCENTS, CHROME, GLASS, INK, INTENTS, MOTION, NEUTRALS, RADIUS, SURFACE_KEYS, VOID, type Mode } from './data.js';
import { hexToRgb } from './contrast.js';

const BRANDS: BrandId[] = ['ottili', 'alran'];
const ACCENT_IDS: AccentId[] = ['hq', 'ld3', 'alran'];

/** Short authoring names used in component CSS -> contract names. Expanded at build time. */
export const CSS_ALIASES: Record<string, string> = {
  canvas: 'ot-color-surface-canvas', raised: 'ot-color-surface-raised', sunken: 'ot-color-surface-sunken',
  overlay: 'ot-color-surface-overlay', inverse: 'ot-color-surface-inverse',
  'text-primary': 'ot-color-text-primary', 'text-secondary': 'ot-color-text-secondary', 'text-muted': 'ot-color-text-muted', 'text-inverse': 'ot-color-text-inverse',
  'border-subtle': 'ot-color-border-subtle', 'border-default': 'ot-color-border-default', 'border-strong': 'ot-color-border-strong',
  'focus-outer': 'ot-color-border-focus-outer',
  'accent-fill': 'ol-color-accent-fill', 'accent-solid': 'ol-color-accent-solid', 'accent-hover': 'ol-color-accent-solid-hover',
  'accent-on': 'ol-color-accent-on-solid', 'accent-text': 'ol-color-accent-text', 'accent-line': 'ol-color-accent-line', 'accent-wash': 'ol-color-accent-wash',
  'shadow-raised': 'ot-shadow-raised', 'shadow-overlay': 'ot-shadow-overlay',
  'r-sm': 'ot-radius-sm', 'r-md': 'ot-radius-md', 'r-lg': 'ot-radius-lg', 'r-frame': 'ol-radius-frame',
  'dur-fast': 'ot-motion-fast', 'dur-normal': 'ot-motion-normal', 'dur-slow': 'ot-motion-slow', 'dur-reveal': 'ol-motion-reveal', 'dur-signature': 'ol-motion-signature',
  ease: 'ol-ease-standard', 'ease-out': 'ol-ease-out', 'ease-in': 'ol-ease-in',
  'k-ink': 'ol-ink', 'k-paper': 'ol-paper',
  'mk-hq': 'ol-mark-hq', 'mk-ld3': 'ol-mark-ld3', 'mk-alran': 'ol-mark-alran', 'accent-2': 'ol-accent-2',
  'btn-bg': 'ol-btn-bg', 'btn-fg': 'ol-btn-fg', 'btn-hv': 'ol-btn-hover', 'btn-ac': 'ol-btn-active',
  guide: 'ol-guide',
  'font-text': 'ol-font-text', 'font-mono': 'ol-font-mono', 'font-display': 'ol-font-display', 'disp-wght': 'ol-display-weight',
  'hdr-h': 'ol-header-height',
  ...Object.fromEntries((['info', 'success', 'warning', 'danger', 'pending'] as const).flatMap((i) =>
    (['mark', 'text', 'wash'] as const).map((p) => [`${i}-${p}`, `ot-color-intent-${i}-${p}`])))
};

/** Expand `var(--short)` references in authored CSS into contract names. */
export function expandAliases(css: string): string {
  const names = Object.keys(CSS_ALIASES).sort((a, b) => b.length - a.length).map((n) => n.replace(/[-]/g, '\\-'));
  const re = new RegExp('var\\(--(' + names.join('|') + ')(?=[,)])', 'g');
  return css.replace(re, (_m, n: string) => 'var(--' + CSS_ALIASES[n]);
}

const rgbTriplet = (hex: string) => hexToRgb(hex).join(' ');

function surfaceDecls(brand: BrandId, mode: Mode): string {
  const T = NEUTRALS[brand][mode];
  let d = '';
  for (const k of SURFACE_KEYS) {
    const name = k.startsWith('text-') ? 'ot-color-text-' + k.slice(5)
      : k.startsWith('border-') ? 'ot-color-border-' + k.slice(7)
      : k === 'focus-outer' ? 'ot-color-border-focus-outer'
      : 'ot-color-surface-' + k;
    d += '--' + name + ':' + T[k] + ';';
  }
  d += '--ot-color-border-focus:var(--ol-color-accent-text);';
  const ink = rgbTriplet(T['text-primary']);
  d += mode === 'light'
    ? `--ot-shadow-raised:0 1px 0 rgb(${ink} / 0.04);--ot-shadow-overlay:0 12px 32px -12px rgb(${ink} / 0.18),0 2px 6px rgb(${ink} / 0.06);`
    : '--ot-shadow-raised:0 1px 0 rgb(0 0 0 / 0.35);--ot-shadow-overlay:0 12px 32px -12px rgb(0 0 0 / 0.6),0 2px 6px rgb(0 0 0 / 0.3);';
  d += `--ol-guide:rgb(${ink} / 0.04);`;
  for (const i of Object.keys(INTENTS) as Array<keyof typeof INTENTS>) {
    const v = INTENTS[i][mode];
    d += `--ot-color-intent-${i}-mark:${v.mark};--ot-color-intent-${i}-text:${v.text};--ot-color-intent-${i}-wash:${v.wash};`;
  }
  d += 'color-scheme:' + mode + ';';
  // primary button: Ottili uses accent.solid with on-solid, alran uses the ink fill (6.8 rule 3)
  d += brand === 'ottili'
    ? '--ol-btn-bg:var(--ol-color-accent-solid);--ol-btn-fg:var(--ol-color-accent-on-solid);--ol-btn-hover:var(--ol-color-accent-solid-hover);--ol-btn-active:color-mix(in srgb,var(--ol-color-accent-solid-hover) 86%,var(--ot-color-text-primary));'
    : '--ol-btn-bg:var(--ot-color-surface-inverse);--ol-btn-fg:var(--ot-color-text-inverse);--ol-btn-hover:color-mix(in srgb,var(--ot-color-surface-inverse) 88%,var(--ol-color-accent-solid));--ol-btn-active:color-mix(in srgb,var(--ot-color-surface-inverse) 76%,var(--ol-color-accent-solid));';
  return d;
}

function accentDecls(accent: AccentId, mode: Mode): string {
  const A = ACCENTS[accent][mode];
  // the accent band keeps the light-set solid and its on-solid text in every set (D-020: accent.solid counts as dark)
  const band = mode === 'light' ? `--ol-band-bg:${A.solid};--ol-band-fg:${A.on};` : '';
  return band + `--ol-color-accent-fill:${A.fill};--ol-color-accent-solid:${A.solid};--ol-color-accent-solid-hover:${A.hover};--ol-color-accent-on-solid:${A.on};--ol-color-accent-text:${A.text};--ol-color-accent-line:${A.line};--ol-color-accent-wash:${A.wash};`;
}

/** Per-set copies of every product accent for blocks that opt into their own (L-10). */
function productAccentDecls(mode: Mode): string {
  let d = `--ol-mark-hq:${ACCENTS.hq[mode].line};--ol-mark-ld3:${ACCENTS.ld3[mode].line};--ol-mark-alran:${ACCENTS.alran[mode].line};`;
  for (const a of ACCENT_IDS) {
    const A = ACCENTS[a][mode];
    d += `--ac-fill-${a}:${A.fill};--ac-solid-${a}:${A.solid};--ac-hover-${a}:${A.hover};--ac-on-${a}:${A.on};--ac-text-${a}:${A.text};--ac-line-${a}:${A.line};--ac-wash-${a}:${A.wash};`;
  }
  return d;
}

/** Selector that matches the dark token set for a brand. */
function darkSel(brand: BrandId, tail = ''): string {
  const r = `:root[data-brand="${brand}"]`;
  return `${r}[data-theme="dark"]${tail},${r}[data-theme="brand"] [data-tone="inverse"]${tail}`;
}
function lightSel(brand: BrandId, tail = ''): string { return `:root[data-brand="${brand}"]${tail}`; }

export function buildBrandCss(brand: BrandId): string {
  const out: string[] = [];
  out.push(`/* @ottili/foundation-landing · token CSS · brand ${brand} · generated, do not edit */`);
  const R = RADIUS[brand];
  const ink = INK[brand];
  const ch = CHROME[brand];
  const constants = [
    `--ol-ink:${ink.ink};--ol-paper:${ink.paper};`,
    `--ot-radius-sm:${R.sm}px;--ot-radius-md:${R.md}px;--ot-radius-lg:${R.lg}px;--ol-radius-frame:${R.frame}px;--ot-radius-full:9999px;`,
    `--ot-motion-fast:${MOTION.fast}ms;--ot-motion-normal:${MOTION.normal}ms;--ot-motion-slow:${MOTION.slow}ms;--ol-motion-reveal:${MOTION.reveal}ms;--ol-motion-signature:${MOTION.signature}ms;`,
    `--ol-ease-standard:${MOTION.ease};--ol-ease-out:${MOTION.out};--ol-ease-in:${MOTION.in};`,
    `--ol-header-height:${ch.headerHeight}px;`,
    // second accent for gradients (hero headline, plan edge, progress bar): another product mark on ottili.one, a periwinkle beside Glacier on alran.ai
    brand === 'alran' ? '--ol-accent-2:#93A3FC;' : '--ol-accent-2:var(--ol-mark-ld3);',
    brand === 'alran'
      ? `--ol-pill-max:${CHROME.alran.pillMaxWidth}px;--ol-pill-top:${CHROME.alran.pillTop}px;--ol-glass-blur:${GLASS.blur}px;--ol-glass-sat:${GLASS.saturation}%;--ol-glass-alpha:${GLASS.alpha}%;--ol-glass-light:${GLASS.lightAlpha}%;--ol-overlay-alpha:${GLASS.overlayAlpha}%;--ol-palette-alpha:${GLASS.paletteAlpha}%;--ol-haze-glacier:${VOID.hazeGlacierAlpha};--ol-haze-deep:${VOID.hazeDeepAlpha};--ol-panel-light:${VOID.panelLight};--ol-grain:${VOID.grain};`
      : '',
    brand === 'ottili'
      ? "--ol-font-display:var(--ol-font-text);--ol-display-weight:600;--ol-eyebrow-font:var(--ol-font-text);--ol-eyebrow-weight:600;"
      // OD-01: the alran display face is open; Inter 600 stands in until it is decided
      : "--ol-font-display:var(--ol-font-text);--ol-display-weight:600;--ol-eyebrow-font:var(--ol-font-mono);--ol-eyebrow-weight:500;"
  ].join('');

  // light set (default) and dark set
  out.push(`${lightSel(brand)}{${constants}${surfaceDecls(brand, 'light')}${productAccentDecls('light')}}`);
  out.push(`${darkSel(brand)}{${surfaceDecls(brand, 'dark')}${productAccentDecls('dark')}}`);

  // page accent (one per page): light, then dark
  for (const a of ACCENT_IDS) {
    out.push(`${lightSel(brand, `[data-accent="${a}"]`)}{${accentDecls(a, 'light')}}`);
    out.push(`${darkSel(brand, '').split(',').map((s) => s.replace(`[data-brand="${brand}"]`, `[data-brand="${brand}"][data-accent="${a}"]`)).join(',')}{${accentDecls(a, 'dark')}}`);
  }
  // product-local accent (L-10): a block with data-ac keeps the page accent elsewhere
  for (const a of ACCENT_IDS) {
    const local = `--ol-color-accent-fill:var(--ac-fill-${a});--ol-color-accent-solid:var(--ac-solid-${a});--ol-color-accent-solid-hover:var(--ac-hover-${a});--ol-color-accent-on-solid:var(--ac-on-${a});--ol-color-accent-text:var(--ac-text-${a});--ol-color-accent-line:var(--ac-line-${a});--ol-color-accent-wash:var(--ac-wash-${a});`;
    out.push(`:root[data-brand="${brand}"][data-theme] [data-ac="${a}"][data-ac]{${local}}`);
    if (brand === 'ottili') {
      out.push(`:root[data-brand="ottili"][data-theme] [data-ac="${a}"][data-ac]{--ol-btn-bg:var(--ol-color-accent-solid);--ol-btn-fg:var(--ol-color-accent-on-solid);--ol-btn-hover:var(--ol-color-accent-solid-hover);--ol-btn-active:color-mix(in srgb,var(--ol-color-accent-solid-hover) 86%,var(--ot-color-text-primary))}`);
    }
  }

  // high contrast (6.9): secondary and muted text resolve to primary, hairlines to strong, accent line to accent text
  const hc = (mode: Mode) => {
    const T = NEUTRALS[brand][mode];
    return `--ot-color-text-secondary:${T['text-primary']};--ot-color-text-muted:${T['text-primary']};--ot-color-border-subtle:${T['border-strong']};--ot-color-border-default:${T['border-strong']};`;
  };
  out.push(`:root[data-brand="${brand}"][data-contrast="more"]{${hc('light')}--ol-color-accent-line:var(--ol-color-accent-text)}`);
  out.push(`:root[data-brand="${brand}"][data-contrast="more"][data-theme="dark"],:root[data-brand="${brand}"][data-contrast="more"][data-theme="brand"] [data-tone="inverse"]{${hc('dark')}}`);
  out.push(`:root[data-brand="${brand}"][data-theme][data-contrast="more"] [data-ac][data-ac][data-ac]{--ol-color-accent-line:var(--ol-color-accent-text)}`);
  return out.join('\n') + '\n';
}

/** @font-face rules: self-hosted woff2 subsets, metric-matched fallbacks (7.4). `base` is the URL prefix of the font files. */
export function buildFontCss(base = '/assets/fonts'): string {
  const b = base.replace(/\/$/, '');
  const core = 'U+0020-007E,U+00A0-00FF,U+2010-2015,U+2018-201E,U+2020-2022,U+2026,U+202F,U+2009,U+200B,U+2030,U+2032-2033,U+2039-203A,U+20AC,U+2122,U+2190-2193,U+2212,U+2318,U+21B5,U+2713';
  const ext = 'U+0100-017F,U+0192,U+02C6,U+02DA,U+02DC';
  return [
    `@font-face{font-family:'Inter';font-style:normal;font-weight:400 700;font-display:swap;src:url(${b}/inter-var-latin.woff2) format('woff2');unicode-range:${core}}`,
    `@font-face{font-family:'Inter';font-style:normal;font-weight:400 700;font-display:swap;src:url(${b}/inter-var-latin-ext.woff2) format('woff2');unicode-range:${ext}}`,
    `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400 600;font-display:swap;src:url(${b}/jetbrains-mono-var-latin.woff2) format('woff2');unicode-range:${core}}`,
    `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400 600;font-display:swap;src:url(${b}/jetbrains-mono-var-latin-ext.woff2) format('woff2');unicode-range:${ext}}`,
    "@font-face{font-family:'Inter Fallback';src:local('Arial'),local('Helvetica');ascent-override:90.2%;descent-override:22.48%;line-gap-override:0%;size-adjust:107.4%}",
    "@font-face{font-family:'JetBrains Mono Fallback';src:local('Courier New'),local('Menlo'),local('Consolas');ascent-override:102%;descent-override:30%;line-gap-override:0%;size-adjust:100%}",
    ''
  ].join('\n');
}

/** DTCG-style token export (renderer-neutral subset, LND-TOK-08). */
export function buildTokenJson(): Record<string, unknown> {
  const color: Record<string, unknown> = {};
  for (const brand of BRANDS) {
    color[brand] = {} as Record<string, unknown>;
    for (const mode of ['light', 'dark'] as Mode[]) {
      const T = NEUTRALS[brand][mode];
      const m: Record<string, unknown> = {};
      for (const k of SURFACE_KEYS) m[k] = { $type: 'color', $value: T[k] };
      (color[brand] as Record<string, unknown>)[mode] = m;
    }
  }
  const accent: Record<string, unknown> = {};
  for (const a of ACCENT_IDS) {
    accent[a] = {};
    for (const mode of ['light', 'dark'] as Mode[]) {
      const A = ACCENTS[a][mode];
      (accent[a] as Record<string, unknown>)[mode] = Object.fromEntries(Object.entries(A).map(([k, v]) => [k, { $type: 'color', $value: v }]));
    }
  }
  return { $schema: 'https://design-tokens.github.io/community-group/format/', color, accent, radius: RADIUS, motion: MOTION };
}
