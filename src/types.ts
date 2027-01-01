/**
 * Shared types of @ottili/foundation-landing.
 * Blocks take typed, serializable props and never fetch data (LND-BLK-02).
 */

export type Locale = 'de' | 'en';
export type BrandId = 'ottili' | 'alran';
export type AccentId = 'hq' | 'ld3' | 'alran';
export type Tone = 'canvas' | 'sunken' | 'raised' | 'inverse';
export type Space = 'sm' | 'md' | 'lg' | 'xl';
export type Width = 'prose' | 'content' | 'wide' | 'bleed';
export type ThemeMode = 'brand' | 'light' | 'dark';

/** A value that may be authored per locale. Plain strings apply to every locale. */
export type Localized<T = string> = T | { de?: T; en?: T };

export type BillingStatus = 'purchasable' | 'pilot' | 'contact_sales' | 'not_yet_sold' | 'deprecated';
export type TrustState = 'not_started' | 'in_preparation' | 'attested' | 'certified' | 'not_applicable';
export type ClaimStatus = 'draft' | 'verified' | 'expired' | 'retired';
export type LegalStatus = 'draft' | 'in_review' | 'approved' | 'superseded' | 'withdrawn';
export type ProjectionHealth = 'signed' | 'unsigned-seed' | 'invalid';

export interface Rect { x: number; y: number; w: number; h: number }

/** Result of every block renderer. Never construct directly; use `html` and `raw` from ./render. */
export type Html = import('./render/html.js').SafeHtml;

export interface Messages {
  locale: Locale;
  /** flat key -> string */
  strings: Record<string, string>;
}

export interface Translator {
  (key: string, vars?: Record<string, string | number>): string;
  has(key: string): boolean;
  locale: Locale;
}

export interface RegistryProduct {
  id: string;
  name: Localized;
  descriptor: Localized;
  /** page_id of the product page */
  page: string;
  accent?: AccentId | null;
  billing_status: BillingStatus;
  /** the product has a free entry plan (drives "Start free" when it has no plan records of its own) */
  free?: boolean;
  /** canonical chain id (10.4) */
  chain?: string;
  /** Plan ids that belong to the product */
  plans?: string[];
}

export interface ChainDefinition {
  id: string;
  label: Localized;
  nodes: Array<{ id: string; label: Localized; caption?: Localized; status?: 'done' | 'pending' | 'optional' }>;
}

export interface Plan {
  plan_id: string;
  product_id: string;
  name: Localized;
  audience: 'personal' | 'team' | 'business' | 'enterprise' | 'api';
  /** one line for the audience */
  summary?: Localized;
  billing_status: BillingStatus;
  free?: boolean;
  recommended?: { reason: string } | null;
  price: null | { amount: number; currency: string; interval: 'month' | 'year' | 'usage'; tax: 'gross' | 'net'; unit?: Localized };
  limits: Array<Localized>;
  usage?: { included?: Localized; hard_cap?: Localized; overage?: Localized } | null;
  capabilities?: Array<Localized>;
  discount?: { percent: number; valid_until: string } | null;
  terms_refs?: string[];
}

export interface PricingProjection {
  revision: number;
  as_of: string;
  currency_default: string;
  plans: Plan[];
}

export interface ModelRecord {
  model_id: string;
  tier: 'pico' | 'vale' | 'cairn' | 'spire';
  role: Localized;
  status: 'generally_available' | 'preview' | 'limited' | 'in_development' | 'deprecated';
  billing_status: BillingStatus;
  context_tokens?: number | null;
  price?: null | { input: number; output: number; cached_input?: number; currency: string; tax: 'net' | 'gross' };
}

export interface ClaimRecord {
  claim_id: string;
  kind: 'metric' | 'capability' | 'comparison' | 'compliance' | 'customer' | 'performance';
  text: Localized;
  evidence_refs: string[];
  status: ClaimStatus;
  verified_at?: string | null;
  verified_by?: string | null;
  expires_at?: string | null;
  scope?: string;
  owner?: string;
}

export interface TrustRecord {
  trust_id: string;
  topic: Localized;
  state: TrustState;
  statement: Localized;
  evidence_refs?: string[];
  evidence_note?: Localized;
  as_of: string;
  expires_at?: string | null;
  owner?: string;
  scope?: string;
}

export interface LegalEntity {
  name: string;
  legal_form: string;
  website?: string;
  address: { street: string; postal_code: string; city: string; country: string };
  representatives: Array<{ name: string; role: string }>;
  contact_person?: { name: string; role: string };
  phone?: string;
  fax?: string;
  email: string;
  vat_id?: string;
  register?: { place: string; number: string; court?: string };
  sites: string[];
  status: 'supplied' | 'approved';
}

export interface LegalDocument {
  doc_id: string;
  type: 'imprint' | 'privacy' | 'terms' | 'dpa' | 'subprocessors' | 'cookies' | 'license' | 'data-request' | 'accessibility';
  locale: Locale;
  version: string;
  effective_from: string;
  status: LegalStatus;
  owner: string;
  title: string;
  /** Markdown subset */
  body: string;
  supersedes?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
}

