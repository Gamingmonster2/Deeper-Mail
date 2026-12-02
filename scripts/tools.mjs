// Extra free email tools, generated as standalone pages.
// Each tool exposes: slug, tag, title (H1), seoTitle, description, body (HTML),
// and js (a self-contained function whose source is injected into the page).

/* ----------------------------- 1. Spam checker ----------------------------- */
function spamChecker() {
  var HIGH = ['act now', 'apply now', 'buy now', 'cash', 'cheap', 'click here', 'congratulations', 'credit card', 'dear friend', 'double your', 'earn money', 'extra income', 'free access', 'free money', 'get paid', 'guarantee', 'limited time', 'make money', 'no cost', 'no obligation', 'order now', 'prize', 'risk-free', 'satisfaction guaranteed', 'urgent', 'winner', 'you have been selected', '100% free', 'work from home', 'lowest price', 'best price', 'miracle', 'instant', 'exclusive deal'];
  var MED = ['free', 'sale', 'offer', 'deal', 'discount', 'save', 'subscribe', 'trial', 'special', 'sign up', 'opportunity', 'increase', 'profit', 'income', 'billion', 'million', 'bonus', 'cheapest', 'compare', 'incredible', 'amazing', 'act', 'now'];
  var ta = document.getElementById('spamInput');
  var btn = document.getElementById('spamBtn');
  var out = document.getElementById('spamOut');
  function count(hay, needle) { var i = 0, n = 0; while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; } return n; }
  function score(text) {
    var t = ' ' + text.toLowerCase().replace(/\s+/g, ' ') + ' ';
    var hits = [], hi = 0, me = 0;
    HIGH.forEach(function (w) { var c = count(t, ' ' + w + ' '); if (c) { hi += c; hits.push({ w: w, sev: 'bad', n: c }); } });
    MED.forEach(function (w) { var c = count(t, ' ' + w + ' '); if (c) { me += c; hits.push({ w: w, sev: 'warn', n: c }); } });
    var ex = (text.match(/!/g) || []).length;
    var letters = text.replace(/[^A-Za-z]/g, '');
    var caps = text.replace(/[^A-Z]/g, '').length;
    var capsPct = letters.length ? Math.round(caps / letters.length * 100) : 0;
    var links = (text.match(/https?:\/\//g) || []).length;
    var s = Math.min(100, hi * 14 + me * 5 + ex * 2 + (capsPct > 45 ? 10 : 0) + links * 4);
    return { s: s, hits: hits, ex: ex, capsPct: capsPct, links: links, words: text.trim() ? text.trim().split(/\s+/).length : 0 };
  }
  function esc(v) { return String(v).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function render() {
    var text = ta.value;
    if (!text.trim()) { out.innerHTML = '<p class="dm-warn">Paste your email copy first.</p>'; return; }
    var r = score(text);
    var verdict = r.s >= 60 ? 'Likely to trigger spam filters' : r.s >= 30 ? 'Some risky elements' : 'Looks clean';
    var cls = r.s >= 60 ? 'dm-bad' : r.s >= 30 ? 'dm-warn' : 'dm-good';
    var chips = r.hits.sort(function (a, b) { return (a.sev === 'bad' ? 0 : 1) - (b.sev === 'bad' ? 0 : 1); }).map(function (h) { return '<span class="dm-chip ' + h.sev + '">' + esc(h.w) + (h.n > 1 ? ' ×' + h.n : '') + '</span>'; }).join('');
    out.innerHTML = '<div class="dm-card"><div class="dm-score ' + cls + '">' + r.s + '<span style="font-size:1rem;font-weight:400">/100 spam risk</span></div>' +
      '<p class="' + cls + '"><strong>' + verdict + '</strong></p>' +
      '<p style="margin:.25rem 0"><strong>' + r.words + '</strong> words · <strong>' + r.ex + '</strong> exclamation marks · <strong>' + r.capsPct + '%</strong> capitals · <strong>' + r.links + '</strong> links</p>' +
      (chips ? '<p style="margin:.5rem 0 .2rem"><strong>Flagged words:</strong></p>' + chips : '<p class="dm-good">No common spam trigger words found. Nice.</p>') +
      '<p style="font-size:.85rem;color:#496089;margin-top:.75rem">Tip: write like a human, avoid ALL CAPS, keep one clear link, and test before sending.</p></div>';
  }
  btn.addEventListener('click', render);
  ta.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') render(); });
}

/* --------------------------- 2. Subject A/B tester -------------------------- */
function subjectTester() {
  var POWER = ['free', 'new', 'now', 'save', 'win', 'secret', 'proven', 'easy', 'fast', 'boost', 'grow', 'exclusive', 'limited', 'today', 'last chance', 'insider', 'best', 'top', 'ultimate', 'instant'];
  var SPAM = ['act now', 'buy now', 'click here', 'guarantee', 'risk-free', 'winner', 'prize', 'urgent', '100% free', 'cash', 'cheap', 'free money'];
  function analyze(s) {
    var text = s.trim();
    var score = 50, reasons = [];
    var len = text.length;
    if (len === 0) return { score: 0, reasons: ['Empty subject line'] };
    if (len >= 30 && len <= 60) { score += 16; reasons.push('Good length (' + len + ' chars)'); }
    else if (len < 30) { score -= 8; reasons.push('Short (' + len + ' chars) — add a bit more detail'); }
    else { score -= 12; reasons.push('Long (' + len + ' chars) — may truncate on mobile'); }
    if (/\d/.test(text)) { score += 8; reasons.push('Includes a number'); }
    if (/\b(you|your|you're)\b/i.test(text)) { score += 6; reasons.push('Speaks directly to the reader'); }
    if (/[?]/.test(text)) { score += 4; reasons.push('Question invites curiosity'); }
    var low = ' ' + text.toLowerCase() + ' ';
    var pw = POWER.filter(function (w) { return low.indexOf(' ' + w + ' ') !== -1; });
    if (pw.length) { score += Math.min(10, pw.length * 3); reasons.push('Power words: ' + pw.slice(0, 3).join(', ')); }
    var sp = SPAM.filter(function (w) { return low.indexOf(w) !== -1; });
    if (sp.length) { score -= sp.length * 8; reasons.push('Spam trigger: ' + sp.join(', ')); }
    if (/[!]{2,}/.test(text)) { score -= 8; reasons.push('Multiple exclamation marks'); }
    if (text.length > 3 && text === text.toUpperCase()) { score -= 10; reasons.push('ALL CAPS looks shouty'); }
    if (text.indexOf('{') !== -1) { score += 3; reasons.push('Uses personalization tokens'); }
    score = Math.max(0, Math.min(100, score));
    return { score: score, reasons: reasons };
  }
  function esc(v) { return String(v).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function run() {
    var a = document.getElementById('subjA').value, b = document.getElementById('subjB').value;
    var out = document.getElementById('subjOut');
    if (!a.trim() && !b.trim()) { out.innerHTML = '<p class="dm-warn">Enter at least one subject line.</p>'; return; }
    var ra = analyze(a), rb = analyze(b);
    function card(label, text, r) {
      var cls = r.score >= 70 ? 'dm-good' : r.score >= 45 ? 'dm-warn' : 'dm-bad';
      return '<div class="dm-card"><h3 style="margin:.1rem 0">' + label + ': <span class="' + cls + '">' + r.score + '/100</span></h3>' +
        (text.trim() ? '<p style="margin:.2rem 0;font-style:italic">“' + esc(text) + '”</p>' : '<p class="dm-warn">Empty</p>') +
        '<ul class="dm-list">' + r.reasons.map(function (x) { return '<li>• ' + x + '</li>'; }).join('') + '</ul></div>';
    }
    var verdict = '';
    if (a.trim() && b.trim()) {
      if (ra.score === rb.score) verdict = '<p class="dm-warn"><strong>It is a tie</strong> (' + ra.score + ' vs ' + rb.score + '). Test both in a small segment.</p>';
      else { var win = ra.score > rb.score ? 'A' : 'B'; verdict = '<p class="dm-good"><strong>Subject ' + win + ' looks stronger</strong> (' + Math.max(ra.score, rb.score) + ' vs ' + Math.min(ra.score, rb.score) + ').</p>'; }
    }
    out.innerHTML = verdict + '<div class="dm-row">' + (a.trim() ? card('A', a, ra) : '') + (b.trim() ? card('B', b, rb) : '') + '</div>';
  }
  document.getElementById('subjBtn').addEventListener('click', run);
}

/* -------------------------- 3. Campaign calendar --------------------------- */
function campaignCalendar() {
  var KEY = 'dm_campaigns_v1';
  var name = document.getElementById('calName'), date = document.getElementById('calDate'), type = document.getElementById('calType');
  var add = document.getElementById('calAdd'), out = document.getElementById('calOut'), clear = document.getElementById('calClear');
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage disabled */ } }
  function fmt(d) { try { return new Date(d + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return d; } }
  function esc(v) { return String(v).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function render() {
    var list = load().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var today = new Date().toISOString().slice(0, 10);
    var upcoming = list.filter(function (x) { return x.date >= today; }).length;
    if (!list.length) { out.innerHTML = '<p class="dm-warn">No campaigns yet. Add your first one above.</p>'; return; }
    out.innerHTML = '<p><strong>' + list.length + '</strong> campaigns · <strong>' + upcoming + '</strong> upcoming</p><ul class="dm-list">' +
      list.map(function (x) {
        var past = x.date < today;
        var days = Math.round((new Date(x.date + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000);
        var when = past ? 'Past' : 'in ' + days + ' day' + (days === 1 ? '' : 's');
        return '<li style="' + (past ? 'opacity:.55' : '') + '"><span style="flex:1"><strong>' + esc(x.name) + '</strong><br><span style="font-size:.85rem;color:#496089">' + fmt(x.date) + ' · ' + esc(x.type) + ' · ' + when + '</span></span><button class="dm-copy" data-del="' + x.id + '">Delete</button></li>';
      }).join('') + '</ul>';
    out.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () { var id = b.getAttribute('data-del'); save(load().filter(function (x) { return String(x.id) !== id; })); render(); });
    });
  }
  add.addEventListener('click', function () {
    if (!name.value.trim() || !date.value) { alert('Add a campaign name and date.'); return; }
    var list = load(); list.push({ id: Date.now(), name: name.value.trim(), date: date.value, type: type.value }); save(list);
    name.value = ''; render();
  });
  if (clear) clear.addEventListener('click', function () { if (confirm('Remove all campaigns?')) { save([]); render(); } });
  render();
}

/* -------------------------- 4. Cold email builder -------------------------- */
function coldEmailBuilder() {
  var to = document.getElementById('ceTo'), company = document.getElementById('ceCompany'), from = document.getElementById('ceFrom'), value = document.getElementById('ceValue'), cta = document.getElementById('ceCta');
  var btn = document.getElementById('ceBuild'), out = document.getElementById('ceOut');
  function esc(v) { return String(v).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escAttr(v) { return String(v).replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function build() {
    var name = to.value.trim() || 'there';
    var org = company.value.trim() || 'your team';
    var me = from.value.trim() || '[Your name]';
    var val = value.value.trim() || 'cut time on repetitive work';
    var action = cta.value.trim() || 'Would you be open to a quick 15-minute call next week?';
    var subject = 'Quick idea for ' + org;
    var body = 'Hi ' + name + ',\n\nI will keep this short. I help teams like ' + org + ' ' + val + '.\n\nIf that is on your radar, ' + action.charAt(0).toLowerCase() + action.slice(1) + '\n\nBest,\n' + me;
    out.innerHTML = '<div class="dm-card"><p style="font-size:.8rem;color:#496089;margin:.1rem 0">Subject</p><p style="margin:.1rem 0 .7rem"><strong>' + esc(subject) + '</strong><button class="dm-copy" data-copy="' + escAttr(subject) + '">Copy</button></p>' +
      '<p style="font-size:.8rem;color:#496089;margin:.1rem 0">Body</p><pre style="white-space:pre-wrap;font:inherit;margin:.1rem 0;background:#f7fafd;border:1px solid #e2eaf2;border-radius:8px;padding:.8rem">' + esc(body) + '</pre>' +
      '<button class="dm-copy" data-copy="' + escAttr(body) + '">Copy body</button></div>';
    out.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-copy');
        if (navigator.clipboard) navigator.clipboard.writeText(t).catch(function () {});
        var old = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = old; }, 1000);
      });
    });
  }
  btn.addEventListener('click', build);
}

