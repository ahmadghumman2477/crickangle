// Entry point. The code lives in lib/ (start with lib/routes.js).
import routes from './lib/routes.js';
import { tick } from './lib/live.js';

export default {
  fetch: routes.fetch,
  scheduled(event, env, ctx) { ctx.waitUntil(tick(env)); },
};
