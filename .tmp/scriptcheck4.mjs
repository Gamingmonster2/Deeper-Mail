import fs from 'node:fs';
const pages = JSON.parse(fs.readFileSync('data/pages.json', 'utf8').replace(/^\uFEFF/, ''));
const c = pages.find(x => x.slug === 'email-name-generator').content.rendered;
const nested = c.slice(c.indexOf('<!DOCTYPE html>'));
const body = nested.slice(nested.indexOf('<body'), nested.indexOf('</body>'));
const show = (id, before = 100, after = 1200) => {
  const i = body.indexOf(`id="${id}"`);
  if (i < 0) { console.log('=== NOT FOUND:', id); return; }
  console.log('===', id, 'at', i);
  console.log(body.slice(Math.max(0, i - before), i + after).replace(/\s+/g, ' '));
};
for (const id of ['resultsArea', 'emptyState', 'loadingState', 'projectsTableBody', 'noProjectsEmpty', 'toast-container', 'apiModal']) show(id, 150, 1400);
