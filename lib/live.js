// Live score engine: fetch on a schedule, merge, keep one saved copy for all visitors.
import { onRequestGet } from '../functions/api/[type].js';
import { ssMatches, mergeMatches, pairKey, startOf } from './matches.js';

const KEY = 'live:snap', LIVE_EVERY = 115e3, IDLE_EVERY = 895e3, TOO_OLD = 20 * 60e3, CORRECTION = 10 * 60e3;

// "355 & 512/8" becomes a number that only grows as play moves on
export function progress(score) {
  if (!score) return 0;
  const innings = String(score).split('&');
  const [runs, wickets] = innings.at(-1).split('/').map(x => parseInt(x, 10) || 0);
  return innings.length * 1e7 + runs * 100 + (wickets ?? 10);
}

// A score may not go backwards, unless the lower one stays for 10 minutes (a scorer's correction)
export function keepForward(list, previous, now) {
  for (const m of list) {
    const old = previous.find(p => p.id === m.id || (pairKey(p) === pairKey(m) && Math.abs(startOf(p) - startOf(m)) < 12 * 36e5));
    if (!old?.ss || !m.ss || !m.matchStarted) continue;
    const flip = pairKey(old) && old.teams[0] !== m.teams[0] && old.teams[1] === m.teams[0];
    const before = flip ? [old.ss[1], old.ss[0]] : old.ss;
    if (!before.some((s, i) => progress(m.ss[i]) < progress(s))) continue;
    const since = old.lowSince || now;
    if (now - since < CORRECTION) Object.assign(m, { ss: before, ov: flip ? [...(old.ov || [])].reverse() : old.ov, at: old.at, lowSince: since });
  }
  return list;
}

export async function refresh(env, now = Date.now()) {
  const old = (await env.CACHE.get(KEY, 'json')) || {};
  const get = async type => {
    try { return await (await onRequestGet({ request: new Request('https://crickangle.com/api/' + type), env, params: { type } })).json(); }
    catch { return { error: true }; }
  };
  const ssRequest = ssMatches();
  const live = await get('live'), upcoming = await get('upcoming'); // one at a time, so the call count stays right
  const ss = await ssRequest;
  const ssData = ss?.map(m => ({ ...m, at: now })) || old.ssData || [];
  const main = [live, upcoming].flatMap(r => (r.data || []).map(m => ({ ...m, at: r.at })));
  const data = keepForward(mergeMatches(main, ssData), old.data || [], now);
  const health = {
    sportscore: { ok: !!ss, lastSuccess: ss ? now : old.health?.sportscore?.lastSuccess, error: ss ? '' : 'No reply from SportScore' },
    cricketdata: { ok: !!live.data && !live.stale, lastSuccess: live.at, error: live.data && !live.stale ? '' : 'No fresh reply (provider error or daily limit)' },
  };
  const snap = { at: now, data, ssData, health };
  await env.CACHE.put(KEY, JSON.stringify(snap));
  return snap;
}

export function isDue(snap, now = Date.now()) {
  if (!snap) return true;
  const busy = (snap.data || []).some(m => !m.matchEnded && (m.matchStarted || Math.abs(startOf(m) - now) < 30 * 60e3));
  return now - snap.at >= (busy ? LIVE_EVERY : IDLE_EVERY);
}

export async function tick(env) {
  if (isDue(await env.CACHE.get(KEY, 'json'))) await refresh(env);
}

// Visitors read the saved copy. They fetch only if the schedule has stopped working.
export async function snapshot(env) {
  const snap = await env.CACHE.get(KEY, 'json');
  return snap && Date.now() - snap.at < TOO_OLD ? snap : refresh(env);
}
