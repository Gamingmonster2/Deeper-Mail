import fs from 'node:fs';
const h = fs.readFileSync('dist/index.html', 'utf8');
const i = h.indexOf('mobile-header"');
console.log(h.slice(i - 700, i + 400).replace(/\s+/g, ' '));
