/**
 * Locale formatting (7.3, 28.3). Uses Intl only. German 1.234,56 and 29 € (euro after the number),
 * English 1,234.56 and €29. Dates are written out: 7. Oktober 2026 / 7 October 2026.
 */
import type { Locale } from '../types.js';

const NB = ' ';
const BCP: Record<Locale, string> = { de: 'de-DE', en: 'en-IE' };

export function formatNumber(n: number, locale: Locale, fractionDigits?: number): string {
  return new Intl.NumberFormat(BCP[locale], {
    minimumFractionDigits: fractionDigits ?? 0,
    maximumFractionDigits: fractionDigits ?? 2
  }).format(n);
}

/** Money from minor units. Whole amounts drop the decimals. */
export function formatMoney(minor: number, currency: string, locale: Locale, opts: { decimals?: number } = {}): string {
  const whole = minor % 100 === 0;
  const digits = opts.decimals ?? (whole ? 0 : 2);
  return new Intl.NumberFormat(BCP[locale], { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(minor / 100);
}

export function formatDate(iso: string, locale: Locale, opts: { month?: 'long' | 'short' | 'numeric'; day?: boolean } = {}): string {
  const d = new Date(iso.length <= 10 ? iso + 'T12:00:00Z' : iso);
  return new Intl.DateTimeFormat(BCP[locale], { day: opts.day === false ? undefined : 'numeric', month: opts.month ?? 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function formatTime(iso: string, locale: Locale): string {
  const d = new Date(iso);
  const t = new Intl.DateTimeFormat(BCP[locale], { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Berlin' }).format(d);
  return locale === 'de' ? t + NB + 'Uhr' : t;
}

export function formatList(items: string[], locale: Locale): string {
  return new Intl.ListFormat(BCP[locale], { style: 'long', type: 'conjunction' }).format(items);
}

export function compareStrings(a: string, b: string, locale: Locale): number {
  return new Intl.Collator(BCP[locale]).compare(a, b);
}

/**
 * Typography (7.3): non-breaking space between number and unit or symbol, in abbreviations like z. B.,
 * and ranges with an en dash. Applied to visible strings at render time.
 */
export function typo(text: string, locale: Locale): string {
  let s = text;
  // number + unit/symbol
  s = s.replace(/(\d) (%|€|\$|£|MB|GB|KB|TB|kB|ms|min|h|kg|km|m²|Mio\.|Mrd\.|Tage|Tagen|Stunden|Minuten|days|hours|minutes)(?![\p{L}])/gu, '$1' + NB + '$2');
  if (locale === 'de') {
    s = s.replace(/\b(z\.|d\.|u\.|i\.|v\.|s\.) (B\.|h\.|a\.|e\.|A\.|o\.)/g, '$1' + NB + '$2');
    s = s.replace(/\b(Nr\.|Abs\.|Art\.|Kap\.|ca\.|bzw\.|inkl\.|zzgl\.|ggf\.|vgl\.) (?=[\p{L}\d])/gu, '$1' + NB);
  }
  return s;
}
