import type { BrandProfile } from './schema.js';

/** alran · Deep Dark (D-004, D-016, D-017). Written in lowercase, also at the start of a sentence. */
export const alran: BrandProfile = {
  schema_version: 'ottili.landing.brand-profile/v1',
  id: 'alran',
  name: 'alran',
  direction: 'deep-dark',
  sites: ['alran.ai'],
  locales: { default: 'en', supported: ['de', 'en'] },
  color: {
    neutral: {
      id: 'snow', hue: 250,
      l: [0.985, 0.968, 0.950, 0.932, 0.912, 0.888, 0.855, 0.800, 0.640, 0.590, 0.480, 0.240],
      c: [0.004, 0.006, 0.008, 0.010, 0.012, 0.014, 0.016, 0.018, 0.024, 0.022, 0.020, 0.018]
    },
    ink: 'oklch(0.14 0.03 262)',
    accents: {
      alran: { ramp: { id: 'glacier', hue: 215, l: [0.99, 0.97, 0.94, 0.91, 0.88, 0.84, 0.80, 0.76, 0.74, 0.77, 0.50, 0.32], c: [0.004, 0.015, 0.035, 0.06, 0.08, 0.1, 0.11, 0.11, 0.11, 0.11, 0.09, 0.06] }, on_solid: 'ink', bright: true }
    },
    default_accent: 'alran'
  },
  type: {
    text: { family: 'Inter', file: 'inter-var-latin.woff2' },
    // OD-01: the display face is open. Inter 600 stands in until the Owner decides.
    display: { family: 'Inter', weight: 600, tracking: '-0.035em' },
    mono: { family: 'JetBrains Mono', file: 'jetbrains-mono-var-latin.woff2' }
  },
  shape: { radius: { sm: 6, md: 10, lg: 16, frame: 20 } },
  pattern: { engine: 'void', params: { haze: 'calm', dust: 'calm', dustMode: 'fixed', grain: 0.03, seam: true, seed: 7, rotation: 12, ratio: 2.4 } },
  motion: { intensity: 'expressive', signature: 'haze-in' },
  rhythm: { dark_share: { min: 0.45, max: 0.55 }, opening_tone: 'inverse', footer: 'inverse' },
  header: { form: 'pill', material: 'frosted', height: 48, keep_visible: 2, family_bar_tone: 'inverse' },
  voice: {
    address: { de: 'du', en: 'neutral' },
    glossary_ref: 'glossary.yaml',
    banned_ref: 'banned.yaml',
    banned_extra: {
      // space puns (37.6)
      de: ['Rakete', 'Raumschiff', 'Mondlandung', 'Galaxie', 'Universum', 'astronomisch', 'stellar', 'zu den Sternen', 'ad astra'],
      en: ['rocket', 'to the moon', 'galaxy brain', 'mission-critical', 'liftoff', 'blast off', 'ad astra']
    }
  },
  logo: { mark: 'alran-flat', wordmark: 'alran', min_size_px: 24, clear_space_em: 0.5, status: 'rough trace of the supplied master (OD-02)' },
  og: { template: 'void' },
  chrome: {
    family_bar_entry: { label_key: 'fam.alran', href: 'https://alran.ai' },
    header_cta_product: 'ai',
    glass_header: true,
    glass_overlays: true,
    dust: true,
    reveal: true
  },
  legal: { entity_ref: 'legal.entity.primary' }
};
