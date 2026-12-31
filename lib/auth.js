// Admin sessions and login limits
const enc = new TextEncoder();
const memory = new Map(); // used when storage cannot record a wrong password

async function sign(text, secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function newSession(secret, now = Date.now()) {
  const expires = now + 12 * 36e5;
  return `s.${expires}.${await sign('session:' + expires, secret)}`;
}

export async function validSession(token, secret, now = Date.now()) {
  const [, expires, mac] = String(token).split('.');
  return !!secret && Number(expires) > now && mac === await sign('session:' + expires, secret);
}

export async function failures(env, key) {
  let stored = 0;
  try { stored = Number(await env.CACHE.get(key)) || 0; } catch {}
  const local = memory.get(key);
  return Math.max(stored, local && local.until > Date.now() ? local.n : 0);
}

export async function addFailure(env, key) {
  const n = (await failures(env, key)) + 1;
  memory.set(key, { n, until: Date.now() + 9e5 });
  try { await env.CACHE.put(key, String(n), { expirationTtl: 900 }); } catch {}
}
