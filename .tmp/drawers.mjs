import fs from 'node:fs';
const h = fs.readFileSync('.tmp/home.html', 'utf8');
for (const id of ['search-drawer', 'mobile-drawer']) {
  const i = h.indexOf('id="' + id + '"');
  console.log('===', id, i);
  if (i > -1) {
    const s = h.slice(Math.max(0, i - 400), i + 2600);
    console.log(s.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/\s+/g, ' '));
  }
}
