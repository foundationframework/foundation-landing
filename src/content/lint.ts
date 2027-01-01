/**
 * Content lint (gate G10, chapter 12 and 37): banned phrases, hype list, brand rules, length limits,
 * heading case, jargon, sentence length and readability. Heuristics: they flag, a person decides.
 */
import type { Locale } from '../types.js';

export type Severity = 'error' | 'warning';
export interface Finding { severity: Severity; rule: string; message: string; match?: string }

/** 12.7 banned phrases (both languages) plus the hype list of 37.6. Case-insensitive, matched on word boundaries. */
export const BANNED: Record<Locale, string[]> = {
  de: ['revolutionär', 'bahnbrechend', 'nahtlos', 'entfesseln', 'ganzheitlich', 'Synergie', 'Game-Changer', 'ultimativ', 'next level', 'magisch', 'leistungsstark', 'innovativ', 'intuitiv', 'state-of-the-art', 'cutting-edge', 'supercharge', 'mühelos'],
  en: ['revolutionary', 'groundbreaking', 'seamless', 'seamlessly', 'unleash', 'supercharge', 'next-generation', 'state-of-the-art', 'game-changer', 'ultimate', 'AI-powered', 'next level', 'magical', 'powerful', 'innovative', 'intuitive', 'cutting-edge', 'effortless', 'effortlessly']
};

/** 37.3 machinery words that fail in marketing templates (buyer language, D-015). */
export const JARGON_ERROR: Record<Locale, string[]> = {
  de: ['Unified API Gateway', 'Gateway', 'Redis', 'PostgreSQL', 'Datenbank', 'Cache', 'Microservice', 'Kubernetes', 'Container', 'Multi-Tenant', 'Orchestrierung', 'Workflow-Engine', 'RAG', 'Vektorsuche', 'Embeddings', 'LLM', 'Latenz', 'Durchsatz', 'RBAC', 'SCIM'],
  en: ['Unified API Gateway', 'gateway', 'Redis', 'PostgreSQL', 'database', 'cache', 'microservice', 'Kubernetes', 'container', 'multi-tenant', 'orchestration', 'workflow engine', 'RAG', 'vector search', 'embeddings', 'LLM', 'latency', 'throughput', 'RBAC', 'SCIM']
};
/** Terms the buyer may use themselves: at most two per page (37.3). */
export const JARGON_LIMITED: string[] = ['API', 'Webhook', 'Webhooks', 'MCP', 'SSO', 'Token', 'Agent', 'Agents', 'Agenten'];

/** Legacy names are forbidden in new copy (chapter 4). */
export const LEGACY_NAMES = ['Rooke', 'CodeHelm', 'Ottili Coder', 'Bimbo'];

export interface LintOptions {
  locale: Locale;
  brand: 'ottili' | 'alran';
  kind?: 'marketing' | 'docs' | 'legal' | 'ui';
  extraBanned?: string[];
}

