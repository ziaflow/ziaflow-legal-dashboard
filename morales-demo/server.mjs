import { createServer } from 'node:http';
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
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    ...headers,
  });
  res.end(body);
}

const target = (view, localPath) => remote ? '/api/router?view='+view : localPath;
const form = (verb, label, disabled = false) =>
  '<form method="post" action="'+target(verb, '/actions/'+verb)+'"><button'+(disabled ? ' disabled' : '')+'>'+label+'</button></form>';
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
function home(s) {
  const isApproved = approved(s);
  const attorney = s.role === 'attorney';
  const status = isApproved ? 'Ready for internal preview' : 'Internal preview blocked';
  const next = !s.prepared ? 'Blocked by EX-03, page 2. Prepare a redacted copy before attorney review.'
    : isApproved ? 'Approval is tied to this draft revision and these exact exhibit versions.'
    : 'The prepared copy is ready. An attorney must approve this draft revision before preview.';
  return page('Morales Matter Detail', '<span class="eyebrow">Matter Detail</span><h1>Morales Matter</h1><p>Follow a draft statement to its evidence and see what must happen before internal review.</p>'+
    '<section class="card"><h2>Simulated role: '+esc(attorney ? 'Attorney' : 'Paralegal')+'</h2><div class="actions">'+form('paralegal','Use paralegal view',!attorney)+form('attorney','Use attorney view',attorney)+'</div></section>'+
    '<div class="grid"><div><section class="card"><h2>Draft revision '+s.rev+'</h2><blockquote>'+esc(drafts[(s.rev - 1) % drafts.length])+'</blockquote><p><a href="'+target('original','/evidence/EX-03/page/2')+'">Inspect EX-03, page 2</a> · Original restricted to the simulated attorney</p>'+form('edit','Simulate a draft edit')+'</section>'+
    '<section class="card"><h2>Review and internal packet</h2><p class="badge">'+status+'</p><p>'+next+'</p><div class="actions">'+form('prepare','Prepare redacted copy',s.prepared)+form('approve','Approve exact version',!s.prepared||!attorney||isApproved)+(isApproved && attorney ? '<a href="'+target('preview','/preview')+'">Preview internal packet</a>' : '')+'</div></section></div>'+
    '<aside><section class="card"><h2>Evidence &amp; Exhibits</h2><ul><li>EX-01 · Incident summary</li><li>EX-02 · Delivery receipt</li><li>EX-03 · Restricted original</li><li>EX-03-RED · '+(s.prepared?'Separate demo copy prepared':'Not prepared')+'</li></ul></section>'+
    '<section class="card"><details><summary>Ask the Workbench</summary><p>Authority search not available.</p></details></section></aside></div>');
}

function notice(title, message) {
  return page(title, '<h1>'+esc(title)+'</h1><p>'+esc(message)+'</p><p><a href="/">Back to Matter Detail</a></p>');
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
  ['home', '/'], ['original', '/evidence/EX-03/page/2'], ['preview', '/preview'],
  ...['paralegal','attorney','edit','prepare','approve'].map(action => [action,'/actions/'+action]),
]);

export default function handler(req, res, routeHint) {
  if (signingKey.length < 32) return send(res, 503, notice('Demo unavailable','The preview session key is not configured.'));
  const url = new URL(req.url, 'http://localhost');
  const view = url.searchParams.get('view') ?? req.query?.view;
  const path = typeof routeHint === 'string' ? routeHint
    : typeof view === 'string' ? views.get(view) ?? '/not-found'
    : url.pathname === '/api/router' || url.pathname === '/api/router.mjs' ? '/'
    : url.pathname;
  let s = load(req);
  if (req.method === 'GET' && path === '/') {
    if (!s) { s = fresh(); save(res, s); }
    return send(res, 200, home(s));
  }
  if (req.method === 'GET' && path === '/evidence/EX-03/page/2') {
    if (s?.role !== 'attorney') return send(res, 403, notice('Evidence access restricted','Use the simulated attorney role to inspect the original exhibit.'));
    return send(res, 200, page('EX-03 page 2','<span class="eyebrow">Restricted original · Fictional exhibit</span><h1>EX-03 · Page 2</h1><section class="card"><h2>Billing summary</h2><p>This fictional page represents a billing summary. An assessment is recorded. The original is excluded from the internal packet.</p></section><p><a href="/">Back to Matter Detail</a></p>'));
  }
  if (req.method === 'GET' && path === '/preview') {
    if (s?.role !== 'attorney') return send(res, 403, notice('Preview access restricted','Use the simulated attorney role to view an approved packet.'));
    if (!approved(s)) return send(res, 409, notice('Internal preview blocked','This exact draft and these exhibit versions must be approved.'));
    const content = ids.map(id => {
      const f = fixtures[id];
      return '<li><strong>'+id+' · '+esc(f.title)+'</strong> (revision '+f.revision+')<p>'+esc(f.content)+'</p></li>';
    }).join('');
    return send(res, 200, page('Internal packet preview','<p class="watermark">INTERNAL DEMO · NOT FOR FILING OR SENDING</p><h1>Internal packet preview</h1><p>Draft revision '+s.rev+' · Simulated attorney approval</p><blockquote>'+esc(drafts[(s.rev - 1) % drafts.length])+'</blockquote><h2>Approved exhibits</h2><ul>'+content+'</ul><p><a href="/">Back to Matter Detail</a></p>'));
  }
  if (req.method !== 'POST' || !path.startsWith('/actions/')) return send(res, 404, notice('Not found','That action or document is not part of the demo.'));
  if (!postIsSameOrigin(req) || !s) return send(res, 403, notice('Session unavailable','Open Matter Detail and start a new demo session.'));
  const action = path.slice('/actions/'.length);
  if (roles.has(action)) s.role = action;
  else if (action === 'edit') { if (s.rev >= 99999) return send(res,409,notice('Session complete','Start a new demo session.')); s.rev += 1; s.approved = null; }
  else if (action === 'prepare') { if (!s.prepared) { s.prepared = true; s.approved = null; } }
  else if (action === 'approve') {
    if (s.role !== 'attorney') return send(res,403,notice('Approval denied','Only the simulated attorney can approve this packet.'));
    if (!s.prepared) return send(res,409,notice('Approval blocked','Prepare the redacted copy first.'));
    s.approved = version(s);
  } else return send(res,404,notice('Not found','That action is not part of the demo.'));
  save(res, s);
  return send(res,303,'',{ Location: '/' });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer(handler);
  server.listen(Number(process.env.PORT || 4181), '127.0.0.1', () => console.log('Morales demo: http://127.0.0.1:'+server.address().port));
}
