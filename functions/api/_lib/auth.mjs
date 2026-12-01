// Google Sign-In + signed session helpers.
// GOOGLE_CLIENT_ID is a public var in wrangler.jsonc (the OAuth client id).
// SESSION_SECRET is a secret the owner sets in Cloudflare. Until it is set,
// sign-in is unavailable but the rest of the site keeps working.

const GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days

let keyCache = null;
let keyCacheAt = 0;

function b64uBytes(input) {
  const s = String(input).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  return Uint8Array.from(atob(s + pad), c => c.charCodeAt(0));
}

function bytesToB64u(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeJsonPart(part) {
  return JSON.parse(new TextDecoder().decode(b64uBytes(part)));
}

async function googleKeys() {
  const now = Date.now();
  if (keyCache && now - keyCacheAt < 60 * 60 * 1000) return keyCache;
  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) throw new Error('Unable to fetch Google signing keys.');
  keyCache = await res.json();
  keyCacheAt = now;
  return keyCache;
}

export async function verifyGoogleToken(idToken, expectedAud) {
  if (!idToken || !expectedAud) return null;
  const parts = String(idToken).split('.');
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = decodeJsonPart(parts[0]);
    payload = decodeJsonPart(parts[1]);
  } catch {
    return null;
  }
  if (header.alg !== 'RS256') return null;
  try {
    const keys = await googleKeys();
    const jwk = keys.keys?.find(k => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      b64uBytes(parts[2]),
      new TextEncoder().encode(parts[0] + '.' + parts[1]),
    );
    if (!valid) return null;
  } catch {
    return null;
  }
  const now = Math.floor(Date.now() / 1000);
  const issOk = payload.iss === 'accounts.google.com' || payload.iss === 'https://accounts.google.com';
  const audOk = payload.aud === expectedAud;
  if (!issOk || !audOk || typeof payload.exp !== 'number' || payload.exp < now) return null;
  if (!payload.sub) return null;
  return {
    sub: String(payload.sub),
    email: payload.email ? String(payload.email) : '',
    name: payload.name ? String(payload.name) : '',
    picture: payload.picture ? String(payload.picture) : '',
  };
}

export async function signSession(payload, secret, ttlSec = SESSION_TTL_SEC) {
  const body = bytesToB64u(new TextEncoder().encode(JSON.stringify({
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSec,
  })));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = bytesToB64u(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body))));
  return `${body}.${sig}`;
}

export async function verifySession(token, secret) {
  if (!token || !secret) return null;
  const parts = String(token).split('.');
  if (parts.length !== 2) return null;
  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const valid = await crypto.subtle.verify('HMAC', key, b64uBytes(parts[1]), new TextEncoder().encode(parts[0]));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(b64uBytes(parts[0])));
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookieValue(request) {
  const cookie = request.headers.get('cookie') || '';
  for (const part of cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === 'dm_session') return rest.join('=');
  }
  return null;
}

export function sessionCookieHeader(token, { maxAgeSec = SESSION_TTL_SEC, clear = false } = {}) {
  const value = clear ? 'dm_session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax' : `dm_session=${token}; Max-Age=${maxAgeSec}; Path=/; HttpOnly; Secure; SameSite=Lax`;
  return value;
}

export async function currentUser(request, env) {
  const session = await verifySession(sessionCookieValue(request), env.SESSION_SECRET);
  if (!session?.sub) return null;
  return { sub: session.sub, sessionExp: session.exp };
}
