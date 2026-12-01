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
let seo = {};
try { seo = readJson('seo.json'); } catch { seo = {}; }
let pageCss = {};
try { pageCss = readJson('page-css.json'); } catch { pageCss = {}; }

const site = {
  name: 'Deeper Mail',
  url: 'https://deepermail.com',
  description: 'Improve your email marketing. Discover platforms that prioritize user experience and make managing your campaigns easy and breeze.',
  logo: '/wp-content/uploads/2024/04/9623332c-ae43-4f40-b64b-6dc062ff9ed8.png',
  defaultImage: '/wp-content/uploads/2024/04/deepermail.jpg',
};

const catById = new Map(categories.map(c => [c.id, c]));
const userById = new Map(users.map(u => [u.id, u]));
const mediaById = new Map(media.map(m => [m.id, m]));
const authorAvatar = { 1: '/assets/authors/sam.jpg', 2: '/assets/authors/alex.jpg' };

// Pages whose titles/descriptions were intentionally improved for 2025/2026 search intent.
const improvedSlugs = new Set([
  'email-name-generator-ai-free',
  'free-mailer-sender',
  'free-business-email-without-a-domain-top-services-reviewed',
  'best-free-email-sender-tools',
  'ai-email-address-generator-guide',
]);

// Explicit metadata overrides for pages that were weak or tool pages rebuilt as standalone tools.
const metaOverrides = {
  '/free-email-name-generator/': {
    title: 'Free Email Name Generator: Create Professional Email Names',
    description: 'Generate professional sender names and email handles in seconds. Free email name generator with styles, brand options, and copy-ready results.',
  },
  '/free-email-name-generator-tool/': {
    title: 'Business Email Address Generator: Create Ideas in Seconds',
    description: 'Generate business email address ideas for your company, product, or personal brand. Free, fast, and no sign-up required.',
  },
  '/email-name-generator/': {
    title: 'Email Name Generator: Create Unique Email Address Ideas',
    description: 'Create unique email name ideas for business, marketing, and personal use. Free email name generator with instant copy-ready results.',
  },
  '/instant-email-content-analyzer/': {
    title: 'Instant Email Content Analyzer: Check Clarity, Tone & Spam',
    description: 'Analyze email copy for clarity, tone, length, and common spam triggers before you send. Free instant email content analyzer.',
  },
  '/catchy-email-subject-lines/': {
    title: 'Catchy Email Subject Line Generator (Free)',
    description: 'Generate catchy email subject lines in seconds. Enter a keyword and get ten attention-grabbing subject line ideas free.',
  },
  '/free-online-email-signature-generator-create-professional-signatures-in-seconds/': {
    title: 'Free Email Signature Generator: Create a Professional Signature',
    description: 'Create a clean professional email signature in seconds. Free online email signature generator with instant copy.',
  },
  '/tools/': {
    title: 'Free Email Marketing Tools - Deeper Mail',
    description: 'Free email marketing tools: email name generators, subject line generator, content analyzer, signature generator, and more.',
  },
  '/search/': {
    title: 'Search - Deeper Mail',
    description: 'Search Deeper Mail articles and email marketing guides.',
    robots: 'noindex, follow',
  },
  '/account/': {
    title: 'My Account - Deeper Mail',
    description: 'Sign in with Google to save your favorite articles and manage your account.',
    robots: 'noindex, follow',
  },
};

function decodeEntities(s = '') {
  return String(s)
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function mediaUrl(id) {
  const m = mediaById.get(id);
  if (!m?.source_url) return null;
  return rewriteContent(m.source_url);
}

function firstContentImage(html = '') {
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? rewriteContent(m[1]) : null;
}

function postImage(post) {
  return mediaUrl(post.featured_media) || firstContentImage(post.content?.rendered || '') || site.defaultImage;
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
    .replace(/https?:\/\/(?:www\.)?deepermail\.com\/wp-content\/litespeed\//g, '/wp-content/litespeed/')
    .replace(/https?:\/\/(?:www\.)?deepermail\.com/g, '')
    .replace(/https?:\/\/deepermail\.com/g, '');
}

function routeOf(link) {
  try {
    const u = new URL(link);
    let p = u.pathname.replace(/\/+$/, '');
    try { p = decodeURIComponent(p); } catch { /* keep as-is on malformed encoding */ }
    return p === '' ? '/' : p;
  } catch { return '/'; }
}
function hrefOf(route) { return route === '/' ? '/' : route + '/'; }
function canonicalFor(route) { return site.url + encodeURI(hrefOf(route)); }
function esc(s = '') { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function stripHtml(html = '') { return decodeEntities(String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()); }
function fmtDate(d) {
  try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }); } catch { return d || ''; }
}
function isoDate(d) { try { return new Date(d).toISOString(); } catch { return ''; } }
function excerptFor(post, len = 180) {
  const raw = stripHtml(post.excerpt?.rendered || post.content?.rendered || '');
  if (raw.length <= len) return raw;
  const cut = raw.slice(0, len);
  const at = cut.lastIndexOf(' ');
  return (at > 80 ? cut.slice(0, at) : cut).replace(/[.,;:]$/, '') + '…';
}

function seoFor(route, fallbackTitle, fallbackDescription, { improved = false, type = 'website' } = {}) {
  const key = hrefOf(route);
  const original = seo[key] || seo[encodeURI(key)] || seo[route] || null;
  const override = metaOverrides[key] || null;
  const title = override?.title || (improved ? fallbackTitle : (original?.title || fallbackTitle));
  const description = override?.description || (improved ? fallbackDescription : (original?.description || fallbackDescription));
  const image = override?.image || original?.ogImage || '';
  return {
    title: decodeEntities(title || site.name),
    description: decodeEntities(description || site.description).slice(0, 320),
    canonical: canonicalFor(route),
    image: image ? (image.startsWith('http') ? image : site.url + image) : site.url + site.defaultImage,
    robots: override?.robots || original?.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    type: original?.type || type,
    published: original?.published || '',
    modified: original?.modified || '',
  };
}

function sanitizeToolContent(html = '') {
  if (!/<!doctype html|<html[\s>]/i.test(html)) return html;
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  let inner = bodyMatch ? bodyMatch[1] : html;
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]);
  const inlineScripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(s => s.trim());
  const fontLinks = [...html.matchAll(/<link[^>]+href=["'](https:\/\/fonts\.googleapis\.com[^"']+)["'][^>]*>/gi)].map(m => `<link rel="stylesheet" href="${m[1]}">`);
  const usesTailwind = /cdn\.tailwindcss\.com/.test(html);

  inner = inner
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<header(\s[^>]*)?>/gi, '<div$1>')
    .replace(/<\/header>/gi, '</div>')
    .replace(/<main(\s[^>]*)?>/gi, '<div$1>')
    .replace(/<\/main>/gi, '</div>')
    .replace(/<footer(\s[^>]*)?>/gi, '<div$1>')
    .replace(/<\/footer>/gi, '</div>')
    .replace(/<h1(\s[^>]*)?>/gi, '<h2$1>')
    .replace(/<\/h1>/gi, '</h2>')
    .replace(/<html[\s\S]*?<body[^>]*>/i, '')
    .replace(/<\/body>[\s\S]*$/i, '');

  const scopedStyles = styles.map(css => css
    .replace(/(^|})\s*html\s*,\s*body\s*\{/gi, '$1 .tool-embed{')
    .replace(/(^|})\s*body\s*\{/gi, '$1 .tool-embed{')
    .replace(/(^|})\s*html\s*\{/gi, '$1 .tool-embed{')
  ).join('\n');

  const tailwind = usesTailwind
    ? `<script>window.tailwind=window.tailwind||{};window.tailwind.config={corePlugins:{preflight:false}};</script><script src="https://cdn.tailwindcss.com"></script>`
    : '';
  const scripts = inlineScripts.map(s => `<script>${s}</script>`).join('\n');
  return `${fontLinks.join('')}<style>${scopedStyles}</style><div class="tool-embed">${inner}</div>${tailwind}${scripts}`;
}

