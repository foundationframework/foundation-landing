/**
 * Brand profile (chapter 30): a validated data file that turns the shared skeleton into one brand.
 * Adding a third brand means writing a profile and passing the gates, not forking blocks.
 */
import type { AccentId, BrandId, Locale } from '../types.js';

export interface RampParams { id: string; hue: number; l: number[]; c: number[] }

export interface BrandProfile {
  schema_version: 'ottili.landing.brand-profile/v1';
  id: BrandId | string;
  /** Customer-facing name. alran is always lowercase (D-017). */
  name: string;
  direction: 'solid-enterprise' | 'deep-dark' | string;
  character?: 'calm' | 'structured' | 'bold';
  sites: string[];
  locales: { default: Locale; supported: Locale[] };
  color: {
    neutral: RampParams;
    ink: string;
    accents: Partial<Record<AccentId, { ramp: RampParams; on_solid: 'ink' | 'white'; bright: boolean }>>;
    default_accent: AccentId;
  };
  type: {
    text: { family: string; file: string };
    display: { family: string; weight: number; tracking: string; axes?: Record<string, number> };
    mono: { family: string; file: string };
  };
  shape: { radius: { sm: number; md: number; lg: number; frame: number } };
  pattern: { engine: 'ledger' | 'void'; params: Record<string, unknown> };
  motion: { intensity: 'calm' | 'expressive'; signature: 'chain-resolve' | 'haze-in' };
  rhythm: { dark_share: { min: number; max: number }; opening_tone: 'canvas' | 'inverse'; footer: 'sunken' | 'inverse' };
  bold?: { frame_zone: boolean; card_top_border: number; final_band: 'accent' };
  header: { form: 'bar' | 'pill'; material: 'solid' | 'hairline' | 'frosted'; height: number; keep_visible: number; family_bar_tone: 'sunken' | 'inverse' };
  voice: {
    address: { de: 'sie' | 'du'; en: 'neutral' };
    glossary_ref: string;
    banned_ref: string;
    /** Extra banned phrases per brand (authority list, space-pun list) */
    banned_extra: { de: string[]; en: string[] };
  };
  logo: { mark: 'alran-flat' | 'monogram'; wordmark: string; min_size_px: number; clear_space_em: number; status: string };
  og: { template: 'light-ledger' | 'void' };
  chrome: {
    family_bar_entry: { label_key: string; href: string };
    header_cta_product: string;
    glass_header: boolean;
    glass_overlays: boolean;
    dust: boolean;
    reveal: boolean;
  };
  legal: { entity_ref: string };
}

const ACCENT_IDS: AccentId[] = ['hq', 'ld3', 'alran'];

/** Schema validation: unknown keys are rejected (LND-BRD-01). Returns a list of problems. */
export function validateBrandProfile(p: unknown): string[] {
  const errors: string[] = [];
  const o = p as Record<string, any>;
  if (!o || typeof o !== 'object') return ['profile is not an object'];
  const allowed = ['schema_version', 'id', 'name', 'direction', 'character', 'sites', 'locales', 'color', 'type', 'shape', 'pattern', 'motion', 'rhythm', 'bold', 'header', 'voice', 'logo', 'og', 'chrome', 'legal'];
  for (const k of Object.keys(o)) if (!allowed.includes(k)) errors.push(`unknown key: ${k}`);
  for (const k of allowed) if (!['character', 'bold'].includes(k) && !(k in o)) errors.push(`missing key: ${k}`);
  if (o.schema_version !== 'ottili.landing.brand-profile/v1') errors.push('schema_version must be ottili.landing.brand-profile/v1');
  if (typeof o.name === 'string' && o.id === 'alran' && o.name !== o.name.toLowerCase()) errors.push('alran is written in lowercase (D-017)');
  const acc = Object.keys(o.color?.accents ?? {});
  if (acc.length < 1 || acc.length > 3) errors.push('a brand has between one and three accents (LND-BRD-03)');
  for (const a of acc) if (!ACCENT_IDS.includes(a as AccentId)) errors.push(`unknown accent: ${a}`);
  if (o.color && !acc.includes(o.color.default_accent)) errors.push('default_accent must be one of the accents');
  const r = o.shape?.radius;
  if (!r || ['sm', 'md', 'lg', 'frame'].some((k) => typeof r[k] !== 'number')) errors.push('shape.radius needs sm, md, lg and frame');
  const d = o.rhythm?.dark_share;
  if (!d || !(d.min < d.max)) errors.push('rhythm.dark_share needs min < max');
  if (o.locales && !o.locales.supported?.includes(o.locales.default)) errors.push('default locale must be supported');
  if (o.chrome?.glass_header && o.id === 'ottili') errors.push('frosted glass is a material of alran.ai only (D-023)');
  if (o.logo && (!o.logo.min_size_px || !o.logo.clear_space_em)) errors.push('logo needs a minimum size and clear space (LND-BRD-07)');
  return errors;
}
