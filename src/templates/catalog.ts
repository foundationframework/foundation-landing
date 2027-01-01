/**
 * Page template catalog (chapter 16): 35 templates. A template declares its required block slots in order,
 * the data it needs, structured data, indexing policy and performance class (A: no islands, B: named islands).
 * Required slots are checked by `validatePageSpec` at build (LND-TPL-01).
 */
export type PerfClass = 'A' | 'B';

export interface TemplateDef {
  id: string;
  name: string;
  routes: string[];
  /** block registry ids in required order; optional blocks may sit between them */
  required: string[];
  optional?: string[];
  data: string[];
  structured: string[];
  index: boolean | 'conditional';
  perf: PerfClass;
  priority: number;
  /** reading templates stay light in the brand view (8.4) */
  reading?: boolean;
}

const GENERIC = ['stack', 'prose', 'linkCards', 'table', 'definitions', 'featureList', 'statement', 'callout', 'receipt', 'media', 'faq', 'steps'];
export const GENERIC_BLOCKS = GENERIC;

export const TEMPLATES: Record<string, TemplateDef> = {
  T01: { id: 'T01', name: 'Home', routes: ['/'], required: ['heroOutcome', 'trustGrid', 'planLadder', 'ctaBand'], optional: ['pathCards', 'dualDoor', 'productFrame', 'proofStrip', 'statusPulse', 'featureList', 'modelTable', 'statement', 'demo', 'chain'], data: ['REG', 'PRC', 'REL', 'STA', 'CLM', 'TRU'], structured: ['Organization', 'WebSite'], index: true, perf: 'B', priority: 1 },
  T02: { id: 'T02', name: 'Product family or persona hub', routes: ['/one', '/platform', '/personal', '/business'], required: ['heroProduct', 'ctaBand'], optional: ['pathCards', 'featureList', 'chain', 'proofStrip', 'linkCards', 'trustGrid', 'planLadder', 'productFrame', 'featureSplit', 'faq', 'demo', 'statement'], data: ['REG', 'PRC', 'CLM'], structured: ['CollectionPage'], index: true, perf: 'B', priority: 0.9 },
  T03: { id: 'T03', name: 'Product detail', routes: ['/hq', '/ld3', '/ai', '/work', '/code', '/platform'], required: ['heroProduct', 'chain', 'featureList', 'trustGrid', 'planLadder', 'faq', 'ctaBand'], optional: ['productFrame', 'steps', 'integrationGrid', 'featureSplit', 'demo', 'linkCards', 'statement'], data: ['REG', 'PRC', 'CLM', 'APP', 'TRU'], structured: ['SoftwareApplication', 'FAQPage'], index: true, perf: 'B', priority: 0.9 },
  T04: { id: 'T04', name: 'Feature deep dive', routes: ['/{product}/features/{slug}'], required: ['heroCompact', 'featureSplit', 'ctaBand'], optional: ['steps', 'codeSample', 'receipt', 'faq', 'featureList', 'productFrame', 'linkCards', 'statement', 'chain'], data: ['REG', 'CNT', 'CLM'], structured: ['WebPage', 'BreadcrumbList'], index: true, perf: 'B', priority: 0.7 },
  T05: { id: 'T05', name: 'Use case', routes: ['/use-cases/{slug}'], required: ['heroProduct', 'steps', 'ctaBand'], optional: ['productFrame', 'caseHighlight', 'faq', 'featureList', 'linkCards', 'chain'], data: ['REG', 'CNT', 'CUS'], structured: ['WebPage', 'FAQPage'], index: true, perf: 'B', priority: 0.7 },
  T06: { id: 'T06', name: 'Solution', routes: ['/solutions/{slug}'], required: ['heroProduct', 'featureList', 'integrationGrid', 'planLadder', 'ctaBand'], data: ['REG', 'APP', 'PRC'], structured: ['SoftwareApplication'], index: true, perf: 'B', priority: 0.6 },
  T07: { id: 'T07', name: 'Comparison', routes: ['/compare/{slug}'], required: ['heroCompact', 'prose', 'comparison', 'ctaBand'], optional: ['receipt', 'faq'], data: ['REG', 'CLM', 'CNT'], structured: ['WebPage'], index: 'conditional', perf: 'A', priority: 0.6 },
  T08: { id: 'T08', name: 'Pricing', routes: ['/pricing'], required: ['heroCompact', 'planLadder', 'faq', 'receipt', 'ctaBand'], optional: ['usageCalculator', 'planTable', 'prose', 'statement', 'table'], data: ['PRC', 'REG', 'LEG'], structured: ['Product', 'FAQPage'], index: true, perf: 'B', priority: 0.9 },
  T09: { id: 'T09', name: 'Customer story', routes: ['/customers/{slug}'], required: ['heroCompact', 'prose', 'caseHighlight'], optional: ['proofStrip', 'productFrame'], data: ['CUS', 'CLM'], structured: ['Article'], index: true, perf: 'A', priority: 0.5 },
  T10: { id: 'T10', name: 'Customers index', routes: ['/customers'], required: ['heroCompact', 'logoRow'], optional: ['linkCards'], data: ['CUS'], structured: ['CollectionPage'], index: true, perf: 'A', priority: 0.5 },
  T11: { id: 'T11', name: 'Apps index', routes: ['/apps', '/integrations'], required: ['heroCompact', 'integrationGrid'], optional: ['prose', 'faq', 'ctaBand', 'statement', 'featureList', 'linkCards'], data: ['APP'], structured: ['ItemList'], index: true, perf: 'B', priority: 0.7 },
  T12: { id: 'T12', name: 'App detail', routes: ['/apps/{slug}'], required: ['heroProduct', 'featureList', 'trustGrid', 'receipt'], optional: ['integrationGrid'], data: ['APP', 'TRU'], structured: ['SoftwareApplication'], index: true, perf: 'A', priority: 0.5 },
  T13: { id: 'T13', name: 'Models index', routes: ['/models'], required: ['heroCompact', 'modelTable', 'receipt', 'faq', 'ctaBand'], optional: ['planLadder', 'usageCalculator', 'prose', 'statement', 'featureList'], data: ['MOD', 'PRC'], structured: ['ItemList'], index: true, perf: 'B', priority: 0.8 },
  T14: { id: 'T14', name: 'Model detail', routes: ['/models/{tier}'], required: ['heroProduct', 'modelCard', 'ctaBand'], optional: ['trustGrid', 'codeSample', 'receipt'], data: ['MOD', 'CLM', 'TRU'], structured: ['SoftwareApplication'], index: true, perf: 'A', priority: 0.6 },
  T15: { id: 'T15', name: 'Research report', routes: ['/research/{slug}'], required: ['heroCompact', 'prose'], optional: ['receipt'], data: ['CNT', 'CLM'], structured: ['ScholarlyArticle'], index: true, perf: 'A', priority: 0.5, reading: true },
  T16: { id: 'T16', name: 'Docs home', routes: ['/docs'], required: ['heroCompact', 'linkCards'], optional: ['codeSample', 'callout', 'prose'], data: ['DOC', 'REL'], structured: ['WebSite'], index: true, perf: 'A', priority: 0.7, reading: true },
  T17: { id: 'T17', name: 'Docs article', routes: ['/docs/{path}'], required: ['prose'], optional: ['callout', 'codeSample'], data: ['DOC', 'CNT'], structured: ['TechArticle', 'BreadcrumbList'], index: true, perf: 'A', priority: 0.6, reading: true },
  T18: { id: 'T18', name: 'API reference', routes: ['/docs/api/...'], required: ['prose'], data: ['DOC'], structured: ['TechArticle'], index: true, perf: 'A', priority: 0.5, reading: true },
  T19: { id: 'T19', name: 'Changelog index', routes: ['/changelog'], required: ['heroCompact'], optional: ['changelogEntry', 'prose'], data: ['REL'], structured: ['ItemList'], index: true, perf: 'A', priority: 0.6, reading: true },
  T20: { id: 'T20', name: 'Release detail', routes: ['/changelog/{release}'], required: ['changelogEntry'], optional: ['receipt'], data: ['REL'], structured: ['TechArticle'], index: true, perf: 'A', priority: 0.4, reading: true },
  T21: { id: 'T21', name: 'Status', routes: ['/status'], required: ['heroCompact'], optional: ['table', 'prose', 'statusPulse', 'definitions'], data: ['STA'], structured: ['WebPage'], index: true, perf: 'A', priority: 0.5, reading: true },
  T22: { id: 'T22', name: 'Blog and insights index', routes: ['/blog', '/research'], required: ['heroCompact', 'linkCards'], data: ['CNT'], structured: ['CollectionPage'], index: true, perf: 'A', priority: 0.5, reading: true },
  T23: { id: 'T23', name: 'Article', routes: ['/blog/{slug}'], required: ['heroCompact', 'prose'], optional: ['media', 'receipt'], data: ['CNT', 'CLM'], structured: ['Article'], index: true, perf: 'A', priority: 0.5, reading: true },
  T24: { id: 'T24', name: 'Download', routes: ['/download'], required: ['heroCompact'], optional: ['table', 'prose', 'callout', 'codeSample', 'definitions', 'faq', 'ctaBand', 'linkCards', 'statement'], data: ['REL'], structured: ['SoftwareApplication'], index: true, perf: 'B', priority: 0.7 },
  T25: { id: 'T25', name: 'Trust center', routes: ['/security', '/trust/*'], required: ['heroCompact', 'trustGrid'], optional: ['prose', 'table', 'linkCards', 'definitions', 'receipt', 'statement', 'faq', 'featureList', 'callout'], data: ['TRU', 'LEG', 'STA'], structured: ['WebPage'], index: true, perf: 'A', priority: 0.8, reading: true },
  T26: { id: 'T26', name: 'Legal document', routes: ['/imprint', '/privacy', '/terms', '/dpa', '/cookies', '/license', '/accessibility'], required: ['legalDocument'], data: ['LEG'], structured: ['WebPage'], index: true, perf: 'A', priority: 0.3, reading: true },
  T27: { id: 'T27', name: 'Contact and sales', routes: ['/contact'], required: ['heroCompact', 'formBlock'], optional: ['definitions', 'prose', 'linkCards'], data: ['REG'], structured: ['ContactPage'], index: true, perf: 'B', priority: 0.7 },
  T28: { id: 'T28', name: 'Demo request', routes: ['/demo'], required: ['heroCompact', 'formBlock'], optional: ['prose', 'steps', 'definitions'], data: ['REG'], structured: ['WebPage'], index: true, perf: 'B', priority: 0.8 },
  T29: { id: 'T29', name: 'Notify and waitlist', routes: ['/notify/{product}'], required: ['heroCompact', 'formBlock'], data: ['REG'], structured: ['WebPage'], index: false, perf: 'B', priority: 0 },
  T30: { id: 'T30', name: 'Company', routes: ['/company'], required: ['heroCompact', 'prose'], optional: ['definitions', 'featureList', 'statement', 'linkCards', 'ctaBand'], data: ['LEG', 'CNT'], structured: ['AboutPage'], index: true, perf: 'A', priority: 0.6 },
  T31: { id: 'T31', name: 'Careers', routes: ['/careers'], required: ['heroCompact'], data: ['CNT'], structured: ['JobPosting'], index: true, perf: 'A', priority: 0.3 },
  T32: { id: 'T32', name: 'Press and brand assets', routes: ['/press'], required: ['heroCompact'], optional: ['prose', 'definitions', 'table', 'linkCards', 'media'], data: ['REG', 'CNT'], structured: ['WebPage'], index: true, perf: 'A', priority: 0.4 },
  T33: { id: 'T33', name: 'Search results', routes: ['/search'], required: ['heroCompact'], optional: ['prose', 'linkCards'], data: ['IDX'], structured: [], index: false, perf: 'B', priority: 0 },
  T34: { id: 'T34', name: 'Error and maintenance', routes: ['404', '500', '503'], required: ['heroCompact'], optional: ['linkCards'], data: ['STA'], structured: [], index: false, perf: 'A', priority: 0 },
  T35: { id: 'T35', name: 'Confirmation', routes: ['/confirmation'], required: ['heroCompact'], optional: ['prose', 'steps', 'definitions', 'linkCards'], data: ['FRM'], structured: [], index: false, perf: 'A', priority: 0 }
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES);