function transformKbForm(content, kind) {
  const formHtml = (action, submitLabel, includeName = true) => `
<form class="kb-form telegram-form" action="${action}" method="post">
  <input type="hidden" name="site_name" value="${esc(site.name)}">
  <input type="hidden" name="page" value="">
  <input type="hidden" name="kind" value="${esc(kind)}">
  <div style="position:absolute;left:-9999px" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
  ${includeName ? `<div class="kadence-blocks-form-field kb-field-desk-width-100 kb-input-size-standard"><label for="tg-name-${kind}">Your Name</label><input name="name" id="tg-name-${kind}" type="text" class="kb-field kb-text-style-field kb-text-field" autocomplete="name"></div>` : ''}
  <div class="kadence-blocks-form-field kb-field-desk-width-100 kb-input-size-standard"><label for="tg-email-${kind}">Email Address<span class="required">*</span></label><input name="email" id="tg-email-${kind}" type="email" required class="kb-field kb-text-style-field kb-email-field" autocomplete="email"></div>
  <div class="kadence-blocks-form-field kb-field-desk-width-100 kb-input-size-standard"><label for="tg-message-${kind}">Message<span class="required">*</span></label><textarea name="message" id="tg-message-${kind}" rows="4" required class="kb-field kb-text-style-field kb-textarea-field"></textarea></div>
  <div class="kadence-blocks-form-field kb-submit-field kb-field-desk-width-100"><button type="submit" class="kb-forms-submit button kb-button-size-standard kb-button-width-full">${submitLabel}</button></div>
  <p class="form-status" role="status" aria-live="polite"></p>
</form>`;
  return content.replace(/<div class="wp-block-kadence-form[\s\S]*?<\/form>\s*<\/div>/gi, match => {
    const isFaq = /_kb_form_post_id"\s+value="62"/.test(match);
    if (kind === 'contact') return formHtml('/api/contact', 'Send Message', true);
    if (isFaq) return formHtml('/api/feedback', 'Send Feedback', true);
    return match;
  });
}

