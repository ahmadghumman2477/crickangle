import { onRequestGet } from './functions/api/[type].js';

export default {
  async fetch(request, env) {
    const match = new URL(request.url).pathname.match(/^\/api\/([a-z]+)$/);
    if (match && request.method === 'GET') {
      return onRequestGet({ request, env, params: { type: match[1] } });
    }
    return new Response('Page not found', { status: 404 });
  }
};