export interface StatusProjection {
  as_of: string | null;
  state: 'operational' | 'degraded' | 'outage' | 'unknown';
  components: Array<{ id: string; name: Localized; state: 'operational' | 'degraded' | 'outage' | 'unknown' }>;
  incidents: Array<{ id: string; title: Localized; state: string; started: string; ended?: string | null; updates: Array<{ at: string; text: Localized }> }>;
}

export interface ReleaseEntry {
  release_id: string;
  version: string;
  date: string;
  products: string[];
  tags: Array<'added' | 'changed' | 'fixed' | 'deprecated' | 'removed' | 'security'>;
  summary: Localized;
  details?: Localized;
}

export interface DataSources {
  registry?: { products: RegistryProduct[]; chains: ChainDefinition[] };
  pricing?: PricingProjection;
  models?: { revision: number; as_of: string; models: ModelRecord[] };
  claims?: Record<string, ClaimRecord>;
  trust?: TrustRecord[];
  status?: StatusProjection;
  releases?: ReleaseEntry[];
  legal?: { entity: LegalEntity; documents: LegalDocument[] };
  integrations?: Array<{ id: string; family: Localized; description: Localized; status: BillingStatus | 'live' }>;
  /** Page revisions meta (24.2) */
  revisions?: Record<string, number | string>;
}

export interface PageLink { page_id: string; path: Record<Locale, string>; title: Localized }

/** Site-level information shared by every page. */
export interface SiteInfo {
  origin: string;
  name: string;
  defaultLocale: Locale;
  locales: Locale[];
  /** Console base for the hand-off (18.6) */
  consoleOrigin: string;
  /** Legal address that is shown in the footer */
  entityLine?: string;
  hasStatusPage?: boolean;
  /** Alternative contact shown on form errors and next to every form (23.5) */
  supportEmail?: string;
  /** Stable asset URL prefix, without trailing slash */
  assetBase: string;
}

export interface RenderContext {
  locale: Locale;
  brand: import('./brands/schema.js').BrandProfile;
  site: SiteInfo;
  t: Translator;
  data: DataSources;
  /** Resolve a `page:` reference or pass through URLs. */
  href(ref: string, locale?: Locale): string;
  /** Resolve a Localized value to a string. */
  l<T = string>(v: Localized<T> | undefined): T;
  /** Localized text with typography applied (non-breaking spaces, 7.3). */
  tx(v: Localized | undefined): string;
  /** Localized inline rich text (**bold**, `code`, [links](page:id)) as safe markup. */
  rich(v: Localized | undefined): Html;
  /** Whether the page may render drafts (preview builds). */
  preview: boolean;
  page: PageSpec;
  /** Path of the same page in each locale (null when the page is locale-specific) */
  alternates: Record<Locale, string | null>;
  /** Accent of the page (one accent per page). */
  accent: AccentId;
  /** Collected during rendering: used by the page renderer. */
  collect: { claims: Set<string>; plans: Set<string>; frames: number; signature: number; islands: Set<string>; jsonLd: any[]; faq: Array<{ q: string; a: string }> };
}

export type BlockProps = Record<string, any>;

export interface BlockEntry {
  type: string;
  props?: BlockProps;
  tone?: Tone;
  space?: Space;
  width?: Width;
  id?: string;
  /** Accessible label for the section */
  label?: Localized;
  /** Section heading anatomy (B01) */
  head?: SectionHead;
  /** Optional marker for the rhythm checker: how long the dark part of the section is expected to be */
  note?: string;
}

export interface SectionHead {
  title: Localized;
  lede?: Localized;
  split?: boolean;
  level?: 1 | 2;
  align?: 'start' | 'center';
  actions?: Array<{ label: Localized; href: string; kind?: 'primary' | 'secondary' | 'tertiary' }>;
}

export interface PageSpec {
  page_id: string;
  template: string;
  /** Path per locale, without trailing slash, locale-prefixed, e.g. /en/hq */
  path: Record<Locale, string>;
  title: Localized;
  description: Localized;
  /** h1 text is part of the hero block; this is the title for <title> and breadcrumbs */
  navTitle?: Localized;
  accent?: AccentId;
  /** noindex pages */
  index?: boolean;
  /** Blocks in order */
  blocks: BlockEntry[];
  /** Registry references */
  registry?: { product?: string; plans?: string[]; claims?: string[]; chain?: string };
  /** Locale-specific pages (no alternate in the other locale) */
  localeOnly?: Locale;
  /** Parent page id for breadcrumbs */
  parent?: string;
  /** Sitemap priority */
  priority?: number;
  /** ISO date of the last content change */
  updated: string;
  /** Header option for pill over light (initial tone) */
  structured?: Array<Record<string, unknown>>;
  /** Markdown twin summary body (generated if omitted) */
  twin?: Localized;
  /** Hide from search index */
  noSearch?: boolean;
  /** Group for search results */
  searchGroup?: 'pages' | 'docs' | 'models' | 'changelog';
  /** Mark that the page shows a signature moment (max one) */
  signature?: 'chain-resolve' | 'haze-in' | null;
  /** When true the page is only produced in non-production builds */
  previewOnly?: boolean;
  /** Reading template: renders light in brand view, no inverse sections */
  reading?: boolean;
}
