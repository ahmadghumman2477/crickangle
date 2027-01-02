import { views } from './views.js';
import { react } from './react.js';
import { feeds } from './story-seo.js';
import { headlines } from './seo.js';
import { health } from './health.js';
import { onRequestGet } from '../functions/api/[type].js';
import { page, today, PAGE_PATHS, SITEMAP } from '../functions/pages.js';
import { authed, isPublic } from './core.js';
import { rankings, playerRankings } from './rankings.js';
import { news, radar, write, newsquiz } from './news.js';
import { contact, messages, reply } from './contact.js';
import { poll, polls } from './polls.js';
import { site, feed, ssProbe } from './admin.js';
import { manualMatch, allMatches } from './matches.js';
import { tours, tour } from './tours.js';

export const APP = {
  async fetch(request, env) {
    if(env.CACHE){const kv=env.CACHE;env={...env,CACHE:{get:(...a)=>kv.get(...a),delete:k=>kv.delete(k),put:(k,...a)=>kv.put(k,...a).catch(e=>{if(/^(img:|news:|site:|msg:|poll:list|nq:|match:)/.test(k))throw e})}}}
    if (['/', '/latest'].includes(new URL(request.url).pathname) && ['GET', 'HEAD'].includes(request.method)) return headlines(request, env);
    if (new URL(request.url).pathname === '/api/health') return health(request, env);
    if (new URL(request.url).pathname === '/api/rankings') return rankings(request, env);
    const url = new URL(request.url), p = url.pathname;
    if (p === '/rss.xml' || p === '/news-sitemap.xml') return feeds(p, env);
    if (p === '/news') return Response.redirect(url.origin + '/latest', 301);
    if (p === '/api/turnstile') return new Response(JSON.stringify({ key: env.TURNSTILE_SECRET ? env.TURNSTILE_SITE_KEY || '' : '' }), { headers: { 'content-type': 'application/json' } });
    if (p === '/api/views') return views(request, env, url);
    if (p === '/sitemap.xml') {
      const idx = (await env.CACHE.get('news:index', 'json')) || [];
      const pg = ['', 'latest', 'fixtures', 'rankings', 'players', 'icc-events', 'teams', 'teams/australia', 'teams/india', 'teams/england', 'teams/pakistan', 'teams/south-africa', 'teams/new-zealand', 'teams/west-indies', 'teams/sri-lanka', 'teams/bangladesh', 'teams/afghanistan', 'teams/zimbabwe', 'teams/ireland', 'world-test-championship', 'predictions', 'quiz', 'learn', 'learn/basics', 'learn/scoring', 'learn/dismissals', 'learn/extras', 'learn/formats', 'learn/fielding-positions', 'learn/umpire-signals', 'learn/powerplays', 'learn/reviews-rain-rules', 'learn/glossary',  'about', 'contact', 'privacy', 'terms', 'editorial-policy', 'disclaimer', ...SITEMAP];
      const urls = [...pg.map(x => url.origin + '/' + x), ...idx.filter(isPublic).map(i => url.origin + '/story/' + i.id)];
      return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(u => '<url><loc>' + u + '</loc></url>').join('') + '</urlset>', { headers: { 'content-type': 'application/xml' } });
    }
    if (p === '/api/diag' || p === '/api/refresh') return feed(request, env, p);
    if (p === '/api/all') return allMatches(request, env);
    if (p === '/api/today' && env.CACHE) return today(request, env);
    if (p === '/api/player-rankings' && env.CACHE) return playerRankings(request, env);
    if (PAGE_PATHS.test(p) && env.CACHE) return page(request, env, url);
    if (p === '/api/match') return manualMatch(request, env);
    if (p === '/api/tours' && env.CACHE) return tours(env);
    if (p === '/api/tour' && env.CACHE) return tour(request, env);
    if (p === '/api/plan') {
      if (!authed(request, env)) return new Response('{}', { status: 401 });
      if (request.method === 'POST') {
        const b = await request.json().catch(() => null);
        if (!b || !Array.isArray(b.items)) return new Response('{}', { status: 400 });
        const s = (v, n) => String(v || '').slice(0, n);
        await env.CACHE.put('site:plan', JSON.stringify(b.items.slice(-600).map(i => ({ id: s(i.id, 20), date: s(i.date, 10), time: s(i.time, 5), type: s(i.type, 30), topic: s(i.topic, 160), note: s(i.note, 1000), status: s(i.status, 20), link: s(i.link, 300), weekly: !!i.weekly }))));
      }
      return new Response((await env.CACHE.get('site:plan')) || '[]', { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
    if (p === '/api/site') return site(request, env);
    if (p === '/api/newsquiz') return newsquiz(request, env);
    if (p === '/api/ss' && request.method === 'GET') return ssProbe(request, env);
    if (p === '/api/poll') return poll(request, env);
    if (p === '/api/react') return react(request, env);
    if (p === '/api/polls') return polls(request, env, url);
    if (p === '/api/reply' && request.method === 'POST') return reply(request, env);
    if (p === '/api/contact' && request.method === 'POST') return contact(request, env);
    if (p === '/api/messages') return messages(request, env, url);
    if (p === '/api/write' && request.method === 'POST') return write(request, env);
    if (p === '/api/radar') return radar(request, env, url);
    if (p === '/api/news' || p === '/api/auth' || p === '/api/predict' || p.startsWith('/api/img/') || p.startsWith('/story/')) return news(request, env, url);
    const match = new URL(request.url).pathname.match(/^\/api\/([a-z]+)$/);
    if (match && request.method === 'GET') {
      return onRequestGet({ request, env, params: { type: match[1] } });
    }
    const missing = await env.ASSETS.fetch(new URL('/404', url));
    return new Response(missing.ok ? missing.body : 'Page not found', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
};
