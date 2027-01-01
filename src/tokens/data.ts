/**
 * Token values of the design language (chapters 5 to 9). Normative defaults: a change here is a change
 * to the blueprint (LND-GTE-03). Colors are the compiled sRGB fallbacks of chapter 6; the OKLCH
 * authoring parameters live in the brand profiles.
 */
import type { AccentId, BrandId } from '../types.js';

export type Mode = 'light' | 'dark';

export const SURFACE_KEYS = [
  'canvas', 'raised', 'sunken', 'overlay', 'inverse',
  'text-primary', 'text-secondary', 'text-muted', 'text-inverse',
  'border-subtle', 'border-default', 'border-strong', 'focus-outer'
] as const;
export type SurfaceKey = typeof SURFACE_KEYS[number];

/** 6.3 semantic mapping */
export const NEUTRALS: Record<BrandId, Record<Mode, Record<SurfaceKey, string>>> = {
  ottili: {
    light: {
      canvas: '#FBFAF7', raised: '#FFFFFF', sunken: '#F7F5F1', overlay: '#FFFFFF', inverse: '#161421',
      'text-primary': '#161421', 'text-secondary': '#605D57', 'text-muted': '#726E68', 'text-inverse': '#FBFAF7',
      'border-subtle': '#DDDAD4', 'border-default': '#D2CFC8', 'border-strong': '#8F8C85', 'focus-outer': '#FFFFFF'
    },
    dark: {
      canvas: '#0B0A0F', raised: '#15141A', sunken: '#060609', overlay: '#1B1B22', inverse: '#FBFAF7',
      'text-primary': '#F5F3EF', 'text-secondary': '#B1B0B7', 'text-muted': '#929199', 'text-inverse': '#161421',
      'border-subtle': '#24232A', 'border-default': '#302F38', 'border-strong': '#63626D', 'focus-outer': '#0B0A0F'
    }
  },
  alran: {
    light: {
      canvas: '#F8FAFD', raised: '#FFFFFF', sunken: '#F3F5F8', overlay: '#FFFFFF', inverse: '#050A16',
      'text-primary': '#050A16', 'text-secondary': '#565F68', 'text-muted': '#686F79', 'text-inverse': '#EFF4FA',
      'border-subtle': '#D6DBE1', 'border-default': '#CBD0D6', 'border-strong': '#878D93', 'focus-outer': '#FFFFFF'
    },
    dark: {
      canvas: '#050A16', raised: '#0B1320', sunken: '#02050D', overlay: '#121B2A', inverse: '#F8FAFD',
      'text-primary': '#EFF4FA', 'text-secondary': '#AFB8C4', 'text-muted': '#8F99A9', 'text-inverse': '#050A16',
      'border-subtle': '#1A2230', 'border-default': '#273042', 'border-strong': '#5C6981', 'focus-outer': '#050A16'
    }
  }
};

export interface AccentSlots { fill: string; solid: string; hover: string; on: string; text: string; line: string; wash: string }

/** 6.4 accent slots */
export const ACCENTS: Record<AccentId, Record<Mode, AccentSlots>> = {
  hq: {
    light: { fill: '#674EB0', solid: '#674EB0', hover: '#5B40A1', on: '#FFFFFF', text: '#543A97', line: '#674EB0', wash: '#EEECFE' },
    dark: { fill: '#A18DEE', solid: '#A18DEE', hover: '#B09EF9', on: '#161421', text: '#C5B9FF', line: '#9482DB', wash: '#251E3E' }
  },
  ld3: {
    light: { fill: '#12C281', solid: '#12C281', hover: '#41CE90', on: '#161421', text: '#0B6F49', line: '#0B6F49', wash: '#DDF8E8' },
    dark: { fill: '#12C281', solid: '#12C281', hover: '#46D193', on: '#161421', text: '#82E6B3', line: '#12C281', wash: '#082B1B' }
  },
  alran: {
    light: { fill: '#45BCD6', solid: '#45BCD6', hover: '#5BC8E1', on: '#050A16', text: '#036881', line: '#036881', wash: '#DFF6FC' },
    dark: { fill: '#45BCD6', solid: '#45BCD6', hover: '#65CBE3', on: '#050A16', text: '#85DDF3', line: '#45BCD6', wash: '#072930' }
  }
};

export type IntentId = 'info' | 'success' | 'warning' | 'danger' | 'pending';
/** 6.5 intent colors */
export const INTENTS: Record<IntentId, Record<Mode, { mark: string; text: string; wash: string }>> = {
  info: { light: { mark: '#0080CA', text: '#045C93', wash: '#EAF5FE' }, dark: { mark: '#4DACF6', text: '#80C5FF', wash: '#0F2638' } },
  success: { light: { mark: '#18883A', text: '#1F652F', wash: '#E7F9E8' }, dark: { mark: '#60C473', text: '#8CD195', wash: '#112B16' } },
  warning: { light: { mark: '#B37903', text: '#73510E', wash: '#FFF2DE' }, dark: { mark: '#F9B73F', text: '#DEB77A', wash: '#322000' } },
  danger: { light: { mark: '#D73337', text: '#A9131F', wash: '#FFEFEE' }, dark: { mark: '#FF645F', text: '#FFA098', wash: '#371B19' } },
  pending: { light: { mark: '#768193', text: '#4E5969', wash: '#EFF2F7' }, dark: { mark: '#949FB2', text: '#B3BFD2', wash: '#1C2432' } }
};

