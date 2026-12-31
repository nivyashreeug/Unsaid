const $ = (s, e = document) => e.querySelector(s);
const app = $('#app');
const sample = "We need a simple restaurant website ASAP. Show ‘Sold out’ on the menu when a dish runs out. I’ll send the photos.";
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const icons = {
  logo: '<path d="M4 5h7v8H7v5H4zm12 0h7v13h-7z"/><circle cx="19.5" cy="22" r="2"/>',
  file: '<path d="M6 3h9l5 5v13H6z"/><path d="M14 3v6h6M9 13h8M9 17h6"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  chat: '<path d="M4 4h16v12H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/>',
  edit: '<path d="m15 5 4 4M4 20l4-1 12-12-4-4L4 15z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  shield: '<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z"/><path d="m8 12 3 3 5-5"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  warning: '<path d="M12 3 2 21h20zM12 9v5M12 18v.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  refresh: '<path d="M20 7a9 9 0 1 0 1 10M20 3v5h-5"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
};
const ic = (n, sz = 18) => '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (icons[n] || '') + '</svg>';

const st = {
  brief: null, request: '', view: 'brief', filter: 'All',
  project: 'Restaurant website', share: null, config: { gemini_enabled: false },
  preview: 'desktop', scenario: 'availability', sold: false,
  modal: null, client: null, loading: false, history: false
};

try {
  const local = JSON.parse(localStorage.getItem('unsaid-workspace-v1') || 'null');
  if (local) {
    st.brief = local.brief;
    st.request = local.request || '';
    st.project = local.project || 'Website project';
    st.share = local.share || null;
  }
} catch {}

function save() {
  try {
    localStorage.setItem('unsaid-workspace-v1', JSON.stringify({
      brief: st.brief, request: st.request, project: st.project, share: st.share
    }));
  } catch {}
}

function toast(msg, type = 'success') {
  const el = $('#toast');
  el.innerHTML = '<span class="toast-icon">' + ic(type === 'error' ? 'warning' : 'check') + '</span><span>' + e(msg) + '</span>';
  el.className = 'visible ' + type;
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.className = '', 4300);
}

