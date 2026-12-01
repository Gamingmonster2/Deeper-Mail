import fs from 'node:fs';
const pages = JSON.parse(fs.readFileSync('data/pages.json', 'utf8').replace(/^\uFEFF/, ''));
const c = pages.find(x => x.slug === 'email-name-generator').content.rendered;
const nested = c.slice(c.indexOf('<!DOCTYPE html>'));
const body = nested.slice(nested.indexOf('<body'), nested.indexOf('</body>'));
const i = body.indexOf('id="categoriesContainer"');
console.log(body.slice(i - 200, i + 1500).replace(/\s+/g, ' '));