function removeNoscriptFormMessages(html = '') {
  return html
    .replace(/<noscript><div class="kadence-blocks-form-message[\s\S]*?<\/noscript>/gi, '')
    .replace(/<style>\.kadence-form-[^<]*?<\/style>/gi, '');
}

/* ------------------------------ Layout ------------------------------ */

const extraCss = `
.screen-reader-text{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.glass-cover{position:relative;border-radius:16px;overflow:hidden;margin:1.5rem 0}
.glass-cover img{width:100%;height:360px;object-fit:cover;display:block}
.glass-cover::after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.18),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.28);border-radius:16px;backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);pointer-events:none}
.glass-cover .glass-caption{position:absolute;left:1rem;bottom:1rem;background:rgba(25,35,49,.45);color:#fff;padding:.45rem .8rem;border-radius:999px;font-size:.85rem;backdrop-filter:blur(8px)}
.tools-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:1.25rem;margin:2rem 0}
.tool-card{background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(239,244,249,.92));border:1px solid rgba(11,99,169,.12);border-radius:16px;padding:1.25rem;box-shadow:0 8px 30px rgba(25,35,49,.04)}
.tool-card h3{margin:.25rem 0 .5rem;font-family:"Playfair Display",Georgia,serif;color:#192331}
.tool-card p{margin:0 0 .75rem;color:#32405d}
.tool-tag{display:inline-block;background:#dce8f4;color:#084779;padding:.2rem .55rem;border-radius:999px;font-size:.75rem;font-weight:600;margin-bottom:.5rem}
.tool-card .button,.tool-card .btn{display:inline-block;background:#0b63a9;color:#fff;padding:.65rem 1rem;border-radius:6px;font-weight:600;text-decoration:none}
.tool-card .button:hover,.tool-card .btn:hover{background:#084779;color:#fff}
.tool-soon{display:inline-block;color:#496089;font-weight:600;font-size:.9rem}
.floating-feedback{position:fixed;right:1rem;bottom:1rem;z-index:50;font-family:inherit}
.floating-feedback>summary{list-style:none;background:#0b63a9;color:#fff;padding:.85rem 1.1rem;border-radius:999px;cursor:pointer;box-shadow:0 8px 24px rgba(11,99,169,.25);font-weight:600}
.floating-feedback>summary::-webkit-details-marker{display:none}
.feedback-panel{position:absolute;right:0;bottom:3.4rem;width:min(360px,calc(100vw - 2rem));background:#fff;border:1px solid #e7edf3;border-radius:12px;padding:1rem;box-shadow:0 12px 40px rgba(25,35,49,.18)}
.feedback-panel h2{font-size:1.1rem;margin:0 0 .5rem}
.feedback-panel .notice{padding:.6rem;font-size:.85rem;margin:0 0 .5rem;background:#eff4f9;border-radius:8px}
.feedback-panel label{margin:.4rem 0 .2rem;font-size:.9rem;display:block;font-weight:600}
.feedback-panel input,.feedback-panel textarea{width:100%;padding:.6rem;font-size:.95rem;border:1px solid #cfdbe7;border-radius:8px;font:inherit}
.feedback-panel button{margin-top:.75rem}
.form-status{font-size:.9rem;margin:.65rem 0 0;color:#084779}
.telegram-form .form-status{grid-column:1/-1}
.comment-section{margin-top:2rem;padding:1.5rem;background:#f6f9fc;border:1px solid #e7edf3;border-radius:12px}
.comment-section h2{font-family:"Playfair Display",Georgia,serif;color:#192331;margin-top:0}
.comment-section label{display:block;font-weight:600;margin:.75rem 0 .25rem}
.comment-section input,.comment-section textarea{width:100%;padding:.75rem;border:1px solid #cfdbe7;border-radius:8px;font:inherit}
.comment-section button{margin-top:1rem}
.comment-section .button{background:#0b63a9;color:#fff;border:0;border-radius:6px;padding:.75rem 1.25rem;font-weight:600;cursor:pointer}
.tool-embed{max-width:1100px;margin:1rem auto;padding:0 1rem}
.tool-embed .container{max-width:1100px}
.entry-content .tool-embed h2:first-child{margin-top:0}
@media (max-width:700px){.feedback-panel{right:-.25rem}.glass-cover img{height:240px}}
.search-results-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1.25rem;margin:1.5rem 0}
.search-result{background:#fff;border:1px solid #e7edf3;border-radius:12px;padding:1rem}
.search-result img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;margin-bottom:.6rem}
.search-result h2{font-size:1.15rem;margin:.2rem 0 .4rem;font-family:"Playfair Display",Georgia,serif}
.search-result .meta{font-size:.85rem;color:#496089}
.search-form-wrap{display:flex;gap:.5rem;flex-wrap:wrap;margin:1rem 0}
.search-form-wrap input[type=search]{flex:1 1 280px;padding:.8rem;border:1px solid #cfdbe7;border-radius:8px;font:inherit}
.search-form-wrap button{background:#0b63a9;color:#fff;border:0;border-radius:8px;padding:.8rem 1.25rem;font-weight:600;cursor:pointer}
.auth-area{display:flex;align-items:center;min-height:40px}
.auth-area .g_id_signin{display:none}
.auth-user{display:inline-flex;align-items:center;gap:.5rem;color:inherit;text-decoration:none;font-weight:600}
.auth-user img{width:34px;height:34px;border-radius:50%;object-fit:cover}
.auth-area-mobile{padding:.6em .5em}
.bookmark-row{margin:.75rem 0 0;display:flex}
.bookmark-btn{display:inline-flex;align-items:center;gap:.4rem;background:#0b63a9;color:#fff;border:0;border-radius:999px;padding:.55rem 1rem;font-weight:600;font-size:.9rem;cursor:pointer}
.bookmark-btn.saved{background:#e7f3ee;color:#0f7a4d;border:1px solid #0f7a4d}
.account-profile{display:flex;gap:1rem;align-items:center;margin-bottom:1rem}
.account-profile img{width:64px;height:64px;border-radius:50%;object-fit:cover}
.muted{color:#496089}
.saved-item h3{margin:.4rem 0;font-size:1.05rem}
#account-box .notice{background:#eff4f9;padding:.75rem;border-radius:8px}
#g_id_onload{display:none}
html.drawer-open{overflow:hidden}
.popup-drawer.is-open{display:block;left:0;right:0}
.popup-drawer.is-open .drawer-overlay{opacity:1}
.popup-drawer.is-open .drawer-inner{opacity:1;transform:translateX(0)}
#search-drawer.is-open .drawer-inner{transform:none}
.search-toggle-open,.menu-toggle-open{background:0 0;border:0;cursor:pointer;color:inherit;display:inline-flex;align-items:center;justify-content:center}
`;

function navLink(href, label, active = false) {
  return `<li class="menu-item"><a href="${esc(href)}"${active ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`;
}

function kadenceHeader(activeRoute = '') {
  const secondary = [
    ['/tools/', 'Tools'],
    ['/contact/', 'Contact'],
    ['/blog/', 'Blog'],
    ['/faq/', 'FAQ'],
  ];
  const mobile = [
    ['/', 'Home'],
    ['/about/', 'About'],
    ['/tools/', 'Tools'],
    ['/audio-library-for-email-marketing/', 'Audio library'],
    ['/contact/', 'Contact'],
    ['/blog/', 'Blog'],
    ['/faq/', 'FAQ'],
  ];
  return `<header id="masthead" class="site-header" role="banner" itemtype="https://schema.org/WPHeader" itemscope>
  <div id="main-header" class="site-header-wrap"><div class="site-header-inner-wrap"><div class="site-header-upper-wrap"><div class="site-header-upper-inner-wrap">
    <div class="site-top-header-wrap site-header-row-container site-header-focus-item site-header-row-layout-standard"><div class="site-header-row-container-inner"><div class="site-container"><div class="site-top-header-inner-wrap site-header-row site-header-row-has-sides site-header-row-no-center">
      <div class="site-header-top-section-left site-header-section site-header-section-left"></div>
      <div class="site-header-top-section-right site-header-section site-header-section-right"><div class="site-header-item site-header-focus-item"><div class="header-html inner-link-style-normal"><div class="header-html-inner"><p><a href="/tools/">Free email tools</a> &middot; <a href="/blog/">Email marketing guides</a></p></div></div></div><div class="site-header-item site-header-focus-item"><div id="auth-area" class="auth-area"><div class="g_id_signin" data-type="standard" data-shape="rectangular" data-theme="outline" data-text="signin_with" data-size="medium"></div></div></div></div>
    </div></div></div></div>
    <div class="site-main-header-wrap site-header-row-container site-header-focus-item site-header-row-layout-contained"><div class="site-header-row-container-inner"><div class="site-container"><div class="site-main-header-inner-wrap site-header-row site-header-row-has-sides site-header-row-center-column">
      <div class="site-header-main-section-left site-header-section site-header-section-left">
        <div class="site-header-item site-header-focus-item"><div class="search-toggle-open-container"><button class="search-toggle-open drawer-toggle search-toggle-style-default" aria-label="View Search Form" aria-haspopup="dialog" aria-controls="search-drawer" data-toggle-target="#search-drawer" aria-expanded="false"><span class="search-toggle-icon"><span class="kadence-svg-iconset"><svg aria-hidden="true" class="kadence-svg-icon kadence-search-svg" fill="currentColor" width="26" height="28" viewBox="0 0 26 28"><path d="M18 13c0-3.859-3.141-7-7-7s-7 3.141-7 7 3.141 7 7 7 7-3.141 7-7zM26 26c0 1.094-0.906 2-2 2-0.531 0-1.047-0.219-1.406-0.594l-5.359-5.344c-1.828 1.266-4.016 1.937-6.234 1.937-6.078 0-11-4.922-11-11s4.922-11 11-11 11 4.922 11 11c0 2.219-0.672 4.406-1.937 6.234l5.359 5.359c0.359 0.359 0.578 0.875 0.578 1.406z"></path></svg></span></span></button></div></div>
        <div class="site-header-main-section-left-center site-header-section site-header-section-left-center"><div class="site-header-item site-header-focus-item"><nav id="site-navigation" class="main-navigation header-navigation" role="navigation" aria-label="Primary"><div class="primary-menu-container header-menu-container"><ul id="primary-menu" class="menu">${navLink('/audio-library-for-email-marketing/', 'Audio library for email marketing')}</ul></div></nav></div></div>
      </div>
      <div class="site-header-main-section-center site-header-section site-header-section-center"><div class="site-header-item site-header-focus-item"><div class="site-branding branding-layout-standard site-brand-logo-only"><a class="brand has-logo-image" href="/" rel="home"><img src="${site.logo}" width="500" height="500" class="custom-logo" alt="Deeper Mail" fetchpriority="high" decoding="async"></a></div></div></div>
      <div class="site-header-main-section-right site-header-section site-header-section-right"><div class="site-header-main-section-right-center site-header-section site-header-section-right-center"><div class="site-header-item site-header-focus-item"><nav id="secondary-navigation" class="secondary-navigation header-navigation" role="navigation" aria-label="Secondary"><div class="secondary-menu-container header-menu-container"><ul id="secondary-menu" class="menu">${secondary.map(([h, l]) => navLink(h, l, activeRoute === h.replace(/\/$/, ''))).join('')}</ul></div></nav></div></div></div>
    </div></div></div></div>
  </div></div></div></div>
  <div id="mobile-header" class="site-mobile-header-wrap"><div class="site-header-inner-wrap"><div class="site-header-upper-wrap"><div class="site-header-upper-inner-wrap"><div class="site-main-header-wrap site-header-focus-item site-header-row-layout-contained"><div class="site-header-row-container-inner"><div class="site-container"><div class="site-main-header-inner-wrap site-header-row site-header-row-has-sides site-header-row-no-center">
    <div class="site-header-main-section-left site-header-section site-header-section-left"><div class="site-header-item site-header-focus-item"><div class="site-branding mobile-site-branding site-brand-logo-only"><a class="brand has-logo-image" href="/" rel="home"><img src="${site.logo}" width="500" height="500" class="custom-logo" alt="Deeper Mail" decoding="async"></a></div></div></div>
    <div class="site-header-main-section-right site-header-section site-header-section-right"><div class="site-header-item site-header-focus-item"><div class="mobile-toggle-open-container"><button id="mobile-toggle" class="menu-toggle-open drawer-toggle menu-toggle-style-default" aria-label="Open menu" data-toggle-target="#mobile-drawer" aria-expanded="false"><span class="menu-toggle-icon"><span class="kadence-svg-iconset"><svg aria-hidden="true" class="kadence-svg-icon kadence-menu-svg" fill="currentColor" width="24" height="24" viewBox="0 0 24 24"><path d="M3 13h18c0.552 0 1-0.448 1-1s-0.448-1-1-1h-18c-0.552 0-1 0.448-1 1s0.448 1 1 1zM3 7h18c0.552 0 1-0.448 1-1s-0.448-1-1-1h-18c-0.552 0-1 0.448-1 1s0.448 1 1 1zM3 19h18c0.552 0 1-0.448 1-1s-0.448-1-1-1h-18c-0.552 0-1 0.448-1 1s0.448 1 1 1z"></path></svg></span></span></button></div></div></div>
  </div></div></div></div></div></div></div></div></header>
  <div id="mobile-drawer" class="popup-drawer popup-drawer-layout-sidepanel popup-drawer-animation-fade popup-drawer-side-right" role="dialog" aria-modal="true" aria-label="Menu"><div class="drawer-overlay" data-drawer-target-string="#mobile-drawer"></div><div class="drawer-inner"><div class="drawer-header"><button class="menu-toggle-close drawer-toggle" aria-label="Close menu" data-toggle-target="#mobile-drawer"><span class="toggle-close-bar"></span><span class="toggle-close-bar"></span></button></div><div class="drawer-content mobile-drawer-content content-align-left content-valign-top"><div class="site-header-item site-header-focus-item"><nav id="mobile-site-navigation" class="mobile-navigation drawer-navigation" role="navigation" aria-label="Primary Mobile"><div class="mobile-menu-container drawer-menu-container"><ul id="mobile-menu" class="menu">${mobile.map(([h, l]) => navLink(h, l)).join('')}</ul></div></nav></div><div class="site-header-item site-header-focus-item"><div id="auth-area-mobile" class="auth-area auth-area-mobile"><div class="g_id_signin" data-type="standard" data-shape="rectangular" data-theme="outline" data-text="signin_with" data-size="medium"></div></div></div></div></div></div>
  <div id="search-drawer" class="popup-drawer popup-drawer-layout-fullwidth" role="dialog" aria-modal="true" aria-label="Search"><div class="drawer-overlay" data-drawer-target-string="#search-drawer"></div><div class="drawer-inner"><div class="drawer-header"><button class="search-toggle-close drawer-toggle" aria-label="Close search" data-toggle-target="#search-drawer"><span class="toggle-close-bar"></span><span class="toggle-close-bar"></span></button></div><div class="drawer-content"><form role="search" method="get" class="search-form" action="/search/"><label><span class="screen-reader-text">Search for:</span><input type="search" class="search-field" placeholder="Search …" value="" name="q" /></label><input type="submit" class="search-submit" value="Search" /></form></div></div></div>`;
}

function kadenceFooter() {
  const latest = [...posts].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  return `<footer id="colophon" class="site-footer" role="contentinfo"><div class="site-footer-wrap">
  <div class="site-middle-footer-wrap site-footer-row-container site-footer-focus-item site-footer-row-layout-standard"><div class="site-footer-row-container-inner"><div class="site-container"><div class="site-middle-footer-inner-wrap site-footer-row site-footer-row-columns-4 site-footer-row-column-layout-equal">
    <div class="site-footer-middle-section-1 site-footer-section"><div class="footer-widget-area widget-area"><div class="footer-widget-area-inner site-info-inner"><section class="widget widget_block"><div class="wp-block-group"><div class="kt-adv-heading wp-block-kadence-advancedheading" style="font-size:2rem;line-height:1;font-weight:700;text-transform:uppercase;color:#192331">Deeper Mail</div><p><strong>Deeper Mail: Connect, Learn, and Grow with Email Marketing Experts.</strong></p></div></section></div></div></div>
    <div class="site-footer-middle-section-2 site-footer-section"><div class="footer-widget-area widget-area"><div class="footer-widget-area-inner site-info-inner"><section class="widget widget_block"><h2 class="wp-block-heading">Latest articles</h2></section><section class="widget widget_block widget_recent_entries"><ul class="wp-block-latest-posts__list wp-block-latest-posts">${latest.map(p => `<li><a class="wp-block-latest-posts__post-title" href="${hrefOf(routeOf(p.link))}">${decodeEntities(stripHtml(p.title?.rendered || ''))}</a></li>`).join('')}</ul></section></div></div></div>
    <div class="site-footer-middle-section-3 site-footer-section"><div class="footer-widget-area widget-area"><div class="footer-widget-area-inner site-info-inner"><section class="widget widget_block"><h2 class="wp-block-heading">Categories</h2></section><section class="widget widget_block widget_categories"><ul class="wp-block-categories-list">${categories.map(c => `<li class="cat-item"><a href="${hrefOf(routeOf(c.link))}">${esc(c.name)}</a></li>`).join('')}</ul></section></div></div></div>
    <div class="site-footer-middle-section-4 site-footer-section"><div class="footer-widget-area widget-area"><div class="footer-widget-area-inner site-info-inner"><section class="widget widget_block"><h2 class="wp-block-heading">Free tools</h2></section><section class="widget widget_block widget_text"><ul class="wp-block-categories-list"><li><a href="/email-name-generator/">Email Name Generator</a></li><li><a href="/free-email-name-generator/">Free Email Name Generator</a></li><li><a href="/catchy-email-subject-lines/">Subject Line Generator</a></li><li><a href="/instant-email-content-analyzer/">Content Analyzer</a></li><li><a href="/tools/">All email tools</a></li></ul></section></div></div></div>
  </div></div></div></div>
  <div class="site-bottom-footer-wrap site-footer-row-container site-footer-focus-item site-footer-row-layout-standard"><div class="site-footer-row-container-inner"><div class="site-container"><div class="site-bottom-footer-inner-wrap site-footer-row site-footer-row-columns-2 site-footer-row-column-layout-equal">
    <div class="site-footer-bottom-section-1 site-footer-section"><div class="footer-widget-area site-info"><div class="footer-widget-area-inner site-info-inner"><div class="footer-html"><div class="footer-html-inner"><p>Deeper Mail - All Rights Reserved © ${new Date().getFullYear()}</p></div></div></div></div></div>
    <div class="site-footer-bottom-section-2 site-footer-section"><div class="footer-widget-area site-info"><div class="footer-widget-area-inner site-info-inner"><div class="footer-html"><div class="footer-html-inner"><p><a href="/privacy-policy/">Privacy Policy</a> &middot; <a href="/about/">About</a> &middot; <a href="/our-mission/">Our Mission</a> &middot; <a href="/contact/">Contact</a></p></div></div></div></div></div>
  </div></div></div></div>
  </div></footer>`;
}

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
        <button class="button" type="submit">Send feedback</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
    </div>
  </details>`;
}

const formsJs = `
document.addEventListener('submit', async function (e) {
  const form = e.target.closest('form.telegram-form');
  if (!form) return;
  e.preventDefault();
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');
  const pageInput = form.querySelector('input[name="page"]');
  if (pageInput && !pageInput.value) pageInput.value = location.href;
  if (status) status.textContent = 'Sending…';
  if (button) button.disabled = true;
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { accept: 'application/json' } });
    const data = await res.json().catch(() => ({}));
    if (res.ok && (data.ok || data.stored)) {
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
document.addEventListener('click', function (e) {
  const toggle = e.target.closest('[data-toggle-target]');
  if (toggle) {
    e.preventDefault();
    const target = document.querySelector(toggle.getAttribute('data-toggle-target'));
    if (!target) return;
    const open = target.classList.contains('is-open');
    document.querySelectorAll('.popup-drawer.is-open').forEach(d => d.classList.remove('is-open'));
    document.documentElement.classList.remove('drawer-open');
    if (!open) {
      target.classList.add('is-open');
      document.documentElement.classList.add('drawer-open');
      toggle.setAttribute('aria-expanded', 'true');
      const focusEl = target.querySelector('input, a, button');
      if (focusEl) setTimeout(() => focusEl.focus(), 60);
    } else {
      toggle.setAttribute('aria-expanded', 'false');
    }
  }
  if (e.target.classList.contains('drawer-overlay')) {
    document.querySelectorAll('.popup-drawer.is-open').forEach(d => d.classList.remove('is-open'));
    document.documentElement.classList.remove('drawer-open');
  }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    document.querySelectorAll('.popup-drawer.is-open').forEach(d => d.classList.remove('is-open'));
    document.documentElement.classList.remove('drawer-open');
  }
});
`;

const authJs = `
(function () {
  var state = { signedIn: false, user: null, clientId: '' };
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function signInButtons() { return document.querySelectorAll('.g_id_signin'); }
  function refreshUi() {
    var userHtml = state.user
      ? '<a class="auth-user" href="/account/">' + (state.user.picture ? '<img src="' + esc(state.user.picture) + '" alt="" referrerpolicy="no-referrer">' : '') + '<span>' + esc(state.user.name || 'My Account') + '</span></a>'
      : '';
    var area = document.getElementById('auth-area');
    if (area) area.innerHTML = userHtml;
    var areaM = document.getElementById('auth-area-mobile');
    if (areaM) areaM.innerHTML = userHtml;
    signInButtons().forEach(function (b) { b.style.display = (!state.user && state.clientId) ? 'block' : 'none'; });
  }
  window.__onGoogleSignIn = function (resp) {
    if (!resp || !resp.credential) return;
    fetch('/api/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: resp.credential }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (x.ok && x.d.ok) { location.reload(); }
        else { window.alert(x.d.error || 'Sign-in failed. Please try again.'); }
      })
      .catch(function () { window.alert('Network error during sign-in.'); });
  };
  function toggleBookmark(btn) {
    if (!state.signedIn) {
      var g = document.querySelector('#auth-area .g_id_signin, #auth-area-mobile .g_id_signin');
      if (g) g.scrollIntoView({ block: 'center' });
      window.alert('Sign in with Google to save articles.');
      return;
    }
    var saving = btn.classList.contains('saved');
    var body = { slug: btn.getAttribute('data-bookmark'), title: btn.getAttribute('data-title'), url: btn.getAttribute('data-url') };
    fetch('/api/bookmarks', { method: saving ? 'DELETE' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) {
        if (d.ok) {
          btn.classList.toggle('saved', !!d.saved);
          btn.querySelector('span').textContent = d.saved ? 'Saved ✓' : '🔖 Save article';
        } else if (d.error) { window.alert(d.error); }
      });
  }
  function bindBookmarks() {
    document.querySelectorAll('button[data-bookmark]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () { toggleBookmark(btn); });
    });
  }
  function initAccountPage() {
    var box = document.getElementById('account-box');
    if (!box) return;
    fetch('/api/auth/me').then(function (r) { return r.json(); }).then(function (d) {
      state.signedIn = !!d.signedIn;
      state.user = d.user;
      if (!d.signedIn) {
        box.innerHTML = '<p class="notice">Sign in with Google to save your favorite articles and get a personal account.</p><div id="account-signin-holder" class="auth-area"><div class="g_id_signin account-signin" data-type="standard" data-shape="rectangular" data-theme="outline" data-text="signin_with" data-size="large"></div></div>';
      } else {
        var u = d.user || {};
        box.innerHTML = '<div class="account-profile">' + (u.picture ? '<img src="' + esc(u.picture) + '" alt="" referrerpolicy="no-referrer">' : '') + '<div><strong>' + esc(u.name || u.email || 'Account') + '</strong>' + (u.email ? '<div class="muted">' + esc(u.email) + '</div>' : '') + '</div></div><p><button class="button" id="signout-btn" type="button">Sign out</button></p><h2>Saved articles</h2><div id="saved-list"></div>';
        document.getElementById('signout-btn').addEventListener('click', function () {
          fetch('/api/auth/logout', { method: 'POST' }).then(function () { location.reload(); });
        });
        fetch('/api/bookmarks').then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
          var list = document.getElementById('saved-list');
          var marks = d.bookmarks || [];
          if (!marks.length) { list.innerHTML = '<p class="muted">You have not saved any articles yet. Open an article and click “🔖 Save article”.</p>'; return; }
          list.innerHTML = marks.map(function (m) { return '<article class="saved-item"><h3><a href="' + esc(m.url) + '">' + esc(m.title) + '</a></h3><p class="muted">Saved</p></article>'; }).join('');
        });
      }
      refreshUi();
    });
  }
  function loadConfig() {
    fetch('/api/config').then(function (r) { return r.json(); }).then(function (cfg) {
      state.clientId = cfg.googleClientId || '';
      var onload = document.getElementById('g_id_onload');
      if (state.clientId && onload) {
        onload.setAttribute('data-client_id', state.clientId);
        if (!document.getElementById('gsi-client')) {
          var s = document.createElement('script');
          s.src = 'https://accounts.google.com/gsi/client';
          s.id = 'gsi-client';
          s.async = true;
          s.defer = true;
          document.head.appendChild(s);
        }
      }
      fetch('/api/auth/me').then(function (r) { return r.json(); }).then(function (d) {
        state.signedIn = !!d.signedIn;
        state.user = d.user;
        refreshUi();
      });
    });
  }
  loadConfig();
  bindBookmarks();
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-bookmark]');
    if (b) { e.preventDefault(); toggleBookmark(b); }
  });
  if (location.pathname.replace(/\\/+$/, '') === '/account') initAccountPage();
})();
`;

function layout({ meta, body, bodyClass = 'wp-singular', activeRoute = '', route = '', extraHead = '', scripts = '' }) {
  const original = pageCss[route] || null;
  const effectiveBodyClass = original?.bodyClass || bodyClass;
  const pageStyle = original?.css ? `<style>${original.css}</style>` : '';
  const jsonLd = meta.jsonLd ? `<script type="application/ld+json">${JSON.stringify(meta.jsonLd)}</script>` : '';
  return `<!doctype html>