/** 6.7 data visualization palette */
export const DATAVIZ = {
  light: ['accent', '#2474CF', '#CF630D', '#048E7A', '#B84999', '#A68922', '#677284'],
  dark: ['accent', '#54A0FE', '#FFA666', '#45CAB1', '#E875C6', '#DABC43', '#919CAE']
};

/** 10.2 Void constants (alran) */
export const VOID = {
  glacier: '#45BCD6', deep: '#214092', star: '#EFF4FA', base: '#050A16', lightestCap: '#142F4C',
  hazeGlacierAlpha: 0.14, hazeDeepAlpha: 0.26, panelLight: 0.08, grain: 0.03
};

/** 7.2 fluid scale */
export const TYPE_SCALE = [
  { id: 'display-2xl', cls: 't-d2xl', min: 52, max: 96, clamp: 'clamp(3.25rem, 2.333rem + 4.074vw, 6rem)', lh: 0.98, tr: -0.04 },
  { id: 'display-xl', cls: 't-dxl', min: 44, max: 72, clamp: 'clamp(2.75rem, 2.167rem + 2.593vw, 4.5rem)', lh: 1.0, tr: -0.035 },
  { id: 'display-lg', cls: 't-dlg', min: 38, max: 56, clamp: 'clamp(2.375rem, 2rem + 1.667vw, 3.5rem)', lh: 1.04, tr: -0.03 },
  { id: 'h1', cls: 't-h1', min: 34, max: 48, clamp: 'clamp(2.125rem, 1.833rem + 1.296vw, 3rem)', lh: 1.1, tr: -0.025 },
  { id: 'h2', cls: 't-h2', min: 28, max: 36, clamp: 'clamp(1.75rem, 1.583rem + 0.7407vw, 2.25rem)', lh: 1.15, tr: -0.02 },
  { id: 'h3', cls: 't-h3', min: 22, max: 28, clamp: 'clamp(1.375rem, 1.25rem + 0.5556vw, 1.75rem)', lh: 1.25, tr: -0.012 },
  { id: 'h4', cls: 't-h4', min: 19, max: 22, clamp: 'clamp(1.1875rem, 1.125rem + 0.2778vw, 1.375rem)', lh: 1.3, tr: -0.006 },
  { id: 'body-lg', cls: 't-bl', min: 18, max: 20, clamp: 'clamp(1.125rem, 1.083rem + 0.1852vw, 1.25rem)', lh: 1.6, tr: 0 },
  { id: 'body', cls: 't-b', min: 16, max: 17, clamp: 'clamp(1rem, 0.9792rem + 0.09259vw, 1.0625rem)', lh: 1.6, tr: 0 },
  { id: 'body-sm', cls: 't-bs', min: 14, max: 15, clamp: 'clamp(0.875rem, 0.8542rem + 0.09259vw, 0.9375rem)', lh: 1.5, tr: 0 },
  { id: 'caption', cls: 't-cap', min: 13, max: 13, clamp: '0.8125rem', lh: 1.45, tr: 0.005 },
  { id: 'eyebrow', cls: 't-eb', min: 12, max: 13, clamp: 'clamp(0.75rem, 0.7292rem + 0.09259vw, 0.8125rem)', lh: 1.2, tr: 0.04 },
  { id: 'metric', cls: 't-met', min: 40, max: 64, clamp: 'clamp(2.5rem, 2rem + 2.222vw, 4rem)', lh: 1.0, tr: -0.02 }
] as const;

/** 11.1 motion tokens */
export const MOTION = {
  instant: 0, fast: 120, normal: 200, slow: 360, reveal: 480, signature: 900,
  ease: 'cubic-bezier(0.2, 0, 0, 1)', out: 'cubic-bezier(0.16, 1, 0.3, 1)', in: 'cubic-bezier(0.7, 0, 0.84, 0)'
} as const;

/** 8.1 spacing */
export const SPACE = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96] as const;

/** 8.3 breakpoints */
export const BREAKPOINTS = { sm: 480, md: 768, lg: 1024, xl: 1280, '2xl': 1536 } as const;

/** 9.2 radius per brand */
export const RADIUS: Record<BrandId, { sm: number; md: number; lg: number; frame: number }> = {
  ottili: { sm: 4, md: 6, lg: 10, frame: 12 },
  alran: { sm: 6, md: 10, lg: 16, frame: 20 }
};

/** Chrome sizes (8.5, 14.2) */
export const CHROME = {
  ottili: { headerHeight: 56, pill: false },
  alran: { headerHeight: 48, pill: true, pillMaxWidth: 680, pillTop: 12 }
} as const;

/** Glass (9.3, D-023): alran only */
export const GLASS = { blur: 18, saturation: 160, alpha: 55, lightAlpha: 96, overlayAlpha: 72, paletteAlpha: 78 };

/** Ink of each brand (6.1) */
export const INK: Record<BrandId, { ink: string; paper: string }> = {
  ottili: { ink: '#161421', paper: '#FBFAF7' },
  alran: { ink: '#050A16', paper: '#F8FAFD' }
};
