// Rough story view counts, saved at most once in 5 minutes to protect storage writes. No personal data.
import { json, readIndex, isPublic } from './core.js';

const waiting = new Map();
let saved = 0;

export async function views(request, env, url) {
  const counts = (await env.CACHE.get('views', 'json')) || {};
  const live = (await readIndex(env)).filter(isPublic);
  if (request.method === 'POST') {
    const id = url.searchParams.get('id');
    if (!live.some(i => i.id === id)) return json({ ok: false }, 404);
    waiting.set(id, (waiting.get(id) || 0) + 1);
    if (Date.now() - saved > 3e5) {
      for (const [key, n] of waiting) counts[key] = (counts[key] || 0) + n;
      waiting.clear();
      saved = Date.now();
      await env.CACHE.put('views', JSON.stringify(counts));
    }
    return json({ ok: true });
  }
  // Shown only when there is real data: stories with 5 or more views, from the last 30 days
  return json({ items: live.filter(i => (counts[i.id] || 0) >= 5 && Date.now() - i.at < 30 * 864e5).sort((a, b) => counts[b.id] - counts[a.id]).slice(0, 5) });
}
