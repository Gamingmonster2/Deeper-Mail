import fs from 'node:fs';
const clean = (s) => s.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
for (const n of ['header', 'footer', 'mobile-header']) {
  console.log('=== ' + n + ' ===');
  console.log(clean(fs.readFileSync('.tmp/' + n + '.html', 'utf8')));
}