<html lang="en-US">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <meta name="robots" content="${esc(meta.robots)}">
  <link rel="canonical" href="${esc(meta.canonical)}">
  <meta property="og:locale" content="en_US">
  <meta property="og:type" content="${esc(meta.type || 'website')}">
  <meta property="og:site_name" content="${esc(site.name)}">
  <meta property="og:title" content="${esc(meta.title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${esc(meta.canonical)}">
  <meta property="og:image" content="${esc(meta.image)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(meta.title)}">
  <meta name="twitter:description" content="${esc(meta.description)}">
  <meta name="twitter:image" content="${esc(meta.image)}">
  <link rel="icon" href="/wp-content/uploads/2024/04/cropped-603c8d52-a44a-437a-ac8d-536a39ed2584-32x32.jpeg" sizes="32x32">
  <link rel="icon" href="/wp-content/uploads/2024/04/cropped-603c8d52-a44a-437a-ac8d-536a39ed2584-192x192.jpeg" sizes="192x192">
  <link rel="apple-touch-icon" href="/wp-content/uploads/2024/04/cropped-603c8d52-a44a-437a-ac8d-536a39ed2584-180x180.jpeg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/kadence-base.css">
  <link rel="stylesheet" href="/assets/site.css">
  <style>${extraCss}</style>
  ${pageStyle}
  ${jsonLd}
  ${extraHead}
