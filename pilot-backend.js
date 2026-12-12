// Never discover a database from inherited Vercel integration settings.
const origin = 'https://efegbjgrkanqdkntihhz.supabase.co';
const matter = 'DEMO-01';
const cookie = '__Host-pilot_session';
const sources = [
  {
    "id": "message",
    "title": "Message · Elena Morales",
    "fact": "Elena Morales requests a consultation and says she does not yet have the ambulance paperwork."
  },
  {
    "id": "report",
    "title": "Crash report · p. 1",
    "fact": "The October 14, 2025 report lists Copper State Freight LLC and I-10 eastbound near milepost 152."
  },
  {
    "id": "discharge",
    "title": "Discharge note · p. 1",
    "fact": "The note records a same-day discharge. It does not confirm ambulance transport or charges."
  }
];
const draft = "Hello Elena,\n\nThank you for the crash report and discharge note. If you receive the ambulance run sheet, could you let us know whether it is available for review? Please hold the documents until we confirm a secure way to share them.\n\nThis inquiry is still under review. We have not confirmed representation.";

export function enabled() {
  const environment = process.env.VERCEL_ENV;
  const branch = process.env.VERCEL_GIT_COMMIT_REF;
  const approvedIntakeRelease = branch === 'codex/legal-pilot-intake-review' &&
    ['preview','production'].includes(environment);
  const workflowPreview = environment === 'preview' && branch === 'codex/legal-pilot-matter-workflow';
  return (approvedIntakeRelease || workflowPreview)
    && process.env.PILOT_PUBLISHABLE_KEY?.startsWith('sb_publishable_');
}

async function api(path, token, data) {
  const headers = {apikey:process.env.PILOT_PUBLISHABLE_KEY};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (data) headers['Content-Type'] = 'application/json';
  return fetch(origin + path, {
    method:data ? 'POST' : 'GET', headers, redirect:'error', cache:'no-store',
    body:data ? JSON.stringify(data) : undefined, signal:AbortSignal.timeout(9000)
  });
}

export async function handleIntake(req, res, path) {
  const reply = (status, value={}) => {
    res.writeHead(status, {'Content-Type':'application/json'});
    res.end(JSON.stringify(value));
  };
  const session = (value, age) => res.setHeader('Set-Cookie',
    cookie+'='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+age);
  const token = req.headers.cookie?.split(/; */).find(p=>p.startsWith(cookie+'='))?.slice(cookie.length+1);
  const post = req.method==='POST';
  if (post !== ['login','logout','prepare'].includes(path) || (!post && req.method!=='GET')) return reply(405);
  if (post && (req.headers.origin !== 'https://'+req.headers.host ||
      req.headers['content-type']?.split(';')[0]!=='application/json')) return reply(403);
  try {
    if (path==='login') {
      if (Number(req.headers['content-length'])>2048) return reply(413);
      let body=req.body;
      if (body===undefined) {
        body='';
        for await (const part of req) {
          body+=part;
          if (body.length>2048) return reply(413);
        }
      }
      if (typeof body==='string') body=JSON.parse(body);
      const {email,password}=body??{};
      if (typeof email!=='string'||typeof password!=='string'||!email||!password) return reply(400);
      const auth=await api('/auth/v1/token?grant_type=password',null,{email,password});
      if (!auth.ok) return reply(auth.status===429?429:401);
      const {access_token,expires_in}=await auth.json();
      if (!access_token||!expires_in) return reply(502);
      session(access_token, Math.min(3600,expires_in));
      return reply(200);
    }
    if (path==='logout') {
      session('',0);
      if (token) {
        const result=await api('/auth/v1/logout?scope=local',token,{});
        if (!result.ok && ![401,403,404].includes(result.status)) return reply(502);
      }
      return reply(200);
    }
    if (!token) return reply(401);
    const inbox=await api('/rest/v1/pilot_inbox?select=subject,message&matter=eq.'+matter,token);
    if (inbox.status===401) {session('',0);return reply(401)}
    if (!inbox.ok) return reply(502);
    const [row]=await inbox.json();
    if (!row) return reply(403,{denied:true});
    if (path.startsWith('source/')) {
      const ref=sources.find(s=>path==='source/'+s.id);
      if (!ref) return reply(404);
      if (ref.id==='message') return reply(200,{title:ref.title,content:row.message});
      const file=await api('/storage/v1/object/authenticated/pilot-demo-01/'+ref.id+'.txt',token);
      if (!file.ok) return reply(404);
      return reply(200,{title:ref.title,content:await file.text()});
    }
    if (path==='prepare') {
      const created=await api('/rest/v1/pilot_queue',token,{matter,summary:sources,draft});
      // The matter primary key makes retries and concurrent preparation idempotent.
      if (!created.ok && created.status!==409) return reply(502);
    } else if (path!=='inquiry') return reply(404);
    const queue=await api('/rest/v1/pilot_queue?select=item,summary,draft,status&matter=eq.'+matter,token);
    if (!queue.ok) return reply(502);
    const [review]=await queue.json();
    if (post && !review) return reply(502);
    return reply(200,{id:matter,subject:row.subject,sources:sources.map(({id,title})=>({id,title})),review});
  } catch {
    return reply(502);
  }
}
