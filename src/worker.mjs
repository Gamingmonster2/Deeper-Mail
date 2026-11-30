import { handleMessageRequest } from '../functions/api/_lib/telegram.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      const routes = {
        '/api/contact': 'contact',
        '/api/feedback': 'feedback',
        '/api/comment': 'comment',
      };
      const kind = routes[url.pathname.replace(/\/$/, '')];
      if (kind) return handleMessageRequest({ request, env, kind });
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
    }

    return env.ASSETS.fetch(request);
  },
};
