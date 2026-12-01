import fs from 'node:fs';
const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const posts = rd('data/posts.json');
const pages = rd('data/pages.json');
const slugs = ['free-email-name-generator', 'instant-email-content-analyzer', 'free-email-name-generator-tool', 'catchy-email-subject-lines', 'free-online-email-signature-generator-create-professional-signatures-in-seconds', 'email-name-generator'];
for (const slug of slugs) {
  const x = pages.find(y => y.slug === slug) || posts.find(y => y.slug === slug);
  fs.writeFileSync('.tmp/page-' + slug + '.html', x.content.rendered);
  console.log(slug, x.content.rendered.length, 'scripts:', (x.content.rendered.match(/<script/g) || []).length, 'forms:', (x.content.rendered.match(/<form/g) || []).length, 'inputs:', (x.content.rendered.match(/<input/g) || []).length);
}
