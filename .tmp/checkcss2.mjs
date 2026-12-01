import fs from 'node:fs';
const css = fs.readFileSync('public/assets/site.css', 'utf8');
for (const sel of ['.entry-title', '.entry-content', '.entry-header', '.entry-meta', '.content-width-narrow', '.content-style-boxed', '.site-footer', '.entry-taxonomies', '.post-title', '.blog .entry', '.loop-entry']) {
  console.log(sel, css.includes(sel));
}
