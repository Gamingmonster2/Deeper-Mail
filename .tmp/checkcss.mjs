import fs from 'node:fs';
const h = fs.readFileSync('.tmp/home.html', 'utf8');
const i = h.indexOf('id="mobile-drawer"');
console.log('drawer idx', i);
fs.writeFileSync('.tmp/drawer-full.html', i > -1 ? h.slice(Math.max(0, i - 500), i + 7000) : '');
const css = fs.readFileSync('public/assets/site.css', 'utf8');
for (const sel of ['.menu-toggle-open', '.site-header-row', '.site-footer-row', '.site-container', '.mobile-drawer', '.search-toggle-open', '#masthead', '#colophon', '.main-navigation', '.site-branding']) {
  console.log(sel, css.includes(sel));
}
console.log('css len', css.length);
