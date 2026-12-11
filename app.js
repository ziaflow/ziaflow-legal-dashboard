import * as D from './data.js';

const STORAGE_KEY = 'ziaflow-legal-new-matters-v1';
const $ = (id) => document.getElementById(id);

const state = {
  view: 'overview',
  selectedMatter: null,
  matters: [...D.matters],
  query: '',
  filters: { status: 'all', type: 'all', owner: 'all' },
  modal: null
};

// Load locally saved fictional matters.
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(saved)) {
    const ids = new Set(state.matters.map(m => m.id));
    for (const m of saved) if (m && m.id && !ids.has(m.id)) { state.matters.push(m); ids.add(m.id); }
  }
} catch (e) { console.warn('Could not read saved matters', e); }

function saveMatters() {
  const baseIds = new Set(D.matters.map(m => m.id));
  const created = state.matters.filter(m => !baseIds.has(m.id));
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(created)); }
  catch (e) { alert('Unable to save new matter locally: ' + e.message); }
}

function esc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmtDate(s) { if (!s) return '—'; try { return new Date(s + 'T00:00:00').toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' }); } catch { return s; } }
function daysBetween(a, b) { return Math.round((new Date(b) - new Date(a)) / 86400000); }
function matterTitle(id) { const m = state.matters.find(x => x.id === id); return m ? m.title : id; }
function statusBadge(status) {
  const key = (status || '').toLowerCase();
  let cls = '';
  if (['active','accepted','completed','reviewed','approved','verified'].includes(key)) cls = 'active approved reviewed verified'.split(' ').find(c=>c===key) || 'active';
  // simpler mapping:
  return status;
}
function badgeClass(status) {
  const s = (status || '').toLowerCase();
  if (['active','accepted','completed','reviewed','approved','verified','filed'].includes(s)) return 'active';
  if (['pending','scheduled','draft'].includes(s)) return 'pending';
  if (['closed'].includes(s)) return 'closed';
  if (['on hold','needs attention','needs review','unverified','cancelled'].includes(s)) return 'hold';
  return 'pending';
}

function matchQuery(text, q) {
  if (!q) return true;
  return String(text ?? '').toLowerCase().includes(q.toLowerCase());
}

function searchBlob(obj) { return Object.values(obj).map(v => typeof v === 'object' ? '' : v).join(' '); }

const views = ['overview','cases','files','research','calendar','templates','communications','directory'];
const viewTitles = { overview:'Overview', cases:'Cases', files:'Files & Evidence', research:'Research & Library', calendar:'Calendar & Submissions', templates:'Templates', communications:'Communications', directory:'Court & Directory' };

function setView(name, params = {}) {
  state.view = name;
  if (params.matter) state.selectedMatter = params.matter;
  if (name !== 'cases') state.selectedMatter = null;
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('is-active', b.dataset.view === name));
  $('view-title').textContent = viewTitles[name];
  render();
}

function openMatter(id) { setView('cases', { matter: id }); }

// ---------- Metrics ----------
function metrics() {
  const active = state.matters.filter(m => m.status === 'Active').length;
  const upcomingDeadlines = D.calendar.filter(c => c.type === 'Deadline' && c.status !== 'Completed' && c.status !== 'Cancelled' && new Date(c.date) >= D.NOW && new Date(c.date) <= new Date(D.NOW.getTime() + 30*86400000)).length;
  // include saved? calendar static; new matters don't add calendar. Fine.
  const openFilings = D.filings.filter(f => f.status === 'Pending' || f.status === 'Draft').length;
  const unbilled = D.timeEntries.filter(t => !t.billed).reduce((s,t) => s + (t.hours||0), 0);
  return { active, upcomingDeadlines, openFilings, unbilled, total: state.matters.length };
}

// ---------- Modal ----------
function openModal(html) {
  $('modal-body').innerHTML = html;
  $('modal').hidden = false;
  // attach close
  $('modal').querySelectorAll('[data-close]').forEach(el => el.onclick = closeModal);
}
function closeModal() { $('modal').hidden = true; $('modal-body').innerHTML = ''; }

// ---------- View renderers ----------
function render() {
  const content = $('content');
  switch (state.view) {
    case 'overview': content.innerHTML = overviewView(); attachOverview(); break;
    case 'cases': content.innerHTML = casesView(); attachCases(); break;
    case 'files': content.innerHTML = filesView(); attachFiles(); break;
    case 'research': content.innerHTML = researchView(); attachResearch(); break;
    case 'calendar': content.innerHTML = calendarView(); attachCalendar(); break;
    case 'templates': content.innerHTML = templatesView(); attachTemplates(); break;
    case 'communications': content.innerHTML = communicationsView(); attachCommunications(); break;
    case 'directory': content.innerHTML = directoryView(); attachDirectory(); break;
  }
}

// ---------- Overview ----------
function overviewView() {
  const m = metrics();
  const q = state.query;
  let matters = state.matters.filter(mm => {
    if (state.filters.status !== 'all' && mm.status !== state.filters.status) return false;
    if (state.filters.type !== 'all' && mm.type !== state.filters.type) return false;
    if (state.filters.owner !== 'all' && mm.owner !== state.filters.owner) return false;
    if (q && !matchQuery(searchBlob(mm), q)) return false;
    return true;
  });
  const upcoming = D.calendar
    .filter(c => new Date(c.date) >= D.NOW)
    .sort((a,b) => new Date(a.date)-new Date(b.date))
    .slice(0, 8);

  const statusOpts = [...new Set(state.matters.map(x=>x.status))];
  const typeOpts = [...new Set(state.matters.map(x=>x.type))];
  const ownerOpts = D.attorneys;

  return `
  <section class="banner">
    <div class="banner-icon">⚖</div>
    <div class="banner-text">
      <h1>Human powered. AI assisted technology</h1>
      <p>Fictional demo dashboard for ZiaFlow Legal. Counts are derived from synthetic records only. No live accounts, filings, or client data are connected.</p>
    </div>
  </section>

  <section class="metrics">
    <div class="metric"><div class="label">Active matters</div><div class="value">${m.active}</div><div class="sub">of ${m.total} total matters</div></div>
    <div class="metric"><div class="label">Upcoming deadlines</div><div class="value">${m.upcomingDeadlines}</div><div class="sub">next 30 days</div></div>
    <div class="metric"><div class="label">Open filings</div><div class="value">${m.openFilings}</div><div class="sub">pending or draft</div></div>
    <div class="metric"><div class="label">Unbilled hours</div><div class="value">${m.unbilled.toFixed(1)}</div><div class="sub">not yet billed</div></div>
  </section>

  <section class="overview-grid">
    <div class="panel">
      <div class="panel-head">
        <div><h2>Active matters</h2><p>Click a row to open the matter. Filter by status, type, or attorney.</p></div>
        <div class="filters">
          <select id="filter-status">${[['all','All statuses'],...statusOpts.map(s=>[s,s])].map(([v,l])=>`<option value="${esc(v)}" ${state.filters.status===v?'selected':''}>${esc(l)}</option>`).join('')}</select>
          <select id="filter-type">${[['all','All types'],...typeOpts.map(s=>[s,s])].map(([v,l])=>`<option value="${esc(v)}" ${state.filters.type===v?'selected':''}>${esc(l)}</option>`).join('')}</select>
          <select id="filter-owner">${[['all','All attorneys'],...ownerOpts.map(a=>[a.id,a.name])].map(([v,l])=>`<option value="${esc(v)}" ${state.filters.owner===v?'selected':''}>${esc(l)}</option>`).join('')}</select>
          <button class="btn primary" id="new-matter-btn">+ New matter</button>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Matter</th><th>Client</th><th>Type</th><th>Status</th><th>Next deadline</th><th>Attorney</th></tr></thead>
          <tbody>
            ${matters.length ? matters.map(mm => `
              <tr class="row-click" data-matter="${esc(mm.id)}">
                <td><strong>${esc(mm.title)}</strong><br><span style="color:var(--muted);font-size:11px">${esc(mm.id)}</span></td>
                <td>${esc(mm.client)}</td>
                <td>${esc(mm.type)}</td>
                <td><span class="badge ${badgeClass(mm.status)}">${esc(mm.status)}</span></td>
                <td>${mm.nextDeadline ? fmtDate(mm.nextDeadline) : '—'}</td>
                <td>${esc(D.attorneyName(mm.owner))}</td>
              </tr>`).join('') : `<tr><td colspan="6" class="empty">No matters match the current filters.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <div><h2>Upcoming deadlines</h2><p>Next scheduled items. Unverified dates are labeled.</p></div>
        <button class="btn" id="view-calendar-btn">View calendar</button>
      </div>
      <div class="panel-body">
        <ul class="deadlines">
          ${upcoming.map(c => `
            <li class="deadline-item">
              <div class="title">${esc(c.title)}</div>
              <div class="meta">${fmtDate(c.date)}${c.time ? ' · ' + esc(c.time) : ''} · ${esc(matterTitle(c.matterId))}</div>
              ${!c.verified ? '<div class="unverified">Unverified / fictional date</div>' : ''}
            </li>`).join('') || '<li class="empty">No upcoming items.</li>'}
        </ul>
      </div>
    </div>
  </section>`;
}

function attachOverview() {
  $('filter-status').onchange = (e) => { state.filters.status = e.target.value; render(); };
  $('filter-type').onchange = (e) => { state.filters.type = e.target.value; render(); };
  $('filter-owner').onchange = (e) => { state.filters.owner = e.target.value; render(); };
  $('new-matter-btn').onclick = () => openNewMatterModal();
  $('view-calendar-btn').onclick = () => setView('calendar');
  document.querySelectorAll('tr.row-click').forEach(tr => {
    tr.onclick = () => openMatter(tr.dataset.matter);
  });
}

// ---------- Cases ----------
function casesView() {
  if (state.selectedMatter) {
    const m = state.matters.find(x => x.id === state.selectedMatter);
    if (!m) { state.selectedMatter = null; return casesView(); }
    const docs = D.documentsForMatter(m.id);
    const exs = D.exhibitsForMatter(m.id);
    const cals = D.calendarForMatter(m.id);
    const fils = D.filingsForMatter(m.id);
    const comms = D.commsForMatter(m.id);
    const times = D.timeForMatter(m.id);
    return `
    <div class="detail">
      <div class="detail-head">
        <button class="btn" id="back-cases">← Back to cases</button>
        <h2>${esc(m.title)}</h2>
        <span class="badge ${badgeClass(m.status)}">${esc(m.status)}</span>
      </div>
      <div class="panel"><div class="panel-body">
        <div class="kv">
          <dt>Matter ID</dt><dd>${esc(m.id)}</dd>
          <dt>Client</dt><dd>${esc(m.client)}</dd>
          <dt>Type</dt><dd>${esc(m.type)}</dd>
          <dt>Jurisdiction</dt><dd>${esc(m.jurisdiction)}</dd>
          <dt>Court</dt><dd>${esc(m.court)}</dd>
          <dt>Opened</dt><dd>${fmtDate(m.opened)}</dd>
          <dt>Attorney</dt><dd>${esc(D.attorneyName(m.owner))}</dd>
          <dt>Priority</dt><dd>${esc(m.priority)}</dd>
          <dt>Next deadline</dt><dd>${m.nextDeadline ? fmtDate(m.nextDeadline) : '—'}</dd>
          <dt>Tags</dt><dd>${(m.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join(' ') || '—'}</dd>
        </div>
        <p style="margin-top:12px">${esc(m.summary)}</p>
      </div></div>

      <div class="panel">
        <div class="panel-head"><h2>Linked documents</h2></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Filed</th><th>Notes</th></tr></thead>
          <tbody>${docs.length ? docs.map(d=>`<tr><td>${esc(d.title)}</td><td>${esc(d.type)}</td><td><span class="badge ${badgeClass(d.status)}">${esc(d.status)}</span></td><td>${d.filedDate?fmtDate(d.filedDate):'—'}</td><td>${esc(d.notes)}</td></tr>`).join('') : '<tr><td colspan="5" class="empty">No linked documents.</td></tr>'}</tbody>
        </table></div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Exhibits &amp; custody</h2></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Label</th><th>Title</th><th>Review status</th><th>Custody notes</th></tr></thead>
          <tbody>${exs.length ? exs.map(e=>`<tr><td>${esc(e.label)}</td><td>${esc(e.title)}</td><td><span class="badge ${badgeClass(e.reviewStatus)}">${esc(e.reviewStatus)}</span></td><td>${esc(e.custodyNotes)}</td></tr>`).join('') : '<tr><td colspan="4" class="empty">No exhibits.</td></tr>'}</tbody>
        </table></div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Calendar items</h2></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Title</th><th>Type</th><th>Date</th><th>Status</th><th>Verified</th><th>Receipt</th></tr></thead>
          <tbody>${cals.length ? cals.map(c=>`<tr><td>${esc(c.title)}</td><td>${esc(c.type)}</td><td>${fmtDate(c.date)}${c.time?' · '+esc(c.time):''}</td><td><span class="badge ${badgeClass(c.status)}">${esc(c.status)}</span></td><td><span class="badge ${c.verified?'verified':'unverified'}">${c.verified?'Verified':'Unverified'}</span></td><td>${c.receiptRef||'—'}</td></tr>`).join('') : '<tr><td colspan="6" class="empty">No calendar items.</td></tr>'}</tbody>
        </table></div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Filings &amp; submissions</h2></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Document</th><th>Filed</th><th>Court</th><th>Method</th><th>Status</th><th>Receipt</th></tr></thead>
          <tbody>${fils.length ? fils.map(f=>`<tr><td>${esc(f.document)}</td><td>${f.filedDate?fmtDate(f.filedDate):'—'}</td><td>${esc(f.court)}</td><td>${esc(f.method)}</td><td><span class="badge ${badgeClass(f.status)}">${esc(f.status)}</span></td><td>${f.receiptRef||'—'}</td></tr>`).join('') : '<tr><td colspan="6" class="empty">No filings.</td></tr>'}</tbody>
        </table></div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Communications</h2></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Date</th><th>Channel</th><th>Direction</th><th>From → To</th><th>Subject</th></tr></thead>
          <tbody>${comms.length ? comms.map(c=>`<tr><td>${fmtDate(c.date)}</td><td>${esc(c.channel)}</td><td>${esc(c.direction)}</td><td>${esc(c.from)} → ${esc(c.to)}</td><td>${esc(c.subject)}</td></tr>`).join('') : '<tr><td colspan="5" class="empty">No communications.</td></tr>'}</tbody>
        </table></div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Time entries</h2></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Date</th><th>Attorney</th><th>Hours</th><th>Billed</th><th>Description</th></tr></thead>
          <tbody>${times.length ? times.map(t=>`<tr><td>${fmtDate(t.date)}</td><td>${esc(D.attorneyName(t.attorney))}</td><td>${t.hours}</td><td>${t.billed?'Yes':'No'}</td><td>${esc(t.description)}</td></tr>`).join('') : '<tr><td colspan="5" class="empty">No time entries.</td></tr>'}</tbody>
        </table></div>
      </div>
    </div>`;
  }

  // list view
  const q = state.query;
  let list = state.matters.filter(m => q ? matchQuery(searchBlob(m), q) : true);
  return `
  <div class="panel">
    <div class="panel-head">
      <div><h2>Cases</h2><p>Searchable list of matters. Click to open detail.</p></div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Matter</th><th>Client</th><th>Type</th><th>Status</th><th>Jurisdiction</th><th>Next deadline</th></tr></thead>
      <tbody>${list.length ? list.map(m=>`<tr class="row-click" data-matter="${esc(m.id)}"><td><strong>${esc(m.title)}</strong><br><span style="color:var(--muted);font-size:11px">${esc(m.id)}</span></td><td>${esc(m.client)}</td><td>${esc(m.type)}</td><td><span class="badge ${badgeClass(m.status)}">${esc(m.status)}</span></td><td>${esc(m.jurisdiction)}</td><td>${m.nextDeadline?fmtDate(m.nextDeadline):'—'}</td></tr>`).join('') : '<tr><td colspan="6" class="empty">No cases match.</td></tr>'}</tbody>
    </table></div>
  </div>`;
}
function attachCases() {
  const back = $('back-cases');
  if (back) back.onclick = () => { state.selectedMatter = null; render(); };
  document.querySelectorAll('tr.row-click').forEach(tr => { tr.onclick = () => openMatter(tr.dataset.matter); });
}

// ---------- Files & Evidence ----------
function filesView() {
  const q = state.query;
  const docs = D.documents.filter(d => q ? matchQuery(searchBlob(d) + ' ' + matterTitle(d.matterId), q) : true);
  const exs = D.exhibits.filter(e => q ? matchQuery(searchBlob(e) + ' ' + matterTitle(e.matterId), q) : true);
  return `
  <div class="panel">
    <div class="panel-head"><h2>Documents</h2><p>Linked documents across matters.</p></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Title</th><th>Matter</th><th>Type</th><th>Status</th><th>Filed</th><th>Size</th><th>Notes</th></tr></thead>
      <tbody>${docs.length ? docs.map(d=>`<tr><td>${esc(d.title)}</td><td>${esc(matterTitle(d.matterId))}</td><td>${esc(d.type)}</td><td><span class="badge ${badgeClass(d.status)}">${esc(d.status)}</span></td><td>${d.filedDate?fmtDate(d.filedDate):'—'}</td><td>${esc(d.size)}</td><td>${esc(d.notes)}</td></tr>`).join('') : '<tr><td colspan="7" class="empty">No documents match.</td></tr>'}</tbody>
    </table></div>
  </div>

  <div class="panel" style="margin-top:20px">
    <div class="panel-head"><h2>Exhibits &amp; custody notes</h2><p>Review status and chain-of-custody notes.</p></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Label</th><th>Matter</th><th>Title</th><th>Review status</th><th>Custody notes</th></tr></thead>
      <tbody>${exs.length ? exs.map(e=>`<tr><td>${esc(e.label)}</td><td>${esc(matterTitle(e.matterId))}</td><td>${esc(e.title)}</td><td><span class="badge ${badgeClass(e.reviewStatus)}">${esc(e.reviewStatus)}</span></td><td>${esc(e.custodyNotes)}</td></tr>`).join('') : '<tr><td colspan="5" class="empty">No exhibits match.</td></tr>'}</tbody>
    </table></div>
  </div>`;
}
function attachFiles() {}

// ---------- Research ----------
function researchView() {
  const q = state.query;
  const list = D.research.filter(r => q ? matchQuery(searchBlob(r), q) : true);
  return `
  <div class="panel">
    <div class="panel-head"><h2>Research &amp; library</h2><p>Reference register: case law, statutes, regulations, ordinances. Review status shows approval.</p></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Title</th><th>Type</th><th>Jurisdiction</th><th>Citation</th><th>Review status</th><th>Source</th><th>Last reviewed</th></tr></thead>
      <tbody>${list.length ? list.map(r=>`<tr>
        <td><strong>${esc(r.title)}</strong><br><span style="color:var(--muted);font-size:11px">${esc(r.summary)}</span></td>
        <td>${esc(r.type)}</td>
        <td>${esc(r.jurisdiction)}</td>
        <td>${esc(r.citation)}</td>
        <td><span class="badge ${badgeClass(r.reviewStatus)}">${esc(r.reviewStatus)}</span></td>
        <td><a href="${esc(r.sourceUrl)}" target="_blank" rel="noopener">Source link</a></td>
        <td>${fmtDate(r.lastReviewed)}</td>
      </tr>`).join('') : '<tr><td colspan="7" class="empty">No references match.</td></tr>'}</tbody>
    </table></div>
  </div>`;
}
function attachResearch() {}

// ---------- Calendar ----------
function calendarView() {
  const q = state.query;
  const upcoming = D.calendar
    .filter(c => new Date(c.date) >= D.NOW)
    .filter(c => q ? matchQuery(searchBlob(c) + ' ' + matterTitle(c.matterId), q) : true)
    .sort((a,b) => new Date(a.date)-new Date(b.date));
  const all = D.calendar
    .filter(c => q ? matchQuery(searchBlob(c) + ' ' + matterTitle(c.matterId), q) : true)
    .sort((a,b) => new Date(a.date)-new Date(b.date));
  const fils = D.filings.filter(f => q ? matchQuery(searchBlob(f) + ' ' + matterTitle(f.matterId), q) : true);
  return `
  <div class="panel">
    <div class="panel-head"><h2>Upcoming deadlines (list view)</h2><p>Fictional/unverified dates are labeled clearly.</p></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Title</th><th>Matter</th><th>Type</th><th>Date</th><th>Status</th><th>Verified</th><th>Receipt</th></tr></thead>
      <tbody>${upcoming.length ? upcoming.map(c=>`<tr>
        <td>${esc(c.title)}${!c.verified?' <span class="badge unverified">Unverified</span>':''}</td>
        <td>${esc(matterTitle(c.matterId))}</td>
        <td>${esc(c.type)}</td>
        <td>${fmtDate(c.date)}${c.time?' · '+esc(c.time):''}</td>
        <td><span class="badge ${badgeClass(c.status)}">${esc(c.status)}</span></td>
        <td><span class="badge ${c.verified?'verified':'unverified'}">${c.verified?'Verified':'Unverified'}</span></td>
        <td>${c.receiptRef||'—'}</td>
      </tr>`).join('') : '<tr><td colspan="7" class="empty">No upcoming items.</td></tr>'}</tbody>
    </table></div>
  </div>

  <div class="panel" style="margin-top:20px">
    <div class="panel-head"><h2>All calendar items</h2><p>Hearings, due dates, and deadlines. Fictional demo dates.</p></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Title</th><th>Matter</th><th>Type</th><th>Date</th><th>Status</th><th>Notes</th></tr></thead>
      <tbody>${all.length ? all.map(c=>`<tr>
        <td>${esc(c.title)}</td>
        <td>${esc(matterTitle(c.matterId))}</td>
        <td>${esc(c.type)}</td>
        <td>${fmtDate(c.date)}${c.time?' · '+esc(c.time):''}</td>
        <td><span class="badge ${badgeClass(c.status)}">${esc(c.status)}</span></td>
        <td>${esc(c.notes)}</td>
      </tr>`).join('') : '<tr><td colspan="6" class="empty">No items.</td></tr>'}</tbody>
    </table></div>
  </div>

  <div class="panel" style="margin-top:20px">
    <div class="panel-head"><h2>Submissions &amp; receipts</h2><p>Filing status and receipt references (read-only).</p></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Document</th><th>Matter</th><th>Filed</th><th>Court</th><th>Method</th><th>Status</th><th>Receipt</th></tr></thead>
      <tbody>${fils.length ? fils.map(f=>`<tr>
        <td>${esc(f.document)}</td>
        <td>${esc(matterTitle(f.matterId))}</td>
        <td>${f.filedDate?fmtDate(f.filedDate):'—'}</td>
        <td>${esc(f.court)}</td>
        <td>${esc(f.method)}</td>
        <td><span class="badge ${badgeClass(f.status)}">${esc(f.status)}</span></td>
        <td>${f.receiptRef||'—'}</td>
      </tr>`).join('') : '<tr><td colspan="7" class="empty">No submissions.</td></tr>'}</tbody>
    </table></div>
  </div>`;
}
function attachCalendar() {}

// ---------- Templates ----------
function templatesView() {
  const q = state.query;
  const list = D.templates.filter(t => q ? matchQuery(searchBlob(t), q) : true);
  return `
  <div class="panel">
    <div class="panel-head"><h2>Templates</h2><p>Previewable and downloadable sample motions, briefs, and other common legal documents. Fictional samples—review before use.</p></div>
    <div class="panel-body">
      <div class="template-grid">
        ${list.map(t => `
          <div class="template-card">
            <h3>${esc(t.title)}</h3>
            <div class="meta">${esc(t.type)} · ${esc(t.format.toUpperCase())}</div>
            <div style="font-size:12px;color:var(--muted)">${esc(t.notes)}</div>
            <div class="actions">
              <button class="btn" data-preview="${esc(t.id)}">Preview</button>
              <button class="btn primary" data-download="${esc(t.id)}">Download</button>
            </div>
          </div>`).join('') || '<p class="empty">No templates match.</p>'}
      </div>
    </div>
  </div>`;
}
function attachTemplates() {
  document.querySelectorAll('[data-preview]').forEach(b => {
    b.onclick = () => {
      const t = D.templates.find(x => x.id === b.dataset.preview);
      if (!t) return;
      openModal(`<h2 style="font-family:var(--serif);color:var(--navy)">${esc(t.title)}</h2><p style="color:var(--muted);font-size:12px">${esc(t.type)} · ${esc(t.format.toUpperCase())}</p><pre style="white-space:pre-wrap;font-size:13px;background:#f3ecdd;padding:14px;border-radius:8px;max-height:50vh;overflow:auto">${esc(t.preview)}</pre>`);
    };
  });
  document.querySelectorAll('[data-download]').forEach(b => {
    b.onclick = () => {
      const t = D.templates.find(x => x.id === b.dataset.download);
      if (!t) return;
      if (t.file) {
        const a = document.createElement('a');
        a.href = t.file;
        a.download = t.file.split('/').pop();
        document.body.appendChild(a); a.click(); a.remove();
      } else {
        const blob = new Blob([t.preview], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = t.title.replace(/[^a-z0-9]+/gi,'-').toLowerCase() + '.txt';
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
      }
    };
  });
}

// ---------- Communications ----------
function communicationsView() {
  const q = state.query;
  const list = D.communications.filter(c => q ? matchQuery(searchBlob(c) + ' ' + matterTitle(c.matterId), q) : true);
  return `
  <div class="panel">
    <div class="panel-head"><h2>Communications</h2><p>Fictional client and counsel correspondence (read-only). No sending.</p></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Matter</th><th>Channel</th><th>Direction</th><th>From</th><th>To</th><th>Subject</th><th>Read</th></tr></thead>
      <tbody>${list.length ? list.map(c=>`<tr data-comm="${esc(c.id)}" class="row-click"><td>${fmtDate(c.date)}</td><td>${esc(matterTitle(c.matterId))}</td><td>${esc(c.channel)}</td><td>${esc(c.direction)}</td><td>${esc(c.from)}</td><td>${esc(c.to)}</td><td>${esc(c.subject)}</td><td>${c.read?'Yes':'No'}</td></tr>`).join('') : '<tr><td colspan="8" class="empty">No communications match.</td></tr>'}</tbody>
    </table></div>
  </div>`;
}
function attachCommunications() {
  document.querySelectorAll('tr[data-comm]').forEach(tr => {
    tr.onclick = () => {
      const c = D.communications.find(x => x.id === tr.dataset.comm);
      if (!c) return;
      openModal(`<h2 style="font-family:var(--serif);color:var(--navy)">${esc(c.subject)}</h2><p style="color:var(--muted);font-size:12px">${fmtDate(c.date)} · ${esc(c.channel)} · ${esc(c.direction)}</p><p style="font-size:12px"><strong>From:</strong> ${esc(c.from)}<br><strong>To:</strong> ${esc(c.to)}<br><strong>Matter:</strong> ${esc(matterTitle(c.matterId))}</p><div style="white-space:pre-wrap;font-size:13px;background:#f3ecdd;padding:14px;border-radius:8px">${esc(c.body)}</div><p style="color:var(--muted);font-size:11px;margin-top:10px">Read-only. No reply or send action available in this demo.</p>`);
    };
  });
}

// ---------- Directory ----------
function directoryView() {
  const q = state.query;
  const list = D.courts.filter(c => q ? matchQuery(searchBlob(c), q) : true);
  return `
  <div class="cards-grid">
    ${list.map(c => `
      <div class="card">
        <h3>${esc(c.name)}</h3>
        <div class="meta">${esc(c.jurisdiction)}</div>
        <div class="kv" style="grid-template-columns:120px 1fr">
          <dt>Address</dt><dd>${esc(c.address)}</dd>
          <dt>Phone</dt><dd>${esc(c.phone)}</dd>
          <dt>Email</dt><dd>${esc(c.email)}</dd>
          <dt>Hours</dt><dd>${esc(c.hours)}</dd>
          <dt>Website</dt><dd><a href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.website)}</a></dd>
          <dt>Filing portal</dt><dd><a href="${esc(c.filingPortal)}" target="_blank" rel="noopener">${esc(c.filingPortal)}</a></dd>
          <dt>Notes</dt><dd>${esc(c.notes)}</dd>
        </div>
      </div>`).join('') || '<p class="empty">No courts match.</p>'}
  </div>
  <p style="color:var(--muted);font-size:11px;margin-top:16px">Read-only directory. Links open external sites; no filing submission is performed here.</p>`;
}
function attachDirectory() {}

// ---------- New matter modal ----------
function openNewMatterModal() {
  const ownerOpts = D.attorneys.map(a => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('');
  const typeOpts = ['Litigation','Corporate','Probate','Real Estate','IP','Employment','Family','Bankruptcy','Regulatory'].map(t=>`<option>${esc(t)}</option>`).join('');
  openModal(`
    <h2 style="font-family:var(--serif);color:var(--navy);margin:0 0 4px">New fictional matter</h2>
    <p style="color:var(--muted);font-size:12px;margin:0 0 14px">Creates a synthetic matter saved in this browser only. No external systems are touched.</p>
    <form id="new-matter-form">
      <div class="form-grid">
        <div class="full"><label class="field">Title</label><input type="text" name="title" required placeholder="e.g. Smith v. Acme Corp."></div>
        <div><label class="field">Client</label><input type="text" name="client" required></div>
        <div><label class="field">Type</label><select name="type">${typeOpts}</select></div>
        <div><label class="field">Status</label><select name="status"><option>Active</option><option>Pending</option><option>On hold</option></select></div>
        <div><label class="field">Priority</label><select name="priority"><option>High</option><option selected>Medium</option><option>Low</option></select></div>
        <div><label class="field">Attorney</label><select name="owner">${ownerOpts}</select></div>
        <div><label class="field">Jurisdiction</label><input type="text" name="jurisdiction" placeholder="e.g. N.D. Ill."></div>
        <div><label class="field">Court</label><input type="text" name="court" placeholder="e.g. N.D. Ill."></div>
        <div><label class="field">Next deadline</label><input type="date" name="nextDeadline"></div>
        <div class="full"><label class="field">Summary</label><textarea name="summary" placeholder="Brief synthetic description."></textarea></div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn" data-close="1">Cancel</button>
        <button type="submit" class="btn primary">Save matter</button>
      </div>
    </form>
  `);
  const form = $('new-matter-form');
  form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const nextIdNum = Math.max(...state.matters.map(m => parseInt(m.id.replace(/\D/g,''))||0)) + 1;
    const matter = {
      id: 'M-' + nextIdNum,
      title: fd.get('title'),
      client: fd.get('client'),
      type: fd.get('type'),
      status: fd.get('status'),
      jurisdiction: fd.get('jurisdiction') || 'Unspecified',
      court: fd.get('court') || 'N/A',
      opened: D.DEMO_AS_OF,
      owner: fd.get('owner'),
      priority: fd.get('priority'),
      nextDeadline: fd.get('nextDeadline') || null,
      summary: fd.get('summary') || '',
      tags: ['user-created']
    };
    state.matters.push(matter);
    saveMatters();
    closeModal();
    // update metrics by re-render overview
    if (state.view !== 'overview') setView('overview'); else render();
  };
}

// ---------- Wiring ----------
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => setView(btn.dataset.view));
});
$('global-search').addEventListener('input', (e) => {
  state.query = e.target.value.trim();
  render();
});
// modal backdrop close
$('modal').addEventListener('click', (e) => { if (e.target.dataset && e.target.dataset.close) closeModal(); });

// initial
setView('overview');
