import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';

// Synthetic-only prototype. A signed browser session keeps demo state across
// server instances. It is not a durable matter-access or revocation system.
const cookieName = 'zf_morales_demo';
const remote = Boolean(process.env.VERCEL);
const signingKey = process.env.MORALES_DEMO_SIGNING_KEY || (remote ? '' : randomBytes(32).toString('hex'));
const roles = new Set(['paralegal', 'attorney']);
const fixtures = Object.freeze({
  'EX-01': Object.freeze({ revision: 1, title: 'Incident summary', content: 'The fictional intake note records a delivery.' }),
  'EX-02': Object.freeze({ revision: 1, title: 'Delivery receipt', content: 'The fictional delivery receipt supports the draft timeline.' }),
  'EX-03-RED': Object.freeze({ revision: 1, title: 'Prepared copy of the billing summary', content: 'The fictional billing summary records an assessment. Private fields are omitted in this prewritten demo copy.' }),
});
const ids = Object.freeze(Object.keys(fixtures));
const drafts = ['The fictional delivery record and billing summary support the review note.', 'Updated demo draft: the fictional billing summary supports that an assessment occurred.'];
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const signature = value => createHmac('sha256', signingKey).update(value).digest('base64url');
const version = s => createHash('sha256').update(JSON.stringify({
  revision: s.rev,
  draft: drafts[(s.rev - 1) % drafts.length],
  exhibits: ids.map(id => [id, fixtures[id].revision, fixtures[id].content]),
  original: ['EX-03', 1],
  prepared: s.prepared,
})).digest('hex');
const fresh = () => ({ role: 'paralegal', rev: 1, prepared: false, approved: null, expires: Date.now() + 30 * 60_000 });
const approved = s => s.prepared && s.approved === version(s);

function load(req) {
  const raw = req.headers.cookie?.split(';').map(s => s.trim()).find(s => s.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  if (!raw || raw.length > 1400) return null;
  const [body, mac, extra] = raw.split('.');
  if (!body || !mac || extra !== undefined) return null;
  const actual = Buffer.from(mac);
  const expected = Buffer.from(signature(body));
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const state = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (!roles.has(state.role) || !Number.isSafeInteger(state.rev) || state.rev < 1 ||
      state.rev >= 100000 || typeof state.prepared !== 'boolean' ||
      !(state.approved === null || /^[a-f0-9]{64}$/.test(state.approved)) ||
      !Number.isSafeInteger(state.expires) || state.expires <= Date.now()) return null;
    return state;
  } catch {
    return null;
  }
}

function save(res, state) {
  const body = Buffer.from(JSON.stringify(state)).toString('base64url');
  res.setHeader('Set-Cookie', cookieName+'='+body+'.'+signature(body)+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=1800'+(remote ? '; Secure' : ''));
}

function send(res, status, body = '', headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Robots-Tag': 'noindex, nofollow',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    ...headers,
  });
  res.end(body);
}

const target = (view, localPath) => remote ? '/api/router?view='+view : localPath;
const form = (verb, label, disabled = false, revision = '') =>
  '<form method="post" action="'+target(verb, '/actions/'+verb)+(revision ? (remote ? '&amp;' : '?')+'version='+revision : '')+'"><button'+(disabled ? ' disabled' : '')+'>'+label+'</button></form>';
