// Provider health for the admin
import { json, authed } from './core.js';

export async function health(request, env) {
  if (!authed(request, env)) return json({ error: 'no' }, 401);
  const snap = await env.CACHE.get('live:snap', 'json');
  const calls = Number(await env.CACHE.get('calls:' + new Date().toISOString().slice(0, 10))) || 0;
  return json({ lastRun: snap?.at, providers: snap?.health || {}, cricketDataCalls: calls, cap: 95, matches: snap?.data?.length || 0 });
}
