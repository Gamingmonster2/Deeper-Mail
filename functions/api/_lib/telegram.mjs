// Shared Telegram helper for all sites using the same bot.
// Secrets are read from Cloudflare env, never committed to Git.

const MAX_MESSAGE_CHARS = 3800;

function escapeHtml(input = '') {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function clean(input, max = 500) {
  return String(input || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function siteName(body, env) {
  return clean(body.site_name || body.siteName || body.site || env.SITE_NAME || 'deepermail.com', 120);
}

function chatIds(body, env) {
  const map = env.SITE_CHAT_IDS ? parseJsonSafe(env.SITE_CHAT_IDS, {}) : {};
  const key = siteName(body, env).toLowerCase();
  if (map[key]) return String(map[key]).split(/[,\s]+/).filter(Boolean);
  const primary = env.TELEGRAM_CHAT_ID || '';
  return primary.split(/[,\s]+/).filter(Boolean);
}

function parseJsonSafe(value, fallback) {
  try { return JSON.parse(value); } catch { return fallback; }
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
  const name = clean(body.name || body.identity, 120);
  const email = clean(body.email || body['reply-to'] || body.reply_to, 200);
  const message = String(body.message || body.purpose || '').trim();
  const spam = clean(body.honeypot || body.website || body.company_website, 120);
  if (spam) return 'Spam detected.';
  if (kind === 'contact' && !name) return 'Name is required.';
  if (kind === 'contact' && !email) return 'Email is required.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'A valid email is required.';
  if (message.length < 2) return 'Message is too short.';
  return null;
}

function formatMessage({ kind, body, env, request }) {
  const site = siteName(body, env);
  const labels = { contact: 'New request', feedback: 'Quick feedback', comment: 'New comment' };
  const url = new URL(request.url);
  const page = clean(body.page || body.referer || request.headers.get('referer') || url.pathname, 300);
  const anonymous = kind === 'contact' ? 'Unknown sender' : kind === 'feedback' ? 'Anonymous visitor' : 'Anonymous reader';
  const identity = clean(body.name || body.identity, 120) || anonymous;
  const replyTo = clean(body.email || body['reply-to'] || body.reply_to, 200) || 'Not provided';
  const purpose = String(body.message || body.purpose || '').trim().slice(0, MAX_MESSAGE_CHARS);
  const purposeLabel = body.purpose && !body.message ? 'Purpose' : 'Message';
  const thread = clean(env.TELEGRAM_THREAD_ID, 40);
  const threadLine = thread ? `\n<b>Topic:</b> ${escapeHtml(thread)}` : '';

  return [
    `<b>🏷️ ${escapeHtml(labels[kind] || 'New request')} — ${escapeHtml(site)}</b>`,
    `<b>Site:</b> ${escapeHtml(site)}`,
    `<b>Type:</b> ${escapeHtml(kind)}`,
    `<b>Identity:</b> ${escapeHtml(identity)}`,
    `<b>Reply to:</b> ${escapeHtml(replyTo)}`,
    `<b>Page:</b> ${escapeHtml(page)}`,
    `<b>Time:</b> ${new Date().toISOString()}`,
    `<b>IP:</b> ${escapeHtml(clean(request.headers.get('cf-connecting-ip') || 'n/a', 60))}${threadLine}`,
    '',
    `<b>${purposeLabel}:</b>`,
    escapeHtml(purpose),
  ].join('\n');
}

async function verifyTurnstile(body, env, request) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  const token = body['cf-turnstile-response'] || body.turnstileToken;
  if (!token) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET_KEY);
  form.append('response', token);
  form.append('remoteip', request.headers.get('cf-connecting-ip') || '');
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  return !!data.success;
}

async function sendToTelegram({ kind, body, env, request }) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const targets = chatIds(body, env);
  if (!token || targets.length === 0) {
    return { ok: false, status: 500, error: 'Telegram is not configured yet. Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID as Cloudflare secrets.' };
  }
  const text = formatMessage({ kind, body, env, request });
  const threadId = clean(env.TELEGRAM_THREAD_ID, 40);
  const payload = {
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(threadId ? { message_thread_id: Number(threadId) || threadId } : {}),
  };

  const results = await Promise.all(targets.map(async (chatId) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...payload, chat_id: chatId }),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok && data.ok;
  }));

  if (!results.some(Boolean)) {
    return { ok: false, status: 502, error: 'Telegram delivery failed. Please try again later.' };
  }
  return { ok: true };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
}

export async function handleMessageRequest({ request, env, kind }) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let body;
  try { body = await readBody(request); } catch { return json({ error: 'Invalid body' }, 400); }

  const validationError = validate(body, kind);
  if (validationError) return json({ error: validationError }, 400);
  if (!(await verifyTurnstile(body, env, request))) return json({ error: 'Spam verification failed.' }, 400);

  const sent = await sendToTelegram({ kind, body, env, request });
  if (!sent.ok) return json({ error: sent.error }, sent.status || 502);
  return json({ ok: true, message: 'Your message was sent successfully.' });
}