const css = `
:root{color:#242327;background:#f6f4f1;font:16px/1.55 system-ui,sans-serif;--accent:#8b243b}
*{box-sizing:border-box}body{margin:0}header{background:#27232a;color:white;padding:1rem clamp(1rem,5vw,4rem)}
header p{margin:0;font-size:.85rem;color:#eee}main{max-width:70rem;margin:2rem auto;padding:0 1rem 2rem}
h1{font:700 clamp(1.7rem,4vw,2.6rem)/1.2 Georgia,serif;margin:.3em 0}h2{font-size:1.12rem;margin:0 0 .6rem}
p,blockquote{overflow-wrap:anywhere}blockquote{margin:0 0 1rem;border-left:.25rem solid var(--accent);padding:.75rem 1rem;background:#faf7f7}
.eyebrow{font-weight:700;color:var(--accent);font-size:.84rem;text-transform:uppercase;letter-spacing:.09em}
.grid{display:grid;grid-template-columns:1.65fr 1fr;gap:1rem;align-items:start}.card{background:white;border:1px solid #ddd6d6;border-radius:.6rem;padding:1.2rem;margin-bottom:1rem}
.actions{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}.actions form{margin:0}
button{font:inherit;font-weight:650;min-height:44px;border:1px solid #732033;background:#732033;color:white;border-radius:.42rem;padding:.45rem .75rem;cursor:pointer}
button:disabled{background:#eee;color:#555;border-color:#aaa;cursor:default}a{color:#732033;text-underline-offset:.2em}a:focus-visible,button:focus-visible{outline:3px solid #155cc5;outline-offset:3px}.badge{color:#491628;background:#f7e7ea;padding:.35rem .65rem;display:inline-block;border-radius:.3rem;font-weight:700}
small{display:block}li{margin:.55rem 0}summary{cursor:pointer;font-weight:650}.watermark{color:#732033;font-weight:800;border:2px solid #732033;padding:.75rem;text-align:center}
@media(max-width:700px){main{margin:1.25rem auto}.grid{grid-template-columns:1fr}}
`;
function page(title, content) {
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | ZiaFlow Legal Pilot</title><style>'+css+'</style><header><strong>ZiaFlow Legal Pilot</strong><p>Fictional matter · Prototype · Role controls are simulated</p></header><main>'+content+'</main></html>';
}
const matterCSS = `
.matter{--ink:#141b22;--paper:#f4f2ee;--surface:#fcfbfa;--line:#d4d0ca;--bronze:#84532d;--muted:#43474c;background:var(--paper);color:var(--ink);font:16px/1.45 Georgia,serif}
.matter .shell{display:grid;grid-template-columns:244px minmax(0,1fr);min-height:100vh}
.matter .rail{background:#142836;color:#d5dde3}.matter .brand{display:flex;align-items:center;gap:8px;padding:15px 16px;background:#001320;color:#fcfbfa;font-size:20px}.matter .brand b{margin-left:auto;color:#e0af78;font-size:12px;letter-spacing:.1em}
.matter nav{padding:20px 8px}.matter nav a{display:block;padding:11px 8px;border-radius:4px;color:#e5edf4;text-decoration:none;min-height:44px}.matter nav a[aria-current]{background:#84532d;color:#fff}.matter nav small{padding:0 8px 7px;color:#b8c9d5;letter-spacing:.1em}
.matter .crumb{background:var(--surface);border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:8px 24px;flex-wrap:wrap;padding:12px 24px;color:var(--ink)}
.matter .crumb p,.matter p{margin:.35em 0 .65em;color:var(--muted)}.matter .crumb p{margin:0}
.matter main{margin:0 auto;padding:20px 24px 40px;max-width:1280px}.matter h1{font-size:clamp(1.6rem,3vw,2rem);margin:.25rem 0}.matter h2{font:700 1.25rem/1.3 Georgia,serif}.matter h3{font-size:1rem;margin:.4rem 0}
.matter .heading,.matter .leadrow,.matter .panelhead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px 20px;flex-wrap:wrap}.matter .heading{margin-bottom:20px}.matter .leadrow>div:first-child{flex:1 1 350px}.matter .controls{display:grid;justify-items:start;gap:8px}.matter .controls form{margin:0}.matter .role{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:8px}
.matter .eyebrow{color:#743e32;font-size:.78rem}.matter .badge{background:#f5e3de;color:#743e32;font-size:.84rem}.matter .badge.good{background:#e4eee1;color:#34533b}.matter .badge.demo{background:#faedcd;color:#664511}
.matter .card{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:17px;margin:0;min-width:0}.matter .review{border:1px solid #c57664;padding:clamp(15px,2vw,24px);margin-bottom:24px}.matter .review.ready{border-color:#688c69}
.matter .working{background:#f5f3f4;margin-top:16px;scroll-margin-top:12px}.matter .panelhead{border-bottom:1px solid var(--line);margin-bottom:16px;padding-bottom:9px}.matter .workgrid,.matter .footgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.matter .footgrid{margin-top:24px}.matter .note{padding:9px;background:#f5e3de99;border-radius:4px;color:#743e32}
.matter .action,.matter button{display:inline-flex;align-items:center;justify-content:center;gap:4px;text-align:left;min-height:44px;font:600 .9rem/1.2 system-ui,sans-serif;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:6px 12px;text-decoration:none;max-width:100%;white-space:normal}
.matter .primary,.matter button:not(:disabled):hover{background:var(--bronze);border-color:var(--bronze);color:#fff}.matter button:disabled{background:#efedee;color:#53575c;cursor:default}.matter .quiet{font: .82rem/1.4 system-ui,sans-serif;color:var(--muted)}.matter .icon{display:inline-block;vertical-align:middle;flex:none}.matter .exhibits{list-style:none;padding:0;margin:0}.matter .exhibits li{border-bottom:1px solid var(--line);padding:.5rem 0;margin:0}.matter .exhibits li:last-child{border:0}
@media(max-width:920px){.matter .shell{grid-template-columns:minmax(0,1fr)}.matter nav{display:flex;flex-wrap:wrap;gap:4px;padding:5px 8px}.matter nav small{display:none}.matter nav a{font-size:.9rem}.matter .crumb{padding:10px 16px}.matter main{padding:16px}}
@media(max-width:590px){.matter .workgrid,.matter .footgrid{grid-template-columns:minmax(0,1fr)}.matter .controls{width:100%;justify-items:stretch}.matter .action{justify-content:flex-start}.matter .heading .role{width:100%}}
`;
const iconPaths = new Map([
  ['brand', new URL('./assets/icon-brand.svg', import.meta.url)],
  ['32', new URL('./assets/icon-32.svg', import.meta.url)],
  ['33', new URL('./assets/icon-33.svg', import.meta.url)],
  ['34', new URL('./assets/icon-34.svg', import.meta.url)],
  ['35', new URL('./assets/icon-35.svg', import.meta.url)],
  ['36', new URL('./assets/icon-36.svg', import.meta.url)],
  ['37', new URL('./assets/icon-37.svg', import.meta.url)],
]);
const icon = id => '<img class="icon" alt="" src="'+target('icon-'+id, '/assets/icon-'+id+'.svg')+'">';
const actionLink = (href, label, glyph, primary = false) =>
  '<a class="action'+(primary?' primary':'')+'" href="'+href+'">'+(glyph?icon(glyph):'')+label+'</a>';

