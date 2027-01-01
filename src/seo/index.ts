/**
 * SEO and machine readability (chapter 25): structured data from the same props as the visible blocks, sitemaps with
 * hreflang, feeds, robots with an agent policy, TDM reservation, security.txt (RFC 9116), llms.txt, markdown twins
 * and the first-party search index. Pure functions: the site writes the files.
 */
import { esc } from '../render/html.js';
import type { Locale, Plan, PageSpec } from '../types.js';

/** JSON-LD serialization with </script> escaping (31.8). */
export function jsonLdScript(data: unknown): string {
  const s = JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return `<script type="application/ld+json">${s}</script>`;
}

export function organizationLd(o: { name: string; legalName: string; url: string; logo?: string; email?: string; sameAs?: string[]; address?: { street: string; postal_code: string; city: string; country: string } }) {
  return {
    '@context': 'https://schema.org', '@type': 'Organization', name: o.name, legalName: o.legalName, url: o.url,
    ...(o.logo ? { logo: o.logo } : {}), ...(o.email ? { email: o.email } : {}),
    ...(o.address ? { address: { '@type': 'PostalAddress', streetAddress: o.address.street, postalCode: o.address.postal_code, addressLocality: o.address.city, addressCountry: o.address.country } } : {}),
    ...(o.sameAs?.length ? { sameAs: o.sameAs } : {})
  };
}

export function websiteLd(o: { name: string; url: string; searchUrlTemplate?: string }) {
  return {
    '@context': 'https://schema.org', '@type': 'WebSite', name: o.name, url: o.url,
    ...(o.searchUrlTemplate ? { potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: o.searchUrlTemplate }, 'query-input': 'required name=search_term_string' } } : {})
  };
}

/** Offers only for purchasable plans; price and currency equal the pricing projection (25.2). */
export function softwareApplicationLd(o: { name: string; description: string; url: string; category: string; plans: Plan[] }) {
  const offers = o.plans.filter((p) => p.billing_status === 'purchasable' && (p.free || p.price)).map((p) => ({
    '@type': 'Offer', name: typeof p.name === 'string' ? p.name : (p.name as { en?: string }).en, price: p.free ? '0' : ((p.price!.amount) / 100).toFixed(2), priceCurrency: p.price?.currency ?? 'EUR',
    url: o.url, availability: 'https://schema.org/InStock'
  }));
  return { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: o.name, description: o.description, url: o.url, applicationCategory: o.category, operatingSystem: 'Web', ...(offers.length ? { offers } : {}) };
}

export function faqPageLd(items: Array<{ q: string; a: string }>) {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })) };
}

export function webPageLd(o: { type: string; name: string; description: string; url: string; inLanguage: string; dateModified: string; isPartOf?: string }) {
  return { '@context': 'https://schema.org', '@type': o.type, name: o.name, description: o.description, url: o.url, inLanguage: o.inLanguage, dateModified: o.dateModified, ...(o.isPartOf ? { isPartOf: { '@type': 'WebSite', url: o.isPartOf } } : {}) };
}

export function itemListLd(items: Array<{ name: string; url: string }>) {
  return { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.map((i, n) => ({ '@type': 'ListItem', position: n + 1, name: i.name, url: i.url })) };
}

/* ---------- sitemap, robots, feeds ---------- */

export interface SitemapEntry { loc: string; lastmod: string; alternates?: Array<{ hreflang: string; href: string }>; priority?: number }

