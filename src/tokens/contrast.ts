/**
 * Contrast maths (WCAG 2 relative luminance) and the pairing matrix of gate G03 (LND-CLR-01).
 */
import { ACCENTS, INTENTS, NEUTRALS, VOID, type Mode } from './data.js';
import type { AccentId, BrandId } from '../types.js';

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function rgbToHex(rgb: number[]): string {
  return '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}
const lin = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a); const lb = luminance(b);
  const hi = Math.max(la, lb); const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}
/** Composite foreground with alpha over a background. */
export function over(fg: string, alpha: number, bg: string): string {
  const f = hexToRgb(fg); const b = hexToRgb(bg);
  return rgbToHex(b.map((c, i) => c + alpha * (f[i] - c)));
}

export interface PairResult { id: string; brand: BrandId; mode: Mode; accent?: AccentId; fg: string; bg: string; ratio: number; threshold: number; pass: boolean; note: string }

/** Every text, line and control pairing a block uses (LND-TOK-04). */
export function pairingMatrix(): PairResult[] {
  const out: PairResult[] = [];
  const push = (id: string, brand: BrandId, mode: Mode, fg: string, bg: string, threshold: number, note: string, accent?: AccentId) => {
    const ratio = contrastRatio(fg, bg);
    out.push({ id, brand, mode, accent, fg, bg, ratio: Math.round(ratio * 100) / 100, threshold, pass: ratio >= threshold, note });
  };
  for (const brand of ['ottili', 'alran'] as BrandId[]) {
    for (const mode of ['light', 'dark'] as Mode[]) {
      const T = NEUTRALS[brand][mode];
      for (const surface of ['canvas', 'raised', 'sunken'] as const) {
        push('text.primary/' + surface, brand, mode, T['text-primary'], T[surface], 4.5, 'primary text');
        push('text.secondary/' + surface, brand, mode, T['text-secondary'], T[surface], 4.5, 'secondary text');
        push('text.muted/' + surface, brand, mode, T['text-muted'], T[surface], 4.5, 'muted text');
        push('border.strong/' + surface, brand, mode, T['border-strong'], T[surface], 3, 'control boundary');
      }
      for (const accent of ['hq', 'ld3', 'alran'] as AccentId[]) {
        const A = ACCENTS[accent][mode];
        push('accent.text/canvas', brand, mode, A.text, T.canvas, 4.5, 'links and accent text', accent);
        push('accent.text/wash', brand, mode, A.text, A.wash, 4.5, 'text on accent wash', accent);
        push('accent.line/canvas', brand, mode, A.line, T.canvas, 3, 'boundaries and focus', accent);
        push('on-solid/solid', brand, mode, A.on, A.solid, 4.5, 'primary button label', accent);
      }
      for (const id of Object.keys(INTENTS) as Array<keyof typeof INTENTS>) {
        const I = INTENTS[id][mode];
        push('intent.' + id + '.mark/canvas', brand, mode, I.mark, T.canvas, 3, 'intent mark');
        push('intent.' + id + '.text/wash', brand, mode, I.text, I.wash, mode === 'light' ? 6 : 8, 'text on intent wash');
      }
    }
    // inverse sections in the brand view: dark set on the ink surface
    const ink = NEUTRALS[brand].light.inverse;
    const D = NEUTRALS[brand].dark;
    push('text.primary/inverse-bg', brand, 'dark', D['text-primary'], ink, 4.5, 'inverse section text');
    push('text.secondary/inverse-bg', brand, 'dark', D['text-secondary'], ink, 4.5, 'inverse section secondary');
    push('text.muted/inverse-bg', brand, 'dark', D['text-muted'], ink, 4.5, 'inverse section muted');
    for (const accent of ['hq', 'ld3', 'alran'] as AccentId[]) {
      push('accent.text/inverse-bg', brand, 'dark', ACCENTS[accent].dark.text, ink, 4.5, 'accent text in inverse section', accent);
    }
  }
  // Void haze ceiling (10.2): the lightest haze pixel keeps text readable
  const cap = VOID.lightestCap;
  const D = NEUTRALS.alran.dark;
  push('text.muted/void-haze-cap', 'alran', 'dark', D['text-muted'], cap, 4.5, 'muted text over the lightest haze pixel');
  push('text.secondary/void-haze-cap', 'alran', 'dark', D['text-secondary'], cap, 4.5, 'secondary text over the lightest haze pixel');
  push('text.primary/void-haze-cap', 'alran', 'dark', D['text-primary'], cap, 4.5, 'primary text over the lightest haze pixel');
  return out;
}

export function contrastGate(): { pass: boolean; failures: PairResult[]; total: number } {
  const all = pairingMatrix();
  const failures = all.filter((p) => !p.pass);
  return { pass: failures.length === 0, failures, total: all.length };
}
