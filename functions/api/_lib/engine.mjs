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
  if (!env.DB) return false;
  const ip = clean(request.headers.get('cf-connecting-ip') || '', 64);
  if (!ip) return false;
  const max = Number(env.RATE_LIMIT_MAX || 8);
  const minutes = Number(env.RATE_LIMIT_WINDOW_MIN || 10);
  try {
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM messages WHERE ip = ? AND kind = ? AND created_at > datetime('now', ?)"
    ).bind(ip, kind, `-${minutes} minutes`).first();
    return Number(row?.n || 0) >= max;
  } catch {
    return false;
  }
}

async function storeMessage({ env, request, kind, body, data }) {
  if (!env.DB) return { stored: false, reason: 'DB binding is not configured.' };
  const id = siteId(body, env);
  const name = siteName(body, env);
  try {
    const result = await env.DB.prepare(
      `INSERT INTO messages (site_id, site_name, kind, name, email, message, page, ip, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      name,
      kind,
      data.name || '',
      data.email || '',
      data.message,
      clean(body.page || body.referer || request.headers.get('referer') || '', 300),
      clean(request.headers.get('cf-connecting-ip') || '', 64),
      clean(request.headers.get('user-agent') || '', 300),
    ).run();
    return { stored: true, id: result?.meta?.last_row_id || null };
  } catch (error) {
    return { stored: false, reason: String(error?.message || error) };
  }
}

async function markTelegram(env, id, result) {
  if (!env.DB || !id) return;
  try {
    await env.DB.prepare(
      'UPDATE messages SET telegram_sent = ?, telegram_error = ? WHERE id = ?'
    ).bind(result.ok ? 1 : 0, result.ok ? null : clean(result.error, 500), id).run();
  } catch { /* keep the original message even if the status update fails */ }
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

  if (!stored.stored && !telegramPossible) {
    return json({ error: 'The message could not be saved right now. Please try again later.' }, 503);
  }

  const send = sendToTelegram({ kind, body, env, request })
    .then(async notify => { await markTelegram(env, stored.id, notify); return notify; })
    .catch(async error => {
      const notify = { ok: false, error: String(error) };
      await markTelegram(env, stored.id, notify);
      return notify;
    });

  if (ctx?.waitUntil) ctx.waitUntil(send);
  else await send;

  return json({
    ok: true,
    stored: stored.stored,
    message: kind === 'comment'
      ? 'Your comment was received. Thank you!'
      : kind === 'feedback'
        ? 'Thank you for the feedback!'
        : 'Your message was sent. Thank you!',
  });
}
