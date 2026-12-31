import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const iso = h => new Date(Date.now() + h * 36e5).toISOString().slice(0, 19);
const match = (id, teams, hours, live) => ({ id, teams, name: teams.join(' vs ') + ', 1st T20I, SAMPLE Series', dateTimeGMT: iso(hours), matchStarted: live, matchEnded: false, status: live ? 'In progress' : 'Match not started' });

// Runs the real score scripts with a very small pretend page
async function strip(reply) {
  const el = () => ({ innerHTML: '', textContent: '', classList: { add() {}, remove() {} }, querySelector: () => null, querySelectorAll: () => [] });
  const box = el(), title = el(), tabs = el();
  box.closest = () => ({ querySelector: () => ({ lastChild: title }) });
  box.querySelector = s => s === '.retry' && box.innerHTML.includes('retry') ? {} : null;
  const context = { document: { getElementById: id => id === 'tk' ? box : id === 'tk-tabs' ? tabs : null, addEventListener() {} }, fetch: reply, setTimeout() {}, clearTimeout() {} };
  vm.createContext(context);
  for (const f of ['flags.js', 'match.js', 'ticker.js']) vm.runInContext(read(f), context);
  await new Promise(r => setImmediate(r));
  return { box: box.innerHTML, title: title.textContent };
}
const ok = data => async () => ({ ok: true, json: async () => ({ data }) });

test('a live women’s match comes before an upcoming men’s match', async () => {
  const { box, title } = await strip(ok([match('men', ['India', 'England'], 5, false), match('women', ['India Women', 'England Women'], -1, true)]));
  assert.ok(box.indexOf('card=women') >= 0 && box.indexOf('card=women') < box.indexOf('card=men'));
  assert.equal(title, 'Live scores');
});

test('heading, empty and error states are different', async () => {
  assert.equal((await strip(ok([match('men', ['India', 'England'], 5, false)]))).title, 'Scores');
  assert.match((await strip(ok([]))).box, /No matches today/);
  assert.match((await strip(async () => { throw 0; })).box, /Scores could not load.*Try again/);
});
