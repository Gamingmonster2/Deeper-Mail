import fs from 'node:fs';
const pages = JSON.parse(fs.readFileSync('data/pages.json', 'utf8').replace(/^\uFEFF/, ''));
const c = pages.find(x => x.slug === 'email-name-generator').content.rendered;
const nested = c.slice(c.indexOf('<!DOCTYPE html>'));
const body = nested.slice(nested.indexOf('<body'), nested.indexOf('</body>'));
// list all on* handlers and referenced function names
const handlers = [...body.matchAll(/on\w+="([^"]+)"/g)].map(m => m[1]);
console.log('handlers:', [...new Set(handlers)].join(' | '));
// ids of interactive elements
const ids = [...body.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
console.log('ids:', ids.join(' | '));
// check functions referenced in onclick attributes
const fns = new Set();
for (const m of body.matchAll(/on\w+="([^"]+)"/g)) {
  for (const fn of m[1].matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)) fns.add(fn[1]);
}
console.log('called functions:', [...fns].join(' | '));
