import fs from 'node:fs';
const h = fs.readFileSync('.tmp/home.html', 'utf8');
const grab = (re, name) => {
  const m = h.match(re);
  console.log(name, m ? m[0].length : 0);
  fs.writeFileSync('.tmp/' + name + '.html', m ? m[0] : '');
};
grab(/<header id="masthead"[\s\S]*?<\/header>/, 'header');
grab(/<footer id="colophon"[\s\S]*?<\/footer>/, 'footer');
grab(/<div id="mobile-header"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/, 'mobile-header');
// find drawer
const i = h.indexOf('mobile-drawer');
console.log('drawer idx', i);
fs.writeFileSync('.tmp/drawer.html', i > -1 ? h.slice(i - 2000, i + 8000) : '');
