import fs from 'node:fs';
const pages = JSON.parse(fs.readFileSync('data/pages.json', 'utf8').replace(/^\uFEFF/, ''));
const c = pages.find(x => x.slug === 'email-name-generator').content.rendered;
const m = c.match(/<script data-wp-block-html="js">([\s\S]*?)<\/script>/i);
console.log('inline script len:', m[1].length);
console.log('has handleGenerate:', m[1].includes('handleGenerate'));
console.log('has function:', m[1].includes('function'));
console.log(m[1].slice(0, 500));
// what comes after the inline script
const end = m.index + m[0].length;
console.log('--- after inline script:');
console.log(c.slice(end, end + 400));
