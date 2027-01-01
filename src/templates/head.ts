/**
 * Document head and skeleton (25.1, 29.3): canonical, reciprocal hreflang, robots, Open Graph, markdown twin link,
 * inline display bootstrap, one stylesheet, deferred module islands. No third-party request (LND-PRF-02).
 */
import { esc } from '../render/html.js';
import { jsonLdScript } from '../seo/index.js';
import { DISPLAY_BOOTSTRAP } from '../client/display-bootstrap.js';
import { HTML_LANG, OG_LOCALE } from '../i18n/index.js';
import type { Locale, PageSpec } from '../types.js';
import type { SiteEnv } from './page.js';

export interface AssetPaths {
  css: string;
  /** island name -> module URL */
  js: Record<string, string>;
  fontPreload?: string[];
  /** og image URL for a page, or undefined */
  og?: (pageId: string, locale: Locale) => string | undefined;
  icons: { svg: string; apple: string; manifest: string; maskColor?: string };
  themeColor: { light: string; dark: string };
}

export interface HeadInput {
  title: string; description: string; path: string; url: string; noindex: boolean; ld: unknown[];
  revisions: string; islands: string[]; bodyHtml: string; tplId: string; hasDust: boolean;
  alternates: Record<Locale, string | null>;
}

export function renderHead(env: SiteEnv, spec: PageSpec, locale: Locale, h: HeadInput): string {
  const origin = env.site.origin;
  const alts = (['de', 'en'] as Locale[]).filter((l) => h.alternates[l]);
  const def = env.site.defaultLocale;
  const hreflang = alts.map((l) => `<link rel="alternate" hreflang="${l}" href="${origin}${h.alternates[l]}">`).join('\n');
  const xdef = h.alternates[def] ? `<link rel="alternate" hreflang="x-default" href="${origin}${h.alternates[def]}">` : '';
  const og = env.assets.og?.(spec.page_id, locale);
  const otherLocale = locale === 'de' ? 'en' : 'de';
  const jsLinks = new Set(['chrome', ...h.islands.filter((i) => ['forms', 'frames'].includes(i))]);
  if (env.brand.chrome.reveal) jsLinks.add('reveal');
  const scripts = [...jsLinks].filter((k) => env.assets.js[k]).map((k) => `<script type="module" src="${env.assets.js[k]}"></script>`).join('\n');
  const fonts = (env.assets.fontPreload ?? []).map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join('\n');
  return `<!doctype html>
<html lang="${HTML_LANG[locale]}" data-brand="${env.brand.id}" data-theme="brand" data-accent="${spec.accent ?? env.brand.color.default_accent}" data-density="comfortable">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(h.title)}</title>
<meta name="description" content="${esc(h.description)}">
<script>${DISPLAY_BOOTSTRAP}</script>
<meta name="color-scheme" content="light dark">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="${env.assets.themeColor.light}">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${env.assets.themeColor.dark}">
<meta name="robots" content="${h.noindex ? 'noindex,follow' : 'index,follow'}">
<link rel="canonical" href="${h.url}">
${hreflang}
${xdef}
<link rel="alternate" type="text/markdown" href="${origin}${h.path}.md">
<link rel="icon" href="${env.assets.icons.svg}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${env.assets.icons.apple}">
<link rel="manifest" href="${env.assets.icons.manifest}">
<meta property="og:site_name" content="${esc(env.brand.name)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(h.title)}">
<meta property="og:description" content="${esc(h.description)}">
<meta property="og:url" content="${h.url}">
<meta property="og:locale" content="${OG_LOCALE[locale]}">
${h.alternates[otherLocale] ? `<meta property="og:locale:alternate" content="${OG_LOCALE[otherLocale as Locale]}">` : ''}
${og ? `<meta property="og:image" content="${origin}${og}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:image" content="${origin}${og}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(h.title)}">
<meta name="twitter:description" content="${esc(h.description)}">
<meta name="ottili:revisions" content="${esc(h.revisions)}">
<meta name="ottili:page" content="${esc(spec.page_id)}">
${fonts}
<link rel="stylesheet" href="${env.assets.css}">
${h.ld.map(jsonLdScript).join('\n')}
${env.extraHead ?? ''}
</head>
<body data-page-id="${esc(spec.page_id)}" data-template="${h.tplId}"${h.hasDust ? ' data-dust="on"' : ''}>
${h.bodyHtml}
${scripts}
</body>
</html>
`;
}
