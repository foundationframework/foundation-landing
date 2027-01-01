import { ottili, alran } from '../dist/brands/index.js';

export function chromeFor(brand) {
  const alranBrand = brand.id === 'alran';
  return {
    nav: [
      { id: 'products', label: { de: 'Produkte', en: 'Products' }, href: 'page:home', keep: true, mega: { kind: 'products', items: [{ label: 'HQ', description: { de: 'CRM und ERP', en: 'CRM and ERP' }, href: 'page:home', accent: 'hq', product: 'hq' }], all: { label: { de: 'Alle Produkte', en: 'All products' }, href: 'page:home' } } },
      { id: 'pricing', label: { de: 'Preise', en: 'Pricing' }, href: 'page:pricing', keep: true, match: ['/de/pricing', '/en/pricing'] },
      { id: 'company', label: { de: 'Unternehmen', en: 'Company' }, href: 'page:home', keep: !alranBrand }
    ],
    family: [{ id: 'one', label: 'Ottili ONE', href: 'https://ottili.one' }, { id: 'alran', label: 'alran', href: 'https://alran.ai' }],
    footer: { columns: [{ title: { de: 'Produkte', en: 'Products' }, links: [{ label: 'HQ', href: 'page:home' }] }], legal: [{ label: { de: 'Preise', en: 'Pricing' }, href: 'page:pricing' }] },
    utilities: { search: true, language: !alranBrand, display: !alranBrand, signin: !alranBrand },
    cta: { key: 'cta.start_free', href: 'console:signup' },
    signin: { href: 'https://console.example.test/signin' },
    statusHref: 'page:pricing'
  };
}

const page = (id, tpl, path, blocks, extra = {}) => ({ page_id: id, template: tpl, path, title: { de: 'Titel ' + id, en: 'Title ' + id }, description: { de: 'Beschreibung ' + 'x'.repeat(120), en: 'Description ' + 'x'.repeat(120) }, blocks, updated: '2026-10-08', ...extra });

export function makeEnv(brand = ottili) {
  const pricing = { revision: 1, as_of: '2026-10-08', currency_default: 'EUR', plans: [
    { plan_id: 'hq_free', product_id: 'hq', name: 'Free', audience: 'business', billing_status: 'purchasable', free: true, price: null, limits: [{ de: '1 Nutzer', en: '1 user' }] },
    { plan_id: 'hq_growth', product_id: 'hq', name: 'Growth', audience: 'business', billing_status: 'purchasable', price: { amount: 11900, currency: 'EUR', interval: 'month', tax: 'net' }, limits: [{ de: '10 Nutzer', en: '10 users' }], recommended: { reason: 'test' } }
  ] };
  const home = page('home', 'T01', { de: '/de', en: '/en' }, [
    { type: 'heroOutcome', tone: 'canvas', space: 'xl', props: { title: { de: 'Ein klarer Titel', en: 'A clear title' }, lede: { de: 'Ein Satz.', en: 'One sentence.' }, actions: [{ key: 'cta.request_demo', href: 'page:pricing' }], frame: { scene: 'hq.cockpit.v1' }, guides: true } },
    { type: 'trustGrid', tone: 'inverse', head: { title: { de: 'Kontrolle', en: 'Control' } }, props: { items: [{ title: 'A', text: 'a' }, { title: 'B', text: 'b' }, { title: 'C', text: 'c' }] } },
    { type: 'planLadder', tone: 'canvas', head: { title: { de: 'Preise', en: 'Prices' } }, props: { product: 'hq' } },
    { type: 'ctaBand', tone: 'inverse', props: { title: { de: 'Los', en: 'Go' }, actions: [{ key: 'cta.start_free', href: 'page:pricing' }] } }
  ], { accent: 'hq', searchGroup: 'pages' });
  const pricingPage = page('pricing', 'T08', { de: '/de/pricing', en: '/en/pricing' }, [
    { type: 'heroCompact', props: { title: { de: 'Preise', en: 'Pricing' } } },
    { type: 'planLadder', tone: 'sunken', props: { product: 'hq', taxToggle: true } },
    { type: 'faq', tone: 'canvas', props: { items: [{ q: { de: 'Frage?', en: 'Question?' }, a: { de: 'Antwort.', en: 'Answer.' } }] } },
    { type: 'receipt', tone: 'sunken', props: { source: { de: 'Katalog', en: 'Catalog' }, asOf: '2026-10-08' } },
    { type: 'ctaBand', tone: 'inverse', props: { title: { de: 'Los', en: 'Go' }, actions: [{ key: 'cta.start_free', href: 'page:home' }] } }
  ], { accent: 'hq', registry: { product: 'hq' } });
  const search = page('search', 'T33', { de: '/de/search', en: '/en/search' }, [{ type: 'heroCompact', props: { title: { de: 'Suche', en: 'Search' } } }], { index: false });
  const pages = new Map([[home.page_id, home], [pricingPage.page_id, pricingPage], [search.page_id, search]]);
  return {
    site: { origin: 'https://example.test', name: brand.name, defaultLocale: brand.locales.default, locales: ['de', 'en'], consoleOrigin: 'https://console.example.test', assetBase: '/assets', hasStatusPage: false, supportEmail: 'support@example.test' },
    brand,
    data: { pricing, registry: { products: [{ id: 'hq', name: 'Ottili HQ', descriptor: 'x', page: 'home', accent: 'hq', billing_status: 'purchasable' }], chains: [] }, claims: {} },
    pages,
    chrome: { de: chromeFor(brand), en: chromeFor(brand) },
    messages: { de: {}, en: {} },
    assets: { css: '/assets/css/site.css', js: { chrome: '/assets/js/chrome.js', forms: '/assets/js/forms.js', frames: '/assets/js/frames.js', reveal: '/assets/js/reveal.js' }, icons: { svg: '/favicon.svg', apple: '/apple.png', manifest: '/manifest.webmanifest' }, themeColor: { light: '#fff', dark: '#000' } },
    preview: true, indexable: false, buildYear: 2026
  };
}
export { ottili, alran };
