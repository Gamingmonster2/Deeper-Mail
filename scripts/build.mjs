import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const dataDir = path.join(root, 'data');
const publicDir = path.join(root, 'public');

const readJson = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8').replace(/^\uFEFF/, ''));
const posts = readJson('posts.json');
const pages = readJson('pages.json');
const categories = readJson('categories.json');
const users = readJson('users.json');
const media = readJson('media.json');

const site = {
  name: 'Deeper Mail',
  url: 'https://deepermail.com',
  description: 'Empowering businesses with email marketing tools and knowledge.',
};

const catById = new Map(categories.map(c => [c.id, c]));
const userById = new Map(users.map(u => [u.id, u]));
const mediaById = new Map(media.map(m => [m.id, m]));
const authorAvatar = { 1: '/assets/authors/sam.jpg', 2: '/assets/authors/alex.jpg' };

function mediaUrl(id) {
  const m = mediaById.get(id);
  if (!m?.source_url) return null;
  return rewriteContent(m.source_url);
}

function firstContentImage(html='') {
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? rewriteContent(m[1]) : null;
}

function postImage(post) {
  return mediaUrl(post.featured_media) || firstContentImage(post.content?.rendered || '');
}

function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); }
function cleanDist() {
  fs.rmSync(dist, { recursive: true, force: true });
  ensureDir(dist);
}

