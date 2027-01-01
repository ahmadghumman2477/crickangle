// Put headlines into the HTML itself, so search engines and slow phones see them at once
import { readIndex, isPublic } from './core.js';

// Keep this markup the same as public/news.js (tests/headlines.test.mjs checks it)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pos = i => (i.fx ?? 50) + '% ' + (i.fy ?? 30) + '%';
const when = i => { const h = Math.floor((Date.now() - i.at) / 36e5); return h < 1 ? 'Just now' : h < 24 ? h + (h === 1 ? ' hr ago' : ' hrs ago') : new Date(i.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const pic = i => `<div class="ph" style="${i.img ? '--img:url(/api/img/' + i.id + ');background-position:' + pos(i) : ''}">`;
const meta = i => `${when(i)}${i.read ? ' · ' + i.read + ' min read' : ''}`;
export const card = i => `<a class="card" href="/story/${i.id}">${pic(i)}<small>${esc(i.category)}</small></div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><p class="meta"><small>${meta(i)}</small></p></a>`;
export const row = i => `<a class="row" href="/story/${i.id}">${i.img && i.imgOk ? pic(i) + '</div>' : ''}<div><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p><small>${esc(i.category)} • ${meta(i)}${i.author ? ' • ' + esc(i.author) : ''}</small><em class="rfs">Read full story ›</em></div></a>`;
const shot = (i, first) => i.img && i.imgOk ? `<img src="/api/img/${i.id}" alt="" width="640" height="360" style="object-position:${pos(i)}"${first ? ' fetchpriority="high"' : ' loading="lazy"'}>` : '';
const lead = i => `<a class="lead1${i.img && i.imgOk ? '' : ' txt'}" href="/story/${i.id}">${shot(i, true)}<span class="tx"><small>${esc(i.category)}</small><h1>${esc(i.title)}</h1><p>${esc(i.summary)}</p><em>${meta(i)}</em></span></a>`;
const mini = i => `<a class="mini${i.img && i.imgOk ? '' : ' txt'}" href="/story/${i.id}">${shot(i)}<span><small>${esc(i.category)}</small><h3>${esc(i.title)}</h3><em>${meta(i)}</em></span></a>`;
export const tops = list => '<div class="th"><h2>Top stories</h2><a href="/latest">All news →</a></div>' + lead(list[0]) + (list.length > 1 ? `<div class="side">${list.slice(1).map(mini).join('')}</div>` : '');
export function pick(all) {
  const titles = new Set(), items = all.filter(i => { const k = String(i.title).toLowerCase().replace(/[^a-z0-9]/g, ''); return !titles.has(k) && titles.add(k); }).sort((a, b) => b.at - a.at);
  const first = items.find(i => i.hero) || items[0], others = items.filter(i => i !== first);
  const next = [...others].sort((a, b) => (!!b.feat) - (!!a.feat) || (a.feat ? (a.order || 99) - (b.order || 99) : 0) || b.at - a.at).slice(0, 3);
  const rest = others.filter(i => !next.includes(i));
  return { items, top: first ? [first, ...next] : [], latest: rest.slice(0, 6) };
}

// Parts from the Studio settings, so they do not push the page down when they arrive
function studio(html, s) {
  if (s.breaking && !(Date.now() - s.breakingAt > 864e5)) {
    const link = s.link || (s.breakingStory ? '/breaking' : ''), tag = link ? 'a' : 'div';
    html = html.replace('</header>', () => `</header><${tag} class="breaking"${link ? ` href="${esc(link)}"` : ''}><b>Breaking</b> ${esc(s.breaking)}<span>${link ? 'Read full story →' : ''}</span></${tag}>`);
  }
  const p = s.player;
  if (p) html = html.replace('<a class="card player" id="player" href="/spotlight" hidden></a>', () => `<a class="card player" id="player" href="/spotlight">${p.img ? `<img src="/api/img/player?v=${esc(p.v)}" alt="${esc(p.name)}" width="160" height="200" loading="lazy">` : ''}<div class="ptx"><h4>Player spotlight</h4><h3>${esc(p.name)}</h3>${p.team ? `<small>${esc(p.team)}</small>` : ''}${p.note ? `<p>${esc(p.note)}</p>` : ''}${p.credit ? `<small class="credit">Photo: ${esc(p.credit)}</small>` : ''}<span class="view">View profile →</span></div></a>`);
  const day = (s.week || [])[new Date().getUTCDay()] || {}, quote = (!s.quoteLabel && day.quote) || s.quote;
  if (quote) html = html.replace(/(<div class="quote" id="quote" data-slot="quote") hidden>(<h3>Quote of the day<\/h3>)<p><\/p><span><\/span>/, (m, open, head) => `${open}>${s.quoteLabel ? `<h3>${esc(s.quoteLabel)}</h3>` : head}<p>“${esc(quote)}”</p><span>${esc((!s.quoteLabel && day.quote ? day.by : s.quoteBy) || '')}</span>`);
  // your saved section order (same rule as public/site.js)
  const l = s.layout;
  if (l && ['Matches', '@2'].some(k => (l.order || []).includes(k))) {
    if (l.order.includes('Event') && !l.order.includes('Major tournaments')) l.order.splice(l.order.indexOf('Event') + 1, 0, 'Major tournaments');
    const known = n => !/["\\<>]/.test(n) && html.includes(`data-sec="${n}"`), rule = (n, css) => `main>[data-sec="${n}"]{${css}}`;
    // Rankings and the World Cup only share a row when both are shown and next to each other
    const off = l.hidden || [], shown = l.order.filter(n => known(n) && !off.includes(n)), apart = Math.abs(shown.indexOf('Rankings') - shown.indexOf('Event')) !== 1;
    const css = (apart ? 'main.home>[data-sec="Rankings"],main.home>[data-sec="Event"]{grid-column:1/-1!important}' : '') + l.order.filter(known).map((n, i) => rule(n, 'order:' + (i + 1))).join('') + (l.hidden || []).filter(known).map(n => rule(n, 'display:none!important')).join('');
    html = html.replace('</head>', () => `<style>${css}</style></head>`);
  }
  return html;
}

export async function headlines(request, env) {
  // A fresh request, so an old saved copy can never answer "304 not changed"
  const page = await env.ASSETS.fetch(new Request(request.url));
  if (!page.ok) return page;
  let chosen = { items: [], top: [], latest: [] };
  try { chosen = pick((await readIndex(env)).filter(isPublic)); } catch {}
  let html = await page.text();
  try { html = studio(html, (await env.CACHE.get('site:settings', 'json')) || {}); } catch {}
  const { items, top, latest } = chosen;
  if (items.length) {
    html = html
      .replace(/<!--top-->.*?<!--\/top-->/s, () => tops(top))
      .replace('id="tops" data-n="1"', `id="tops" data-n="${top.length}"`)
      .replace('<!--latest-->', () => latest.map(row).join(''))
      .replace('data-sec="Latest headlines" hidden', latest.length ? 'data-sec="Latest headlines"' : 'data-sec="Latest headlines" hidden')
      .replace(/<!--news-->.*?<\/p>/s, () => items.slice(0, 10).map(card).join(''));
  }
  const headers = new Headers(page.headers);
  for (const h of ['content-length', 'etag', 'last-modified']) headers.delete(h);
  headers.set('cache-control', 'no-cache');
  return new Response(request.method === 'HEAD' ? null : html, { headers });
}