function home(s) {
  const isApproved = approved(s);
  const attorney = s.role === 'attorney';
  const status = isApproved ? 'Ready for internal preview' : 'Internal preview blocked';
  const heading = !s.prepared ? 'Redaction required: ER billing summary, page 2.'
    : isApproved ? 'Approved for internal preview.' : 'Attorney review required for this draft.';
  const next = !s.prepared ? 'Blocked by EX-03, page 2. Prepare a redacted copy before attorney review.'
    : isApproved ? 'Approval is tied to this draft revision and these exact exhibit versions.'
    : 'The prepared copy is ready. An attorney must approve this draft revision before preview.';
  const originalLink = target('original','/evidence/EX-03/page/2') + (remote ? '&amp;' : '?') + 'version=1';
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>Morales Matter Detail | ZiaFlow Legal Pilot</title><style>'+css+matterCSS+'</style><body class="matter">'+
    '<div class="shell"><aside class="rail"><div class="brand">'+icon('brand')+'<strong>ZiaFlow</strong><b>Legal</b></div>'+
    '<nav aria-label="Demo workspace"><small>WORKSPACE</small><a href="'+target('cases','/cases')+'" aria-current="page">Cases &amp; Matters</a>'+
    '<a href="#linked-exhibits">Evidence &amp; Exhibits</a><a href="#review-queue">Human Review Queue</a></nav></aside>'+
    '<div><header class="crumb"><strong>Cases &amp; Matters / Morales</strong><p class="quiet">Fictional matter · Prototype · Role controls are simulated</p></header>'+
    '<main><div class="heading"><div><span class="badge demo">Synthetic demo</span> <span class="badge'+(isApproved?' good':'')+'">'+status+'</span>'+
    '<h1>Morales v. Copper State Freight LLC</h1><p>Maricopa County Superior Court · Fictional matter</p></div>'+
    '<section class="role" aria-label="Prototype role selection"><p class="quiet">Simulated role: '+(attorney?'Attorney':'Paralegal')+'</p>'+
    '<div class="actions">'+form('paralegal','Use paralegal view',!attorney)+form('attorney','Use attorney view',attorney)+'</div></section></div>'+
    '<section id="review-queue" class="card review'+(isApproved?' ready':'')+'" aria-labelledby="review-title"><div class="leadrow"><div>'+
    '<div class="eyebrow">'+icon('32')+' '+(isApproved?'Review complete':'Next action · Gate blocker')+'</div>'+
    '<h2 id="review-title">'+heading+'</h2><p>'+next+'</p></div><div class="controls">'+
    actionLink('#redaction-review',isApproved?'Review prepared copy':'Review blocker','33',true)+
    actionLink(originalLink,'Inspect EX-03, page 2','34')+
    actionLink('#draft-review','Review draft and approval','35')+'</div></div>'+
    '<section id="redaction-review" class="card working" tabindex="-1" aria-labelledby="redaction-title"><div class="panelhead"><div>'+
    '<h2 id="redaction-title" class="eyebrow">Inline redaction review · Separate working copy</h2><p class="quiet">Prototype only. No real file modification, redaction, or external export.</p></div>'+
    '<span class="badge'+(s.prepared?' good':' demo')+'">'+(s.prepared?'Separate demo copy prepared':'Redacted copy: Not yet prepared')+'</span></div>'+
    '<div class="workgrid"><article class="card"><span class="eyebrow">Preserved original (read-only)</span><h3>EX-03 · ER billing summary</h3>'+
    '<p class="quiet">Page 2 flagged · Original untouched</p><p class="note">Original access is restricted to the simulated attorney. The original never enters the packet preview.</p></article>'+
    '<article class="card"><span class="eyebrow">Separate redacted copy</span><h3>EX-03-RED · Prepared billing summary</h3>'+
    '<p class="quiet">Separate from preserved original EX-03</p><p>'+(s.prepared?'EX-03-RED v1 · '+esc(fixtures['EX-03-RED'].content):'Prepare the prewritten demo copy to move to attorney review.')+'</p></article></div>'+
    '<p class="quiet">'+(attorney?'Attorney: review the exact draft and exhibit versions before approving.':'Paralegal: prepare the separate demo copy. Only the simulated attorney can approve.')+'</p>'+
    '<div class="actions">'+form('prepare',icon('36')+' Prepare redacted copy',s.prepared)+form('approve',icon('37')+' Approve exact version',!s.prepared||!attorney||isApproved,version(s))+
    (isApproved&&attorney?actionLink(target('preview','/preview'),'Preview internal packet',null,true):'')+'</div></section></section>'+
    '<div class="footgrid"><section id="linked-exhibits" class="card"><h2>Linked exhibits</h2><ul class="exhibits"><li>EX-01 · Incident summary</li><li>EX-02 · Delivery receipt</li>'+
    '<li><a href="'+originalLink+'">EX-03 · Restricted original, page 2</a></li><li>EX-03-RED · '+(s.prepared?'Separate demo copy prepared':'Not prepared')+'</li></ul></section>'+
    '<section id="draft-review" class="card"><h2>Linked draft · Revision '+s.rev+'</h2><h3>Medical Specials &amp; Damages Summary</h3>'+
    '<blockquote>'+esc(drafts[(s.rev-1)%drafts.length])+'</blockquote>'+actionLink(originalLink,'Draft citation: EX-03 v1, page 2, lines 1–2')+form('edit','Simulate a draft edit')+form('reset','Reset to seed fixture')+'</section></div>'+
    '<section class="footgrid"><details class="card"><summary>Ask the Workbench</summary><p>Authority search not available.</p></details></section>'+
    '</main></div></div></body></html>';
}

