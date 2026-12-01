import fs from 'node:fs';
const css = fs.readFileSync('public/assets/site.css', 'utf8');
const sels = ['showing-popup-drawer', 'popup-drawer', 'drawer-open', 'drawer-overlay', 'body.showing', '.site.showing', '.showing-popup', 'drawer-toggle'];
for (const s of sels) console.log(s, css.includes(s));
// print snippets around popup-drawer
let i = css.indexOf('.popup-drawer');
while (i > -1 && i < css.length) { console.log(css.slice(i, i + 400)); i = css.indexOf('.popup-drawer', i + 1); if (i > 20000) break; }
