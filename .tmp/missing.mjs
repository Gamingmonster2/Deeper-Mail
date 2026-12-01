import fs from 'node:fs';
import path from 'node:path';
const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const posts = rd('data/posts.json');
const pages = rd('data/pages.json');
const media = rd('data/media.json');
const map = rd('data/assets-map.json');
const fsExists = (p) => fs.existsSync(path.join('public', p.replace(/^\//, '')));
const urls = new Set();
const scan = (html = '') => {
  for (const m of html.matchAll(/(?:src|href|data-src|data-srcset|srcset)=["']([^"']+)["']/gi)) {
    for (const part of m[1].split(',')) {
      const u = part.trim().split(/\s+/)[0];
      if (/deepermail\.com|^\/wp-content|^https?:\/\/deepermail/.test(u)) urls.add(u.replace(/&#038;/g, '&'));
    }
  }
  for (const m of html.matchAll(/url\((['"]?)([^)'"]+)\1\)/gi)) {
    if (/deepermail\.com|^\/wp-content/.test(m[2])) urls.add(m[2]);
  }
};
for (const p of [...posts, ...pages]) scan(p.content?.rendered || '');
for (const m of media) if (m.source_url) urls.add(m.source_url);
for (const v of Object.values(map)) if (typeof v === 'string') urls.add(v);
let missing = 0, total = 0;
const list = [];
for (const u of urls) {
  let local = u;
  const dm = u.match(/^https?:\/\/(?:www\.)?deepermail\.com(\/.*)$/);
  if (dm) local = dm[1];
  if (!local.startsWith('/')) continue;
  if (!/\/wp-content\/|\/wp-includes\/|\.(png|jpe?g|gif|webp|svg|css|js|ico|woff2?|ttf)(\?|$)/i.test(local)) continue;
  total++;
  if (!fsExists(local)) { missing++; list.push(local); }
}
console.log('total local refs', total, 'missing', missing);
console.log(list.slice(0, 80).join('\n'));
fs.writeFileSync('.tmp/missing-assets.txt', list.join('\n'));
