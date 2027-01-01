/**
 * @ottili/foundation-landing
 *
 * Website design language of the Ottili Foundation Framework: tokens, brand profiles (Ottili ONE and alran),
 * blocks, chrome, page templates, SEO and commerce helpers. Framework-free HTML rendering that runs in Node,
 * Cloudflare Workers and any edge runtime. Zero runtime dependencies, no network calls, no environment access.
 */
export type {
  Locale,
  BrandId,
  AccentId,
  Tone,
  Space,
  Width,
  ThemeMode,
  Localized,
  BillingStatus,
  TrustState,
  ClaimStatus,
  LegalStatus,
  ProjectionHealth,
  Rect,
  Html,
  Messages,
  Translator,
  RegistryProduct,
  ChainDefinition,
  Plan,
  PricingProjection,
  ModelRecord,
  ClaimRecord,
  TrustRecord,
  LegalEntity,
  LegalDocument,
  StatusProjection,
  ReleaseEntry,
  DataSources,
  PageLink,
  SiteInfo,
  RenderContext,
  BlockProps,
  BlockEntry,
  SectionHead,
  PageSpec
} from './types.js';
export const LANDING_PACKAGE = '@ottili/foundation-landing';
export const LANDING_VERSION = '3.0.0-alpha.1';
export { brandProfiles, getBrand, validateBrandProfile, ottili, alran } from './brands/index.js';
export type { BrandProfile } from './brands/schema.js';
export { createContext, renderPage, crumbsFor } from './templates/page.js';
export type { SiteEnv, RenderedPage } from './templates/page.js';
export { validatePageSpec } from './templates/validate.js';
export { TEMPLATES, TEMPLATE_IDS } from './templates/catalog.js';
export { createTranslator, resolveLocalized, resolveDeep } from './i18n/index.js';