export function sitemapXml(entries: SitemapEntry[]): string {
  const rows = entries.map((e) => `  <url>\n    <loc>${esc(e.loc)}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n${(e.alternates ?? []).map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${esc(a.href)}"/>`).join('\n')}${e.priority !== undefined ? `\n    <priority>${e.priority.toFixed(1)}</priority>` : ''}\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows.join('\n')}\n</urlset>\n`;
}

export function sitemapIndexXml(origin: string, files: Array<{ name: string; lastmod: string }>): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map((f) => `  <sitemap><loc>${origin}/${f.name}</loc><lastmod>${f.lastmod}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`;
}

/** AI training crawlers are disallowed; search crawlers and on-request retrieval are allowed (OD-07 default). */
export const AI_TRAINING_AGENTS = ['GPTBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'Bytespider', 'cohere-ai', 'Meta-ExternalAgent', 'PerplexityBot-Training', 'Diffbot', 'ImagesiftBot', 'Omgilibot', 'FacebookBot'];

export function robotsTxt(o: { origin: string; sitemaps: string[]; indexable: boolean; disallow?: string[] }): string {
  if (!o.indexable) return 'User-agent: *\nDisallow: /\n';
  const lines = ['# Search engines and assistants fetching a page on a user\'s request are welcome.', 'User-agent: *', 'Allow: /', ...(o.disallow ?? ['/api/']).map((d) => `Disallow: ${d}`), ''];
  lines.push('# Training of AI models on this site is reserved (see /.well-known/tdmrep.json).');
  for (const a of AI_TRAINING_AGENTS) lines.push(`User-agent: ${a}`, 'Disallow: /', '');
  for (const s of o.sitemaps) lines.push(`Sitemap: ${s}`);
  return lines.join('\n') + '\n';
}

export function tdmrepJson(origin: string): string {
  return JSON.stringify([{ location: '/', 'tdm-reservation': 1, 'tdm-policy': `${origin}/.well-known/tdm-policy.json` }], null, 2) + '\n';
}

export function tdmPolicyJson(o: { origin: string; contact: string; updated: string }): string {
  return JSON.stringify({
    '@context': 'https://www.w3.org/community/reports/tdmrep/',
    version: 1, updated: o.updated, issuer: o.origin,
    summary: 'The content of this site may be indexed by search engines and fetched by assistants on a user\'s request. Text and data mining for training AI models is reserved.',
    permitted: ['search indexing', 'retrieval on behalf of a user'],
    reserved: ['training of machine learning models', 'bulk text and data mining'],
    contact: o.contact
  }, null, 2) + '\n';
}

/** RFC 9116 security.txt. Expires is at most one year ahead. */
export function securityTxt(o: { contact: string; origin: string; expires: string; policy?: string; languages?: string[] }): string {
  const l = [`Contact: ${o.contact}`, `Expires: ${o.expires}`, `Preferred-Languages: ${(o.languages ?? ['de', 'en']).join(', ')}`, `Canonical: ${o.origin}/.well-known/security.txt`];
  if (o.policy) l.push(`Policy: ${o.policy}`);
  return l.join('\n') + '\n';
}

export interface FeedItem { id: string; title: string; url: string; date: string; summary: string; tags?: string[] }

export function atomFeed(o: { title: string; origin: string; selfPath: string; updated: string; items: FeedItem[]; lang: string }): string {
  return `<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${o.lang}">\n  <title>${esc(o.title)}</title>\n  <id>${o.origin}${o.selfPath}</id>\n  <link rel="self" href="${o.origin}${o.selfPath}"/>\n  <updated>${o.updated}</updated>\n${o.items.map((i) => `  <entry>\n    <id>${esc(i.id)}</id>\n    <title>${esc(i.title)}</title>\n    <link href="${esc(i.url)}"/>\n    <updated>${i.date}</updated>\n    <summary>${esc(i.summary)}</summary>\n  </entry>`).join('\n')}\n</feed>\n`;
}

export function rssFeed(o: { title: string; origin: string; description: string; items: FeedItem[]; lang: string }): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n  <title>${esc(o.title)}</title>\n  <link>${o.origin}</link>\n  <description>${esc(o.description)}</description>\n  <language>${o.lang}</language>\n${o.items.map((i) => `  <item><title>${esc(i.title)}</title><link>${esc(i.url)}</link><guid isPermaLink="false">${esc(i.id)}</guid><pubDate>${new Date(i.date).toUTCString()}</pubDate><description>${esc(i.summary)}</description></item>`).join('\n')}\n</channel></rss>\n`;
}

export function jsonFeed(o: { title: string; origin: string; feedUrl: string; items: FeedItem[] }): string {
  return JSON.stringify({ version: 'https://jsonfeed.org/version/1.1', title: o.title, home_page_url: o.origin, feed_url: o.feedUrl, items: o.items.map((i) => ({ id: i.id, url: i.url, title: i.title, content_text: i.summary, date_published: i.date, tags: i.tags ?? [] })) }, null, 2) + '\n';
}

/* ---------- llms.txt and markdown twins ---------- */

export interface LlmsSection { title: string; items: Array<{ title: string; url: string; note?: string }> }

export function llmsTxt(o: { name: string; summary: string; sections: LlmsSection[] }): string {
  const parts = [`# ${o.name}`, '', `> ${o.summary}`, ''];
  for (const s of o.sections) {
    parts.push(`## ${s.title}`, '');
    for (const i of s.items) parts.push(`- [${i.title}](${i.url})${i.note ? `: ${i.note}` : ''}`);
    parts.push('');
  }
  return parts.join('\n');
}

/**
 * Markdown twin: generated from the controlled markup the blocks emit (headings, paragraphs, lists, tables, links, emphasis, details).
 * It states the same facts as the visible page by construction (25.5). Decorative patterns and chrome are not part of <main>.
 */
