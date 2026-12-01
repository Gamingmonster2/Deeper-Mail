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
  if (!env.DB) throw new Error('Database is not available.');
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
}

async function userRowBySub(env, sub) {
  if (!env.DB) return null;
  return env.DB.prepare('SELECT id, google_sub, email, name, picture FROM users WHERE google_sub = ?').bind(sub).first();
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

  const token = await signSession({ sub: profile.sub, uid: user.id }, env.SESSION_SECRET);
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

async function userIdForRequest(request, env) {
  const token = sessionCookieValue(request);
  if (!token || !env.SESSION_SECRET) return null;
  const payload = await verifySession(token, env.SESSION_SECRET);
  if (!payload?.uid) return null;
  return payload.uid;
}

export async function handleBookmarks({ request, env, method }) {
  const uid = await userIdForRequest(request, env);
  if (!uid) return json({ error: 'Please sign in to save articles.' }, 401);
  if (!env.DB) return json({ error: 'The account database is unavailable right now.' }, 503);

  if (method === 'GET') {
    const rows = await env.DB.prepare(
      'SELECT slug, title, url, created_at FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC, id DESC'
    ).bind(uid).all();
    return json({ bookmarks: rows.results || [] });
  }

  let body = {};
  try { body = await readBody(request); } catch { return json({ error: 'Invalid request body.' }, 400); }
  const slug = clean(body.slug, 300);
  if (!slug) return json({ error: 'Missing article identifier.' }, 400);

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
  });
}
