import handler from '../server.js';

// Every preview request passes through the same allowlist as the local app.
export default function pilot(req,res) {
  const url=new URL(req.url,'http://localhost');
  const route=req.query?.route??url.searchParams.get('route');
  if(typeof route==='string') {
    const revision=req.query?.revision??url.searchParams.get('revision');
    const params = new URLSearchParams();
    if(typeof revision==='string')params.set('revision',revision);
    if((req.query?.sample??url.searchParams.get('sample'))==='1')params.set('sample','1');
    req.url='/'+route+(params.size?'?'+params:'');
  } else if(url.pathname==='/api/pilot') req.url='/';
  return handler(req,res);
}
