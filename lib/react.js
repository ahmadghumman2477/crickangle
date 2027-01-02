// Fan reactions to CrickAngle Predicts. Comments stay hidden until an admin approves them.
import { json, authed } from './core.js';
const TOPICS = ['p0', 'p1', 'p2', 'p3'];
const blank = () => ({ view: [0, 0], mood: [0, 0, 0, 0] });
export async function react(request, env) {
  const admin = authed(request, env);
  const counts = (await env.CACHE.get('fan:counts', 'json')) || {};
  let list = (await env.CACHE.get('fan:thoughts', 'json')) || [];
  if (request.method !== 'POST') return json({ counts, thoughts: list.filter(t => t.ok), ...(admin ? { pending: list.filter(t => !t.ok) } : {}) });
  const b = (await request.json().catch(() => null)) || {};
  if (b.act) {
    if (!admin) return json({ error: 'no' }, 401);
    list = b.act === 'approve' ? list.map(t => (t.id === b.id ? { ...t, ok: true } : t)) : list.filter(t => t.id !== b.id);
    await env.CACHE.put('fan:thoughts', JSON.stringify(list));
    return json({ ok: true });
  }
  if (!TOPICS.includes(b.k) || ![0, 1].includes(b.view) || ![0, 1, 2, 3].includes(b.mood)) return json({ error: 'Choose agree or disagree and how you feel.' }, 400);
  const ip = request.headers.get('cf-connecting-ip') || '';
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode((env.IP_SALT || env.ADMIN_PASSWORD || '') + 'fan' + ip + b.k)))].slice(0, 8).map(x => x.toString(16)).join('');
  if (await env.CACHE.get('fanv:' + hash)) return json({ error: 'You have already reacted to this prediction.' }, 400);
  const c = (counts[b.k] ||= blank());
  c.view[b.view]++; c.mood[b.mood]++;
  await env.CACHE.put('fan:counts', JSON.stringify(counts));
  await env.CACHE.put('fanv:' + hash, '1', { expirationTtl: 7776000 });
  const text = String(b.text || '').trim().slice(0, 240);
  if (text) {
    list.unshift({ id: crypto.randomUUID(), k: b.k, view: b.view, name: String(b.name || '').trim().slice(0, 30) || 'A fan', text, ok: false });
    await env.CACHE.put('fan:thoughts', JSON.stringify(list.slice(0, 300)));
  }
  return json({ counts, pending: !!text });
}
