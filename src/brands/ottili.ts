import type { BrandProfile } from './schema.js';

/** Ottili ONE · Solid Enterprise (D-004, D-020). Appendix A. */
export const ottili: BrandProfile = {
  schema_version: 'ottili.landing.brand-profile/v1',
  id: 'ottili',
  name: 'Ottili ONE',
  direction: 'solid-enterprise',
  character: 'bold',
  sites: ['ottili.one'],
  locales: { default: 'de', supported: ['de', 'en'] },
  color: {
    neutral: {
      id: 'paper', hue: 85,
      l: [0.985, 0.970, 0.952, 0.934, 0.914, 0.890, 0.855, 0.800, 0.640, 0.590, 0.480, 0.240],
      c: [0.004, 0.005, 0.006, 0.007, 0.008, 0.009, 0.010, 0.011, 0.011, 0.011, 0.011, 0.012]
    },
    ink: 'oklch(0.20 0.025 290)',
    accents: {
      hq: { ramp: { id: 'ink-violet', hue: 292, l: [0.99, 0.97, 0.94, 0.91, 0.88, 0.84, 0.79, 0.72, 0.50, 0.46, 0.43, 0.30], c: [0.004, 0.012, 0.03, 0.05, 0.07, 0.09, 0.11, 0.13, 0.15, 0.15, 0.15, 0.1] }, on_solid: 'white', bright: false },
      ld3: { ramp: { id: 'emerald', hue: 160, l: [0.99, 0.975, 0.95, 0.92, 0.89, 0.85, 0.81, 0.77, 0.72, 0.76, 0.5, 0.33], c: [0.004, 0.02, 0.05, 0.09, 0.12, 0.14, 0.15, 0.16, 0.16, 0.16, 0.11, 0.07] }, on_solid: 'ink', bright: true }
    },
    default_accent: 'hq'
  },
  type: {
    text: { family: 'Inter', file: 'inter-var-latin.woff2' },
    display: { family: 'Inter', weight: 600, tracking: '-0.025em' },
    mono: { family: 'JetBrains Mono', file: 'jetbrains-mono-var-latin.woff2' }
  },
  shape: { radius: { sm: 4, md: 6, lg: 10, frame: 12 } },
  pattern: { engine: 'ledger', params: { guides: 'home-hero', columns: 12, opacity: 0.04 } },
  motion: { intensity: 'calm', signature: 'chain-resolve' },
  rhythm: { dark_share: { min: 0.25, max: 0.35 }, opening_tone: 'canvas', footer: 'sunken' },
  bold: { frame_zone: true, card_top_border: 3, final_band: 'accent' },
  header: { form: 'bar', material: 'solid', height: 56, keep_visible: 5, family_bar_tone: 'sunken' },
  voice: {
    address: { de: 'sie', en: 'neutral' },
    glossary_ref: 'glossary.yaml',
    banned_ref: 'banned.yaml',
    banned_extra: {
      // authority style (37.6), German on ottili.one
      de: ['Mehrwert', 'ganzheitlich', 'Synergie', 'Prozessoptimierung', 'im Rahmen von', 'hinsichtlich', 'diesbezüglich', 'hiermit', 'zeitnah', 'Sehr geehrte'],
      en: []
    }
  },
  logo: { mark: 'monogram', wordmark: 'Ottili', min_size_px: 24, clear_space_em: 0.5, status: 'placeholder (OD-22)' },
  og: { template: 'light-ledger' },
  chrome: {
    family_bar_entry: { label_key: 'fam.ottili', href: 'https://ottili.one' },
    header_cta_product: 'hq',
    glass_header: false,
    glass_overlays: false,
    dust: false,
    reveal: true
  },
  legal: { entity_ref: 'legal.entity.primary' }
};