/* ----------------------------- 5. CTA generator ---------------------------- */
function ctaGenerator() {
  var goal = document.getElementById('ctaGoal'), tone = document.getElementById('ctaTone'), btn = document.getElementById('ctaBtn'), out = document.getElementById('ctaOut');
  function esc(v) { return String(v).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escAttr(v) { return String(v).replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function generate() {
    var g = goal.value.trim() || 'your offer';
    var t = tone.value;
    var ideas;
    if (t === 'urgent') ideas = ['Claim your spot now', 'Last chance to join', 'Start before it ends', 'Get in today', 'Do not miss this', 'Secure your place', 'Act now', 'Join today', 'Ends soon', 'Grab it now'];
    else if (t === 'friendly') ideas = ['Let us get started', 'Count me in', 'Yes, I am in', 'Show me how', 'I want in', 'Take me there', 'Give it a try', 'Sounds good, start', 'I am ready', 'Let us do this'];
    else if (t === 'professional') ideas = ['Request a demo', 'Schedule a call', 'Download the guide', 'Speak with our team', 'Get started', 'Learn more', 'View pricing', 'Request access', 'See the details', 'Contact sales'];
    else ideas = ['Get started', 'Start free', 'Try it today', 'Learn more', 'See how it works', 'Get your copy', 'Join free', 'Start saving', 'Book a demo', 'Claim your spot'];
    out.innerHTML = '<div class="dm-card"><p style="font-size:.85rem;color:#496089">Button text ideas for “' + esc(g) + '”:</p><ul class="dm-list">' +
      ideas.map(function (x) { return '<li><span style="flex:1">' + esc(x) + '</span><button class="dm-copy" data-copy="' + escAttr(x) + '">Copy</button></li>'; }).join('') + '</ul>' +
      '<p style="font-size:.85rem;color:#496089;margin-top:.5rem">Keep CTAs short (2–5 words), action-first, and matched to the email goal.</p></div>';
    out.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(b.getAttribute('data-copy')).catch(function () {}); b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1000); });
    });
  }
  btn.addEventListener('click', generate);
}

