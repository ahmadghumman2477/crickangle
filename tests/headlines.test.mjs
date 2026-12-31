import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../worker.js';
import { card, row, tops, pick } from '../lib/seo.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const story = (n, extra) => ({ id: 's' + n, title: 'SAMPLE headline ' + n, summary: "SAMPLE <'\"& text", category: 'SAMPLE', at: Date.now() - n * 36e5, read: 2, ...extra });
const env = items => ({
  CACHE: { get: async k => k === 'news:index' ? items : null, put: async () => {}, delete: async () => {} },
  ASSETS: { fetch: async r => r.headers.has('if-none-match') ? new Response(null, { status: 304 }) : new Response(read('public' + (new URL(r.url).pathname === '/' ? '/index.html' : '/latest.html')), { headers: { 'content-type': 'text/html', etag: '"a"' } }) },
});
const get = (path, items, init) => worker.fetch(new Request('https://crickangle.com' + path, init), env(items), {});

test('server markup is the same as public/news.js', () => {
  const src = read('public/news.js'), browser = new Function(src.slice(0, src.indexOf('async function load')) + 'return{card,row,tops,pick}')();
  for (const i of [story(1), story(30, { img: true, imgOk: true, author: 'SAMPLE' }), story(31, { img: true })]) {
    assert.equal(card(i), browser.card(i));
    assert.equal(row(i), browser.row(i));
    assert.equal(tops([i, story(2)]), browser.tops([i, story(2)]));
  }
});

test('top story, three next (featured first), then latest, with no repeats', () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => story(n, { feat: n === 9 })), c = pick(all);
  assert.deepEqual(c.top.map(i => i.id), ['s1', 's9', 's2', 's3']);
  assert.deepEqual(c.latest.map(i => i.id), ['s4', 's5', 's6', 's7', 's8', 's10']);
  assert.equal(pick(all.slice(0, 2)).latest.length, 0);
  assert.equal(pick([]).top.length, 0);
});

test('home page has the headline, one canonical and security headers', async () => {
  const res = await get('/', [story(1), story(2)], { headers: { 'if-none-match': '"a"' } }), html = await res.text();
  assert.equal(res.status, 200);
  assert.ok(html.includes('<h1>SAMPLE headline 1</h1>'));
  assert.ok(!html.includes('<h1>Cricket, through your angle</h1>'));
  assert.ok(html.includes('href="/story/s2"'));
  assert.equal(html.split('rel="canonical"').length - 1, 1);
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
});

test('news page, empty site and HEAD requests still work', async () => {
  assert.ok((await (await get('/latest', [story(1)])).text()).includes('SAMPLE headline 1</h3>'));
  assert.ok((await (await get('/', [])).text()).includes('<h1>Cricket, through your angle</h1>'));
  for (const p of ['/', '/latest']) assert.equal((await get(p, [story(1)], { method: 'HEAD' })).status, 200);
});

test('breaking bar, spotlight and saved order are already in the page', async () => {
  const e = env([story(1)]), get0 = e.CACHE.get;
  e.CACHE.get = async k => k === 'site:settings' ? { breaking: 'SAMPLE <news>', player: { name: 'SAMPLE Player' }, layout: { order: ['Rankings', '@2'] } } : get0(k);
  const html = await (await worker.fetch(new Request('https://crickangle.com/'), e, {})).text();
  assert.ok(html.includes('<div class="breaking"><b>Breaking</b> SAMPLE &#60;news&#62;'));
  assert.ok(html.includes('<h3>SAMPLE Player</h3>'));
  assert.ok(html.includes('main>[data-sec="Rankings"]{order:1}'));
});