function copyPublic() {
  if (!fs.existsSync(publicDir)) return;
  fs.cpSync(publicDir, dist, { recursive: true, force: true });
}
function rewriteContent(html = '') {
  return html
    .replace(/https?:\/\/(?:www\.)?deepermail\.com\/wp-content\//g, '/wp-content/')
    .replace(/https?:\/\/(?:www\.)?deepermail\.com\/wp-includes\//g, '/wp-includes/')
    .replace(/https?:\/\/(?:www\.)?deepermail\.com/g, '');
}

function slugFromLink(link) {
  try {
    const u = new URL(link);
    let p = u.pathname.replace(/\/+$/, '');
    if (p === '') return '/';
    return p;
  } catch { return '/'; }
}
function esc(s='') { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function stripHtml(html='') { return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
function fmtDate(d) {
  try { return new Date(d).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' }); } catch { return d || ''; }
}

const css = `
:root{
  --p1:#0b63a9;--p2:#084779;--p3:#192331;--p4:#253143;--p5:#32405d;--p6:#496089;
  --p7:#dce8f4;--p8:#eff4f9;--p9:#f6f9fc;--bg:#f8f9fa;--text:#343a40;--white:#fff;
  --radius:12px;--max:1290px;
}
*{box-sizing:border-box} body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:var(--bg);color:var(--text);line-height:1.7}
img{max-width:100%;height:auto} a{color:var(--p1);text-decoration:none} a:hover{text-decoration:underline}
.container{width:min(calc(100% - 2rem),var(--max));margin-inline:auto}
.site-header{background:var(--white);border-bottom:1px solid #e7edf3;position:sticky;top:0;z-index:20}
.nav{display:flex;gap:1rem;align-items:center;justify-content:space-between;padding:1rem 0}
.brand{font-family:"Playfair Display",Georgia,serif;font-size:1.8rem;color:var(--p3);font-weight:700}
.menu{display:flex;gap:1.25rem;flex-wrap:wrap}
.menu a{color:var(--p4);font-weight:500}
.hero{padding:4rem 0;background:linear-gradient(180deg,var(--p9),var(--bg))}
.hero h1,.page-title,.post-title{font-family:"Playfair Display",Georgia,serif;color:var(--p3);line-height:1.2;margin:0 0 1rem}
.hero h1{font-size:clamp(2rem,5vw,4rem)} .page-title,.post-title{font-size:clamp(2rem,4vw,3rem)}
.btn{display:inline-block;background:var(--p1);color:#fff;padding:.9rem 1.4rem;border-radius:8px;font-weight:600}
.btn:hover{background:var(--p2);text-decoration:none}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:1.5rem}
.card{background:#fff;border:1px solid #e7edf3;border-radius:var(--radius);padding:1.25rem}
.card h2,.card h3{font-family:"Playfair Display",Georgia,serif;color:var(--p3);margin-top:0}
.meta{color:var(--p6);font-size:.95rem;margin-bottom:1rem}
.content{background:#fff;border:1px solid #e7edf3;border-radius:var(--radius);padding:2rem;margin:2rem 0}
.content .wp-block-spacer{height:1rem!important}
.prose p,.prose li{font-size:1.05rem} .prose h2,.prose h3,.prose h4{font-family:"Playfair Display",Georgia,serif;color:var(--p3)}
footer{margin-top:3rem;background:#fff;border-top:1px solid #e7edf3;padding:2rem 0;color:var(--p5)}
.small{font-size:.9rem;color:var(--p6)}
.badge{display:inline-block;background:var(--p7);color:var(--p2);padding:.2rem .6rem;border-radius:999px;font-size:.8rem;margin-right:.35rem}
form input,form textarea{width:100%;padding:.8rem;border:1px solid #cfdbe7;border-radius:8px;font:inherit}
form label{display:block;margin:.6rem 0 .3rem;font-weight:600}
form button{margin-top:1rem}
.notice{padding:1rem;border-radius:8px;background:var(--p8);color:var(--p4)}
.glass-cover{position:relative;border-radius:16px;overflow:hidden;margin:1.5rem 0}
.glass-cover img{width:100%;height:360px;object-fit:cover;display:block}
.glass-cover::after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.18),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.28);border-radius:16px;backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);pointer-events:none}
.glass-cover .glass-caption{position:absolute;left:1rem;bottom:1rem;background:rgba(25,35,49,.45);color:#fff;padding:.45rem .8rem;border-radius:999px;font-size:.85rem;backdrop-filter:blur(8px)}
.tools-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:1.25rem;margin:2rem 0}
.tool-card{background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(239,244,249,.92));border:1px solid rgba(11,99,169,.12);border-radius:16px;padding:1.25rem;box-shadow:0 8px 30px rgba(25,35,49,.04)}
.tool-card h3{margin:.25rem 0 .5rem;font-family:"Playfair Display",Georgia,serif;color:var(--p3)}
.tool-card p{margin:0 0 .75rem;color:var(--p5)}
.tool-tag{display:inline-block;background:var(--p7);color:var(--p2);padding:.2rem .55rem;border-radius:999px;font-size:.75rem;font-weight:600;margin-bottom:.5rem}
.floating-feedback{position:fixed;right:1rem;bottom:1rem;z-index:50;font-family:inherit}
.floating-feedback>summary{list-style:none;background:var(--p1);color:#fff;padding:.85rem 1.1rem;border-radius:999px;cursor:pointer;box-shadow:0 8px 24px rgba(11,99,169,.25);font-weight:600}
.floating-feedback>summary::-webkit-details-marker{display:none}
.feedback-panel{position:absolute;right:0;bottom:3.4rem;width:min(360px,calc(100vw - 2rem));background:#fff;border:1px solid #e7edf3;border-radius:var(--radius);padding:1rem;box-shadow:0 12px 40px rgba(25,35,49,.18)}
.feedback-panel h2{font-size:1.1rem;margin:0 0 .5rem}
.feedback-panel .notice{padding:.6rem;font-size:.85rem;margin:0 0 .5rem}
.feedback-panel label{margin:.4rem 0 .2rem;font-size:.9rem}
.feedback-panel input,.feedback-panel textarea{padding:.6rem;font-size:.95rem}
.feedback-panel .form-status{font-size:.85rem;margin:.5rem 0 0}
@media (max-width:700px){.content{padding:1rem}.nav{flex-direction:column;align-items:flex-start}.feedback-panel{right:-.25rem}}
`;

function feedbackWidget() {
  return `<details class="floating-feedback">
    <summary>💬 Quick feedback</summary>
    <div class="feedback-panel">
      <h2>Send quick feedback</h2>
      <p class="notice">No sign-up. Your note goes straight to the site owner.</p>
      <form name="feedback" method="POST" action="/api/feedback" class="telegram-form">
        <input type="hidden" name="site_name" value="${esc(site.name)}">
        <input type="hidden" name="page" value="">
        <input type="hidden" name="kind" value="feedback">
        <div style="position:absolute;left:-9999px" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
        <label>Your note<textarea name="message" rows="4" required placeholder="What did you like or what should we improve?"></textarea></label>
        <label>Name <span class="small">(optional)</span><input name="name" placeholder="Anonymous"></label>
        <label>Email <span class="small">(optional)</span><input name="email" type="email" placeholder="you@example.com"></label>
        <button class="btn" type="submit">Send feedback</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
    </div>
  </details>`;
}

function layout({ title, description = site.description, canonicalPath = '/', body, type='website' }) {
  const canonical = site.url + (canonicalPath === '/' ? '/' : canonicalPath.endsWith('/') ? canonicalPath : canonicalPath + '/');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="${esc(type)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/site.css">
  <style>${css}</style>
</head>
<body>
  <header class="site-header">
    <div class="container nav">
      <a class="brand" href="/">${esc(site.name)}</a>
      <nav class="menu" aria-label="Main">
        <a href="/tools/">Tools</a>
        <a href="/blog/">Blog</a>
        <a href="/contact/">Contact</a>
        <a href="/faq/">FAQ</a>
      </nav>
    </div>
  </header>
  ${body}
  <footer>
    <div class="container">
      <div class="grid">
        <div>
          <div class="brand" style="font-size:1.4rem">${esc(site.name)}</div>
          <p class="small">${esc(site.description)}</p>
        </div>
        <div>
          <div class="small"><a href="/privacy-policy/">Privacy Policy</a></div>
          <div class="small"><a href="/about/">About</a></div>
          <div class="small"><a href="/our-mission/">Our Mission</a></div>
        </div>
      </div>
      <p class="small">© ${new Date().getFullYear()} ${esc(site.name)}. All rights reserved.</p>
    </div>
  </footer>
  ${feedbackWidget()}
  <script>
  document.addEventListener('submit', async function (e) {
    const form = e.target.closest('form.telegram-form');
    if (!form) return;
    e.preventDefault();
    const status = form.querySelector('.form-status');
    const button = form.querySelector('button[type="submit"]');
    const pageInput = form.querySelector('input[name="page"]');
    if (pageInput) pageInput.value = location.href;
    if (status) status.textContent = 'Sending…';
    if (button) button.disabled = true;
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (status) status.textContent = data.message || 'Sent successfully.';
        form.reset();
      } else {
        if (status) status.textContent = data.error || 'Something went wrong. Please try again.';
      }
    } catch (err) {
      if (status) status.textContent = 'Network error. Please try again.';
    } finally {
      if (button) button.disabled = false;
    }
  });
  </script>
</body>
</html>`;
}

function writeRoute(routePath, html) {
  const p = routePath === '/' ? path.join(dist, 'index.html') : path.join(dist, routePath.replace(/^\/+/, ''), 'index.html');
  ensureDir(path.dirname(p));
  fs.writeFileSync(p, html, 'utf8');
}

function renderPostCard(post) {
  const cats = (post.categories||[]).map(id => catById.get(id)).filter(Boolean);
  const author = userById.get(post.author);
  const p = slugFromLink(post.link);
  const excerpt = stripHtml(post.excerpt?.rendered || post.content?.rendered || '').slice(0, 180);
  const img = postImage(post);
  const alt = esc(stripHtml(post.title?.rendered || ''));
  return `<article class="card">
    ${img ? `<a href="${esc(p)}/"><img src="${esc(img)}" alt="${alt}" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;margin-bottom:.75rem"></a>` : ''}
    <div>${cats.map(c=>`<a class="badge" href="${esc(slugFromLink(c.link))}/">${esc(c.name)}</a>`).join('')}</div>
    <h3><a href="${esc(p)}/">${post.title?.rendered || 'Untitled'}</a></h3>
    <div class="meta">${esc(fmtDate(post.date))}${author ? ` · ${esc(author.name)}` : ''}</div>
    <p>${esc(excerpt)}${excerpt.length>=180?'…':''}</p>
  </article>`;
}

function messageForm({ kind, title, cta }) {
  const labels = {
    contact: 'Send a message',
    feedback: 'Send website feedback',
    comment: 'Leave a comment',
  };
  const contact = kind === 'contact';
  const nameRequired = contact ? 'required' : '';
  const emailRequired = contact ? 'required' : '';
  return `<section class="content">
    <h2>${title || labels[kind] || 'Send a message'}</h2>
    <p class="notice">${contact ? 'Send your name, email and message. I will reply later.' : 'No sign-up needed. Your message goes straight to the site owner.'}</p>
    <form name="${kind}" method="POST" action="/api/${kind}" class="telegram-form">
      <input type="hidden" name="site_name" value="${esc(site.name)}">
      <input type="hidden" name="page" value="">
      <input type="hidden" name="kind" value="${kind}">
      <div style="position:absolute;left:-9999px" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
      <label>Name ${contact ? '' : '<span class="small">(optional)</span>'}<input name="name" ${nameRequired} placeholder="${contact ? '' : 'Anonymous'}"></label>
      <label>Email ${contact ? '' : '<span class="small">(optional)</span>'}<input name="email" type="email" ${emailRequired} placeholder="${contact ? '' : 'you@example.com'}"></label>
      <label>${contact ? 'Message' : 'Your comment'}<textarea name="message" rows="5" required></textarea></label>
      <button class="btn" type="submit">${cta || 'Send'}</button>
      <p class="form-status" role="status" aria-live="polite"></p>
    </form>
  </section>`;
}

function postBody(post) {
  const cats = (post.categories||[]).map(id => catById.get(id)).filter(Boolean);
  const author = userById.get(post.author);
  const title = stripHtml(post.title?.rendered || 'Post');
  const img = postImage(post);
  const alt = esc(title);
  const contentHtml = rewriteContent(post.content?.rendered || '');
  const contentHasImg = /<img[^>]+src=/.test(contentHtml);
  const avatar = author ? authorAvatar[author.id] : null;
  return `<main class="container">
    <article class="content prose">
      <div>${cats.map(c=>`<a class="badge" href="${esc(slugFromLink(c.link))}/">${esc(c.name)}</a>`).join('')}</div>
      <h1 class="post-title">${post.title?.rendered || ''}</h1>
      <div class="meta" style="display:flex;align-items:center;gap:.6rem;flex-wrap:wrap">
        ${avatar ? `<img src="${esc(avatar)}" alt="${esc(author?.name||'Author')}" width="36" height="36" style="width:36px;height:36px;border-radius:50%;object-fit:cover">` : ''}
        <span>${esc(fmtDate(post.date))}${author ? ` · By ${esc(author.name)}` : ''}</span>
      </div>
      ${img && !contentHasImg ? `<img src="${esc(img)}" alt="${alt}" style="width:100%;max-height:460px;object-fit:cover;border-radius:12px;margin:0 0 1.5rem">` : ''}
      ${contentHtml}
    </article>
    ${messageForm({ kind: 'comment', title: 'Leave a comment', cta: 'Send comment' }).replace('<input type="hidden" name="page" value="">', `<input type="hidden" name="page" value="${esc(title)}">`)}
  </main>`;
}

function pageBody(page) {
  const title = page.title?.rendered || '';
  const content = rewriteContent(page.content?.rendered || '');
  const isContact = page.slug === 'contact';
  const isFaq = page.slug === 'faq';
  const isKadence = /kb-row-layout-wrap|wp-block-kadence/.test(content);
  let extra = '';
  if (isContact) extra = messageForm({ kind: 'contact', title: 'Send a message', cta: 'Send message' });
  if (isFaq) extra += messageForm({ kind: 'feedback', title: "Can't find an answer? Send feedback", cta: 'Send feedback' });
  if (isKadence) {
    return `<main class="site-main">${content}${extra ? `<div class="container">${extra}</div>` : ''}</main>`;
  }
  return `<main class="container">
    <section class="content prose">
      <h1 class="page-title">${title}</h1>
      ${content}
    </section>
    ${extra}
  </main>`;
}

cleanDist();
copyPublic();
fs.writeFileSync(path.join(dist, '_headers'), `/wp-content/uploads/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`, 'utf8');
fs.writeFileSync(path.join(dist, '_redirects'), `# Add redirects here as needed\n`, 'utf8');
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`, 'utf8');

// Home
const homePage = pages.find(p => p.slug === 'home');
const recent = [...posts].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,6);
const homeRaw = rewriteContent(homePage?.content?.rendered || '');
const hasKadenceHome = /kb-row-layout-wrap|wp-block-kadence/.test(homeRaw);
const homeBody = hasKadenceHome
  ? `<main class="site-main">${homeRaw}
  <section class="container" style="padding:2rem 0 3rem"><h2 style="font-family:'Playfair Display',Georgia,serif;color:var(--p3);margin-bottom:1rem">Latest Articles</h2><div class="grid">${recent.map(renderPostCard).join('')}</div></section>
</main>`
  : `<main>
  <section class="hero"><div class="container"><p class="badge">Email Marketing</p><h1>${esc(site.name)}</h1><p style="font-size:1.2rem;max-width:700px">${esc(site.description)}</p><p><a class="btn" href="/blog/">Explore Blog</a></p></div></section>
  <section class="container" style="padding:2rem 0"><h2 style="font-family:'Playfair Display',Georgia,serif;color:var(--p3)">Latest Articles</h2><div class="grid">${recent.map(renderPostCard).join('')}</div></section>
</main>`;
writeRoute('/', layout({ title: `${site.name} - Email Marketing`, canonicalPath: '/', body: homeBody }));

// Posts
for (const post of posts) {
  const p = slugFromLink(post.link);
  writeRoute(p, layout({ title: `${stripHtml(post.title?.rendered||'Post')} - ${site.name}`, description: stripHtml(post.excerpt?.rendered||'').slice(0,160), canonicalPath: p, body: postBody(post), type:'article' }));
}

// Pages (except home handled)
for (const page of pages) {
  if (page.slug === 'home') continue;
  const p = slugFromLink(page.link);
  writeRoute(p, layout({ title: `${stripHtml(page.title?.rendered||'Page')} - ${site.name}`, description: stripHtml(page.excerpt?.rendered||site.description).slice(0,160), canonicalPath: p, body: pageBody(page) }));
}

// Blog index
const blogPage = pages.find(p => p.slug === 'blog');
const postsSorted = [...posts].sort((a,b)=>new Date(b.date)-new Date(a.date));
const blogBody = `<main class="container"><section class="content prose"><h1 class="page-title">Blog</h1>${blogPage?.content?.rendered || ''}</section><section class="grid" style="margin:2rem 0">${postsSorted.map(renderPostCard).join('')}</section></main>`;
writeRoute('/blog', layout({ title: `Blog - ${site.name}`, canonicalPath: '/blog', body: blogBody }));

// Tools
const tools = [
  { tag:'Generator', title:'AI Email Name Generator', desc:'Generate professional or creative email name ideas for brands, creators, and businesses.', href:'/email-name-generator/', cta:'Open tool' },
  { tag:'Generator', title:'Free Email Name Generator', desc:'Create clean, brand-ready email names in seconds with niche and style options.', href:'/free-email-name-generator/', cta:'Open tool' },
  { tag:'Generator', title:'Business Email Address Ideas', desc:'Generate business email address ideas you can use with your domain or provider.', href:'/free-email-name-generator-tool/', cta:'Open tool' },
  { tag:'Analyzer', title:'Instant Email Content Analyzer', desc:'Analyze subject lines and email copy for clarity, tone, and spam triggers.', href:'/instant-email-content-analyzer/', cta:'Open tool' },
  { tag:'Copy', title:'Catchy Email Subject Lines', desc:'Generate subject line ideas that improve opens while staying natural and relevant.', href:'/catchy-email-subject-lines/', cta:'Open tool' },
  { tag:'Branding', title:'Email Signature Generator', desc:'Create a professional email signature with clean layout and contact details.', href:'/free-online-email-signature-generator-create-professional-signatures-in-seconds/', cta:'Open tool' },
  { tag:'Library', title:'Audio Library for Email Marketing', desc:'Browse audio resources to enhance campaigns, learning, and content workflows.', href:'/audio-library-for-email-marketing/', cta:'Browse library' },
  { tag:'Deliverability', title:'Email Spam Word Checker', desc:'Scan your copy for risky words and improve inbox placement before sending.', href:'/contact/', cta:'Coming soon' },
  { tag:'Testing', title:'Subject Line A/B Tester', desc:'Compare two subject lines and predict which one is likely to perform better.', href:'/contact/', cta:'Coming soon' },
  { tag:'Planning', title:'Email Campaign Calendar', desc:'Plan newsletters, promotions, and follow-ups with a simple campaign timeline.', href:'/contact/', cta:'Coming soon' },
  { tag:'Templates', title:'Cold Email Template Builder', desc:'Build outreach emails with proven structures for B2B and partnership campaigns.', href:'/contact/', cta:'Coming soon' },
  { tag:'Optimization', title:'Email CTA Generator', desc:'Create clear calls-to-action for newsletters, sales emails, and onboarding flows.', href:'/contact/', cta:'Coming soon' },
  { tag:'Analytics', title:'Email Open Rate Benchmark', desc:'Compare your open and click rates against common email marketing benchmarks.', href:'/contact/', cta:'Coming soon' },
  { tag:'List', title:'Email List Cleaning Checklist', desc:'A practical checklist to reduce bounces, remove inactive contacts, and protect deliverability.', href:'/contact/', cta:'Coming soon' },
  { tag:'Compliance', title:'GDPR Email Consent Checklist', desc:'Review consent, unsubscribe, and data-handling basics for compliant email marketing.', href:'/contact/', cta:'Coming soon' },
];
const toolsBody = `<main class="container">
  <section class="content prose">
    <p class="badge">Free Resources</p>
    <h1 class="page-title">Email Marketing Tools</h1>
    <p>Use these free email marketing tools to write better emails, generate names, improve deliverability, and plan campaigns. We are actively expanding this toolbox with new utilities.</p>
  </section>
  <section class="tools-grid">
    ${tools.map(t => `<article class="tool-card"><span class="tool-tag">${esc(t.tag)}</span><h3>${esc(t.title)}</h3><p>${esc(t.desc)}</p><a class="btn" href="${esc(t.href)}">${esc(t.cta)}</a></article>`).join('')}
  </section>
  <section class="content prose">
    <h2>Need a custom tool?</h2>
    <p>Tell us what email marketing tool would help your workflow. We prioritize tools based on user feedback.</p>
    <p><a class="btn" href="/contact/">Request a tool</a></p>
  </section>
</main>`;
writeRoute('/tools', layout({ title: `Email Marketing Tools - ${site.name}`, description: 'Free email marketing tools: name generators, subject lines, analyzers, signature generator, and more.', canonicalPath: '/tools', body: toolsBody }));

// Categories
for (const cat of categories) {
  const p = slugFromLink(cat.link);
  const catPosts = postsSorted.filter(post => (post.categories||[]).includes(cat.id));
  const body = `<main class="container"><section class="content"><p class="badge">Category</p><h1 class="page-title">${esc(cat.name)}</h1><p class="meta">${catPosts.length} posts</p></section><section class="grid" style="margin:2rem 0">${catPosts.map(renderPostCard).join('') || '<p>No posts found.</p>'}</section></main>`;
  writeRoute(p, layout({ title: `${cat.name} - ${site.name}`, canonicalPath: p, body }));
}

// Authors
for (const u of users) {
  const p = slugFromLink(u.link);
  const uPosts = postsSorted.filter(post => post.author === u.id);
  const body = `<main class="container"><section class="content"><p class="badge">Author</p><h1 class="page-title">${esc(u.name)}</h1><p class="meta">${uPosts.length} posts</p></section><section class="grid" style="margin:2rem 0">${uPosts.map(renderPostCard).join('') || '<p>No posts found.</p>'}</section></main>`;
  writeRoute(p, layout({ title: `${u.name} - ${site.name}`, canonicalPath: p, body }));
}

// Sitemap (simple)
const urls = ['/', '/tools/', '/blog/', ...pages.filter(p=>p.slug!=='home').map(p=>slugFromLink(p.link)+'/'), ...posts.map(p=>slugFromLink(p.link)+'/'), ...categories.map(c=>slugFromLink(c.link)+'/'), ...users.map(u=>slugFromLink(u.link)+'/')];
const uniq = [...new Set(urls)].map(u => u.startsWith('/') ? u : '/' + u).map(u => u.replace(/\/+$/, '/') );
const sm = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniq.map(u=>`  <url><loc>${site.url}${u}</loc></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sm, 'utf8');
fs.writeFileSync(path.join(dist, '404.html'), layout({title:`404 - ${site.name}`, canonicalPath:'/404', body:`<main class="container"><section class="content"><h1 class="page-title">Page not found</h1><p>The page you requested could not be found.</p><p><a class="btn" href="/">Go home</a></p></section></main>`}), 'utf8');

console.log(`Built ${uniq.length} routes to ${dist}`);