/* --------------------------- 6. Open rate benchmark ------------------------ */
function openRateBenchmark() {
  var DATA = {
    'E-commerce': { open: 40, click: 2.5 }, 'SaaS / Software': { open: 38, click: 2.7 }, 'Agency / Consulting': { open: 36, click: 2.4 },
    'Education': { open: 35, click: 2.9 }, 'Financial services': { open: 34, click: 2.2 }, 'Healthcare': { open: 33, click: 2.6 },
    'Nonprofit': { open: 32, click: 2.8 }, 'Media / Publishing': { open: 31, click: 3.1 }, 'Travel': { open: 30, click: 2.1 }, 'Retail': { open: 29, click: 2.3 }
  };
  var ind = document.getElementById('orbIndustry'), open = document.getElementById('orbOpen'), click = document.getElementById('orbClick'), btn = document.getElementById('orbBtn'), out = document.getElementById('orbOut');
  function rate(v, b) { if (v >= b * 1.25) return ['Well above average', 'dm-good']; if (v >= b * 0.85) return ['Around average', 'dm-warn']; return ['Below average', 'dm-bad']; }
  function run() {
    var d = DATA[ind.value]; var o = parseFloat(open.value), c = parseFloat(click.value);
    if (isNaN(o)) { out.innerHTML = '<p class="dm-warn">Enter your open rate.</p>'; return; }
    var ro = rate(o, d.open), rc = isNaN(c) ? null : rate(c, d.click);
    out.innerHTML = '<div class="dm-card"><h3 style="margin:.1rem 0">' + ind.value + '</h3>' +
      '<p>Open rate: <strong class="' + ro[1] + '">' + o + '%</strong> — ' + ro[0] + ' (typical ~' + d.open + '%)</p>' +
      (rc ? '<p>Click rate: <strong class="' + rc[1] + '">' + c + '%</strong> — ' + rc[0] + ' (typical ~' + d.click + '%)</p>' : '') +
      '<ul class="dm-list"><li>• Clean your list regularly to protect open rates.</li><li>• Authenticate with SPF, DKIM, and DMARC.</li><li>• Segment engaged subscribers and re-engage the rest.</li><li>• Test subject lines and send times.</li></ul>' +
      '<p style="font-size:.8rem;color:#496089">Benchmarks are rough industry ranges for context, not guarantees. Apple Mail Privacy Protection can inflate opens.</p></div>';
  }
  btn.addEventListener('click', run);
}

