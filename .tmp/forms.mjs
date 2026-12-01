import fs from 'node:fs';
const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const pages = rd('data/pages.json');
for (const slug of ['contact', 'faq']) {
  const x = pages.find(p => p.slug === slug);
  const c = x.content.rendered;
  console.log('===', slug, 'len', c.length, 'forms', (c.match(/<form/g) || []).length);
  for (const n of ['wpforms', 'wp-block-jetpack', 'contact-form', 'kb-form', 'fluentform', 'forminator', 'wpcf7', 'happyforms', 'shortcode']) {
    const i = c.toLowerCase().indexOf(n);
    if (i > -1) console.log(n, i, c.slice(Math.max(0, i - 200), i + 300).replace(/\s+/g, ' '));
  }
}
