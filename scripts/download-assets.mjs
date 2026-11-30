import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(root, 'data');
const publicDir = path.join(root, 'public');
const assetsMapPath = path.join(dataDir, 'assets-map.json');

const readJson = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8').replace(/^\uFEFF/, ''));
const posts = readJson('posts.json');
const pages = readJson('pages.json');
const media = readJson('media.json');
const categories = readJson('categories.json');
const users = readJson('users.json');

const SITE = 'https://deepermail.com';
const UPLOAD_RE = /https?:\/\/(?:www\.)?deepermail\.com\/wp-content\/uploads\/[^\s"'<>\\)]+/gi;
const WP_CONTENT_RE = /https?:\/\/(?:www\.)?deepermail\.com\/wp-content\/[^\s"'<>\\)]+/gi;

function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); }

function collectUrls() {
  const urls = new Set();
  const add = (u) => {
    if (!u || typeof u !== 'string') return;
    u = u.replace(/&amp;/g, '&').replace(/&#038;/g, '&').replace(/\\\//g, '/');
    u = u.split('?')[0]; // normalize; keep original separately if needed
    if (u.startsWith(SITE + '/wp-content/')) urls.add(u);
  };

  for (const m of media) add(m.source_url);
  for (const arr of [posts, pages]) {
    for (const item of arr) {
      const html = (item.content?.rendered || '') + ' ' + (item.excerpt?.rendered || '');
      const matches = html.match(WP_CONTENT_RE) || [];
      for (let m of matches) {
        m = m.replace(/&amp;/g, '&').replace(/&#038;/g, '&').replace(/['"\]],?$/, '');
        add(m);
      }
    }
  }
  return [...urls];
}

async function fetchWithRetry(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (migration script)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (e) {
      last = e;
      await new Promise(r => setTimeout(r, 500 * (i + 1)));
    }
  }
  throw last;
}

function localPathFor(url) {
  const u = new URL(url);
  // keep /wp-content/... path
  const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
  return path.join(publicDir, rel);
}

async function downloadOne(url) {
  const out = localPathFor(url);
  ensureDir(path.dirname(out));
  if (fs.existsSync(out) && fs.statSync(out).size > 0) return { url, out, status: 'skip' };
  const res = await fetchWithRetry(url);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(out, buf);
  return { url, out, status: 'downloaded', size: buf.length };
}

async function main() {
  const urls = collectUrls();
  console.log(`Found ${urls.length} asset URLs`);
  const results = [];
  let i = 0;
  const concurrency = 8;
  const queue = [...urls];
  async function worker() {
    while (queue.length) {
      const url = queue.shift();
      i++;
      try {
        const r = await downloadOne(url);
        results.push(r);
        if (i % 20 === 0) console.log(`${i}/${urls.length} ${r.status}`);
      } catch (e) {
        results.push({ url, status: 'error', error: e.message });
        console.error(`ERR ${url}: ${e.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  fs.writeFileSync(assetsMapPath, JSON.stringify(results, null, 2));
  const ok = results.filter(r => r.status !== 'error').length;
  const err = results.filter(r => r.status === 'error').length;
  console.log(`Done. ok=${ok} err=${err}`);
  if (err) results.filter(r => r.status === 'error').slice(0, 20).forEach(r => console.log(' -', r.url, r.error));
}

main().catch(e => { console.error(e); process.exit(1); });
