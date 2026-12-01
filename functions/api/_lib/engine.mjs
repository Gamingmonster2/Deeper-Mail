// Telegram inbox engine.
// Flow: validate -> rate limit -> save to D1 -> notify Telegram in the background.
// If Telegram is not configured, the message is still stored in D1 and the user gets a success response.

import { clean, sendToTelegram, siteId, siteName } from './telegram.mjs';

const KINDS = {
  contact: { label: 'contact', requireName: true, requireEmail: true },
  feedback: { label: 'feedback', requireName: false, requireEmail: false },
  comment: { label: 'comment', requireName: false, requireEmail: false },
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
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

function validate(body, kind) {
  const rule = KINDS[kind];
  const name = clean(body.name || body.identity, 120);
  const email = clean(body.email || body['reply-to'] || body.reply_to, 200);
  const message = String(body.message || body.purpose || '').trim();
  const spam = clean(body.honeypot || body.website || body.company_website, 120);
  if (spam) return { spam: true };
  if (rule.requireName && !name) return { error: 'Name is required.' };
  if (rule.requireEmail && !email) return { error: 'Email is required.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Please enter a valid email address.' };
  if (message.length < 2) return { error: 'Message is too short.' };
  if (message.length > 6000) return { error: 'Message is too long.' };
  return { name, email, message };
}

async function verifyTurnstile(body, env, request) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  const token = body['cf-turnstile-response'] || body.turnstileToken;
  // Turnstile is optional: only enforce it when a token was submitted with the form.
  if (!token) return true;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET_KEY);
  form.append('response', token);
  form.append('remoteip', request.headers.get('cf-connecting-ip') || '');
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  return !!data.success;
}

async function isRateLimited(env, request, kind) {
  const ip = clean(request.headers.get('cf-connecting-ip') || '', 64);
  if (!ip) return false;
  const max = Number(env.RATE_LIMIT_MAX || 8);
  const minutes = Number(env.RATE_LIMIT_WINDOW_MIN || 10);
  // D1 first, KV fallback (the account-wide D1 free-tier write limit can be exhausted).
  if (env.DB) {
    try {
      const row = await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM messages WHERE ip = ? AND kind = ? AND created_at > datetime('now', ?)"
      ).bind(ip, kind, `-${minutes} minutes`).first();
      return Number(row?.n || 0) >= max;
    } catch { /* fall through to KV */ }
  }
  if (env.KV) {
    try {
      const key = `rl:${ip}:${kind}`;
      const val = await env.KV.get(key);
      return Number(val || 0) >= max;
    } catch { return false; }
  }
  return false;
}

async function storeMessage({ env, request, kind, body, data }) {
  const id = siteId(body, env);
  const name = siteName(body, env);
  const page = clean(body.page || body.referer || request.headers.get('referer') || '', 300);
  const ip = clean(request.headers.get('cf-connecting-ip') || '', 64);
  const ua = clean(request.headers.get('user-agent') || '', 300);
  let backend = 'none';
  let error = '';

  // 1) D1 (primary, nice for later queries)
  if (env.DB) {
    try {
      const result = await env.DB.prepare(
        `INSERT INTO messages (site_id, site_name, kind, name, email, message, page, ip, user_agent)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(id, name, kind, data.name || '', data.email || '', data.message, page, ip, ua).run();
      backend = 'd1';
      // refresh KV rate-limit counter only (writes may be quota-limited, reads are fine)
      if (env.KV) bumpRateLimit(env, ip, kind);
      return { stored: true, backend, id: result?.meta?.last_row_id || null };
    } catch (e) {
      error = String(e?.message || e);
      console.error('D1 insert failed, falling back to KV:', error);
    }
  }

  // 2) KV fallback (separate quota, works even when the D1 account limit is exhausted)
  if (env.KV) {
    try {
      const key = `msg:${id}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
      await env.KV.put(key, JSON.stringify({
        site_id: id, site_name: name, kind,
        name: data.name || '', email: data.email || '', message: data.message,
        page, ip, ua, created_at: new Date().toISOString(), telegram_sent: 0,
      }));
      backend = 'kv';
      await bumpRateLimit(env, ip, kind);
      return { stored: true, backend, id: key };
    } catch (e) {
      error = String(e?.message || e);
    }
  }

  return { stored: false, backend, reason: error };
}

async function bumpRateLimit(env, ip, kind) {
  if (!env.KV || !ip) return;
  const minutes = Number(env.RATE_LIMIT_WINDOW_MIN || 10);
  try {
    const key = `rl:${ip}:${kind}`;
    const val = Number(await env.KV.get(key)) || 0;
    await env.KV.put(key, String(val + 1), { expirationTtl: minutes * 60 });
  } catch { /* best effort */ }
}

async function markTelegram(env, stored, result) {
  if (!stored?.id) return;
  if (stored.backend === 'd1' && env.DB) {
    try {
      await env.DB.prepare(
        'UPDATE messages SET telegram_sent = ?, telegram_error = ? WHERE id = ?'
      ).bind(result.ok ? 1 : 0, result.ok ? null : clean(result.error, 500), stored.id).run();
    } catch { /* keep the original message even if the status update fails */ }
  } else if (stored.backend === 'kv' && env.KV && typeof stored.id === 'string' && stored.id.startsWith('msg:')) {
    try {
      const raw = await env.KV.get(stored.id);
      if (raw) {
        const obj = JSON.parse(raw);
        obj.telegram_sent = result.ok ? 1 : 0;
        if (!result.ok) obj.telegram_error = clean(result.error, 500);
        await env.KV.put(stored.id, JSON.stringify(obj));
      }
    } catch { /* best effort */ }
  }
}

export async function handleMessageRequest({ request, env, ctx, kind }) {
  if (!KINDS[kind]) return json({ error: 'Not found' }, 404);
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let body;
  try { body = await readBody(request); } catch { return json({ error: 'Invalid request body.' }, 400); }

  const result = validate(body, kind);
  if (result.spam) return json({ ok: true, stored: false, message: 'Thank you for your message.' });
  if (result.error) return json({ error: result.error }, 400);

  if (!(await verifyTurnstile(body, env, request))) {
    return json({ error: 'Spam verification failed. Please refresh and try again.' }, 400);
  }

  if (await isRateLimited(env, request, kind)) {
    return json({ error: 'Too many messages. Please wait a few minutes and try again.' }, 429);
  }

  const stored = await storeMessage({ env, request, kind, body, data: result });
  if (!stored.stored) console.error('Inbox storage failed:', stored.reason);
  const telegramPossible = Boolean(env.TELEGRAM_BOT_TOKEN && (env.TELEGRAM_CHAT_ID || env.SITE_CHAT_IDS));
  const debug = stored.stored ? undefined : (env.DEBUG_INSERTS ? { insertError: stored.reason } : undefined);

  if (!stored.stored && !telegramPossible) {
    return json({ error: 'The message could not be saved right now. Please try again later.' }, 503);
  }

  const send = sendToTelegram({ kind, body, env, request })
    .then(async notify => { await markTelegram(env, stored, notify); return notify; })
    .catch(async error => {
      const notify = { ok: false, error: String(error) };
      await markTelegram(env, stored, notify);
      return notify;
    });

  if (ctx?.waitUntil) ctx.waitUntil(send);
  else await send;

  return json({
    ok: true,
    stored: stored.stored,
    ...(debug || {}),
    message: kind === 'comment'
      ? 'Your comment was received. Thank you!'
      : kind === 'feedback'
        ? 'Thank you for the feedback!'
        : 'Your message was sent. Thank you!',
  });
}
