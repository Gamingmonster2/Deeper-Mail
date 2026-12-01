import fs from 'node:fs';
const s = fs.readFileSync('.tmp/drawer-full.html', 'utf8');
console.log(s.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/\s+/g, ' ').slice(0, 4000));
