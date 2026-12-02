// Google Sign-In endpoints: /api/auth/google, /api/auth/me, /api/auth/logout
// plus /api/bookmarks (saved articles) and /api/config (public settings).
import { verifyGoogleToken, signSession, currentUser, sessionCookieHeader, sessionCookieValue, verifySession } from './_lib/auth.mjs';

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extraHeaders },
  });
}

async function readBody(request) {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) return request.json().catch(() => ({}));
  const form = await request.formData();
  const out = {};
  for (const [k, v] of form.entries()) if (typeof v === 'string') out[k] = v;
  return out;
}

function clean(input, max = 500) {
  return String(input || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

async function upsertUser(env, profile) {
  if (!env.DB && !env.KV) throw new Error('No storage is available.');
  // D1 first
  if (env.DB) {
    try {
      const existing = await env.DB.prepare('SELECT id, email, name, picture FROM users WHERE google_sub = ?').bind(profile.sub).first();
      if (existing) {
        await env.DB.prepare(
          "UPDATE users SET email = ?, name = ?, picture = ?, last_seen_at = datetime('now') WHERE id = ?"
        ).bind(profile.email, profile.name, profile.picture, existing.id).run();
        return { id: existing.id, email: profile.email || existing.email, name: profile.name || existing.name, picture: profile.picture || existing.picture };
      }
      const result = await env.DB.prepare(
        "INSERT INTO users (google_sub, email, name, picture, last_seen_at) VALUES (?, ?, ?, ?, datetime('now'))"
      ).bind(profile.sub, profile.email, profile.name, profile.picture).run();
      return { id: result.meta?.last_row_id, email: profile.email, name: profile.name, picture: profile.picture };
    } catch (e) {
      console.error('D1 user write failed, falling back to KV:', String(e?.message || e));
    }
  }
  // KV fallback
  const key = `u:${profile.sub}`;
  const existing = JSON.parse((await env.KV.get(key)) || 'null');
  const row = {
    sub: profile.sub,
    email: profile.email || (existing && existing.email) || '',
    name: profile.name || (existing && existing.name) || '',
    picture: profile.picture || (existing && existing.picture) || '',
    created_at: (existing && existing.created_at) || new Date().toISOString(),
    last_seen_at: new Date().toISOString(),
  };
  await env.KV.put(key, JSON.stringify(row));
  return { id: null, email: row.email, name: row.name, picture: row.picture };
}

async function userRowBySub(env, sub) {
  if (env.DB) {
    try {
      const row = await env.DB.prepare('SELECT id, google_sub, email, name, picture FROM users WHERE google_sub = ?').bind(sub).first();
      if (row) return row;
    } catch { /* fall back to KV */ }
  }
  if (env.KV) {
    try {
      const raw = await env.KV.get(`u:${sub}`);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
  }
  return null;
}

export async function handleAuthGoogle({ request, env }) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!env.GOOGLE_CLIENT_ID || !env.SESSION_SECRET) {
    return json({ error: 'Sign-in is not configured yet. The site owner must add GOOGLE_CLIENT_ID and SESSION_SECRET.' }, 503);
  }
  let body;
  try { body = await readBody(request); } catch { return json({ error: 'Invalid request body.' }, 400); }
  const credential = body.credential || body.id_token;
  if (!credential) return json({ error: 'Missing Google credential.' }, 400);

  const profile = await verifyGoogleToken(credential, env.GOOGLE_CLIENT_ID);
  if (!profile) return json({ error: 'Google verification failed. Please try again.' }, 401);

  let user;
  try { user = await upsertUser(env, profile); } catch (e) {
    return json({ error: 'The account database is unavailable right now. Please try again later.' }, 503);
  }

  const token = await signSession({ sub: profile.sub }, env.SESSION_SECRET);
  return json(
    { ok: true, user: { email: user.email, name: user.name, picture: user.picture } },
    200,
    { 'set-cookie': sessionCookieHeader(token) },
  );
}

export async function handleAuthMe({ request, env }) {
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  const auth = await currentUser(request, env);
  if (!auth) return json({ user: null, signedIn: false }, 200);
  const row = await userRowBySub(env, auth.sub);
  return json({
    signedIn: true,
    user: row ? { email: row.email, name: row.name, picture: row.picture } : { sub: auth.sub },
  });
}

export async function handleAuthLogout({ request }) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  return json({ ok: true }, 200, { 'set-cookie': sessionCookieHeader(null, { clear: true }) });
}

