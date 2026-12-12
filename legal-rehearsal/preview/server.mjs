import { createServer } from 'node:http';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import templateBundle from './templates.mjs';
import assetBundle from './assets.mjs';

// Synthetic-only prototype. A signed browser session keeps demo state across
// server instances. It is not a durable matter-access or revocation system.
const cookieName = 'zf_morales_rehearsal';
const remote = Boolean(process.env.VERCEL);
const signingKey = process.env.MORALES_DEMO_SIGNING_KEY || (remote ? '' : randomBytes(32).toString('hex'));
const original = Object.freeze({
  id: 'EX-03', revision: 1, page: 2, title: 'Banner_ER_Billing_Summary.pdf',
  text: 'ER assessment recorded. Patient SSN [synthetic placeholder] · DOB [synthetic placeholder].',
});
const roles = new Set(['paralegal', 'attorney']);
const fixtures = Object.freeze({
  'EX-01': Object.freeze({ revision: 1, pinpoint: 'Page 3', title: 'AZ_DPS_Crash_Report_2025-1014.pdf', content: 'Synthetic crash report: the fictional incident is recorded on I-10 eastbound at MP 152.' }),
  'EX-02': Object.freeze({ revision: 1, pinpoint: 'Row 44', title: 'ELD_Telematics_Log_Unit408.csv', content: 'Synthetic ELD extract: Unit 408 appears in the fictional incident timeline.' }),
  'EX-03-RED': Object.freeze({ revision: 1, pinpoint: 'Page 2', title: 'Banner_ER_Billing_Summary_REDACTED_v1.pdf', content: 'ER assessment recorded. Identifiers omitted in this prewritten sample.' }),
});
const ids = Object.freeze(Object.keys(fixtures));
const drafts = ['The crash report and Unit 408 telematics describe the fictional incident timeline, and the ER billing summary records an assessment.', 'Revised draft: the fictional ER billing summary records an assessment. The crash report and telematics are background exhibits.'];
const draft = s => drafts[(s.rev - 1) % drafts.length];
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const signature = value => createHmac('sha256', signingKey).update(value).digest('base64url');
const version = s => createHash('sha256').update(JSON.stringify({
  run: s.run,
  revision: s.rev,
  draft: draft(s),
  prepared: s.prepared,
  exhibits: fixtures,
  original,
})).digest('hex');
const fresh = () => ({ run: randomBytes(16).toString('hex'), role: 'paralegal', rev: 1, prepared: false, approved: null, expires: Date.now() + 30 * 60_000 });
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
    if (typeof state.run !== 'string' || !/^[a-f0-9]{32}$/.test(state.run) || !roles.has(state.role) || !Number.isSafeInteger(state.rev) || state.rev < 1 ||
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
    'Content-Security-Policy': "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    ...headers,
  });
  res.end(body);
}

