// Search and sharing details for a story page, plus the news feeds
import { esc, readIndex, isPublic } from './core.js';

const SITE = 'https://crickangle.com';
const iso = t => new Date(t).toISOString();
const json = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

export const when = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' }) + ' PKT';

// Width and height of a stored JPEG, so the page does not jump while the picture loads
export function jpegSize(base64) {
  try {
    const bytes = atob(String(base64).slice(0, 80000)), at = i => bytes.charCodeAt(i);
    for (let i = 2; i < bytes.length - 8;) {
      const marker = at(i + 1);
      if (marker >= 0xc0 && marker <= 0xc3) return ` width="${at(i + 7) * 256 + at(i + 8)}" height="${at(i + 5) * 256 + at(i + 6)}"`;
      i += 2 + at(i + 2) * 256 + at(i + 3);
    }
  } catch {}
  return '';
}

export function seoHead(html, a, path) {
  html = html.replace(/<link rel="canonical"[^>]*>/g, '').replace(/<meta property="og:(url|type)"[^>]*>/g, '').replace(/<meta name="twitter:card"[^>]*>/g, '');
  if (!a) return html.replace('</head>', () => '<meta name="robots" content="noindex"></head>');
  const link = SITE + path, image = a.imgOk ? SITE + '/api/img/' + a.id : SITE + '/og.png';
  const crumbs = [['Home', SITE + '/'], ['News', SITE + '/latest'], [a.title, link]];
  const head = `<link rel="canonical" href="${esc(link)}"><meta property="og:url" content="${esc(link)}"><meta property="og:type" content="article"><meta name="twitter:card" content="summary_large_image">`
    + `<link rel="alternate" type="application/rss+xml" title="CrickAngle news" href="/rss.xml">`
    + json({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, description: a.summary, image: [image], datePublished: iso(a.at), dateModified: iso(a.updated || a.at), mainEntityOfPage: link,
      author: a.author ? { '@type': 'Person', name: a.author } : { '@type': 'Organization', name: 'CrickAngle' }, publisher: { '@type': 'Organization', name: 'CrickAngle', url: SITE } })
    + json({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  return html.replace('</head>', () => head + '</head>');
}

export async function feeds(path, env) {
  const items = (await readIndex(env)).filter(isPublic);
  const xml = (body, type) => new Response('<?xml version="1.0" encoding="UTF-8"?>' + body, { headers: { 'content-type': type + '; charset=utf-8' } });
  if (path === '/rss.xml') return xml(`<rss version="2.0"><channel><title>CrickAngle</title><link>${SITE}/</link><description>Cricket, through your angle</description>`
    + items.slice(0, 30).map(i => `<item><title>${esc(i.title)}</title><link>${SITE}/story/${esc(i.id)}</link><guid>${SITE}/story/${esc(i.id)}</guid><description>${esc(i.summary)}</description><pubDate>${new Date(i.at).toUTCString()}</pubDate></item>`).join('')
    + '</channel></rss>', 'application/rss+xml');
  // Google News sitemaps list only the last two days
  return xml('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">'
    + items.filter(i => Date.now() - i.at < 2 * 864e5).map(i => `<url><loc>${SITE}/story/${esc(i.id)}</loc><news:news><news:publication><news:name>CrickAngle</news:name><news:language>en</news:language></news:publication><news:publication_date>${iso(i.at)}</news:publication_date><news:title>${esc(i.title)}</news:title></news:news></url>`).join('')
    + '</urlset>', 'application/xml');
}
