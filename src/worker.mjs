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
        }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
      }
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      });
    }

    return serveAssets(request, env);
  },
};

async function serveAssets(request, env) {
  const res = await env.ASSETS.fetch(request);
  const ct = res.headers.get('content-type') || '';
  const ga = env.GA_MEASUREMENT_ID;
  const verif = env.GOOGLE_SITE_VERIFICATION;
  if (!ct.includes('text/html') || (!ga && !verif)) return res;
  return new HTMLRewriter()
    .on('head', {
      element(el) {
        if (verif) {
          const safe = String(verif).replace(/[^A-Za-z0-9_\-]/g, '');
          if (safe) el.prepend(`<meta name="google-site-verification" content="${safe}">`, { html: true });
        }
        if (ga) {
          const safe = String(ga).replace(/[^A-Za-z0-9_\-]/g, '');
          if (safe) {
            el.append(`<script async src="https://www.googletagmanager.com/gtag/js?id=${safe}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${safe}');</script>`, { html: true });
          }
        }
      },
    })
    .transform(res);
}