const wordRe = (w: string) => new RegExp('(^|[^\\p{L}\\p{N}-])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '(?=$|[^\\p{L}\\p{N}-])', 'iu');

export function splitSentences(text: string): string[] {
  return text.replace(/\b(z|d|u|i|v|s|ca|bzw|inkl|zzgl|ggf|vgl|Nr|Abs|Art|Kap|St|usw|etc|e\.g|i\.e)\./g, '$1§').split(/(?<=[.!?…])\s+(?=[\p{Lu}„“"(\d]|alran\b)/u).map((s) => s.replace(/§/g, '.').trim()).filter(Boolean);
}

export function wordsOf(text: string): string[] { return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)); }

/** Syllable estimate for readability formulas. */
export function countSyllables(word: string, locale: Locale): number {
  const w = word.toLowerCase().replace(/[^a-zäöüéèàâ]/g, '');
  if (!w) return 0;
  const groups = w.match(locale === 'de' ? /[aeiouäöüy]+/g : /[aeiouy]+/g);
  let n = groups ? groups.length : 1;
  if (locale === 'en' && /e$/.test(w) && !/le$/.test(w) && n > 1) n--;
  return Math.max(1, n);
}

/** Flesch-Kincaid grade (en) and Wiener Sachtextformel 1 (de). */
export function readability(text: string, locale: Locale): { grade: number; avgSentence: number; longest: number; longestText?: string } {
  const sentences = splitSentences(text);
  const words = wordsOf(text);
  if (!sentences.length || !words.length) return { grade: 0, avgSentence: 0, longest: 0 };
  const lens = sentences.map((s) => wordsOf(s).length);
  const avg = words.length / sentences.length;
  const syl = words.map((w) => countSyllables(w, locale));
  if (locale === 'en') {
    const grade = 0.39 * avg + 11.8 * (syl.reduce((a, b) => a + b, 0) / words.length) - 15.59;
    return { grade: Math.round(grade * 10) / 10, avgSentence: Math.round(avg * 10) / 10, longest: Math.max(...lens), longestText: sentences[lens.indexOf(Math.max(...lens))] };
  }
  const ms = (syl.filter((s) => s >= 3).length / words.length) * 100;
  const sl = avg;
  const iw = (words.filter((w) => w.replace(/[^\p{L}]/gu, '').length > 6).length / words.length) * 100;
  const es = (syl.filter((s) => s === 1).length / words.length) * 100;
  const wstf = 0.1935 * ms + 0.1672 * sl + 0.1297 * iw - 0.0327 * es - 0.875;
  return { grade: Math.round(wstf * 10) / 10, avgSentence: Math.round(avg * 10) / 10, longest: Math.max(...lens), longestText: sentences[lens.indexOf(Math.max(...lens))] };
}

/** English headings are sentence case (LND-VOI-03): flag Title Case with at least four words. */
export function isTitleCase(text: string): boolean {
  const words = text.split(/\s+/).filter((w) => /^[\p{L}]/u.test(w));
  if (words.length < 4) return false;
  const rest = words.slice(1).filter((w) => w.length > 3);
  if (rest.length < 3) return false;
  const caps = rest.filter((w) => /^\p{Lu}/u.test(w) && !/^\p{Lu}{2,}$/u.test(w));
  return caps.length / rest.length > 0.6;
}

export function lintText(text: string, o: LintOptions): Finding[] {
  const f: Finding[] = [];
  const { locale } = o;
  const kind = o.kind ?? 'marketing';
  const add = (severity: Severity, rule: string, message: string, match?: string) => f.push({ severity, rule, message, match });
  for (const b of BANNED[locale].concat(o.extraBanned ?? [])) {
    const m = wordRe(b).exec(text);
    if (m) add('error', 'banned-phrase', `banned or hype phrase "${b}"`, b);
  }
  if (/(^|[^\d])[!]\s*($|\n)|!(?=\s*$)/.test(text) || /\w!\s/.test(text)) add('error', 'exclamation', 'exclamation mark at the end of a sentence');
  for (const n of LEGACY_NAMES) if (wordRe(n).test(text)) add('error', 'legacy-name', `legacy name "${n}" is forbidden in new copy`, n);
  if (/\bAlran\b|\bALRAN\b/.test(text)) add('error', 'brand-case', 'alran is written in lowercase, also at the start of a sentence (D-017)');
  if (/"/.test(text.replace(/<[^>]*>/g, '')) && kind !== 'docs') add('warning', 'quotes', 'use typographic quotes („…“ / “…”)');
  if (/ - /.test(text)) add('warning', 'dash', 'use an en dash with spaces for a dash used as punctuation');
  if (/\.\.\./.test(text)) add('warning', 'ellipsis', 'use the ellipsis character …');
  if (/\b(click here|hier klicken)\b/i.test(text)) add('error', 'link-text', 'links name their destination');
  if (/\*|:in\b|_innen|\b\w+Innen\b/.test(text) && locale === 'de') add('warning', 'gender-style', 'house style avoids gender asterisks, colons and internal capitals (D-011)');
  if (kind === 'marketing') {
    for (const j of JARGON_ERROR[locale]) if (wordRe(j).test(text)) add('error', 'jargon', `machinery word "${j}" does not belong in marketing copy (37.3)`, j);
    if (locale === 'de') {
      for (const w of ['Lösung', 'Lösungen']) if (wordRe(w).test(text) && o.brand === 'ottili') add('warning', 'authority-style', `"${w}" reads as authority speak when it is a vague noun`, w);
      const words = wordsOf(text);
      const ung = words.filter((w) => /(ung|keit|heit)(en|s|e)?$/i.test(w)).length;
      if (words.length > 40 && ung / words.length > 0.06) add('warning', 'nominal-style', 'words ending in -ung, -keit or -heit exceed 6 %');
    }
    if (o.brand === 'alran') {
      // space puns (37.6) are brand extras
    }
    const r = readability(text, locale);
    const enough = wordsOf(text).length >= 80; // readability formulas are unstable on a few lines of text
    const limit = locale === 'de' ? { avg: 16, max: 28, grade: 8 } : { avg: 18, max: 30, grade: 8 };
    if (r.longest > limit.max) add('error', 'sentence-length', `a sentence has ${r.longest} words (limit ${limit.max}): “${(r.longestText ?? '').slice(0, 100)}…”`);
    if (r.avgSentence > limit.avg) add('warning', 'sentence-length', `average sentence length ${r.avgSentence} (limit ${limit.avg})`);
    if (enough && r.grade > limit.grade + 2) add('error', 'readability', `readability ${r.grade} (limit ${limit.grade}, error at +2)`);
    else if (enough && r.grade > limit.grade) add('warning', 'readability', `readability ${r.grade} (limit ${limit.grade})`);
    const second = (text.match(locale === 'de' ? /\b(Sie|Ihr|Ihre|Ihren|Ihrem|Ihres|du|dein|deine|deinen|deinem|dich|dir)\b/gi : /\b(you|your|yours)\b/gi) ?? []).length;
    const first = (text.match(locale === 'de' ? /\b(wir|unser|unsere|unseren|uns)\b/gi : /\b(we|our|ours|us)\b/gi) ?? []).length;
    if (first > second && first > 2) add('warning', 'reader-ratio', 'first-person plural outnumbers second person');
  }
  return f;
}

export interface LengthRule { kind: 'h1' | 'lede' | 'meta-description' | 'og-title' | 'feature-title' | 'faq-answer' | 'alt' | 'button' | 'nav'; hard?: boolean }
const LIMITS: Record<LengthRule['kind'], { max: number; min?: number; words?: boolean; hard: boolean }> = {
  h1: { max: 70, hard: false },
  lede: { max: 160, hard: false },
  'meta-description': { min: 120, max: 155, hard: true },
  'og-title': { max: 60, hard: true },
  'feature-title': { max: 40, hard: false },
  'faq-answer': { max: 90, words: true, hard: false },
  alt: { max: 125, hard: false },
  button: { max: 25, hard: false },
  nav: { max: 18, hard: false }
};

/** 12.8 length limits. Meta and Open Graph limits are hard; the others warn. */
export function lintLength(text: string, kind: LengthRule['kind']): Finding[] {
  const lim = LIMITS[kind];
  const n = lim.words ? wordsOf(text).length : [...text].length;
  const f: Finding[] = [];
  if (n > lim.max) f.push({ severity: lim.hard ? 'error' : 'warning', rule: 'length-' + kind, message: `${kind} has ${n}${lim.words ? ' words' : ' characters'} (limit ${lim.max})` });
  if (lim.min && n < lim.min) f.push({ severity: lim.hard ? 'error' : 'warning', rule: 'length-' + kind, message: `${kind} has ${n} characters (minimum ${lim.min})` });
  return f;
}

/** Numbers with units in prose must come from claims or projections (37.6): flag them as warnings for review. */
export function unwrappedNumericFacts(text: string): string[] {
  const out: string[] = [];
  const re = /\b\d[\d.,]*\s?(%|€|\$|Mio\.|Prozent|percent|ms|GB|MB|Nutzer|users|customers|Kunden|Tage|days)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push(m[0]);
  return out;
}
