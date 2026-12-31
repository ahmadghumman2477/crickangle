# CrickAngle

Cricket news and scores site (crickangle.com), running on Cloudflare Workers.

## Folders
- `public/`: pages, styles, scripts and images that visitors see
- `lib/`: server code (start with `routes.js`, then `app.js`)
- `functions/`: CricketData API, email, server-built pages
- `tests/`: automatic checks
- `design/`: social profile pictures (not part of the site)
- `worker.js`: entry point
- `wrangler.jsonc`: Cloudflare settings

## Tests
With Node 22 or newer: `node --test tests/*.test.mjs`

## Publish
Commit and push with GitHub Desktop. Cloudflare publishes the change.

## Secrets
Set them in Cloudflare, never in code: `ADMIN_PASSWORD`, `CRICKET_API_KEY`, `RESEND_API_KEY`.

## Live scores
A schedule runs every minute. It fetches every 2 minutes during play and every 15 minutes otherwise (`lib/live.js`). Check providers at `/health` after logging in to admin.