</head>
<body class="${esc(effectiveBodyClass)}">
<div id="g_id_onload" data-callback="__onGoogleSignIn" data-auto_prompt="false"></div>
<div id="wrapper" class="site wp-site-blocks">
<a class="skip-link screen-reader-text scroll-ignore" href="#main">Skip to content</a>
${kadenceHeader(activeRoute)}
${body}
${kadenceFooter()}
</div>
${feedbackWidget()}
<script>${formsJs}</script>
<script>${authJs}</script>
${scripts}
</body>
</html>`;
}

function writeRoute(route, html) {
  const p = route === '/' ? path.join(dist, 'index.html') : path.join(dist, route.replace(/^\/+/, ''), 'index.html');
  ensureDir(path.dirname(p));
  fs.writeFileSync(p, html, 'utf8');
}

/* ------------------------------ Components ------------------------------ */

function archiveItem(post) {
  const cats = (post.categories || []).map(id => catById.get(id)).filter(Boolean);
  const author = userById.get(post.author);
  const route = routeOf(post.link);
  const title = post.title?.rendered || 'Untitled';
  const plainTitle = decodeEntities(stripHtml(title));
  const excerpt = excerptFor(post, 170);
  const img = postImage(post);
  const alt = esc(plainTitle);
  const authorUrl = author ? `/author/${encodeURIComponent(author.slug)}/` : '/about/';
  return `<li class="entry-list-item"><article class="entry content-bg loop-entry">
    <a aria-hidden="true" tabindex="-1" role="presentation" class="post-thumbnail kadence-thumbnail-ratio-2-3" aria-label="${alt}" href="${hrefOf(route)}"><div class="post-thumbnail-inner"><img src="${esc(img)}" width="768" height="512" class="attachment-medium_large size-medium_large wp-post-image" alt="${alt}" loading="lazy" decoding="async"></div></a>
    <div class="entry-content-wrap">
      <header class="entry-header">
        <div class="entry-taxonomies"><span class="category-links term-links category-style-normal">${cats.map(c => `<a href="${hrefOf(routeOf(c.link))}" rel="tag">${esc(c.name)}</a>`).join(' | ')}</span></div>
        <h2 class="entry-title"><a href="${hrefOf(route)}" rel="bookmark">${title}</a></h2>
        <div class="entry-meta entry-meta-divider-dot">
          ${author ? `<span class="posted-by"><span class="meta-label">By</span><span class="author vcard"><a class="url fn n" href="${authorUrl}">${esc(author.name)}</a></span></span>` : ''}
          <span class="posted-on"><time class="entry-date published" datetime="${esc(isoDate(post.date))}">${esc(fmtDate(post.date))}</time></span>
        </div>
      </header>
      <div class="entry-summary"><p>${esc(excerpt)}</p></div>
      <footer class="entry-footer"><div class="entry-actions"><p class="more-link-wrap"><a href="${hrefOf(route)}" class="post-more-link">Read More<span class="screen-reader-text"> ${esc(plainTitle)}</span></a></p></div></footer>
    </div>
  </article></li>`;
}

function archiveList(list) {
  return `<ul id="archive-container" class="content-wrap kadence-posts-list grid-cols post-archive grid-sm-col-2 grid-lg-col-3 item-image-style-above">${list.map(archiveItem).join('')}</ul>`;
}

function archiveHero(title, parent) {
  return `<section class="entry-hero post-archive-hero-section entry-hero-layout-standard"><div class="entry-hero-container-inner"><div class="hero-section-overlay"></div><div class="hero-container site-container"><header class="entry-header post-archive-title title-align-inherit"><h1 class="page-title archive-title">${esc(title)}</h1><nav id="kadence-breadcrumbs" aria-label="Breadcrumbs" class="kadence-breadcrumbs"><div class="kadence-breadcrumb-container"><span><a href="/" class="kadence-bc-home"><span>Home</span></a></span> <span class="bc-delimiter">/</span> ${parent ? `<span><a href="${hrefOf(parent.route)}"><span>${esc(parent.name)}</span></a></span> <span class="bc-delimiter">/</span> ` : ''}<span><span>${esc(title)}</span></span></div></nav></header></div></div></section>`;
}

function entryShell({ inner, boxed = true, narrow = false, extraClass = '' }) {
  return `<main id="inner-wrap" class="wrap kt-clear" role="main"><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main"><div class="content-wrap"><article class="entry content-bg single-entry ${extraClass}"><div class="entry-content-wrap"><div class="entry-content single-content">${inner}</div></div></article></div></div></div></div></main>`;
}