const target = (view, localPath) => remote ? '/api/router?view='+view : localPath;
const read = data => gunzipSync(Buffer.from(data,'base64')).toString();
const templates = Object.fromEntries(Object.entries(templateBundle).map(([name,data])=>[name,read(data)]));
const assetPaths = new Set(Object.keys(assetBundle));
const link = (href,label) => '<a class="demo-link" href="'+esc(href)+'">'+esc(label)+'</a>';
const htmlPage = (title, body) => '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | ZiaFlow Legal</title><link rel="stylesheet" href="/design.css"><main class="demo-doc">'+body+'</main></html>';
const legalHeading = 'Morales v. Copper State Freight LLC';
function render(name,s) {
  const attorney=s.role==='attorney', cleared=approved(s);
  const state=cleared?'Internal preview approved':'Internal preview blocked';
  const next=!s.prepared?'Blocked by EX-03, page 2. Prepare EX-03-RED to omit the identifying fields.':cleared?'This draft revision and exhibit set are approved for internal preview.':'Separate copy prepared. The simulated attorney must approve this revision and exhibit set.';
  const flags={PARA:!attorney,ATTY:attorney,PREPARED:s.prepared,NOAPPROVE:!s.prepared||!attorney||cleared};
  const actionPath=(verb, queue)=>{const route=verb+(queue?'q':'');return target(route,'/actions/'+route)+(verb==='approve'?(remote?'&':'?')+'revision='+version(s):'');};
  const values={
    REV:s.rev, ROLE:attorney?'Simulated supervising attorney':'Simulated paralegal',
    STATE:state, NEXT:next, SHORT:cleared?'Approved':'Blocked', DRAFT:draft(s),
    REVIEW:s.prepared?'Review copy':'Review blocker',
    MANIFEST:s.prepared?'EX-03-RED · v1 · Page 2':'EX-03-RED · Pending',
    DERIVATIVE:s.prepared?'EX-03-RED v1 · Page 2 · '+fixtures['EX-03-RED'].content:'EX-03-RED is pending. The restricted original is excluded.',
 TITLE:cleared?'Approved for internal preview':s.prepared?'Attorney review required':'Redaction required: ER billing summary, page 2.',
    COPY:s.prepared?'Separate copy prepared':'Not yet prepared',
    COPYNOTE:s.prepared?'The prewritten redacted demo copy is ready. The original has not been changed.':'Prepare the prewritten demo copy before requesting approval.',
    ROLEDESCRIPTION:attorney?'Simulated supervising attorney · Check the draft and EX-01 v1, EX-02 v1 and EX-03-RED v1 before approval.':'Simulated paralegal · You can prepare the separate sample. Only the supervising attorney can approve.',
    ORIGINAL:target('original','/evidence/EX-03/page/2'),
  };
  const reset = '<form method="post" style="display:inline-block;margin-inline-start:.75rem" action="'+esc(target('reset','/actions/reset'))+'"><button type="submit" class="demo-small">Reset demo</button></form>';
  let out=templates[name].replace(/ data-gate="@@([A-Z]+)@@"/g, (_,flag) => flags[flag]?(flag==='ATTY'||flag==='PARA'?' disabled aria-current="true"':' disabled'):'');
  out=out.replace(/@@([\w]+)@@/g,(_,key)=>{
    if(key==='PREVIEW')return (cleared&&attorney?link(target('preview','/preview'),'Open watermarked packet preview'):'')+reset;
    if(key.startsWith('ACTION_'))return esc(actionPath(key.slice(7), name==='queue'));
    if (!Object.hasOwn(values,key)) throw new Error('Unknown template field '+key);
    return esc(values[key]);
  });
  return out;
}
function notice(title,message,back='/') {
  return htmlPage(title,'<h1>'+esc(title)+'</h1><p>'+esc(message)+'</p><p>'+link(back,'Back to Matter Detail')+'</p>');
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
  ['home', '/'], ['evidence','/evidence.html'], ['queue','/review.html'], ['original', '/evidence/EX-03/page/2'], ['preview', '/preview'],
  ...['reset','paralegal','attorney','edit','prepare','approve','paralegalq','attorneyq','editq','approveq'].map(action => [action,'/actions/'+action]),
]);

