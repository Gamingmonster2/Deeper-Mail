import fs from 'node:fs';
const pages = JSON.parse(fs.readFileSync('data/pages.json', 'utf8').replace(/^\uFEFF/, ''));
const c = pages.find(x => x.slug === 'email-name-generator').content.rendered;
const di = c.indexOf('<!DOCTYPE html>');
const nested = c.slice(di);
console.log('nested len:', nested.length);
const scripts = [...nested.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
console.log('scripts in nested:', scripts.length);
scripts.forEach((m, i) => {
  const attr = m[1];
  const body = m[2];
  console.log(i, 'attr:', attr.slice(0, 70), 'bodyLen:', body.length, 'head:', body.trim().slice(0, 90).replace(/\s+/g, ' '));
});
// look for handleGenerate anywhere in nested
const hg = nested.indexOf('handleGenerate');
console.log('handleGenerate at', hg);
if (hg > -1) console.log(nested.slice(hg - 300, hg + 200).replace(/\s+/g, ' '));