function commentForm(title) {
  return `<section class="comment-section" id="comments">
    <h2>Leave a comment</h2>
    <p class="notice" style="background:#eff4f9;padding:.75rem;border-radius:8px">No sign-up needed. Your comment goes straight to the site owner.</p>
    <form name="comment" method="POST" action="/api/comments" class="telegram-form">
      <input type="hidden" name="site_name" value="${esc(site.name)}">
      <input type="hidden" name="page" value="${esc(title)}">
      <input type="hidden" name="kind" value="comment">
      <div style="position:absolute;left:-9999px" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
      <label>Your comment<textarea name="message" rows="5" required></textarea></label>
      <label>Name <span style="font-weight:400;color:#496089">(optional)</span><input name="name" placeholder="Anonymous"></label>
      <label>Email <span style="font-weight:400;color:#496089">(optional)</span><input name="email" type="email" placeholder="you@example.com"></label>
      <button class="button" type="submit">Send comment</button>
      <p class="form-status" role="status" aria-live="polite"></p>
    </form>
  </section>`;
}

/* ------------------------------ Build ------------------------------ */

cleanDist();
copyPublic();

fs.writeFileSync(path.join(dist, '_headers'), `/wp-content/uploads/*
  Cache-Control: public, max-age=31536000, immutable

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/api/*
  Cache-Control: no-store

/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: geolocation=(), microphone=(), camera=()
`, 'utf8');

fs.writeFileSync(path.join(dist, '_redirects'), `/community/ /contact/ 301
/community/* /contact/ 301
/privacy-policy-for-deeper-mail/ /privacy-policy/ 301
/wp-login.php* /contact/ 301
/wp-admin/* / 301
/wp-signup.php* /contact/ 301
/feed/ /sitemap.xml 301
/comments/feed/ /sitemap.xml 301
`, 'utf8');

fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /api/
Disallow: /search/

Sitemap: ${site.url}/sitemap.xml
`, 'utf8');

/* Home */
const homePage = pages.find(p => p.slug === 'home');
const homeRaw = sanitizeToolContent(rewriteContent(homePage?.content?.rendered || ''));
const homeMeta = seoFor('/', 'Improve Your Email Marketing', site.description);
homeMeta.jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': site.url + '/#website', url: site.url + '/', name: site.name, description: site.description, potentialAction: { '@type': 'SearchAction', target: site.url + '/search/?q={search_term_string}', 'query-input': 'required name=search_term_string' } },
    { '@type': 'Organization', '@id': site.url + '/#organization', name: site.name, url: site.url + '/', logo: site.url + site.logo },
  ],
};
const homeBody = `<main id="inner-wrap" class="wrap kt-clear" role="main"><h1 class="screen-reader-text">Improve Your Email Marketing</h1><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main"><div class="content-wrap"><article class="entry content-bg single-entry"><div class="entry-content-wrap"><div class="entry-content single-content">${homeRaw}</div></div></article></div></div></div></div></main>`;
writeRoute('/', layout({
  meta: homeMeta,
  body: homeBody,
  bodyClass: 'home wp-singular page page-template-default footer-on-bottom link-style-standard content-title-style-hide content-width-fullwidth content-style-unboxed content-vertical-padding-hide',
  activeRoute: '/',
  route: '/',
}));

/* Posts */
for (const post of posts) {
  const route = routeOf(post.link);
  if (route === '/') continue;
  const cats = (post.categories || []).map(id => catById.get(id)).filter(Boolean);
  const author = userById.get(post.author);
  const title = post.title?.rendered || 'Post';
  const plainTitle = decodeEntities(stripHtml(title));
  const desc = excerptFor(post, 170);
  const avatar = author ? authorAvatar[author.id] : null;
  let contentHtml = sanitizeToolContent(rewriteContent(post.content?.rendered || ''));
  const contentHasImg = /<img[^>]+src=/.test(contentHtml);
  const img = postImage(post);
  const meta = seoFor(route, plainTitle, desc, { improved: improvedSlugs.has(post.slug), type: 'article' });
  meta.jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: plainTitle,
    description: meta.description,
    image: [meta.image],
    datePublished: meta.published || isoDate(post.date),
    dateModified: meta.modified || isoDate(post.date),
    author: author ? { '@type': 'Person', name: author.name, url: site.url + `/author/${author.slug}/` } : { '@type': 'Organization', name: site.name },
    publisher: { '@type': 'Organization', name: site.name, logo: { '@type': 'ImageObject', url: site.url + site.logo } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': meta.canonical },
  };
  const header = `<header class="entry-header post-title title-align-center">
    <div class="entry-taxonomies"><span class="category-links term-links category-style-normal">${cats.map(c => `<a href="${hrefOf(routeOf(c.link))}" rel="tag">${esc(c.name)}</a>`).join(' | ')}</span></div>
    <h1 class="entry-title">${title}</h1>
    <div class="entry-meta entry-meta-divider-dot">
      ${author ? `<span class="posted-by">${avatar ? `<img src="${avatar}" alt="${esc(author.name)}" width="28" height="28" style="width:28px;height:28px;border-radius:50%;object-fit:cover;display:inline-block;vertical-align:middle;margin-right:.35rem">` : ''}<span class="meta-label">By</span><span class="author vcard"><a class="url fn n" href="/author/${encodeURIComponent(author.slug)}/">${esc(author.name)}</a></span></span>` : ''}
      <span class="posted-on"><time class="entry-date published" datetime="${esc(isoDate(post.date))}">${esc(fmtDate(post.date))}</time></span>
    </div>
  </header>`;
  const featured = img && !contentHasImg ? `<figure class="wp-block-image size-large"><img src="${esc(img)}" alt="${esc(plainTitle)}" width="1024" height="683" style="width:100%;height:auto;border-radius:12px" fetchpriority="high" decoding="async"></figure>` : '';
  const bookmark = `<div class="bookmark-row"><button type="button" class="bookmark-btn" data-bookmark="${esc(post.slug)}" data-title="${esc(plainTitle)}" data-url="${esc(hrefOf(route))}"><span>🔖 Save article</span></button></div>`;
  const main = `<main id="inner-wrap" class="wrap kt-clear" role="main"><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main"><div class="content-wrap"><article class="entry content-bg single-entry"><div class="entry-content-wrap">${header}${bookmark}<div class="entry-content single-content">${featured}${contentHtml}</div>${commentForm(plainTitle)}</div></article></div></div></div></div></main>`;
  writeRoute(route, layout({
    meta,
    body: main,
    bodyClass: 'wp-singular single single-post post-template-default footer-on-bottom link-style-standard content-title-style-normal content-width-narrow content-style-boxed content-vertical-padding-hide',
    activeRoute: '/blog/',
    route,
  }));
}

