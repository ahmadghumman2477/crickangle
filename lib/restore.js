// Restore from a backup file. It only adds what is missing and never overwrites.
import { json } from './core.js';

export async function restore(request, env) {
  const data = await request.json().catch(() => null);
  if (!data || !Array.isArray(data.index) || !Array.isArray(data.stories)) return json({ error: 'This is not a CrickAngle backup file' }, 400);
  const index = (await env.CACHE.get('news:index', 'json')) || [];
  const added = data.index.filter(i => i?.id && !index.some(x => x.id === i.id));
  for (const item of added) {
    const story = data.stories.find(s => s?.id === item.id);
    if (story) await env.CACHE.put('news:' + item.id, JSON.stringify(story));
  }
  if (added.length) await env.CACHE.put('news:index', JSON.stringify([...index, ...added].sort((a, b) => b.at - a.at)));
  let settings = 0;
  for (const name of ['site:settings', 'site:plan', 'msg:list', 'poll:list', 'nq:current', 'match:manual']) {
    if (data[name] && !(await env.CACHE.get(name))) { await env.CACHE.put(name, JSON.stringify(data[name])); settings++; }
  }
  return json({ ok: true, stories: added.length, settings });
}
