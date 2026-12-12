import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import handler from '../server.js';
import pilot from '../api/pilot.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const screens=JSON.parse(readFileSync(new URL('../pilot/screens.json',import.meta.url))).screens;

test('Linked screens, synthetic state and review controls',async t=>{
 const server=createServer(process.env.ROUTER_TEST?(req,res)=>{
   const path=new URL(req.url,'http://localhost');
   req.query={route:path.pathname.slice(1),revision:path.searchParams.get('revision')};
   req.url='/api/pilot';
   return pilot(req,res);
 }:handler).listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 t.after(()=>browser.close());
 const p=await browser.newPage({deviceScaleFactor:1});
 p.setDefaultTimeout(5500);
 const errors=[];
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 p.on('request',r=>{if(new URL(r.url()).origin!==base)errors.push(r.url())});
 const get=id=>p.locator('[data-node-id="5:'+id+'"]');
 const click=id=>get(id).click();
 async function visit(s){
   await p.setViewportSize({width:1280,height:Math.round(s.frame.box[3])});
   const res=await p.goto(base+s.path);
   assert.equal(res.status(),200);
   await p.locator('#app[data-ready="'+s.id+'"]').waitFor();
   await p.evaluate(()=>document.fonts.ready);
 }
 const graph=JSON.parse(readFileSync(new URL('./routes.json',import.meta.url)));
 const menu=['/','/cases','/evidence','/queue','/research','/intake'];
 const visible=new Set([...menu,'/matter']);
 const paths=locator=>locator.evaluateAll(els=>els.map(a=>a.pathname));
 const nav=p.getByRole('navigation',{name:'Demo navigation'});
 const checkMenu=async()=>{
   assert.deepEqual(await paths(nav.locator('a')),menu);
   for(const path of await paths(p.locator('#app a')))assert.ok(visible.has(path),path);
 };
 assert.equal(screens.length,16);
 assert.equal(graph.prototype.edges.length,246);
 const targets=process.env.CLICK_ALL?screens:screens.filter(s=>visible.has(s.path));
 for(const s of targets){
   await visit(s);
   await checkMenu();
   if(process.env.CAPTURE){
     mkdirSync(process.env.CAPTURE,{recursive:true});
     await p.screenshot({path:process.env.CAPTURE+'/'+s.key+'.png'});
   }
   const edges=graph.prototype.edges.filter(e=>e.from===s.id&&
     visible.has(graph.screens.find(d=>d.prototypeTarget===e.to).appPath));
   const expected=edges.map(n=>[n.source,n.to,graph.screens.find(d=>d.prototypeTarget===n.to).appPath].join(' ')).sort();
   const actual=await p.locator('a[data-target]').evaluateAll(els=>els.map(e=>[e.dataset.nodeId,e.dataset.target,e.getAttribute('href')].join(' ')).sort());
   if(actual.length!==expected.length)console.log(s.name,expected.filter(x=>!actual.includes(x)));
   assert.deepEqual(actual,expected);
   if(process.env.CLICK_ALL){
     for(const e of edges){
       await p.locator('a[data-node-id="'+e.source+'"]').click();
       await p.locator('#app[data-ready="'+e.to+'"]').waitFor();
       assert.equal(new URL(p.url()).pathname,graph.screens.find(d=>d.prototypeTarget===e.to).appPath);
       await p.goBack();
       await p.locator('#app[data-ready="'+s.id+'"]').waitFor();
     }
     console.log(s.key,edges.length,'links clicked');
   }
 }
 await visit(screens[0]);
 assert.deepEqual((await paths(get(1653).locator('a'))).sort(),menu.slice(1).sort());
 await p.getByRole('button',{name:/Search demo modules/}).click();
 const results=p.locator('dialog section button');
 assert.deepEqual((await results.allTextContents()).slice(0,6),['Welcome / Home','Cases & Matters',
   'Evidence & Exhibits','Human Review Queue','Research & Authorities','Client Intake']);
 assert.equal(await results.count(),12); // Home, five modules and six case records.
 await p.getByRole('searchbox').fill('Calendar');
 assert.equal(await results.count(),0);
 await p.getByRole('searchbox').fill('Research');
 await results.click();
 await p.locator('#app[data-ready="5:9388"]').waitFor();
 await p.keyboard.press('/');
 await p.getByRole('button',{name:'Welcome / Home'}).click();
 await p.getByRole('button',{name:'AI Help',exact:true}).click();
 await p.getByRole('dialog').getByText(/No live service/).waitFor();
 await p.keyboard.press('Escape');
 assert.equal((await p.request.get(base+'/data.js')).status(),404);
 await click(1577);await click(6184);
 await get(6601).waitFor();
 await click(6601);
 const dialog=p.getByRole('dialog');
 const btn=n=>dialog.getByRole('button',{name:n,exact:true});
 assert.ok(await btn('Simulate approval').isDisabled());
 await btn('EX-03, page 2').click();
 await dialog.getByText('Evidence access restricted').waitFor();
 await btn('Back to draft').click();
 await btn('Supervising Attorney').click();
 await btn('EX-03, page 2').click();
 await dialog.getByText('Restricted original',{exact:true}).waitFor();
 await btn('Back to draft').click();
 await btn('Paralegal').click();
 await btn('Prepare redacted copy').click();
 await dialog.getByText(/EX-03-RED v1/).first().waitFor();
 assert.ok(await btn('Simulate approval').isDisabled());
 assert.equal((await p.request.post(base+'/simulation/actions/approveq')).status(),403);
 await btn('Supervising Attorney').click();
 await btn('Simulate approval').click();
 await btn('Open watermarked packet preview').click();
 await dialog.getByText(/NOT FOR FILING OR SENDING/).waitFor();
 assert.deepEqual((await dialog.locator('li strong').allTextContents()).map(x=>x.split(' · ')[0]),
   ['EX-01','EX-02','EX-03-RED']);
 await btn('Back to draft').click();
 await btn('Simulate draft edit').click();
 await dialog.getByText(/Revision 2/).first().waitFor();
 assert.equal(await btn('Open watermarked packet preview').count(),0);
 assert.equal(await p.evaluate(async()=> (await fetch('/simulation/preview')).status),409);
 await btn('Reset demo').click();
 await dialog.getByText(/Revision 1/).first().waitFor();
 await dialog.getByText(/Simulated paralegal/).first().waitFor();
 assert.ok(await btn('Simulate approval').isDisabled());
 assert.ok(await btn('Prepare redacted copy').isEnabled());
 await p.keyboard.press('Escape');
 await visit(screens.find(s=>s.key==='cases'));
 await get(6136).locator('input').fill('Sonoran');
 assert.equal(await p.locator('[data-filterable]:visible').count(),1);
 await get(6136).locator('input').fill('');
 await click(6112);
 assert.equal(await p.locator('[data-filterable]:visible').count(),2);
 await click(6108);
 for(const id of [6213,6242,6271,6300,6329]){
   await click(id);await p.locator('.summary').waitFor();
   assert.doesNotMatch(await p.locator('.summary').innerText(),/Morales|EX-03/);
   await p.getByRole('button',{name:'All matters',exact:true}).click();
 }
 await visit(screens.find(s=>s.key==='settings'));
 await click(1212);await click(1068);await p.reload();
 await get(1212).waitFor();assert.equal(await get(1212).getAttribute('aria-checked'),'false');
 await visit(screens.find(s=>s.key==='tasks'));
 await click(7529);
 assert.equal(await p.locator('[data-filterable]:visible').count(),1);
 await click(7557); assert.equal(await get(7557).getAttribute('aria-checked'),'true');
 await p.setViewportSize({width:375,height:1080});
 for(const s of process.env.CLICK_ALL?screens:[screens[0],screens.find(s=>s.key==='queue')]){
   await p.goto(base+s.path);
   await p.locator('.compact summary').click();
   await checkMenu();
   if(s.key==='home')assert.deepEqual(await paths(p.locator('.compact section[aria-label] a')),menu.slice(1));
   await p.locator('.compact h1').waitFor();
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),s.key);
 }
 await p.goto(base+'/matter');
 await p.getByRole('button',{name:'Review Medical Specials'}).click();
 await dialog.getByText(/Revision 1/).first().waitFor();
 await p.keyboard.press('Escape');
 await p.locator('.compact').waitFor();
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);
});