export default function handler(req, res, routeHint) {
  if (process.env.VERCEL_ENV === 'production' || signingKey.length < 32) return send(res, 503, notice('Demo unavailable','The preview session key is not configured.'));
  const url = new URL(req.url, 'http://localhost');
  const view = url.searchParams.get('view') ?? req.query?.view;
  const path = typeof routeHint === 'string' ? routeHint
    : typeof view === 'string' ? view === 'css' ? '/design.css' : view === 'asset' ? '/assets/'+(url.searchParams.get('file')??req.query?.file??'') : views.get(view) ?? '/not-found'
    : url.pathname === '/api/router' || url.pathname === '/api/router.mjs' ? '/'
    : url.pathname;
  if (req.method === 'GET' && assetPaths.has(path)) {
    const [mime,data]=assetBundle[path];
    return send(res, 200, gunzipSync(Buffer.from(data,'base64')),{'Content-Type':mime});
  }
  let s = load(req);
  const screen={'/':'matter','/evidence.html':'evidence','/review.html':'queue'};
  if (req.method === 'GET' && Object.hasOwn(screen,path)) {
    if (!s) { s = fresh(); save(res, s); }
    return send(res, 200, render(screen[path],s));
  }
  if (req.method === 'GET' && path === '/evidence/EX-03/page/2') {
    if (s?.role !== 'attorney') return send(res, 403, notice('Evidence access restricted','Use the simulated attorney role to inspect the original exhibit.'));
    return send(res,200,htmlPage('EX-03 · Page 2',`
      <p>${legalHeading} · Simulated attorney</p>
      <h1>EX-03 · Page 2</h1>
      <p><strong>${esc(original.title)}</strong> · v1 · Synthetic original · Read only</p>
      <blockquote>${esc(original.text)}</blockquote>
      <h2>Restricted original</h2>
      <p>Identifying fields on page 2 block this original. It stays out of the preview.</p>
      <p>${s.prepared?'EX-03-RED v1 is a separate prewritten sample.':'Prepare EX-03-RED as a separate sample, then request simulated attorney approval.'}</p>
      <p>${link('/#redaction-review','Back to redaction review')} · ${link('/review.html#medical','Back to draft')} · ${link('/evidence.html','Evidence & Exhibits')}</p>
      <details><summary>Ask the Workbench</summary><p>Questions are off in this rehearsal. No request has been sent.</p></details>`));
  }
  if (req.method === 'GET' && path === '/preview') {
    if (s?.role !== 'attorney') return send(res, 403, notice('Preview access restricted','Use the simulated attorney role to view an approved packet.'));
    if (!approved(s)) return send(res, 409, notice('Internal preview blocked','This exact draft and these exhibit versions must be approved.'));
    const content = ids.map(id => {
      const f = fixtures[id];
      return '<li><strong>'+id+' · '+esc(f.title)+'</strong> (revision '+f.revision+', '+esc(f.pinpoint)+')<p>'+esc(f.content)+'</p></li>';
    }).join('');
    return send(res,200,htmlPage('Internal packet preview','<p class="demo-watermark">INTERNAL DEMO · NOT FOR FILING OR SENDING</p><p>'+legalHeading+'</p><h1>Medical Specials &amp; Damages Summary</h1><p>Draft revision '+s.rev+' · Simulated attorney approval · Preview only</p><p>'+esc(draft(s))+'</p><h2>Approved exhibits</h2><ul>'+content+'</ul><p>'+link('/review.html','Back to Human Review Queue')+'</p>'));
  }
  if (req.method !== 'POST' || !path.startsWith('/actions/')) return send(res, 404, notice('Not found','That action or document is not part of the demo.'));
  if (!postIsSameOrigin(req) || !s) return send(res, 403, notice('Session unavailable','Open Matter Detail and start a new demo session.'));
  const rawAction = path.slice('/actions/'.length);
  const queue = rawAction.endsWith('q');
  const action = queue ? rawAction.slice(0,-1) : rawAction;
  if (action === 'reset') s = fresh();
  else if (roles.has(action)) s.role = action;
  else if (action === 'edit') { if (s.rev >= 99999) return send(res,409,notice('Session complete','Start a new demo session.')); s.rev += 1; s.approved = null; }
  else if (action === 'prepare') { if (!s.prepared) { s.prepared = true; s.approved = null; } }
  else if (action === 'approve') {
    if (s.role !== 'attorney') return send(res,403,notice('Approval denied','Only the simulated attorney can approve this packet.'));
    if (!s.prepared) return send(res,409,notice('Approval blocked','Prepare the redacted copy first.'));
    if (url.searchParams.get('revision') !== version(s)) return send(res,409,notice('Draft changed','Review the current draft and approve the exact revision.'));
    s.approved = version(s);
  } else return send(res,404,notice('Not found','That action is not part of the demo.'));
  save(res, s);
  return send(res,303,'',{ Location: queue?'/review.html':'/' });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer(handler);
  server.listen(Number(process.env.PORT || 4181), '127.0.0.1', () => console.log('Morales demo: http://127.0.0.1:'+server.address().port));
}