async function api(path, body, token, method) {
  const r = await fetch(path, {
    method: method || (body ? 'POST' : 'GET'),
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { 'X-Brief-Token': token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  let j;
  try { j = await r.json(); } catch { j = { detail: 'Server unavailable.' }; }
  if (!r.ok) throw new Error(typeof j.detail === 'string' ? j.detail : 'Please check the input and try again.');
  return j;
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const a = document.createElement('textarea');
    a.value = text;
    document.body.append(a);
    a.select();
    document.execCommand('copy');
    a.remove();
  }
  toast('Copied to clipboard');
}

function badge(s) {
  return '<span class="status ' + s.toLowerCase() + '"><span></span>' + e(s) + '</span>';
}

function brand() {
  return '<div class="brand"><span class="brand-mark">' + ic('logo', 25) + '</span><span>unsaid<span class="brand-dot">.</span><small>CLARITY BEFORE COMMITMENT</small></span></div>';
}

function header(client = false) {
  const navLinks = (!client && !st.brief)
    ? '<nav class="top-links" aria-label="Page sections"><a href="#workbench">Start brief</a><a href="#scenarios">Honest preview</a></nav>'
    : '';
  return '<header class="topbar">' + brand() + navLinks + '<div class="topright">' +
    (client
      ? '<span class="secure">' + ic('lock', 15) + ' Private review</span>'
      : '<span class="secure">' + ic('shield', 15) + ' Evidence-first workspace</span><button class="btn subtle" data-action="help">' + ic('help', 17) + ' How it works</button><span class="avatar" title="Tech Four">TF</span>') +
    '</div></header>';
}

function summary(b) {
  const c = { Confirmed: 0, Unclear: 0, Missing: 0, Excluded: 0 };
  (b?.fields || []).forEach(f => c[f.status]++);
  return {
    ...c,
    score: Math.round(100 * c.Confirmed / Math.max(1, b.fields.length - c.Excluded)),
    open: c.Unclear + c.Missing,
    approved: b.fields.filter(f => f.approved).length,
    conflicts: b.fields.filter(f => f.conflict).length
  };
}

function priority(f) {
  return '<span class="priority ' + e(f.priority.toLowerCase()) + '">' + e(f.priority) + '</span>';
}

function markedRequest() {
  let txt = st.brief?.request || st.request;
  let pos = 0, out = '';
  for (const v of st.brief?.vague || []) {
    if (v.index < pos) continue;
    out += e(txt.slice(pos, v.index)) + '<mark title="' + e(v.question) + '">' + e(v.word) + '</mark>';
    pos = v.index + v.word.length;
  }
  return out + e(txt.slice(pos));
}

function layout() {
  if (st.client) return clientPage();
  if (!st.brief) {
    app.innerHTML = header() + landing() + footer();
    return;
  }
  const b = st.brief, s = summary(b);
  app.innerHTML = header() + `<div class="workspace">
    <aside class="sidebar">
      <div class="side-caption">WORKSPACE</div>
      <div class="project-tile">
        <div class="project-icon">${ic('file', 21)}</div>
        <div><strong>${e(st.project)}</strong><small>Draft brief</small></div>
      </div>
      <div class="side-caption nav-caption">PROJECT REVIEW</div>
      ${[['brief', 'file', 'Brief & evidence'], ['questions', 'chat', 'Client questions'], ['checklist', 'check', 'Deliverables'], ['preview', 'eye', 'Honest preview']].map(([key, icon, label]) =>
        `<button class="nav ${st.view === key ? 'selected' : ''}" data-view="${key}">${ic(icon)}<span>${label}</span>${key === 'questions' ? '<small>' + s.open + '</small>' : ''}</button>`
      ).join('')}
      <div class="side-bottom">
        <div class="mini-privacy">${ic('shield', 20)}<div><b>Your draft stays yours.</b><p>Only selected fields are shared in review links.</p></div></div>
        <button class="btn outline full" data-action="new">${ic('plus')} New brief</button>
      </div>
    </aside>
    <main class="workspace-main">
      <div class="workspace-head banner-surface">
        <div class="banner-copy">
          <div class="kicker"><span class="small-dot"></span> PROJECT REVIEW</div>
          <h1>${e(st.project)}</h1>
          <p>Clarify the decisions before a single line of code.</p>
        </div>
        <div class="head-actions">
          <button class="btn banner-outline" data-action="copy-final">${ic('copy')} Copy brief</button>
          <button class="btn banner-primary" data-action="share">${ic('link')} Share for review</button>
        </div>
      </div>
      <div class="metrics">
        <div class="readiness">
          <div class="readiness-top"><b>Scope readiness</b><strong>${s.score}%</strong></div>
          <div class="bar"><i style="width:${s.score}%"></i></div>
          <small>${s.approved} approved of ${s.Confirmed} confirmed decisions</small>
        </div>
        <div class="metric confirmed"><span>Confirmed</span><strong>${s.Confirmed}</strong><small>With evidence</small></div>
        <div class="metric unclear"><span>Unclear</span><strong>${s.Unclear}</strong><small>Need clarification</small></div>
        <div class="metric missing"><span>Missing</span><strong>${s.Missing}</strong><small>Not specified</small></div>
      </div>
      ${st.share ? '<div class="share-strip">' + ic('link') + '<span><strong>Client review link is active.</strong> Answers sync into this brief.</span><button class="linklike" data-action="sync">Refresh</button><button class="linklike" data-action="share">Manage link</button></div>' : ''}
      ${s.conflicts ? '<div class="notice conflict">' + ic('warning') + ' <span><strong>' + s.conflicts + ' conflicting decision(s).</strong> Review both replies before approving affected work.</span></div>' : ''}
      <nav class="mobile-nav">${[['brief', 'Brief'], ['questions', 'Questions'], ['checklist', 'Checklist'], ['preview', 'Preview']].map(([v, l]) => '<button data-view="' + v + '" class="' + (st.view === v ? 'active' : '') + '">' + l + '</button>').join('')}</nav>
      ${st.view === 'brief' ? briefPage() : st.view === 'questions' ? questionPage() : st.view === 'checklist' ? checklistPage() : previewPage()}
    </main>
  </div>` + footer();
  renderModal();
}

function landing() {
  return `<main class="landing-page">
    <section class="hero-stage">
      <div class="hero-inner">
        <div class="hero">
          <div class="hero-text">
            <div class="eyebrow hero-eyebrow"><span class="small-dot"></span> PROJECT BRIEF REVIEW</div>
            <h1>What your client<br>didn’t <em>say.</em></h1>
            <p>Turn vague requests into evidence-backed briefs. Know what’s confirmed, what needs a conversation, and what never made it into scope.</p>
            <div class="hero-cta-row">
              <a class="btn hero-btn" href="#workbench">Analyze a client brief ${ic('arrow', 17)}</a>
              <button class="btn hero-ghost" data-action="try-demo">Load restaurant example</button>
            </div>
            <div class="trust-row">${ic('shield', 18)} No invented requirements <span></span> ${ic('check', 18)} Review before approval <span></span> ${ic('file', 18)} Exact quote citations</div>
          </div>
          <div class="hero-art" aria-hidden="true">
            <div class="art-stack">
              <div class="art-sheet back"></div>
              <div class="art-sheet front">
                <div class="art-head"><span>Client request</span><span>•••</span></div>
                <div class="art-quote">“We need a simple restaurant website ASAP.”</div>
                <div class="art-rule"></div>
                <div class="art-line"><span class="art-square green"></span><span><b>Restaurant website</b><small>Confirmed</small></span><span class="art-check">✓</span></div>
                <div class="art-line"><span class="art-square yellow"></span><span><b>“ASAP”</b><small>Unclear deadline</small></span><span class="art-q">?</span></div>
                <div class="art-line"><span class="art-square grey"></span><span><b>Launch date</b><small>Missing</small></span><span class="art-dash">—</span></div>
              </div>
              <div class="float-note">${ic('eye', 20)}<div><b>Honest Preview</b><small>See the decisions behind the design.</small></div></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="landing">
      <div class="start-grid" id="workbench">
        <section class="input-card">
          <div class="section-head">
            <div><div class="eyebrow">START HERE</div><h2>Paste a client request</h2></div>
            <button class="btn subtle small" data-action="sample">Use demo request</button>
          </div>
          <label for="request-input">Client message</label>
          <textarea id="request-input" placeholder="Paste a chat, email, or brief from your client…">${e(st.request)}</textarea>
          <div class="input-meta">
            <span>${ic('lock', 14)} Remove private information before analysis.</span>
            <span id="char-count">${st.request.length} / 18,000</span>
          </div>
          <div class="input-actions">
            <button class="btn primary large" data-action="analyze" ${st.loading ? 'disabled' : ''}>${st.loading ? 'Checking evidence…' : 'Create honest brief'} ${ic('file', 18)}</button>
            <label class="ai-toggle"><input type="checkbox" id="use-ai" ${st.config.gemini_enabled ? '' : 'disabled'}> Gemini suggestions <small>${st.config.gemini_enabled ? 'Optional' : 'Offline mode'}</small></label>
          </div>
        </section>

        <aside class="quick-guide">
          <div class="guide-photo">
            <img src="/assets/images/bistro-ambient.jpg" alt="Evening neighborhood bistro dining room" loading="lazy" decoding="async">
            <span class="guide-photo-tag">Studio scoping workflow</span>
          </div>
          <h3>From message to shared understanding.</h3>
          <div class="step"><span class="step-icon">01</span><div><b>Find the evidence</b><p>Each confirmed or unclear point cites the client’s exact words.</p></div></div>
          <div class="step"><span class="step-icon">02</span><div><b>See what’s missing</b><p>Honest Preview separates known requirements from unresolved decisions.</p></div></div>
          <div class="step"><span class="step-icon">03</span><div><b>Ask before building</b><p>Share questions; client answers only update the linked decisions.</p></div></div>
        </aside>
      </div>

      <section class="showcase-band" id="scenarios">
        <div class="showcase-head">
          <div>
            <div class="eyebrow"><span class="small-dot"></span> REAL-WORLD HOSPITALITY EXAMPLES</div>
            <h2>Why realistic previews catch hidden engineering work early</h2>
            <p class="muted">When a restaurant owner asks for a website, visual design is rarely the surprise. Operational links between the dining room, kitchen, and website are.</p>
          </div>
          <button class="btn outline" data-action="try-demo">${ic('eye', 17)} Try restaurant demo</button>
        </div>

        <div class="showcase-cards">
          <article class="story-card">
            <div class="story-media">
              <img src="/assets/images/dish-special.jpg" alt="Pan-roasted wild sea bass with saffron tagliatelle on stoneware" loading="lazy" decoding="async">
              <span class="story-pill confirmed">Menu availability</span>
            </div>
            <div class="story-body">
              <span class="story-quote">“Show ‘Sold out’ when a dish runs out.”</span>
              <h3>Who tells the website the last plate sold?</h3>
              <p>A shift lead tapping a phone control and a live till / POS inventory integration are completely different builds. Honest Preview pauses the menu toggle until the update source is confirmed.</p>
            </div>
          </article>

          <article class="story-card">
            <div class="story-media">
              <img src="/assets/images/restaurant-hero.jpg" alt="Wood-fired restaurant dining room and open kitchen pass" loading="lazy" decoding="async">
              <span class="story-pill unclear">Table booking</span>
            </div>
            <div class="story-body">
              <span class="story-quote">“Let guests book a table online.”</span>
              <h3>Request form or live floor inventory?</h3>
              <p>Instant table confirmation requires live table capacity rules and overlap checks; a manual request form goes to the host stand. Clarifying upfront avoids mid-build rewrites.</p>
            </div>
          </article>

          <article class="story-card">
            <div class="story-media">
              <img src="/assets/images/bistro-spread.jpg" alt="Artisanal sourdough bread, burrata, olives, and aperitif on a limestone table" loading="lazy" decoding="async">
              <span class="story-pill missing">Specials &amp; pickup</span>
            </div>
            <div class="story-body">
              <span class="story-quote">“Show today’s specials &amp; online orders.”</span>
              <h3>Daily maintenance &amp; checkout paths</h3>
              <p>Before quoting, confirm whether guests pay at pickup or through a payment gateway—and whether chefs update daily specials themselves in a lightweight admin view.</p>
            </div>
          </article>
        </div>
      </section>

      <div class="legend bottom-legend">
        <span>Evidence status</span>${badge('Confirmed')}${badge('Unclear')}${badge('Missing')}
        <span class="muted">Missing decisions always stay to be confirmed.</span>
      </div>
    </div>
  </main>`;
}

function footer() {
  return `<footer class="footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <strong>Unsaid.</strong>
        <p>Evidence-backed project briefs and Honest Previews for careful builders and clients. A Tech Four project.</p>
      </div>
      <div class="footer-meta">
        <span><b>Workflow</b><small>Evidence · Preview · Review · Deliverables</small></span>
        <span><b>Built for</b><small>Careful conversations, never silent assumptions</small></span>
      </div>
    </div>
  </footer>`;
}

function requestPanel() {
  const b = st.brief;
  return `<section class="panel request-panel">
    <div class="panel-top">
      <div><h3>Original request</h3><p>Quoted evidence is verified against this text.</p></div>
      <button class="icon-btn" title="Copy request" data-action="copy-request">${ic('copy')}</button>
    </div>
    <div class="request-quote">${markedRequest()}</div>
    ${b.vague.length
      ? '<div class="vague-head">' + ic('warning', 16) + ' <b>' + b.vague.length + ' vague expression(s)</b></div><div class="vague-list">' + b.vague.map(v => '<span title="' + e(v.question) + '">' + e(v.word) + '</span>').join('') + '</div>'
      : '<div class="quiet-message">No flagged vague expressions.</div>'}
    <div class="evidence-foot">${ic('shield', 15)} ${e(b.engine || 'Verified rules')} ${b.engineMessage ? '· ' + e(b.engineMessage) : ''}</div>
  </section>`;
}

function fieldCard(f) {
  const evidence = (f.evidence || []).slice(-2);
  return `<article class="field-card ${f.status.toLowerCase()}">
    <div class="field-head">
      <div><span class="field-group">${e(f.group)}</span><h4>${e(f.label)}</h4></div>
      ${badge(f.status)}
    </div>
    <div class="field-value">${e(f.value || 'To be confirmed')}</div>
    ${evidence.length
      ? '<div class="evidence">' + evidence.map(ev => '<div><span class="evidence-label">' + e(ev.kind) + ' · exact quote</span><q>' + e(ev.quote) + '</q></div>').join('') + '</div>'
      : '<div class="no-evidence">No source evidence provided.</div>'}
    ${f.note ? '<div class="field-note">' + ic(f.conflict ? 'warning' : 'help', 15) + '<span>' + e(f.note) + '</span></div>' : ''}
    <div class="field-actions">
      <button class="btn subtle small" data-action="edit" data-id="${e(f.id)}">${ic('edit', 15)} Edit / review</button>
      ${f.status === 'Confirmed'
        ? '<button class="btn ' + (f.approved ? 'approved' : 'outline') + ' small" data-action="approve" data-id="' + e(f.id) + '">' + ic('check', 15) + (f.approved ? ' Approved' : ' Approve') + '</button>'
        : '<button class="btn outline small" data-action="reply" data-id="' + e(f.id) + '">' + ic('chat', 15) + ' Record reply</button>'}
    </div>
  </article>`;
}

function briefPage() {
  const b = st.brief, fs = b.fields.filter(f => st.filter === 'All' || f.status === st.filter);
  return `<div class="review-grid">
    <div>
      <div class="section-title">
        <div><h2>Editable brief</h2><p>Confirm evidence. Review what will enter the checklist.</p></div>
        <button class="btn outline small" data-action="add">${ic('plus', 15)} Add decision</button>
      </div>
      <div class="filters">${['All', 'Confirmed', 'Unclear', 'Missing', 'Excluded'].map(x => '<button class="' + (st.filter === x ? 'active' : '') + '" data-filter="' + x + '">' + x + '</button>').join('')}</div>
      <div class="fields">${fs.length ? fs.map(fieldCard).join('') : '<div class="empty">No decisions with this status.</div>'}</div>
    </div>
    <div class="right-column">
      ${requestPanel()}
      ${previewWidget(true)}
      <section class="panel">
        <div class="panel-top"><h3>Approval rule</h3>${ic('shield', 20)}</div>
        <p class="small-text">Confirmed does not mean approved. Only evidence-backed, builder-approved tasks enter the final checklist. Open and conflicting decisions remain <strong>To be confirmed.</strong></p>
      </section>
    </div>
  </div>`;
}

function questionPage() {
  const b = st.brief;
  const q = [...b.fields.filter(f => ['Unclear', 'Missing'].includes(f.status))].sort((a, b) => ({ Critical: 0, High: 1, Medium: 2 }[a.priority] - { Critical: 0, High: 1, Medium: 2 }[b.priority]));
  return `<div class="section-title">
    <div><h2>Client questions</h2><p>Price-changing decisions first. Copy them or use a private review link.</p></div>
    <button class="btn outline" data-action="copy-questions">${ic('copy')} Copy questions</button>
  </div>
  <div class="question-list">${q.length
    ? q.map((f, i) => `<article class="question-card">
        <div class="q-index">${String(i + 1).padStart(2, '0')}</div>
        <div class="q-body">
          <div class="q-top">${priority(f)} ${badge(f.status)} ${f.conflict ? '<span class="priority critical">Conflict</span>' : ''}</div>
          <h3>${e(f.question)}</h3>
          <p>${e(f.reason)}</p>
          ${f.quote ? '<blockquote>' + e(f.quote) + '</blockquote>' : ''}
          <button class="btn outline small" data-action="reply" data-id="${e(f.id)}">${ic('chat', 15)} Record reply</button>
        </div>
      </article>`).join('')
    : `<div class="empty">${ic('check', 30)}<h3>All current decisions are resolved.</h3><p>Review confirmed items before exporting.</p></div>`}</div>`;
}

function checklistPage() {
  const b = st.brief, t = b.tasks || [], approved = t.filter(x => x.approved), pending = t.filter(x => !x.approved);
  return `<div class="section-title">
    <div><h2>Deliverables checklist</h2><p>Only approved, confirmed work is included in the final scope.</p></div>
    <button class="btn primary" data-action="copy-final">${ic('copy')} Copy final brief</button>
  </div>
  <div class="check-grid">
    <section class="panel">
      <div class="panel-top"><div><h3>Approved scope</h3><p>${approved.length} item(s) ready for handoff</p></div><span class="count-green">${approved.length}</span></div>
      ${approved.length
        ? approved.map(t => '<div class="check-item"><span class="check-square">' + ic('check', 16) + '</span><div><b>' + e(t.text) + '</b><small>' + e(t.group) + '</small></div></div>').join('')
        : '<div class="empty compact">No approved items yet. Review the confirmed decisions.</div>'}
    </section>
    <section class="panel">
      <div class="panel-top"><div><h3>Pending review</h3><p>Evidence exists, but approval is still required.</p></div><span class="count-gray">${pending.length}</span></div>
      ${pending.map(t => '<div class="check-item"><button class="check-square off" data-action="approve" data-id="' + e(t.fieldId) + '" title="Approve">' + ic('check', 16) + '</button><div><b>' + e(t.text) + '</b><small>' + e(t.group) + '</small></div></div>').join('') || '<div class="empty compact">No pending confirmed items.</div>'}
    </section>
  </div>
  <section class="panel tests">
    <div class="panel-top"><div><h3>Proposed acceptance tests</h3><p>Observable checks based on resolved workflows, not additional scope.</p></div></div>
    ${b.tests?.length
      ? b.tests.map(t => '<div class="test-row">' + ic('check', 18) + '<div><b>' + e(t.text) + '</b><small>' + (t.approved ? 'Approved linked requirements' : 'Proposed — linked decisions need approval') + '</small></div></div>').join('')
      : '<p class="empty compact">Resolve a restaurant workflow decision to produce a linked acceptance test.</p>'}
  </section>
  <section class="panel">
    <div class="panel-top"><h3>To be confirmed</h3></div>
    ${b.fields.filter(f => ['Unclear', 'Missing'].includes(f.status)).map(f => '<div class="open-line">' + badge(f.status) + ' <span>' + e(f.label) + '</span></div>').join('') || '<p>No open decisions.</p>'}
  </section>`;
}

function previewWidget(mini = false, b = st.brief) {
  const f = id => b.fields.find(x => x.id === id);
  const status = id => f(id)?.status || 'Missing';
  const cl = id => status(id).toLowerCase();
  const box = (id, label, body) => `<div class="mock-box ${cl(id)}"><div class="mock-label">${e(label)} ${badge(status(id))}</div>${body}</div>`;
  const restaurant = f('project')?.value?.match(/restaurant|cafe|bakery|coffee/i) || f('availability') || f('booking') || f('ordering');
  const styleOk = status('style') === 'Confirmed';
  const soldOutActive = st.sold && status('availability_source') === 'Confirmed';

  const heroSection = restaurant
    ? `<div class="mock-hero-photo ${styleOk ? 'confirmed-photo' : 'pending-photo'}">
         <img src="/assets/images/restaurant-hero.jpg" alt="Wood-fired restaurant dining room concept" loading="lazy" decoding="async">
         <div class="mock-hero-scrim">
           <span class="mock-hero-eyebrow">${styleOk ? 'Confirmed visual style' : 'Illustrative mood · style pending'}</span>
           <b>Seasonal cooking, wood-fired daily.</b>
           <span>${styleOk ? e(f('style')?.value || 'Visual direction confirmed') : 'Headline, palette and atmosphere to be confirmed with client'}</span>
         </div>
       </div>`
    : `<div class="mock-hero-photo ${styleOk ? 'confirmed-photo' : 'pending-photo'}">
         <img src="/assets/images/hero-studio.jpg" alt="Website concept studio backdrop" loading="lazy" decoding="async">
         <div class="mock-hero-scrim">
           <span class="mock-hero-eyebrow">${styleOk ? 'Confirmed visual style' : 'Illustrative mood · style pending'}</span>
           <b>Welcome</b>
           <span>${styleOk ? e(f('style')?.value || 'Visual direction confirmed') : 'Headline and visual direction to be confirmed'}</span>
         </div>
       </div>`;

  const menuSection = restaurant
    ? `<div class="mock-menu-grid">
         <div class="menu-card">
           <div class="dish-thumb"><img src="/assets/images/dish-special.jpg" alt="Pan-roasted wild sea bass" loading="lazy" decoding="async"></div>
           <div class="menu-copy">
             <div class="menu-title-row"><b>Pan-Roasted Sea Bass</b><span class="menu-price">$28</span></div>
             <small>Saffron tagliatelle, charred lemon &amp; wild fennel</small>
           </div>
           <span class="dish-state ${soldOutActive ? 'sold' : ''}">${soldOutActive ? 'Sold out' : 'Available'}</span>
         </div>
         ${!mini ? `<div class="menu-card subtle-card">
           <div class="dish-thumb"><img src="/assets/images/bistro-spread.jpg" alt="Sourdough and burrata starter" loading="lazy" decoding="async"></div>
           <div class="menu-copy">
             <div class="menu-title-row"><b>Wood-Fired Sourdough &amp; Burrata</b><span class="menu-price">$17</span></div>
             <small>Whipped herb butter, olives, roasted figs</small>
           </div>
           <span class="dish-state">Available</span>
         </div>` : ''}
       </div>`
    : `<div class="skeleton"><i></i><i></i><i></i></div>`;

  const mock = `<div class="browser-frame">
    <div class="browser-top">
      <div class="browser-dots"><i></i><i></i><i></i></div>
      <div class="browser-url">${ic('lock', 11)} <span>${restaurant ? 'your-restaurant.example' : 'your-website.example'} · Concept preview</span></div>
    </div>
    <div class="mock-site ${st.preview === 'mobile' ? 'mobile' : ''}">
      ${box('project', restaurant ? 'Restaurant identity' : 'Website identity',
        '<div class="mock-brand"><div class="mock-logomark">' + (restaurant ? 'R' : 'W') + '</div><div><strong>' + (restaurant ? 'Neighborhood Bistro' : 'Website Project') + '</strong><small>Brand name not supplied yet</small></div></div>')}
      ${box('pages', 'Navigation',
        '<div class="mock-nav"><span>Home</span><span>Evening Menu</span>' + (f('booking') ? '<span>Reservations</span>' : '') + '<span>Contact</span><small>Illustrative only</small></div>')}
      ${box('style', 'Design direction', heroSection)}
      ${restaurant
        ? box('availability', 'Guest menu', menuSection)
        : box('content', 'Website content', menuSection)}
      ${restaurant && f('booking') ? box('booking', 'Table booking', '<div class="mock-action-row"><span>Tonight · 7:30 PM · 2 Guests</span><span class="mock-pill">Request a table</span></div>') : ''}
      ${restaurant && f('ordering') ? box('ordering', 'Online ordering', '<div class="mock-action-row"><span>Pickup · Ready in 25 min</span><span class="mock-pill">Place an order</span></div>') : ''}
      ${restaurant && f('specials') ? box('specials', 'Daily specials', '<div class="mock-action-row"><span>Chef’s market board · Updated daily?</span><span class="mock-pill">Today’s specials</span></div>') : ''}
      ${box('contact', 'Contact & footer', '<div class="mock-footer"><span>Location · Pending</span><span>Hours · To be confirmed</span><span>Contact &amp; Map</span></div>')}
    </div>
  </div>`;

  return '<section class="panel preview-panel ' + (mini ? 'mini' : '') + '"><div class="panel-top"><div><h3>Honest Preview</h3><p>Visualize what is known, not what is assumed.</p></div>' + ic('eye', 21) + '</div><div class="preview-legend">' + badge('Confirmed') + badge('Unclear') + badge('Missing') + '</div>' + mock + (mini ? '<button class="btn outline full" data-view="preview">Open interactive preview ' + ic('eye', 17) + '</button>' : '') + '</section>';
}

function scenarioPane(b = st.brief) {
  let a = b.fields.find(x => x.id === 'availability'), src = b.fields.find(x => x.id === 'availability_source');
  if (!a) return '<section class="panel"><h3>Scenario checks</h3><p>No sold-out display was requested. Other restaurant decisions appear when detected in the brief.</p></section>';
  let connected = src?.status === 'Confirmed',
    msg = connected
      ? 'An update source is confirmed. Simulate the guest view to check the proposed sequence.'
      : 'Without a defined update source, the site cannot know that the last plate sold. This is an open decision—not a feature to invent.';
  return `<section class="panel scenario">
    <div class="panel-top"><div><h3>The last plate just sold.</h3><p>Trace the knowledge flow behind the guest menu.</p></div><span class="priority critical">Price-changing</span></div>
    <div class="flow-box">
      <div class="flow-node"><span>Kitchen</span><b>${st.sold ? '0 servings' : '1 serving'}</b></div>
      <div class="flow-connector">···</div>
      <div class="flow-node ${connected ? 'known' : 'unknown'}"><span>Update source</span><b>${connected ? 'Confirmed' : 'Unknown'}</b></div>
      <div class="flow-connector">···</div>
      <div class="flow-node"><span>Guest menu</span><b>${st.sold && connected ? 'Sold out' : 'Available'}</b></div>
    </div>
    <p class="scenario-info">${e(msg)}</p>
    <button class="btn primary" data-action="simulate">${ic('refresh', 17)} ${st.sold ? 'Reset kitchen example' : 'Simulate last plate sold'}</button>
    ${src ? '<div class="decision-box"><div class="q-top">' + badge(src.status) + '</div><strong>' + e(src.question) + '</strong><p>' + e(src.reason) + '</p><button class="btn outline small" data-action="reply" data-id="' + e(src.id) + '">Record client answer</button></div>' : ''}
    <p class="muted small-text">Illustrative simulation. Inventory is not connected to a live restaurant system.</p>
  </section>`;
}

function previewPage() {
  return `<div class="section-title">
    <div><h2>Honest Preview</h2><p>A realistic website concept with evidence-coded components and real workflow gaps.</p></div>
    <div class="segmented"><button data-device="desktop" class="${st.preview === 'desktop' ? 'active' : ''}">Desktop</button><button data-device="mobile" class="${st.preview === 'mobile' ? 'active' : ''}">Mobile</button></div>
  </div>
  <div class="preview-grid">
    ${previewWidget(false)}
    <div>
      ${scenarioPane()}
      ${st.brief.fields.filter(f => f.parent && f.id !== 'availability_source').map(f =>
        '<section class="panel dependency"><div class="panel-top"><h3>' + e(f.label) + '</h3>' + badge(f.status) + '</div><p>' + e(f.reason) + '</p><div class="decision-box"><b>' + e(f.question) + '</b><button class="btn outline small" data-action="reply" data-id="' + e(f.id) + '">Record reply</button></div></section>'
      ).join('')}
    </div>
  </div>`;
}

function showModal(type, id) { st.modal = { type, id }; renderModal(); }
function closeModal() { st.modal = null; $('#modal-root')?.remove(); }

function renderModal() {
  const old = $('#modal-root'); if (old) old.remove();
  if (!st.modal) return;
  const { type, id } = st.modal, b = st.brief, f = b?.fields.find(x => x.id === id);
  let body = '';
  if (type === 'reply' && f) {
    body = `<h2>Record client reply</h2><p>${e(f.question)}</p>${f.conflict ? '<div class="notice conflict">Both answers are preserved. Choose a final decision only after the client clarifies.</div>' : ''}<label for="reply-text">Client’s exact reply</label><textarea id="reply-text" rows="4" placeholder="Paste the client’s words or choose an option below…"></textarea><div class="answer-options">${f.options.map(v => '<button class="option" data-option="' + e(v) + '">' + e(v) + '</button>').join('')}<button class="option" data-option="Not sure">Not sure</button></div>${f.conflict ? '<label class="checkbox-row"><input type="checkbox" id="resolve-conflict"> Client explicitly confirmed this replaces or combines prior answers.</label>' : ''}<div class="modal-actions"><button class="btn outline" data-action="close">Cancel</button><button class="btn primary" data-action="save-reply" data-id="${e(id)}">Record reply</button></div>`;
  }
  if (type === 'edit' && f) {
    body = `<h2>Review decision</h2><p>${e(f.label)} · ${e(f.status)}</p><label for="edit-value">Brief wording</label><textarea id="edit-value" rows="3" ${f.status === 'Confirmed' ? '' : 'disabled'}>${e(f.value)}</textarea><label for="edit-status">Evidence status</label><select id="edit-status"><option ${f.status === 'Confirmed' ? 'selected' : ''} ${f.status !== 'Confirmed' ? 'disabled' : ''}>Confirmed</option><option ${f.status === 'Unclear' ? 'selected' : ''}>Unclear</option><option ${f.status === 'Missing' ? 'selected' : ''}>Missing</option><option ${f.status === 'Excluded' ? 'selected' : ''} ${f.status !== 'Excluded' ? 'disabled' : ''}>Excluded</option></select><label for="edit-note">Builder notes</label><textarea id="edit-note" rows="2">${e(f.note)}</textarea><div class="source-box"><b>Evidence trail</b>${f.evidence.map(ev => '<div><small>' + e(ev.kind) + '</small><q>' + e(ev.quote) + '</q></div>').join('') || '<p>No quote available. Record a client reply first.</p>'}</div><div class="modal-actions"><button class="btn outline" data-action="close">Cancel</button><button class="btn primary" data-action="save-edit" data-id="${e(id)}">Save changes</button></div>`;
  }
  if (type === 'add') {
    body = '<h2>Add a decision manually</h2><p>Use this for requirements outside the built-in rules. Confirmed and unclear items must cite the original request verbatim.</p><label for="add-label">Decision label</label><input id="add-label" placeholder="e.g. Newsletter signup" /><label for="add-status">Status</label><select id="add-status"><option>Missing</option><option>Unclear</option><option>Confirmed</option></select><label for="add-quote">Exact quote from client request</label><textarea id="add-quote" rows="2" placeholder="Required for confirmed or unclear"></textarea><label for="add-value">Confirmed requirement wording</label><textarea id="add-value" rows="2" placeholder="Only if confirmed"></textarea><label for="add-question">Clarification question</label><textarea id="add-question" rows="2"></textarea><div class="modal-actions"><button class="btn outline" data-action="close">Cancel</button><button class="btn primary" data-action="save-add">Add decision</button></div>';
  }
  if (type === 'share') {
    if (st.share) {
      body = `<h2>Client review link</h2><p>The private token grants anyone with the link access to the selected fields. Link expires after seven days.</p><div class="copybox"><input readonly value="${e(clientUrl())}" /><button class="btn primary" data-action="copy-link">${ic('copy')} Copy</button></div><div class="share-info"><span class="small-dot"></span> Active until ${e(new Date(st.share.expires).toLocaleDateString())}</div><div class="modal-actions"><button class="btn danger" data-action="revoke">Revoke link</button><button class="btn outline" data-action="open-review">Open client view</button></div>`;
    } else {
      body = `<h2>Share for client review</h2><p>Choose exactly which evidence fragments and decisions the client may see. The original message is not included.</p><div class="share-select"><label class="checkbox-row"><input type="checkbox" id="select-all" checked> Select all shown decisions</label>${b.fields.map(f => '<label class="checkbox-row"><input type="checkbox" class="share-field" value="' + e(f.id) + '" checked><span>' + e(f.label) + '</span>' + badge(f.status) + '</label>').join('')}</div><div class="notice">${ic('lock', 18)} Anyone with this private link can answer selected decisions. It expires after seven days and can be revoked.</div><div class="modal-actions"><button class="btn outline" data-action="close">Cancel</button><button class="btn primary" data-action="create-share">Create review link</button></div>`;
    }
  }
  if (type === 'help') {
    body = '<h2>How Unsaid works</h2><div class="help-list"><p><b>1. Extract evidence.</b> Paste client text. Verified rules find explicit requirements, vague phrases and omissions.</p><p><b>2. Review the brief.</b> Confirmed items show evidence. Missing decisions cannot become confirmed until a client answers.</p><p><b>3. Test the preview.</b> See where an interaction needs a data source or staff action.</p><p><b>4. Send questions.</b> Copy questions or create a seven-day private review link.</p><p><b>5. Approve &amp; export.</b> Only approved, confirmed work enters the final brief. An unresolved answer stays open.</p></div><button class="btn primary full" data-action="close">Got it</button>';
  }
  if (type === 'new') {
    body = '<h2>Start a new brief?</h2><p>Your current local draft will be replaced. An existing review link will be revoked first.</p><div class="modal-actions"><button class="btn outline" data-action="close">Keep working</button><button class="btn primary" data-action="confirm-new">Start new brief</button></div>';
  }
  document.body.insertAdjacentHTML('beforeend', '<div id="modal-root" class="modal-overlay"><section class="modal" role="dialog" aria-modal="true"><button class="icon-btn modal-close" data-action="close" aria-label="Close">' + ic('x', 22) + '</button>' + body + '</section></div>');
  $('#modal-root .modal textarea')?.focus();
}

function clientUrl() {
  return location.origin + '/review#' + encodeURIComponent(st.share.id) + '.' + encodeURIComponent(st.share.clientToken);
}

function questionsText() {
  return 'CLARIFICATIONS NEEDED — ' + st.project + '\n\n' + st.brief.fields.filter(f => ['Unclear', 'Missing'].includes(f.status)).sort((a, b) => ({ Critical: 0, High: 1, Medium: 2 }[a.priority] - { Critical: 0, High: 1, Medium: 2 }[b.priority])).map((f, i) => (i + 1) + '. [' + f.priority + '] ' + f.question + '\n  Why: ' + f.reason).join('\n\n');
}

function finalText() {
  let b = st.brief;
  return 'UNSAID — PROJECT BRIEF\n' + st.project + '\n\nAPPROVED CONFIRMED SCOPE\n' + (b.tasks.filter(t => t.approved).map(t => '[ ] ' + t.text + ' (' + t.group + ')\n    Evidence: "' + t.quote + '"').join('\n') || 'No tasks approved yet.') + '\n\nPROPOSED ACCEPTANCE TESTS\n' + (b.tests.filter(t => t.approved).map(t => '- ' + t.text).join('\n') || 'No approved acceptance tests yet.') + '\n\nPENDING BUILDER APPROVAL\n' + (b.tasks.filter(t => !t.approved).map(t => '- ' + t.text).join('\n') || 'None') + '\n\nTO BE CONFIRMED\n' + (b.fields.filter(f => ['Missing', 'Unclear'].includes(f.status)).map(f => '- ' + f.label + ': ' + f.question).join('\n') || 'None') + '\n\nEXPLICIT EXCLUSIONS\n' + (b.fields.filter(f => f.status === 'Excluded').map(f => '- ' + f.label + ' — "' + f.quote + '"').join('\n') || 'None') + '\n\nReview and obtain client approval before commitment.';
}

function setBrief(b) { st.brief = b; save(); layout(); }

async function approve(id) {
  const f = st.brief.fields.find(x => x.id === id);
  let b = await api('/api/edit', { brief: st.brief, field_id: id, approve: !f.approved });
  setBrief(b);
  toast(f.approved ? 'Approval removed' : 'Decision approved');
}

async function sync(silent = false) {
  if (!st.share) return;
  try {
    const r = await api('/api/share/' + st.share.id, null, st.share.ownerToken);
    if (r.revision > st.share.revision) {
      const remote = r.brief.fields; let changed = 0;
      for (const x of remote) {
        const local = st.brief.fields.find(f => f.id === x.id);
        const replies = x.evidence.filter(v => ['client reply', 'recorded client reply'].includes(v.kind));
        const localReplies = local?.evidence?.filter(v => v.kind === 'client reply') || [];
        if (replies.some(ev => !localReplies.some(le => le.at === ev.at && le.quote === ev.quote))) {
          if (local) Object.assign(local, x); else st.brief.fields.push(x);
          changed++;
        } else if (!local) { st.brief.fields.push(x); changed++; }
      }
      st.share.revision = r.revision;
      if (st.brief.fields.length) st.brief = await api('/api/edit', { brief: st.brief, field_id: st.brief.fields[0].id });
      save(); layout();
      if (changed) toast(changed + ' client decision(s) updated — review required');
    } else if (!silent) toast('Review is up to date');
  } catch (err) { if (!silent) toast(err.message, 'error'); }
}

function clientPage() {
  const c = st.client, b = c.brief;
  if (!b) {
    app.innerHTML = header(true) + '<main class="client-wrap"><section class="panel empty"><h2>' + e(c.error || 'Opening review…') + '</h2><p>Ask the builder for an active link if the review is unavailable.</p></section></main>';
    return;
  }
  const qs = b.fields.filter(f => f.status !== 'Excluded');
  app.innerHTML = header(true) + `<main class="client-wrap">
    <div class="client-hero banner-surface">
      <div class="banner-copy">
        <div class="eyebrow hero-eyebrow">CLIENT REVIEW</div>
        <h1>Let’s make the unsaid clear.</h1>
        <p>${e(c.title)} · Please confirm what you want. It is completely fine to select “Not sure”.</p>
      </div>
    </div>
    <div class="notice">${ic('shield', 19)} <span>Your replies update the linked decisions. The builder reviews changes before they enter the final checklist.</span></div>
    <div class="client-columns">
      <div>
        <h2>Review decisions</h2>
        ${qs.map(f => `<section class="panel client-question">
          <div class="q-top">${priority(f)} ${badge(f.status)}</div>
          <h3>${e(f.question)}</h3>
          <p>${e(f.reason)}</p>
          ${f.reply ? '<div class="previous-answer"><b>Latest reply</b><q>' + e(f.reply) + '</q></div>' : ''}
          ${f.conflict ? '<div class="notice conflict">The replies conflict. Your builder will contact you to clarify.</div>' : ''}
          <div class="answer-options">${f.options.map(v => '<button class="option client-option" data-client-option="' + e(v) + '" data-id="' + e(f.id) + '">' + e(v) + '</button>').join('')}<button class="option client-option" data-client-option="Not sure" data-id="${e(f.id)}">Not sure</button></div>
          <textarea class="client-input" id="ans-${e(f.id)}" rows="2" placeholder="Type your answer…"></textarea>
          <button class="btn primary small" data-action="client-answer" data-id="${e(f.id)}">Save answer</button>
        </section>`).join('')}
      </div>
      <div class="client-preview">
        ${previewWidget(false, b)}
        <section class="panel"><h3>What happens next?</h3><p>The builder sees your replies and can contact you about any open or conflicting choices. Unanswered questions stay to be confirmed.</p></section>
      </div>
    </div>
  </main>` + footer();
}

async function loadClient() {
  const parts = location.hash.slice(1).split('.');
  if (parts.length !== 2) { st.client = { error: 'Invalid review link' }; layout(); return; }
  st.client = { id: decodeURIComponent(parts[0]), token: decodeURIComponent(parts[1]) };
  layout();
  try {
    const r = await api('/api/share/' + st.client.id, null, st.client.token);
    Object.assign(st.client, r);
    layout();
  } catch (err) { st.client.error = err.message; layout(); }
}

document.addEventListener('input', ev => {
  if (ev.target.id === 'request-input') {
    st.request = ev.target.value;
    $('#char-count').textContent = st.request.length + ' / 18,000';
  }
});

document.addEventListener('change', ev => {
  if (ev.target.id === 'select-all') document.querySelectorAll('.share-field').forEach(x => x.checked = ev.target.checked);
});

document.addEventListener('click', async ev => {
  const btn = ev.target.closest('button'); if (!btn) return;
  const { action, id, view, filter, device, option, clientOption } = btn.dataset;
  try {
    if (view) { st.view = view; layout(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (filter) { st.filter = filter; layout(); return; }
    if (device) { st.preview = device; layout(); return; }
    if (option !== undefined) { $('#reply-text').value = option; document.querySelectorAll('.option').forEach(o => o.classList.toggle('chosen', o === btn)); return; }
    if (clientOption !== undefined) { $('#ans-' + id).value = clientOption; btn.closest('.answer-options').querySelectorAll('.option').forEach(o => o.classList.toggle('chosen', o === btn)); return; }
    if (!action) return;
    if (action === 'sample' || action === 'try-demo') {
      st.request = st.config.example || sample;
      layout();
      const input = $('#request-input');
      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input?.focus();
    }
    if (action === 'analyze') {
      const text = $('#request-input').value.trim();
      if (text.length < 3) { toast('Paste a client request first.', 'error'); return; }
      const useAI = $('#use-ai').checked;
      st.loading = true; layout();
      try {
        let b = await api('/api/analyze', { request: text, use_ai: useAI });
        st.request = text;
        st.project = /restaurant|cafe|café|menu|dish/i.test(text) ? 'Restaurant website' : 'Website project';
        st.view = 'brief'; st.filter = 'All'; st.share = null;
        setBrief(b);
        toast('Brief created. Review the evidence before approval.');
      } finally { st.loading = false; layout(); }
    }
    if (action === 'help' || action === 'new' || action === 'edit' || action === 'reply' || action === 'share' || action === 'add') showModal(action, id);
    if (action === 'close') closeModal();
    if (action === 'copy-request') copy(st.brief.request);
    if (action === 'copy-final') copy(finalText());
    if (action === 'copy-questions') copy(questionsText());
    if (action === 'approve') { btn.disabled = true; await approve(id); }
    if (action === 'save-reply') {
      const answer = $('#reply-text').value.trim();
      if (!answer) throw new Error('Enter the client reply or choose Not sure.');
      btn.disabled = true;
      let b = await api('/api/reply', { brief: st.brief, field_id: id, answer, resolve: $('#resolve-conflict')?.checked || false });
      closeModal(); setBrief(b);
      toast('Reply recorded; linked decision rechecked.');
    }
    if (action === 'save-edit') {
      btn.disabled = true;
      let b = await api('/api/edit', { brief: st.brief, field_id: id, value: $('#edit-value').value, status: $('#edit-status').value, note: $('#edit-note').value });
      closeModal(); setBrief(b);
      toast('Decision updated');
    }
    if (action === 'save-add') {
      btn.disabled = true;
      let b = await api('/api/add', { brief: st.brief, label: $('#add-label').value, status: $('#add-status').value, quote: $('#add-quote').value, value: $('#add-value').value, question: $('#add-question').value });
      closeModal(); setBrief(b);
      toast('Decision added for review');
    }
    if (action === 'simulate') { st.sold = !st.sold; layout(); }
    if (action === 'create-share') {
      const selected = [...document.querySelectorAll('.share-field:checked')].map(x => x.value);
      if (!selected.length) throw new Error('Select at least one decision.');
      btn.disabled = true;
      st.share = await api('/api/share', { brief: st.brief, selected, title: st.project });
      save(); layout();
      toast('Private client review link created');
    }
    if (action === 'copy-link') copy(clientUrl());
    if (action === 'open-review') window.open(clientUrl(), '_blank', 'noopener,noreferrer');
    if (action === 'sync') await sync();
    if (action === 'revoke') {
      await api('/api/share/' + st.share.id, null, st.share.ownerToken, 'DELETE');
      st.share = null; save(); closeModal(); layout();
      toast('Review link revoked');
    }
    if (action === 'confirm-new') {
      if (st.share) try { await api('/api/share/' + st.share.id, null, st.share.ownerToken, 'DELETE'); } catch {}
      st.brief = null; st.request = ''; st.share = null; st.modal = null;
      closeModal(); save(); layout();
    }
    if (action === 'client-answer') {
      const a = $('#ans-' + id).value.trim();
      if (!a) throw new Error('Select or type an answer.');
      btn.disabled = true;
      const r = await api('/api/share/' + st.client.id + '/reply', { field_id: id, answer: a }, st.client.token);
      Object.assign(st.client, r);
      layout();
      toast('Answer saved. Your builder can review it.');
    }
  } catch (err) {
    toast(err.message || 'Something went wrong.', 'error');
    btn.disabled = false;
  }
});

document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeModal(); });

if (location.pathname === '/review') loadClient();
else {
  layout();
  api('/api/config').then(cfg => { st.config = cfg; if (!st.brief) layout(); }).catch(() => {});
  setInterval(() => { if (st.share && !st.modal) sync(true); }, 5000);
}
