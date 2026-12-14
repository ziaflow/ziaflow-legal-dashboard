import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {enabled, handleIntake} from './pilot-backend.js';
import rehearsal from './legal-rehearsal/preview/server.mjs';

const read = path => readFileSync(new URL(path,import.meta.url));
const screens = read('./pilot/screens.json');
const pages = new Set(JSON.parse(screens).screens.map(s=>s.path));
const files = new Map([['/pilot/screens.json',['application/json',screens]]]);
for (const [file,type] of Object.entries({'ui.css':'text/css','app.js':'text/javascript','review.js':'text/javascript','court.png':'image/png'})) {
  files.set('/pilot/'+file,[type,read('./pilot/'+file)]);
}
for (const name of ['liberation400.ttf','liberation700.ttf','sans400.woff2','sans600.woff2','serif600.woff2']) {
  files.set('/fonts/'+name,['font/'+name.split('.')[1],read('./legal-rehearsal/assets/'+name)]);
}
const shell=read('./index.html');
const hostedPage=shell.toString().replace('<body>', '<body data-hosted-intake>');
const samplePage=hostedPage.replace('data-hosted-intake','data-hosted-intake data-sample-intake');
const sampleAsset='/pilot-intake/sample-fixture.js';
const sampleFixture=['text/javascript',read('./local-intake/fixture.js')];
const sampleAvailable=()=>process.env.VERCEL_ENV==='preview' &&
  ['codex/legal-pilot-matter-workflow','codex/legal-expense-ledger'].includes(process.env.VERCEL_GIT_COMMIT_REF);
const intakeAssets=new Map([
  ['/pilot-intake/client.js',['text/javascript',read('./local-intake/client.js')]],
  ['/pilot-intake/intake.css',['text/css',read('./local-intake/intake.css')]]
]);
export default function handler(req,res,page=shell) {
  const url = new URL(req.url,'http://localhost'), path=url.pathname;
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
  const sample=sampleAvailable();
  if(path===sampleAsset){
    if(!sample||!['GET','HEAD'].includes(req.method)){res.writeHead(404);return res.end('Unavailable');}
    res.writeHead(200,{'Content-Type':sampleFixture[0]});return res.end(sampleFixture[1]);
  }
  if(enabled()){
    if(path.startsWith('/pilot-intake/')&&!intakeAssets.has(path))
      return handleIntake(req,res,path.slice('/pilot-intake/'.length));
    page=process.env.VERCEL_ENV==='production'?hostedPage.replace('data-hosted-intake','data-hosted-intake data-production'):hostedPage;
    if(process.env.VERCEL_ENV==='production'&&path.startsWith('/simulation/')){
      res.writeHead(404);return res.end('Rehearsal is available only on its separate preview.');
    }
  } else if(process.env.VERCEL_ENV==='production'){res.writeHead(503);return res.end('Preview only');}
  if(sample && url.searchParams.get('sample')==='1')page=samplePage;
  if(path.startsWith('/simulation/')) {
    const operation=path.slice('/simulation'.length);
    if (/^\/(?:review\.html|evidence\/EX-03\/page\/2|preview|actions\/(?:attorney|paralegal|prepare|approveq|editq|reset))$/.test(operation))
      return rehearsal(req,res,operation);
  }
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
  const file=pages.has(path)?['text/html',page]:files.get(path)??((enabled()||sample)?intakeAssets.get(path):null);
  if(!file){res.writeHead(404);return res.end('Unavailable');}
  res.writeHead(200,{'Content-Type':file[0]});res.end(file[1]);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  createServer(handler).listen(Number(process.env.PORT||4180),'127.0.0.1',()=>console.log('Legal Pilot ready on loopback'));
