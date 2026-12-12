import handler from '../server.js';

// Every preview request passes through the same allowlist as the local app.
export default function pilot(req,res) {
  const url=new URL(req.url,'http://localhost');
  const route=req.query?.route??url.searchParams.get('route');
  if(typeof route==='string') {
    const revision=req.query?.revision??url.searchParams.get('revision');
    req.url='/'+route+(typeof revision==='string'?'?revision='+encodeURIComponent(revision):'');
  } else if(url.pathname==='/api/pilot') req.url='/';
  return handler(req,res);
}
