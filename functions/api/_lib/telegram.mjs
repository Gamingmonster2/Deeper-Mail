// Shared Telegram helper for every site using the same bot.
// Secrets live in Cloudflare (Dashboard > Worker > Settings > Variables and Secrets).
// SITE_ID / SITE_NAME are normal vars in wrangler.jsonc.

const MAX_MESSAGE_CHARS = 3800;

function escapeHtml(input = '') {
  return String(input).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function clean(input, max = 500) {
  return String(input || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function parseJsonSafe(value, fallback) {
  try { return JSON.parse(value); } catch { return fallback; }
}

export function siteName(body, env) {
  return clean(body.site_name || body.siteName || env.SITE_NAME || 'deepermail.com', 120);
}

export function siteId(body, env) {
  return clean(body.site_id || body.siteId || env.SITE_ID || 'deeper-mail', 80);
}

function chatIds(body, env) {
  const map = env.SITE_CHAT_IDS ? parseJsonSafe(env.SITE_CHAT_IDS, {}) : {};
  const id = siteId(body, env).toLowerCase();
  const name = siteName(body, env).toLowerCase();
  if (map[id]) return String(map[id]).split(/[,\s]+/).filter(Boolean);
  if (map[name]) return String(map[name]).split(/[,\s]+/).filter(Boolean);
  return String(env.TELEGRAM_CHAT_ID || '').split(/[,\s]+/).filter(Boolean);
}

function threadIdFor(kind, env, body) {
  const specific = {
    contact: env.TELEGRAM_CONTACT_THREAD_ID || env.TELEGRAM_CONTACT_TOPIC_ID,
    feedback: env.TELEGRAM_FEEDBACK_THREAD_ID || env.TELEGRAM_FEEDBACK_TOPIC_ID,
    comment: env.TELEGRAM_COMMENT_THREAD_ID || env.TELEGRAM_COMMENT_TOPIC_ID,
  }[kind];
  return clean(specific || env.TELEGRAM_THREAD_ID || body.thread_id, 40);
}

export function formatMessage({ kind, body, env, request }) {
  const site = siteName(body, env);
  const labels = { contact: 'New contact message', feedback: 'Quick feedback', comment: 'New article comment' };
  const url = new URL(request.url);
  const page = clean(body.page || body.referer || request.headers.get('referer') || url.pathname, 300);
  const anonymous = kind === 'contact' ? 'Unknown sender' : 'Anonymous visitor';
  const identity = clean(body.name || body.identity, 120) || anonymous;
  const replyTo = clean(body.email || body['reply-to'] || body.reply_to, 200) || 'Not provided';
  const message = String(body.message || body.purpose || '').trim().slice(0, MAX_MESSAGE_CHARS);
  const thread = threadIdFor(kind, env, body);
  const threadLine = thread ? `\n<b>Topic:</b> ${escapeHtml(thread)}` : '';

  return [
    `<b>🏷️ ${escapeHtml(labels[kind] || 'New message')} — ${escapeHtml(site)}</b>`,
    `<b>Site:</b> ${escapeHtml(site)}`,
    `<b>Type:</b> ${escapeHtml(kind)}`,
    `<b>Name:</b> ${escapeHtml(identity)}`,
    `<b>Reply to:</b> ${escapeHtml(replyTo)}`,
    `<b>Page:</b> ${escapeHtml(page)}`,
    `<b>Time:</b> ${new Date().toISOString()}`,
    `<b>IP:</b> ${escapeHtml(clean(request.headers.get('cf-connecting-ip') || 'n/a', 60))}${threadLine}`,
    '',
    `<b>Message:</b>`,
    escapeHtml(message),
  ].join('\n');
}

export async function sendToTelegram({ kind, body, env, request }) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const targets = chatIds(body, env);
  if (!token || targets.length === 0) {
    return { ok: false, skipped: true, error: 'Telegram is not configured (missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID).' };
  }
  const text = formatMessage({ kind, body, env, request });
  const threadId = threadIdFor(kind, env, body);
  const payload = {
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(threadId ? { message_thread_id: Number(threadId) || threadId } : {}),
  };

  const results = await Promise.all(targets.map(async (chatId) => {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...payload, chat_id: chatId }),
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok && data.ok, error: data.description || '' };
    } catch (error) {
      return { ok: false, error: String(error) };
    }
  }));

  if (!results.some(r => r.ok)) {
    return { ok: false, error: results.map(r => r.error).filter(Boolean).join('; ') || 'Telegram delivery failed.' };
  }
  return { ok: true };
}
