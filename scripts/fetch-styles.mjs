// Fetches the original WordPress page and extracts the exact Kadence CSS + body classes.
// Output:
//   public/assets/kadence-base.css  -> global styles shared by every page
//   data/page-css.json              -> { route: { bodyClass, css } } per-page block CSS
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(root, 'data');
const pub = path.join(root, 'public', 'assets');

const readJson = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8').replace(/^\uFEFF/, ''));
const posts = readJson('posts.json');
const pages = readJson('pages.json');
const categories = readJson('categories.json');
const users = readJson('users.json');

// Global stylesheet ids that are identical (or safe to share) across the whole site.
const GLOBAL_IDS = new Set([
  'wp-img-auto-sizes-contain-inline-css',
  'wp-block-library-inline-css',
  'wp-block-columns-inline-css',
  'wp-block-group-inline-css',
  'wp-block-spacer-inline-css',
  'wp-block-categories-inline-css',
  'wp-block-heading-inline-css',
  'wp-block-latest-posts-inline-css',
  'wp-block-paragraph-inline-css',
  'classic-theme-styles-inline-css',
  'global-styles-inline-css',
  'kadence-global-inline-css',
  'kadence-blocks-advancedheading-inline-css',
  'kadence-blocks-global-variables-inline-css',
  'kadence_blocks_palette_css',
  'litespeed-ccss',
  'eztoc-inline-css',
]);

const routeOf = (link) => {
  try {
    const p = new URL(link).pathname.replace(/\/+$/, '');
    return p === '' ? '/' : p;
  } catch { return '/'; }
};

const urls = new Set();
urls.add('https://deepermail.com/');
urls.add('https://deepermail.com/blog/');
for (const p of pages) if (!['home', 'blog', 'community'].includes(p.slug)) urls.add(p.link);
for (const p of posts) urls.add(p.link);
for (const c of categories) urls.add(c.link);
for (const u of users) urls.add(u.link);
urls.add('https://deepermail.com/community/');

const routes = [...urls];
const pageCss = {};
const globalCss = new Map();
let bodyClass = null;
let done = 0;

async function crawl(url) {
  const route = routeOf(url);
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; DeeperMailMigration/1.0)' } });
    if (!res.ok) { console.log('SKIP', res.status, route); return; }
    const html = await res.text();
    const head = html.slice(0, html.indexOf('</head>'));
    const bodyMatch = html.match(/<body([^>]*)>/i);
    const cls = bodyMatch ? (bodyMatch[1].match(/class=["']([^"']*)["']/) || [])[1] || '' : '';
    const styles = [...head.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/gi)];
    const pageStyles = [];
    for (const [, attrs, css] of styles) {
      const id = (attrs.match(/id=["']([^"']+)["']/) || [])[1] || '';
      if (!css.trim()) continue;
      if (GLOBAL_IDS.has(id)) {
        if (!globalCss.has(id)) globalCss.set(id, css);
      } else {
        pageStyles.push(css);
      }
    }
    pageCss[route] = { bodyClass: cls, css: pageStyles.join('\n') };
    if (!bodyClass && cls) bodyClass = cls;
    done++;
    if (done % 15 === 0) console.log('crawled', done, '/', routes.length);
  } catch (e) {
    console.log('FAIL', route, String(e));
  }
}

// Small concurrency pool.
const queue = [...routes];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) await crawl(queue.shift());
}));

// Keep the original <style> order by sampling the home page ids order.
const homeHtml = await (await fetch('https://deepermail.com/')).text();
const homeHead = homeHtml.slice(0, homeHtml.indexOf('</head>'));
const order = [...homeHead.matchAll(/<style[^>]*id=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
const ordered = [...order.filter(id => globalCss.has(id)), ...[...globalCss.keys()].filter(id => !order.includes(id))];
const base = ordered.map(id => `/* ${id} */\n${globalCss.get(id)}`).join('\n');
fs.writeFileSync(path.join(pub, 'kadence-base.css'), base, 'utf8');
fs.writeFileSync(path.join(dataDir, 'page-css.json'), JSON.stringify(pageCss), 'utf8');
console.log('routes', Object.keys(pageCss).length, 'global blocks', ordered.length, 'base bytes', base.length);
console.log('example body class:', pageCss['/']?.bodyClass);
