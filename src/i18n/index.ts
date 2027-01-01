import type { Locale, Messages, Translator, Localized } from '../types.js';
import { formatIcu, validateIcu, icuVariables } from './icu.js';
import { typo } from './format.js';
import enChrome from './catalogs/en/chrome.json' with { type: 'json' };
import deChrome from './catalogs/de/chrome.json' with { type: 'json' };
import deDu from './catalogs/de/chrome.du.json' with { type: 'json' };

export { formatIcu, icuVariables, validateIcu } from './icu.js';
export type { IcuVars } from './icu.js';
export { formatNumber, formatMoney, formatDate, formatTime, formatList, compareStrings, typo } from './format.js';

export const LOCALES: Locale[] = ['de', 'en'];
export const LOCALE_NAMES: Record<Locale, string> = { de: 'Deutsch', en: 'English' };
export const HTML_LANG: Record<Locale, string> = { de: 'de', en: 'en' };
export const OG_LOCALE: Record<Locale, string> = { de: 'de_DE', en: 'en_US' };

/** Default chrome catalogs shipped with the package (sites extend or override them). */
export const chromeCatalogs: Record<Locale, Record<string, string>> = {
  en: enChrome as Record<string, string>,
  de: deChrome as Record<string, string>
};
/** Informal German overrides (alran, D-008). */
export const chromeCatalogDu: Record<string, string> = deDu as Record<string, string>;

export interface TranslatorOptions {
  locale: Locale;
  /** German address form of the brand (12.1) */
  address?: 'sie' | 'du';
  /** Site catalogs layered over the chrome defaults */
  overrides?: Record<string, string>;
}

/** Missing keys are a build error; production has no fallback locale (LND-I18-02). */
export function createTranslator(opts: TranslatorOptions): Translator {
  const strings: Record<string, string> = { ...chromeCatalogs[opts.locale] };
  if (opts.locale === 'de' && opts.address === 'du') Object.assign(strings, chromeCatalogDu);
  if (opts.overrides) Object.assign(strings, opts.overrides);
  const t = ((key: string, vars?: Record<string, string | number>) => {
    const msg = strings[key];
    if (msg === undefined) throw new Error(`Missing message key "${key}" for locale ${opts.locale}`);
    return typo(formatIcu(msg, vars ?? {}, opts.locale), opts.locale);
  }) as Translator;
  t.has = (key: string) => key in strings;
  t.locale = opts.locale;
  return t;
}

export function createMessages(opts: TranslatorOptions): Messages {
  const strings: Record<string, string> = { ...chromeCatalogs[opts.locale] };
  if (opts.locale === 'de' && opts.address === 'du') Object.assign(strings, chromeCatalogDu);
  if (opts.overrides) Object.assign(strings, opts.overrides);
  return { locale: opts.locale, strings };
}

/** Resolve a Localized value for a locale. A missing locale is a build error. */
export function resolveLocalized<T = string>(v: Localized<T> | undefined, locale: Locale): T {
  if (v === undefined || v === null) return '' as unknown as T;
  if (typeof v === 'object' && !Array.isArray(v)) {
    const o = v as { de?: T; en?: T };
    if ('de' in o || 'en' in o) {
      const r = o[locale];
      if (r === undefined) throw new Error(`Missing ${locale} text: ${JSON.stringify(v).slice(0, 80)}`);
      return r;
    }
  }
  return v as T;
}

/** Deep-resolve every {de,en} pair in a props tree. */
export function resolveDeep<T>(value: T, locale: Locale): T {
  if (Array.isArray(value)) return value.map((x) => resolveDeep(x, locale)) as unknown as T;
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    const keys = Object.keys(o);
    if (keys.length > 0 && keys.length <= 2 && keys.every((k) => k === 'de' || k === 'en')) {
      const r = (o as { de?: unknown; en?: unknown })[locale];
      if (r === undefined) throw new Error(`Missing ${locale} text: ${JSON.stringify(o).slice(0, 80)}`);
      return resolveDeep(r, locale) as T;
    }
    const out: Record<string, unknown> = {};
    for (const k of keys) out[k] = resolveDeep(o[k], locale);
    return out as T;
  }
  return value;
}

/** Catalog validation for gate G08: parity of keys and variables, valid ICU. */
export function validateCatalogs(a: Record<string, string>, b: Record<string, string>, la: Locale = 'en', lb: Locale = 'de'): string[] {
  const errors: string[] = [];
  for (const k of Object.keys(a)) if (!(k in b)) errors.push(`missing in ${lb}: ${k}`);
  for (const k of Object.keys(b)) if (!(k in a)) errors.push(`missing in ${la}: ${k}`);
  for (const k of Object.keys(a)) {
    if (!(k in b)) continue;
    const ea = validateIcu(a[k], la); if (ea) errors.push(`${la} ${k}: ${ea}`);
    const eb = validateIcu(b[k], lb); if (eb) errors.push(`${lb} ${k}: ${eb}`);
    const va = icuVariables(a[k]).sort().join(','); const vb = icuVariables(b[k]).sort().join(',');
    if (va !== vb) errors.push(`variables differ for ${k}: ${va} vs ${vb}`);
  }
  return errors;
}

/** Pseudo-localization for layout checks: en-XA adds accents and 40 % length (28.2). */
export function pseudoLocalize(s: string, percent = 40): string {
  const map: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
  let extra = Math.round(s.length * percent / 100);
  let out = '';
  for (const ch of s) {
    out += map[ch] ?? ch;
    if (extra > 0 && /[aeiouAEIOU]/.test(ch)) { out += map[ch] ?? ch; extra--; }
  }
  while (extra-- > 0) out += '·';
  return out;
}