/* Pages except home, blog, community, and the duplicate privacy page */
for (const page of pages) {
  if (['home', 'blog', 'community', 'privacy-policy-for-deeper-mail'].includes(page.slug)) continue;
  const route = routeOf(page.link);
  const title = page.title?.rendered || 'Page';
  const plainTitle = decodeEntities(stripHtml(title));
  let content = rewriteContent(page.content?.rendered || '');
  content = removeNoscriptFormMessages(content);
  if (page.slug === 'contact') content = transformKbForm(content, 'contact');
  if (page.slug === 'faq') content = transformKbForm(content, 'feedback');
  content = sanitizeToolContent(content);
  const desc = excerptFor(page, 170);
  const meta = seoFor(route, plainTitle, desc, { improved: improvedSlugs.has(page.slug) });
  const isKadence = /kb-row-layout-wrap|wp-block-kadence/.test(content);
  const h1Overrides = {
    'free-email-name-generator': 'Free Email Name Generator',
    'free-email-name-generator-tool': 'Business Email Address Generator',
    'email-name-generator': 'Email Name Generator',
    'instant-email-content-analyzer': 'Instant Email Content Analyzer',
    'catchy-email-subject-lines': 'Catchy Email Subject Line Generator',
    'free-online-email-signature-generator-create-professional-signatures-in-seconds': 'Free Email Signature Generator',
  };
  const pageH1 = h1Overrides[page.slug] || plainTitle;
  if (!/<h1[\s>]/i.test(content)) {
    content = isKadence
      ? `<h1 class="screen-reader-text">${esc(pageH1)}</h1>` + content
      : `<h1 class="entry-title" style="text-align:left">${esc(pageH1)}</h1>` + content;
  }
  const main = `<main id="inner-wrap" class="wrap kt-clear" role="main"><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main"><div class="content-wrap"><article class="entry content-bg single-entry"><div class="entry-content-wrap"><div class="entry-content single-content">${content}</div></div></article></div></div></div></div></main>`;
  writeRoute(route, layout({
    meta,
    body: main,
    bodyClass: `wp-singular page page-template-default footer-on-bottom link-style-standard content-title-style-hide ${isKadence ? 'content-width-fullwidth content-style-unboxed' : 'content-width-narrow content-style-boxed'} content-vertical-padding-hide`,
    activeRoute: route,
    route,
  }));
}

/* Blog index */
const postsSorted = [...posts].sort((a, b) => new Date(b.date) - new Date(a.date));
const blogMeta = seoFor('/blog', 'Blog', 'Explore expert articles on email marketing, strategies, and tools to grow your audience and improve campaigns.');
const blogBody = `<main id="inner-wrap" class="wrap kt-clear" role="main"><h1 class="screen-reader-text">Blog</h1><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main">${archiveList(postsSorted)}</div></div></div></main>`;
writeRoute('/blog', layout({
  meta: blogMeta,
  body: blogBody,
  bodyClass: 'blog hfeed footer-on-bottom link-style-standard content-title-style-hide content-width-normal content-style-boxed content-vertical-padding-show',
  activeRoute: '/blog/',
  route: '/blog',
}));

/* Tools hub */
const tools = [
  { tag: 'Generator', title: 'AI Email Name Generator', desc: 'Generate professional or creative email name ideas for brands, creators, and businesses.', href: '/email-name-generator/', cta: 'Open tool' },
  { tag: 'Generator', title: 'Free Email Name Generator', desc: 'Create clean, brand-ready email names in seconds with niche and style options.', href: '/free-email-name-generator/', cta: 'Open tool' },
  { tag: 'Generator', title: 'Business Email Address Ideas', desc: 'Generate business email address ideas you can use with your domain or provider.', href: '/free-email-name-generator-tool/', cta: 'Open tool' },
  { tag: 'Analyzer', title: 'Instant Email Content Analyzer', desc: 'Analyze subject lines and email copy for clarity, tone, and spam triggers.', href: '/instant-email-content-analyzer/', cta: 'Open tool' },
  { tag: 'Copy', title: 'Catchy Email Subject Lines', desc: 'Generate subject line ideas that improve opens while staying natural and relevant.', href: '/catchy-email-subject-lines/', cta: 'Open tool' },
  { tag: 'Branding', title: 'Email Signature Generator', desc: 'Create a professional email signature with clean layout and contact details.', href: '/free-online-email-signature-generator-create-professional-signatures-in-seconds/', cta: 'Open tool' },
  { tag: 'Library', title: 'Audio Library for Email Marketing', desc: 'Browse audio resources to enhance campaigns, learning, and content workflows.', href: '/audio-library-for-email-marketing/', cta: 'Browse library' },
  { tag: 'Deliverability', title: 'Email Spam Word Checker', desc: 'Scan your copy for risky words and improve inbox placement before sending.', href: '', cta: 'Coming soon' },
  { tag: 'Testing', title: 'Subject Line A/B Tester', desc: 'Compare two subject lines and predict which one is likely to perform better.', href: '', cta: 'Coming soon' },
  { tag: 'Planning', title: 'Email Campaign Calendar', desc: 'Plan newsletters, promotions, and follow-ups with a simple campaign timeline.', href: '', cta: 'Coming soon' },
  { tag: 'Templates', title: 'Cold Email Template Builder', desc: 'Build outreach emails with proven structures for B2B and partnership campaigns.', href: '', cta: 'Coming soon' },
  { tag: 'Optimization', title: 'Email CTA Generator', desc: 'Create clear calls-to-action for newsletters, sales emails, and onboarding flows.', href: '', cta: 'Coming soon' },
  { tag: 'Analytics', title: 'Email Open Rate Benchmark', desc: 'Compare your open and click rates against common email marketing benchmarks.', href: '', cta: 'Coming soon' },
  { tag: 'List', title: 'Email List Cleaning Checklist', desc: 'A practical checklist to reduce bounces, remove inactive contacts, and protect deliverability.', href: '', cta: 'Coming soon' },
  { tag: 'Compliance', title: 'GDPR Email Consent Checklist', desc: 'Review consent, unsubscribe, and data-handling basics for compliant email marketing.', href: '', cta: 'Coming soon' },
];
const toolsBody = `<main id="inner-wrap" class="wrap kt-clear" role="main"><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main"><div class="content-wrap"><article class="entry content-bg single-entry"><div class="entry-content-wrap"><div class="entry-content single-content">
  <p class="badge" style="display:inline-block;background:#dce8f4;color:#084779;padding:.2rem .6rem;border-radius:999px;font-size:.85rem;font-weight:600">Free Resources</p>
  <h1 class="entry-title" style="text-align:left">Email Marketing Tools</h1>
  <p>Use these free email marketing tools to write better emails, generate names, improve deliverability, and plan campaigns. We are actively expanding this toolbox with new utilities.</p>
  <section class="tools-grid">
    ${tools.map(t => `<article class="tool-card"><span class="tool-tag">${esc(t.tag)}</span><h3>${esc(t.title)}</h3><p>${esc(t.desc)}</p>${t.href ? `<a class="button" href="${esc(t.href)}">${esc(t.cta)}</a>` : `<span class="tool-soon">${esc(t.cta)}</span>`}</article>`).join('')}
  </section>
  <h2>Need a custom tool?</h2>
  <p>Tell us what email marketing tool would help your workflow. We prioritize tools based on user feedback.</p>
  <p><a class="button" href="/contact/" style="display:inline-block;background:#0b63a9;color:#fff;padding:.75rem 1.25rem;border-radius:6px;text-decoration:none;font-weight:600">Request a tool</a></p>
</div></div></article></div></div></div></div></main>`;
writeRoute('/tools', layout({
  meta: seoFor('/tools', 'Email Marketing Tools', 'Free email marketing tools: name generators, subject lines, analyzers, signature generator, and more.'),
  body: toolsBody,
  bodyClass: 'wp-singular page page-template-default footer-on-bottom link-style-standard content-title-style-hide content-width-fullwidth content-style-unboxed content-vertical-padding-hide',
  activeRoute: '/tools/',
  route: '/tools',
}));