async function subForRequest(request, env) {
  const token = sessionCookieValue(request);
  if (!token || !env.SESSION_SECRET) return null;
  const payload = await verifySession(token, env.SESSION_SECRET);
  if (!payload?.sub) return null;
  return payload.sub;
}

async function readBookmarks(env, sub) {
  const raw = await env.KV.get(`bm:${sub}`);
  try { return raw ? JSON.parse(raw) : []; } catch { return []; }
}

async function writeBookmarks(env, sub, list) {
  await env.KV.put(`bm:${sub}`, JSON.stringify(list.slice(0, 200)));
}

export async function handleBookmarks({ request, env, method }) {
  const sub = await subForRequest(request, env);
  if (!sub) return json({ error: 'Please sign in to save articles.' }, 401);
  if (!env.KV && !env.DB) return json({ error: 'The account storage is unavailable right now.' }, 503);

  let marks;
  if (env.KV) {
    marks = await readBookmarks(env, sub);
  } else {
    try {
      const row = await env.DB.prepare('SELECT id FROM users WHERE google_sub = ?').bind(sub).first();
      if (!row) return json({ bookmarks: [] });
      if (method === 'GET') {
        const rows = await env.DB.prepare('SELECT slug, title, url, created_at FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC, id DESC').bind(row.id).all();
        return json({ bookmarks: rows.results || [] });
      }
      marks = []; // D1-only paths below
    } catch {
      return json({ error: 'The account storage is unavailable right now.' }, 503);
    }
  }

  if (method === 'GET') {
    return json({ bookmarks: marks });
  }

  let body = {};
  try { body = await readBody(request); } catch { return json({ error: 'Invalid request body.' }, 400); }
  const slug = clean(body.slug, 300);
  if (!slug) return json({ error: 'Missing article identifier.' }, 400);

  if (env.KV) {
    if (method === 'POST') {
      const exists = marks.some(m => m.slug === slug);
      if (!exists) {
        marks.unshift({
          slug,
          title: clean(body.title, 300) || slug,
          url: clean(body.url, 500) || ('/' + slug + '/'),
          created_at: new Date().toISOString(),
        });
        await writeBookmarks(env, sub, marks);
      }
      return json({ ok: true, saved: true });
    }
    if (method === 'DELETE') {
      await writeBookmarks(env, sub, marks.filter(m => m.slug !== slug));
      return json({ ok: true, saved: false });
    }
    return json({ error: 'Method not allowed' }, 405);
  }

  // D1-only fallback path (no KV binding)
  const uid = (await env.DB.prepare('SELECT id FROM users WHERE google_sub = ?').bind(sub).first())?.id;
  if (!uid) return json({ error: 'Account not found. Please sign in again.' }, 401);
  if (method === 'POST') {
    const title = clean(body.title, 300) || slug;
    const url = clean(body.url, 500) || ('/' + slug + '/');
    await env.DB.prepare(
      'INSERT OR IGNORE INTO bookmarks (user_id, slug, title, url) VALUES (?, ?, ?, ?)'
    ).bind(uid, slug, title, url).run();
    return json({ ok: true, saved: true });
  }
  if (method === 'DELETE') {
    await env.DB.prepare('DELETE FROM bookmarks WHERE user_id = ? AND slug = ?').bind(uid, slug).run();
    return json({ ok: true, saved: false });
  }
  return json({ error: 'Method not allowed' }, 405);
}

export function handleConfig({ env }) {
  return json({
    googleClientId: env.GOOGLE_CLIENT_ID || '',
    turnstileSiteKey: env.TURNSTILE_SITE_KEY || '',
    gaMeasurementId: env.GA_MEASUREMENT_ID || '',
  });
}
