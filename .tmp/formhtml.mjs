import fs from 'node:fs';
const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const pages = rd('data/pages.json');
for (const slug of ['contact', 'faq']) {
  const c = pages.find(p => p.slug === slug).content.rendered;
  const i = c.indexOf('<form');
  console.log('===', slug, i);
  console.log(c.slice(i - 800, i + 2500));
}