/* Account page (Google sign-in) */
const accountBody = `<main id="inner-wrap" class="wrap kt-clear" role="main"><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main"><div class="content-wrap"><article class="entry content-bg single-entry"><div class="entry-content-wrap"><div class="entry-content single-content">
  <h1 class="entry-title" style="text-align:left">My Account</h1>
  <div id="account-box"></div>
</div></div></article></div></div></div></div></main>`;
writeRoute('/account', layout({
  meta: seoFor('/account', 'My Account', 'Sign in with Google to save your favorite articles and manage your account.'),
  body: accountBody,
  bodyClass: 'wp-singular page footer-on-bottom link-style-standard content-title-style-hide content-width-narrow content-style-boxed content-vertical-padding-show',
  activeRoute: '/account/',
  route: '/account',
}));

/* Categories */
for (const cat of categories) {
  const route = routeOf(cat.link);
  const catPosts = postsSorted.filter(post => (post.categories || []).includes(cat.id));
  const meta = seoFor(route, cat.name, `Browse ${cat.name} articles on Deeper Mail.`);
  const body = `<main id="inner-wrap" class="wrap kt-clear" role="main">${archiveHero(cat.name)}<div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main">${archiveList(catPosts) || '<p>No posts found.</p>'}</div></div></div></main>`;
  writeRoute(route, layout({
    meta,
    body,
    bodyClass: 'archive category hfeed footer-on-bottom link-style-standard content-title-style-above content-width-normal content-style-boxed content-vertical-padding-show',
    route,
  }));
}

/* Authors */
for (const u of users) {
  const route = routeOf(u.link);
  const uPosts = postsSorted.filter(post => post.author === u.id);
  const meta = seoFor(route, u.name, `Articles written by ${u.name} on Deeper Mail.`);
  const body = `<main id="inner-wrap" class="wrap kt-clear" role="main">${archiveHero(u.name)}<div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main">${archiveList(uPosts) || '<p>No posts found.</p>'}</div></div></div></main>`;
  writeRoute(route, layout({
    meta,
    body,
    bodyClass: 'archive author hfeed footer-on-bottom link-style-standard content-title-style-above content-width-normal content-style-boxed content-vertical-padding-show',
    route,
  }));
}

/* Search page + index */
const searchIndex = postsSorted.map(post => ({
  title: decodeEntities(stripHtml(post.title?.rendered || '')),
  url: hrefOf(routeOf(post.link)),
  excerpt: excerptFor(post, 160),
  image: postImage(post),
  date: fmtDate(post.date),
  categories: (post.categories || []).map(id => catById.get(id)?.name).filter(Boolean),
}));
fs.writeFileSync(path.join(dist, 'search-index.json'), JSON.stringify(searchIndex), 'utf8');

const searchBody = `<main id="inner-wrap" class="wrap kt-clear" role="main"><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main"><div class="content-wrap"><article class="entry content-bg single-entry"><div class="entry-content-wrap"><div class="entry-content single-content">
  <h1 class="entry-title" style="text-align:left">Search Deeper Mail</h1>
  <form class="search-form-wrap" role="search" action="/search/" method="get"><input type="search" name="q" id="search-q" placeholder="Search email marketing topics…" aria-label="Search"><button type="submit">Search</button></form>
  <p id="search-status" class="form-status" role="status" aria-live="polite"></p>
  <div id="search-results" class="search-results-grid"></div>
</div></div></article></div></div></div></div></main>
<script>
(function(){
  var params = new URLSearchParams(location.search);
  var q = (params.get('q') || params.get('s') || '').trim();
  var input = document.getElementById('search-q');
  var status = document.getElementById('search-status');
  var results = document.getElementById('search-results');
  if (input) input.value = q;
  if (!q) { if (status) status.textContent = 'Type a keyword to search articles.'; return; }
  fetch('/search-index.json').then(function(r){ return r.json(); }).then(function(items){
    var terms = q.toLowerCase().split(/\\s+/).filter(Boolean);
    var found = items.filter(function(it){
      var hay = (it.title + ' ' + it.excerpt + ' ' + (it.categories||[]).join(' ')).toLowerCase();
      return terms.every(function(t){ return hay.indexOf(t) > -1; });
    }).slice(0, 24);
    if (!found.length) { if (status) status.textContent = 'No results for “' + q + '”.'; return; }
    if (status) status.textContent = found.length + ' result' + (found.length === 1 ? '' : 's') + ' for “' + q + '”.';
    results.innerHTML = found.map(function(it){
      return '<article class="search-result">' + (it.image ? '<a href="' + it.url + '"><img src="' + it.image + '" alt="" loading="lazy"></a>' : '') + '<h2><a href="' + it.url + '">' + it.title.replace(/</g,'&lt;') + '</a></h2><p class="meta">' + it.date + (it.categories && it.categories.length ? ' · ' + it.categories.join(', ') : '') + '</p><p>' + it.excerpt.replace(/</g,'&lt;') + '</p></article>';
    }).join('');
  }).catch(function(){ if (status) status.textContent = 'Search is unavailable right now.'; });
})();
</script>`;
writeRoute('/search', layout({
  meta: seoFor('/search', 'Search', 'Search Deeper Mail articles and email marketing guides.'),
  body: searchBody,
  bodyClass: 'wp-singular page footer-on-bottom link-style-standard content-title-style-hide content-width-normal content-style-boxed content-vertical-padding-show',
  activeRoute: '/search/',
  route: '/search',
}));

/* Sitemap */
const smRoutes = ['/', '/tools/', '/blog/', ...pages.filter(p => !['home', 'blog', 'community', 'privacy-policy-for-deeper-mail'].includes(p.slug)).map(p => routeOf(p.link)), ...posts.map(p => routeOf(p.link)), ...categories.map(c => routeOf(c.link)), ...users.map(u => routeOf(u.link))];
const uniq = [...new Set(smRoutes)].map(r => r.replace(/\/+$/, '') || '/').filter(r => r && r !== '/search' && r !== '/account');
const lastmodFor = (route) => {
  const post = posts.find(p => routeOf(p.link) === route);
  if (post) return isoDate(post.date);
  const page = pages.find(p => routeOf(p.link) === route);
  if (page) return isoDate(page.date || page.modified || '');
  return '';
};
const sm = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniq.map(r => { const lm = lastmodFor(r); return `  <url><loc>${esc(canonicalFor(r))}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ''}</url>`; }).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sm, 'utf8');

/* 404 */
const notFound = `<main id="inner-wrap" class="wrap kt-clear" role="main"><div id="primary" class="content-area"><div class="content-container site-container"><div id="main" class="site-main"><div class="content-wrap"><article class="entry content-bg single-entry"><div class="entry-content-wrap"><div class="entry-content single-content"><h1 class="entry-title">Page not found</h1><p>The page you requested could not be found. Try the <a href="/blog/">blog</a> or <a href="/tools/">free tools</a>.</p><p><a class="button" href="/" style="display:inline-block;background:#0b63a9;color:#fff;padding:.75rem 1.25rem;border-radius:6px;text-decoration:none;font-weight:600">Go home</a></p></div></div></article></div></div></div></div></main>`;
fs.writeFileSync(path.join(dist, '404.html'), layout({
  meta: { ...seoFor('/404', 'Page not found', 'The page you requested could not be found.'), robots: 'noindex, follow' },
  body: notFound,
  bodyClass: 'error404 footer-on-bottom link-style-standard content-title-style-hide content-width-normal content-style-boxed content-vertical-padding-show',
  route: '/404',
}), 'utf8');

console.log(`Built ${uniq.length} routes to ${dist}`);
