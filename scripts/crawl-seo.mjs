import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(root, 'data');
const BASE = 'https://deepermail.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const sms = ['post-sitemap.xml', 'page-sitemap.xml', 'category-sitemap.xml'];
const urls = new Set();
for (const sm of sms) {
  const r = await fetch(`${BASE}/${sm}`);
  const t = await r.text();
  for (const m of t.matchAll(/<loc>([^<]+)<\/loc>/g)) urls.add(m[1]);
}

const list = [...urls];
const results = {};
const errors = [];

function decode(s = '') {
  return s.replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#8217;/g, '’').replace(/&#8211;/g, '–').replace(/&#8230;/g, '…');
}
function meta(html, name) {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, 'i');
  return decode((html.match(re) || html.match(re2) || [])[1] || '');
}

async function work(url) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'manual' });
    if (r.status >= 300 && r.status < 400) {
      results[new URL(url).pathname] = { url, status: r.status, redirect: r.headers.get('location') };
      return;
    }
    const html = await r.text();
    const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
    const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) || [])[1] || '';
    const h1 = decode((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const description = meta(html, 'description');
    const ogImage = meta(html, 'og:image');
    const robots = meta(html, 'robots');
    const modified = meta(html, 'article:modified_time');
    const published = meta(html, 'article:published_time');
    const type = meta(html, 'og:type');
    const schema = (html.match(/<script type="application\/ld\+json" class="yoast-schema-graph">([\s\S]*?)<\/script>/) || [])[1] || '';
    results[new URL(url).pathname] = { url, status: r.status, title, description, canonical, ogImage, robots, modified, published, type, h1, hasSchema: Boolean(schema) };
  } catch (e) {
    errors.push({ url, error: String(e) });
  }
}

let idx = 0;
async function runner() {
  while (idx < list.length) {
    const url = list[idx++];
    await work(url);
    process.stdout.write(`\r${idx}/${list.length}`);
  }
}
await Promise.all(Array.from({ length: 6 }, runner));

fs.writeFileSync(path.join(dataDir, 'seo.json'), JSON.stringify(results, null, 2));
console.log('\nSaved', Object.keys(results).length, 'entries. Errors:', errors.length);
if (errors.length) console.log(errors);
const redirects = Object.entries(results).filter(([, v]) => v.redirect);
console.log('Redirects:', redirects.length, redirects.slice(0, 10));
