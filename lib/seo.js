// Put headlines into the HTML itself, so search engines and slow phones see them at once
import { esc, readIndex, isPublic } from './core.js';

const link = i => `<a class="row" href="/story/${esc(i.id)}"><div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p></div></a>`;

export async function headlines(request, env) {
  const page = await env.ASSETS.fetch(request);
  if (!page.ok) return page;
  let items = [];
  try { items = (await readIndex(env)).filter(i => isPublic(i)); } catch {}
  let html = await page.text();
  if (items.length) {
    const top = items.find(i => i.hero) || items[0];
    const latest = items.filter(i => i !== top).slice(0, 6);
    html = html
      .replace(/<!--top-->.*?<\/a><\/div>/s, () => `<div class="slide"><small>${esc(top.category)}</small><h1>${esc(top.title)}</h1><p>${esc(top.summary)}</p><a class="btn" href="/story/${esc(top.id)}">Read full story</a></div>`)
      .replace('<!--latest-->', () => latest.map(link).join(''))
      .replace('data-sec="Latest headlines" hidden', latest.length ? 'data-sec="Latest headlines"' : 'data-sec="Latest headlines" hidden')
      .replace('<!--news-->', () => items.slice(0, 10).map(link).join(''));
  }
  const headers = new Headers(page.headers);
  headers.delete('content-length');
  headers.delete('etag');
  headers.set('cache-control', 'no-cache');
  return new Response(html, { headers });
}