export function htmlToMarkdown(mainHtml: string): string {
  let s = mainHtml;
  const blocks: string[] = [];
  s = s.replace(/<(script|style|svg|dialog|template)\b[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<[^>]+data-pattern[^>]*>[\s\S]*?<\/div>/gi, '');
  // product frames are synthetic screens: they carry no statement a reader or a machine should quote
  s = s.replace(/<figure class="pf"[\s\S]*?<\/figure>/gi, '');
  s = s.replace(/<div class="fx-floats"[\s\S]*?<\/div>/gi, '');
  s = s.replace(/<ol class="pf-legend"[\s\S]*?<\/ol>/gi, '');
  s = s.replace(/<span class="(?:vh|cn|mkn)"[^>]*>[\s\S]*?<\/span>/gi, '');
  s = s.replace(/<pre class="pf-tx">([\s\S]*?)<\/pre>/gi, '');
  s = s.replace(/<details class="pf-transcript">[\s\S]*?<\/details>/gi, '');
  // code keeps its indentation
  s = s.replace(/<pre\b[^>]*>(?:<code[^>]*?(?:data-lang="([\w-]*)")?[^>]*>)?([\s\S]*?)(?:<\/code>)?<\/pre>/gi, (_m, lang, code) => { blocks.push('```' + (lang ?? '') + '\n' + decode(stripTags(code)).replace(/\n+$/, '') + '\n```'); return `\n\n\u0002${blocks.length - 1}\u0002\n\n`; });
  s = s.replace(/<\/span>\s*<span/gi, '</span> <span');
  s = s.replace(/<span class="(sub|cap-line)"/gi, ' <span class="$1"');
  s = s.replace(/(<span class="(?:sub|k|dk|pl|rc-k|cap-line)"[^>]*>[\s\S]*?<\/span>)(?=[^\s<])/gi, '$1 ');
  // permalink anchors in headings are navigation, not text
  s = s.replace(/<a class="anchor"[^>]*>[\s\S]*?<\/a>/gi, '');
  // a list item that opens with a heading reads "Title. Text" in the twin, not "Title Text"
  s = s.replace(/<li\b[^>]*>[\s\S]*?<\/li>/gi, (li) => (/<h[1-6]\b/i.test(li) ? li.replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i, (_x, t) => `<strong>${t.trim()}${/[.!?:…]$/.test(stripTags(t).trim()) ? '' : '.'}</strong> `) : li));
  // ordered lists keep their numbers
  s = s.replace(/<ol\b[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner) => { let n = 0; return '\n' + inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_x: string, t: string) => `\n${++n}. ` + stripTags(t.replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**')).replace(/#{1,6}\s+/g, '').replace(/\s+/g, ' ').trim()) + '\n\n'; });
  s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, l, t) => '\n\n' + '#'.repeat(Number(l)) + ' ' + stripTags(t).replace(/\s+#$/, '').trim() + '\n\n');
  // link cards and doors read as a list of "[title](url): text"
  s = s.replace(/<a class="card lcard[^"]*" href="([^"]*)"[^>]*>([\s\S]*?)<span class="muted">([\s\S]*?)<\/span>\s*<span class="arrow">[\s\S]*?<\/a>/gi, (_m, h, t, txt) => `\n- [${stripTags(t).replace(/\s+/g, ' ').trim()}](${decode(h)}): ${stripTags(txt).replace(/\s+/g, ' ').trim()}`);
  s = s.replace(/<a class="door" href="([^"]*)"[^>]*><span class="dl">([\s\S]*?)<\/span>\s*<span class="dt">([\s\S]*?)<\/span><\/a>/gi, (_m, h, t, txt) => `\n- [${stripTags(t).replace(/\s+/g, ' ').trim()}](${decode(h)}): ${stripTags(txt).replace(/\s+/g, ' ').trim()}`);
  s = s.replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, h, t) => { const txt = stripTags(t).replace(/\s+/g, ' ').trim(); return txt ? `[${txt}](${decode(h)})` : ''; });
  s = s.replace(/\)\[/g, ') [');
  s = s.replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**').replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
  s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, t) => '\n- ' + stripTags(t).replace(/#{1,6}\s+/g, '').replace(/\s+/g, ' ').trim());
  s = s.replace(/<\/(p|div|section|article|ul|ol|dl|figure|details|summary|dt|dd|header|footer|aside|blockquote)>/gi, '\n\n');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_m, row) => '\n| ' + [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => stripTags(c[1]).replace(/\s+/g, ' ').replace(/\|/g, '/').trim()).join(' | ') + ' |');
  s = stripTags(s);
  s = decode(s);
  s = s.split('\n').map((l) => l.replace(/^[ \t]+|[ \t]+$/g, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  return s.replace(/\u0002(\d+)\u0002/g, (_m, i) => blocks[Number(i)]);
}

function stripTags(s: string): string { return s.replace(/<[^>]+>/g, ''); }
function decode(s: string): string { return s.replace(/&nbsp;/g, '\u00A0').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'); }

export function markdownTwin(o: { title: string; canonical: string; locale: Locale; updated: string; summary: string; body: string }): string {
  return `---\ntitle: ${JSON.stringify(o.title)}\nurl: ${o.canonical}\nlocale: ${o.locale}\nupdated: ${o.updated}\n---\n\n${o.body}`;
}

/* ---------- search index (14.1): static, first-party ---------- */

export interface SearchEntry { t: string; d: string; u: string; g: 'pages' | 'docs' | 'models' | 'changelog' | 'actions'; k?: string }

export function buildSearchIndex(pages: Array<{ spec: PageSpec; locale: Locale; title: string; description: string; headings: string[]; path: string }>): SearchEntry[] {
  return pages.filter((p) => p.spec.index !== false && !p.spec.noSearch).map((p) => ({
    t: p.title, d: p.description, u: p.path, g: p.spec.searchGroup ?? 'pages', k: p.headings.slice(0, 12).join(' ')
  }));
}
