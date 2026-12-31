// Security headers for pages built by the server (public/_headers covers the files), and vote limits
const HEADERS = {
  'X-Content-Type-Options': "nosniff",
  'Referrer-Policy': "strict-origin-when-cross-origin",
  'X-Frame-Options': "SAMEORIGIN",
  'Strict-Transport-Security': "max-age=31536000",
  'Permissions-Policy': "camera=(), microphone=(), geolocation=()",
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' data: blob: https://sportscore.com https://*.wikipedia.org https://*.wikimedia.org https://query.wikidata.org https://cloudflareinsights.com; frame-src 'self' https://platform.twitter.com https://www.instagram.com https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
};

export function secure(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// At most 20 votes a minute from one address. Kept in memory, so it costs no storage writes.
const seen = new Map();
export function tooMany(request, now = Date.now()) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (seen.size > 5000) seen.clear();
  const hit = seen.get(ip);
  if (!hit || hit.until < now) { seen.set(ip, { n: 1, until: now + 6e4 }); return false; }
  return ++hit.n > 20;
}