/* ------------------------- 7. List cleaning checklist ---------------------- */
function listCleaningChecklist() {
  var ITEMS = ['Remove hard-bounced addresses', 'Remove contacts with repeated soft bounces', 'Remove subscribers inactive for 6–12 months', 'Remove duplicates and invalid syntax', 'Suppress unsubscribes and complaints', 'Run a re-engagement campaign before removing', 'Use double opt-in for new subscribers', 'Verify SPF, DKIM, and DMARC', 'Monitor blocklists and sender reputation', 'Segment by engagement level', 'Send consistently to stay recognized', 'Review signup forms for typos'];
  checklist(ITEMS, 'dm_list_clean_v1', 'lcList', 'lcBar', 'lcPct', 'lcReset');
}

/* ------------------------- 8. GDPR consent checklist ----------------------- */
function gdprConsentChecklist() {
  var ITEMS = ['Collect explicit opt-in before sending marketing email', 'Never use pre-checked consent boxes', 'Explain clearly what people are signing up for', 'Use double opt-in where required', 'Include an easy unsubscribe link in every email', 'Honor unsubscribe requests promptly', 'Link to a clear privacy policy', 'Keep a record of when and how consent was given', 'Support access, correction, and deletion requests', 'Set and document a data retention policy', 'Have agreements with third-party processors', 'Use cookie consent for tracking where required', 'Re-confirm consent for old or imported lists'];
  checklist(ITEMS, 'dm_gdpr_v1', 'gdprList', 'gdprBar', 'gdprPct', 'gdprReset');
}