function notice(title, message) {
  return page(title, '<h1>'+esc(title)+'</h1><p>'+esc(message)+'</p><p><a href="'+target('home','/matter')+'">Back to Matter Detail</a></p>');
}

function postIsSameOrigin(req) {
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  if (!req.headers.origin) return true;
  try {
    const origin = new URL(req.headers.origin);
    return origin.host === req.headers.host && ['http:', 'https:'].includes(origin.protocol);
  } catch { return false; }
}

const views = new Map([
  ...Array.from(iconPaths.keys(), id => ['icon-'+id, '/assets/icon-'+id+'.svg']),
  ['cases', '/cases'], ['home', '/matter'], ['original', '/evidence/EX-03/page/2'], ['preview', '/preview'],
  ...['paralegal','attorney','edit','prepare','approve','reset'].map(action => [action,'/actions/'+action]),
]);

export default function handler(req, res, routeHint) {
  if (signingKey.length < 32) return send(res, 503, notice('Demo unavailable','The preview session key is not configured.'));
  const url = new URL(req.url, 'http://localhost');
  const view = url.searchParams.get('view') ?? req.query?.view;
  const path = typeof routeHint === 'string' ? routeHint
    : typeof view === 'string' ? views.get(view) ?? '/not-found'
    : url.pathname === '/api/router' || url.pathname === '/api/router.mjs' ? '/'
    : url.pathname;
  if (path === '/evidence/EX-03/page/2' && url.searchParams.has('version') && url.searchParams.get('version') !== '1')
    return send(res,404,notice('Unknown source version','Open the citation from the current draft.'));
  const assetId = req.method === 'GET' ? /^\/assets\/icon-(brand|3[2-7])\.svg$/.exec(path)?.[1] : null;
  if (assetId && iconPaths.has(assetId)) {
    return send(res, 200, readFileSync(iconPaths.get(assetId)), { 'Content-Type': 'image/svg+xml' });
  }
  if (req.method === 'GET' && path === '/cases') {
    return send(res, 200, page('Cases & Matters','<h1>Cases &amp; Matters</h1><p>Synthetic matters</p><a href="'+target('home','/matter')+'">Morales v. Copper State Freight LLC</a>'));
  }
  let s = load(req);
  if (req.method === 'GET' && (path === '/' || path === '/matter')) {
    if (!s) { s = fresh(); save(res, s); }
    return send(res, 200, home(s));
  }
  if (req.method === 'GET' && path === '/evidence/EX-03/page/2') {
    if (s?.role !== 'attorney') return send(res, 403, notice('Evidence access restricted','Use the simulated attorney role to inspect the original exhibit.'));
    return send(res, 200, page('EX-03 page 2','<span class="eyebrow">Restricted original · Fictional exhibit</span><h1>EX-03 · Page 2</h1><section class="card"><h2>Billing summary</h2><p>Fixture v1 · Page 2, lines 1–2</p><p>1. This fictional page represents a billing summary.<br>2. An assessment is recorded. The original is excluded from the internal packet.</p></section><p><a href="'+target('home','/matter')+'">Back to Matter Detail</a></p>'));
  }
  if (req.method === 'GET' && path === '/preview') {
    if (s?.role !== 'attorney') return send(res, 403, notice('Preview access restricted','Use the simulated attorney role to view an approved packet.'));
    if (!approved(s)) return send(res, 409, notice('Internal preview blocked','This exact draft and these exhibit versions must be approved.'));
    const content = ids.map(id => {
      const f = fixtures[id];
      return '<li><strong>'+id+' · '+esc(f.title)+'</strong> (revision '+f.revision+')<p>'+esc(f.content)+'</p></li>';
    }).join('');
    return send(res, 200, page('Internal packet preview','<p class="watermark">INTERNAL DEMO — NOT FOR FILING</p><h1>Internal packet preview</h1><p>Draft revision '+s.rev+' · Demo supervising attorney · Manifest '+version(s)+'</p><blockquote>'+esc(drafts[(s.rev - 1) % drafts.length])+'</blockquote><h2>Approved exhibits</h2><ul>'+content+'</ul><p><a href="'+target('home','/matter')+'">Back to Matter Detail</a></p>'));
  }
  if (req.method !== 'POST' || !path.startsWith('/actions/')) return send(res, 404, notice('Not found','That action or document is not part of the demo.'));
  if (!postIsSameOrigin(req) || !s) return send(res, 403, notice('Session unavailable','Open Matter Detail and start a new demo session.'));
  const action = path.slice('/actions/'.length);
  if (roles.has(action)) s.role = action;
  else if (action === 'reset') s = fresh();
  else if (action === 'edit') { if (s.rev >= 99999) return send(res,409,notice('Session complete','Start a new demo session.')); s.rev += 1; s.approved = null; }
  else if (action === 'prepare') { if (!s.prepared) { s.prepared = true; s.approved = null; } }
  else if (action === 'approve') {
    if (s.role !== 'attorney') return send(res,403,notice('Approval denied','Only the simulated attorney can approve this packet.'));
    if (!s.prepared) return send(res,409,notice('Approval blocked','Prepare the redacted copy first.'));
    if (url.searchParams.get('version') !== version(s)) return send(res,409,notice('Approval blocked','Reopen this draft and review the current manifest.'));
    s.approved = version(s);
  } else return send(res,404,notice('Not found','That action is not part of the demo.'));
  save(res, s);
  return send(res,303,'',{ Location: target('home','/matter') });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer(handler);
  server.listen(Number(process.env.PORT || 4181), '127.0.0.1', () => console.log('Morales demo: http://127.0.0.1:'+server.address().port));
}
