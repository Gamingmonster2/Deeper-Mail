import { handleMessageRequest } from '../functions/api/_lib/engine.mjs';
import { handleAuthGoogle, handleAuthMe, handleAuthLogout, handleBookmarks, handleConfig } from '../functions/api/auth.mjs';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      const path = url.pathname.replace(/\/+$/, '');
      const routes = {
        '/api/contact': 'contact',
        '/api/feedback': 'feedback',
        '/api/comments': 'comment',
        '/api/comment': 'comment',
      };
      const kind = routes[path];
      if (kind) return handleMessageRequest({ request, env, ctx, kind });
      if (path === '/api/auth/google') return handleAuthGoogle({ request, env });
      if (path === '/api/auth/me') return handleAuthMe({ request, env });
      if (path === '/api/auth/logout') return handleAuthLogout({ request });
      if (path === '/api/bookmarks') return handleBookmarks({ request, env, method: request.method });
      if (path === '/api/config') return handleConfig({ env });
      if (path === '/api/health') {
        return new Response(JSON.stringify({
          ok: true,
          site: env.SITE_NAME || 'Deeper Mail',
          database: Boolean(env.DB),
          telegram: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
          ga: env.GA_MEASUREMENT_ID || '',
          verification: env.GOOGLE_SITE_VERIFICATION || '',
        }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
      }
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      });
    }

    // Static assets. Note: Cloudflare serves cached assets directly from the
    // edge without invoking the Worker, so all runtime injection happens
    // client-side (GA, One Tap, auth state) via /api/config.
    return env.ASSETS.fetch(request);
  },
};
