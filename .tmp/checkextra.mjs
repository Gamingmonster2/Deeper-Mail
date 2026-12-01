import fs from 'node:fs';
const h = fs.readFileSync('dist/index.html', 'utf8');
const i = h.indexOf('drawer-open');
console.log('found drawer-open in dist at', i);
console.log(h.slice(Math.max(0, i - 300), i + 500));