// Shared implementation for checkbox checklists (kept global; referenced above).
function checklist(ITEMS, KEY, listId, barId, pctId, resetId) {
  var list = document.getElementById(listId), bar = document.getElementById(barId), pct = document.getElementById(pctId), reset = document.getElementById(resetId);
  if (!list) return;
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { state = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }
  function esc(v) { return String(v).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function updateProgress() {
    var done = ITEMS.filter(function (_, i) { return state[i]; }).length; var p = Math.round(done / ITEMS.length * 100);
    bar.style.width = p + '%'; pct.textContent = done + ' / ' + ITEMS.length + ' done (' + p + '%)';
  }
  function build() {
    list.innerHTML = ITEMS.map(function (t, i) { var on = !!state[i]; return '<li><input type="checkbox" data-i="' + i + '" ' + (on ? 'checked' : '') + ' aria-label="' + esc(t) + '"><span style="flex:1">' + esc(t) + '</span></li>'; }).join('');
    list.querySelectorAll('input[data-i]').forEach(function (cb) {
      cb.addEventListener('change', function () { state[cb.getAttribute('data-i')] = cb.checked; save(); updateProgress(); });
    });
  }
  if (reset) reset.addEventListener('click', function () { Object.keys(state).forEach(function (k) { delete state[k]; }); save(); build(); updateProgress(); });
  build(); updateProgress();
}

// The checklist tools must expose the shared helper in the page bundle.
listCleaningChecklist.toString = function () {
  return 'function listCleaningChecklist(){' + checklist.toString() + ';' + 'checklist(' + JSON.stringify(['Remove hard-bounced addresses', 'Remove contacts with repeated soft bounces', 'Remove subscribers inactive for 6–12 months', 'Remove duplicates and invalid syntax', 'Suppress unsubscribes and complaints', 'Run a re-engagement campaign before removing', 'Use double opt-in for new subscribers', 'Verify SPF, DKIM, and DMARC', 'Monitor blocklists and sender reputation', 'Segment by engagement level', 'Send consistently to stay recognized', 'Review signup forms for typos']) + ',"dm_list_clean_v1","lcList","lcBar","lcPct","lcReset");}';
};
gdprConsentChecklist.toString = function () {
  return 'function gdprConsentChecklist(){' + checklist.toString() + ';' + 'checklist(' + JSON.stringify(['Collect explicit opt-in before sending marketing email', 'Never use pre-checked consent boxes', 'Explain clearly what people are signing up for', 'Use double opt-in where required', 'Include an easy unsubscribe link in every email', 'Honor unsubscribe requests promptly', 'Link to a clear privacy policy', 'Keep a record of when and how consent was given', 'Support access, correction, and deletion requests', 'Set and document a data retention policy', 'Have agreements with third-party processors', 'Use cookie consent for tracking where required', 'Re-confirm consent for old or imported lists']) + ',"dm_gdpr_v1","gdprList","gdprBar","gdprPct","gdprReset");}';
};

function toolPage(heading, intro, controls, howTo) {
  return '<p class="badge" style="display:inline-block;background:#dce8f4;color:#084779;padding:.2rem .6rem;border-radius:999px;font-size:.85rem;font-weight:600">Free tool</p>' +
    '<h1 class="entry-title" style="text-align:left">' + heading + '</h1>' +
    '<p>' + intro + '</p>' +
    '<div class="dm-tool">' + controls + '</div>' +
    '<h2>How to use it</h2><ol>' + howTo.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
    '<p><a href="/tools/">← All free email tools</a></p>';
}

export const newTools = [
  {
    slug: 'email-spam-word-checker',
    tag: 'Deliverability',
    title: 'Email Spam Word Checker',
    seoTitle: 'Email Spam Word Checker: Free Spam Trigger Scanner',
    description: 'Scan your email copy for common spam trigger words, excessive capitals, links, and exclamation marks. Free real-time spam risk score before you send.',
    js: spamChecker,
    body: toolPage('Email Spam Word Checker',
      'Paste your email copy below to spot words and formatting that can hurt deliverability. You get an instant spam risk score with the exact triggers highlighted.',
      '<label for="spamInput">Email copy</label><textarea id="spamInput" placeholder="Paste your subject line and email body here…"></textarea>' +
      '<button id="spamBtn" type="button">Check for spam words</button><div class="dm-out" id="spamOut"></div>',
      ['Paste the subject line and body of your email.', 'Click “Check for spam words”.', 'Review the risk score and flagged words, then rewrite the riskiest parts.', 'Test again until the score is low, and always send a real test email.']),
  },
  {
    slug: 'subject-line-ab-tester',
    tag: 'Testing',
    title: 'Subject Line A/B Tester',
    seoTitle: 'Subject Line A/B Tester: Compare Two Email Subjects',
    description: 'Compare two email subject lines side by side. Get a practical score based on length, power words, personalization, spam triggers, and clarity.',
    js: subjectTester,
    body: toolPage('Subject Line A/B Tester',
      'Paste two subject lines and see which one is likely to perform better. The score looks at length, numbers, personalization, power words, and spam triggers.',
      '<div class="dm-row"><div><label for="subjA">Subject line A</label><input type="text" id="subjA" placeholder="e.g. Your 20% welcome discount ends tonight"></div>' +
      '<div><label for="subjB">Subject line B</label><input type="text" id="subjB" placeholder="e.g. Last chance: save 20% before midnight"></div></div>' +
      '<button id="subjBtn" type="button">Compare subject lines</button><div class="dm-out" id="subjOut"></div>',
      ['Enter two subject line ideas.', 'Click “Compare subject lines”.', 'Read the scores and reasons, then refine the weaker one.', 'Run a real A/B test on a small segment before a full send.']),
  },
  {
    slug: 'email-campaign-calendar',
    tag: 'Planning',
    title: 'Email Campaign Calendar',
    seoTitle: 'Email Campaign Calendar: Free Campaign Planner',
    description: 'Plan newsletters, promotions, and follow-ups with a simple campaign calendar. Add campaigns, track upcoming sends, and keep your email schedule organized.',
    js: campaignCalendar,
    body: toolPage('Email Campaign Calendar',
      'Plan your email schedule in one place. Add campaigns with a date and type, see what is coming up, and keep your sends consistent. Saved in your browser.',
      '<div class="dm-row"><div><label for="calName">Campaign name</label><input type="text" id="calName" placeholder="e.g. December newsletter"></div>' +
      '<div><label for="calDate">Send date</label><input type="date" id="calDate"></div></div>' +
      '<label for="calType">Campaign type</label><select id="calType"><option>Newsletter</option><option>Promotion</option><option>Follow-up</option><option>Announcement</option><option>Re-engagement</option></select>' +
      '<div><button id="calAdd" type="button">Add campaign</button> <button id="calClear" type="button" class="secondary">Clear all</button></div>' +
      '<div class="dm-out" id="calOut"></div>',
      ['Add a campaign name, date, and type.', 'Click “Add campaign”.', 'Review the sorted list and upcoming count.', 'Use it to space sends and avoid email fatigue.']),
  },
  {
    slug: 'cold-email-template-builder',
    tag: 'Templates',
    title: 'Cold Email Template Builder',
    seoTitle: 'Cold Email Template Builder: Free Outreach Generator',
    description: 'Build a short, human cold email in seconds. Enter the recipient, your offer, and a call to action to generate a ready-to-copy outreach template.',
    js: coldEmailBuilder,
    body: toolPage('Cold Email Template Builder',
      'Create a concise cold email that respects the reader’s time. Fill in a few details and copy a proven short structure you can personalize.',
      '<div class="dm-row"><div><label for="ceTo">Recipient first name</label><input type="text" id="ceTo" placeholder="e.g. Sara"></div>' +
      '<div><label for="ceCompany">Company or team</label><input type="text" id="ceCompany" placeholder="e.g. Acme Inc"></div></div>' +
      '<div class="dm-row"><div><label for="ceValue">What you help them do</label><input type="text" id="ceValue" placeholder="e.g. cut reporting time in half"></div>' +
      '<div><label for="ceFrom">Your name</label><input type="text" id="ceFrom" placeholder="e.g. Alex"></div></div>' +
      '<label for="ceCta">Call to action</label><input type="text" id="ceCta" placeholder="e.g. Would you be open to a 15-minute call?">' +
      '<button id="ceBuild" type="button">Build my email</button><div class="dm-out" id="ceOut"></div>',
      ['Fill in the recipient and company details.', 'Describe your offer and the action you want.', 'Click “Build my email”.', 'Personalize the opening line before sending — never send it unchanged.']),
  },
  {
    slug: 'email-cta-generator',
    tag: 'Optimization',
    title: 'Email CTA Generator',
    seoTitle: 'Email CTA Generator: Free Call-to-Action Ideas',
    description: 'Generate clear, action-first call-to-action button text for newsletters, sales emails, and onboarding. Choose a tone and copy your favorites.',
    js: ctaGenerator,
    body: toolPage('Email CTA Generator',
      'Strong emails end with one clear action. Pick a goal and tone to get button text ideas that are short, action-first, and easy to copy.',
      '<label for="ctaGoal">What is the goal?</label><input type="text" id="ctaGoal" placeholder="e.g. sign up for a webinar">' +
      '<label for="ctaTone">Tone</label><select id="ctaTone"><option value="professional">Professional</option><option value="friendly">Friendly</option><option value="urgent">Urgent</option><option value="neutral">Neutral</option></select>' +
      '<button id="ctaBtn" type="button">Generate CTAs</button><div class="dm-out" id="ctaOut"></div>',
      ['Describe the action you want readers to take.', 'Choose a tone that matches your brand.', 'Click “Generate CTAs”.', 'Use one primary CTA per email and keep it above the fold when possible.']),
  },
  {
    slug: 'email-open-rate-benchmark',
    tag: 'Analytics',
    title: 'Email Open Rate Benchmark',
    seoTitle: 'Email Open Rate Benchmark: Compare Your Results',
    description: 'Compare your open and click rates against rough industry benchmarks. Get a quick read on performance and practical tips to improve.',
    js: openRateBenchmark,
    body: toolPage('Email Open Rate Benchmark',
      'See how your open and click rates compare with typical industry ranges, then use the tips to improve the weakest metric.',
      '<div class="dm-row"><div><label for="orbIndustry">Industry</label><select id="orbIndustry"><option>E-commerce</option><option>SaaS / Software</option><option>Agency / Consulting</option><option>Education</option><option>Financial services</option><option>Healthcare</option><option>Nonprofit</option><option>Media / Publishing</option><option>Travel</option><option>Retail</option></select></div>' +
      '<div><label for="orbOpen">Your open rate (%)</label><input type="number" id="orbOpen" min="0" max="100" step="0.1" placeholder="e.g. 32"></div></div>' +
      '<label for="orbClick">Your click rate (%) — optional</label><input type="number" id="orbClick" min="0" max="100" step="0.1" placeholder="e.g. 2.1">' +
      '<button id="orbBtn" type="button">Compare my rates</button><div class="dm-out" id="orbOut"></div>',
      ['Choose your industry.', 'Enter your open rate (and click rate if you have it).', 'Click “Compare my rates”.', 'Focus on the metric that is furthest below the typical range.']),
  },
  {
    slug: 'email-list-cleaning-checklist',
    tag: 'List',
    title: 'Email List Cleaning Checklist',
    seoTitle: 'Email List Cleaning Checklist: Protect Deliverability',
    description: 'A practical checklist to clean your email list, reduce bounces, remove inactive contacts, and protect sender reputation. Track progress in your browser.',
    js: listCleaningChecklist,
    body: toolPage('Email List Cleaning Checklist',
      'A clean list is the fastest way to protect deliverability. Work through this checklist and track your progress — it is saved in your browser.',
      '<div class="dm-progress"><span id="lcBar" style="width:0%"></span></div><p id="lcPct" style="font-weight:600;margin:.2rem 0">0 / 12 done (0%)</p>' +
      '<ul class="dm-list" id="lcList"></ul><button id="lcReset" type="button" class="secondary">Reset checklist</button>',
      ['Tick each item once it is done.', 'Start with hard bounces and unsubscribes.', 'Run a re-engagement campaign before removing inactive contacts.', 'Repeat the cleanup on a regular schedule.']),
  },
  {
    slug: 'gdpr-email-consent-checklist',
    tag: 'Compliance',
    title: 'GDPR Email Consent Checklist',
    seoTitle: 'GDPR Email Consent Checklist: Email Marketing Basics',
    description: 'Review consent, unsubscribe, and data-handling basics for GDPR-friendly email marketing. A practical checklist with saved progress.',
    js: gdprConsentChecklist,
    body: toolPage('GDPR Email Consent Checklist',
      'Consent and data handling matter for every email list. Use this checklist to review the basics. It is general guidance, not legal advice.',
      '<div class="dm-progress"><span id="gdprBar" style="width:0%"></span></div><p id="gdprPct" style="font-weight:600;margin:.2rem 0">0 / 13 done (0%)</p>' +
      '<ul class="dm-list" id="gdprList"></ul><button id="gdprReset" type="button" class="secondary">Reset checklist</button>',
      ['Tick each item that already applies to your list.', 'Fix the gaps, starting with opt-in and unsubscribe.', 'Keep proof of consent for every subscriber.', 'Consult a qualified professional for your specific situation.']),
  },
];

export const newToolRoutes = newTools.map(t => '/' + t.slug + '/');
