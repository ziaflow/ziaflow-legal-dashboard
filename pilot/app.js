import {reviewTools} from './review.js';
const data=await fetch('/pilot/screens.json').then(r=>r.json());
const app=document.querySelector('#app'), panel=document.querySelector('#panel');
const byPath=new Map(data.screens.map(s=>[s.path,s]));
const byFrame=new Map(data.screens.map(s=>[s.id,s]));
const walk=n=>[n,...(n.children||[]).flatMap(walk)];
const nodes=new Map(data.screens.flatMap(s=>walk(s.frame)).map(n=>[n.id,n]));
const strings=n=>walk(n).filter(x=>x.text).map(x=>x.text.replace(/\s+/g,' ').trim());
const label=n=>strings(n).join(' ');
const make=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el};
const byId=id=>nodes.get('5:'+id);
// Keep the source frames intact on disk. Only the demo navigation is curated.
const modules=['/cases','/evidence','/queue','/research','/intake'].map(path=>byPath.get(path));
const menuScreens=[byPath.get('/'),...modules];
const menuName=s=>s.key==='home'?'Home':s.name;
const searchHint='Search demo modules and matters...';
function caption(node,text){
  node.text=text;
  node.lines=[[0,node.lines[0][1],text]];
}
for(const screen of data.screens){
  const aside=screen.frame.children.find(n=>n.name.startsWith('Aside'));
  const nav=walk(aside).find(n=>n.name==='Nav');
  const links=walk(nav).filter(n=>n.name==='Link');
  // The active row has no prototype target. Keep its authored highlight and icon.
  nav.children=menuScreens.map((s,index)=>{
    const row=links.find(n=>label(n)===menuName(s));
    row.box[0]=8;
    row.box[1]=16+index*38;
    row.menuPath=s.path;
    return row;
  });
  nav.demoMenu=true;
  const hint=walk(screen.frame).find(n=>n.text?.startsWith('Search matters, files'));
  caption(hint,searchHint);
}

// Reuse the Welcome cards, moving the review card into the vacant third column.
const directory=byId(1653);
const cards=directory.children.filter(card=>walk(card).some(n=>modules.includes(byFrame.get(n.to))));
cards.forEach((card,index)=>{
  const list=card.children[1];
  list.children=list.children.filter(n=>modules.includes(byFrame.get(n.to)));
  list.box[1]=62;
  list.children.forEach((row,i)=>row.box[1]=38*i);
  card.box=[directory.children[index].box[0],0,card.box[2],152];
  delete card.ink; // The original vector border is sized for the unfiltered grid.
  card.style.border='1px solid #d4d0ca';
});
directory.children=cards;
directory.box[3]=152;
const removedHeight=byId(1641).box[3]-directory.box[1]-directory.box[3];
for(const id of [1333,1341,1515,1516,1517,1641])byId(id).box[3]-=removedHeight;
for(const id of [1334,1506])byId(id).box[1]-=removedHeight;
byId(1642).children=byId(1642).children.filter(n=>n.id!=='5:1648');
byId(1553).children=byId(1553).children.filter(n=>n.id!=='5:1556');
caption(byId(1555),'Simulated activity · No live audit log');
caption(byId(1647),'Explore five modules with fictional data. No live services are connected.');
caption(byId(1662),'Browse sample matters and fictional inquiries.');
caption(byId(1697),'Inspect sample exhibits and illustrative citations.');
caption(byId(1760),'Human review');
caption(byId(1762),'Rehearse draft approval with simulated roles.');

const fixtures=[6158,6186,6215,6244,6273,6302].map(id=>{
  const [title,docket,client,,owner,practice,stage,date,action,status]=strings(byId(id));
  return {id,title,docket,client,owner,practice,stage,date,action,status};
});
const mobile=matchMedia('(max-width: 760px)');
let renderSerial=0,current,filters={},timer,selected;
function notice(message){
  const bar=document.querySelector('#status');
  bar.textContent=message;bar.hidden=false;clearTimeout(timer);
  timer=setTimeout(()=>bar.hidden=true,4500);
}
function open(title){
  const box=panel.querySelector('section');
  box.replaceChildren(make('small','Fictional demo · Internal only'),make('h2',title));
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  return box;
}
function button(text,fn,primary=false,disabled=false){
  const b=make('button',text);b.type='button';b.disabled=disabled;b.onclick=fn;
  if(primary)b.className='primary';return b;
}
function unavailable(title){
  const box=open(title||'Unavailable');
  box.append(make('p','Unavailable in this synthetic pilot. No live service is connected and no request was sent.'));
}
function go(path){
  if(sampleMode && !new URL(path,location.origin).searchParams.has('sample')){
    const next=new URL(path,location.origin); next.searchParams.set('sample','1'); path=next.pathname+next.search;
  }
  if(location.pathname+location.search!==path)history.pushState(null,'',path);
  panel.close();window.scrollTo(0,0);render();
}
const review=reviewTools({open,button,notice,go,refresh:()=>render(false)});
const production=document.body.hasAttribute('data-production');
const hosted=document.body.hasAttribute('data-hosted-intake');
const sampleMode=document.body.hasAttribute('data-sample-intake');
const sampleSearch='Find in sample records';
if(sampleMode){
  for(const [id,text] of [[6160,'DEMO-01 · Fictional intake'],[6162,'Awaiting matter match'],[6174,'Intake'],[6177,'—'],[6179,'Open message and documents'],[6182,'Sample']]){
    caption(byId(id),text);
  }
  const sampleAction=byId(6185);
  sampleAction.text='Open\nsample';
  sampleAction.lines[1]=[...sampleAction.lines[1].slice(0,2),'sample'];
  for(const {frame} of data.screens) {
    const hint=walk(frame).find(n=>n.text===searchHint);
    if(hint)caption(hint,sampleSearch);
  }
}
const intakeGo=path=>go(sampleMode?path+'?sample=1':path);
const intake=hosted||document.body.hasAttribute('data-local-intake')
  ? (await import(hosted?'/pilot-intake/client.js':'/local-intake/client.js')).intakeTools({
      open,button,go:intakeGo,make,panel,notice,refresh:()=>render(false),
      rename:(id,text)=>caption(byId(id),text)
    })
  : null;
function fixturePath(f){return f===fixtures[0]?'/matter':'/matter?case='+f.id}
function link(text,path){
  const a=make('a',text);
  const href=new URL(path,location.origin);
  if(sampleMode)href.searchParams.set('sample','1');
  a.href=href.pathname+href.search;
  a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();go(path)};
  return a;
}
function findScreen(){
  const box=open('Search the pilot'),search=make('input'),results=make('div');
  search.type='search';search.placeholder='Search modules and synthetic matters';
  const entries=[...menuScreens.map(s=>[s.key==='home'?'Welcome / Home':s.name,s.path]),...fixtures.map(f=>[f.title,fixturePath(f)])];
  search.oninput=()=>{
    const matches=entries.filter(([name])=>name.toLowerCase().includes(search.value.toLowerCase()));
    results.replaceChildren(...matches.map(([name,path])=>button(name,()=>go(path))));
    if(!matches.length)results.append(make('p','No matching screen or synthetic matter.'));
  };
  box.append(search,results);search.oninput();search.focus();
}
function summary(f){
  const card=make('section');card.className='summary';
  card.append(make('small','Synthetic matter · '+f.status),make('h2',f.title),make('p',f.docket));
  const list=make('dl');
  for(const [name,value] of [['Client',f.client],['Lead owner',f.owner],['Practice & stage',f.practice+' · '+f.stage],['Next action',f.date+' · '+f.action]])
    list.append(make('dt',name),make('dd',value));
  card.append(list,make('p','Evidence, drafts and review are unavailable for this synthetic matter.'),button('All matters',()=>go('/cases'),true));
  return card;
}
const extraLinks=new Map(Object.entries({
  1529:'/matter',1537:'/evidence',1545:'/queue',1593:'/matter',1605:'/queue',1617:'/evidence',
  5420:'/intake',5532:'/cases',5564:'/matter',5767:'/queue',5790:'/queue',
  6160:'/matter',6745:'/evidence',6779:'/queue',6804:'/cases',7191:'/matter',7193:'/evidence',8375:'/queue'
}).map(([k,v])=>['5:'+k,v]));
function destination(n){
  if(sampleMode&&['5:6160','5:6184'].includes(n.id))return '/intake';
  if(n.menuPath)return n.menuPath;
  if(n.to)return byFrame.get(n.to).path;
  if(extraLinks.has(n.id))return extraLinks.get(n.id);
  if(n.name==='Link'&&label(n)==='Open matter'){
    const fixture=fixtures.find(f=>walk(byId(f.id)).includes(n));
    if(fixture)return fixturePath(fixture);
  }
}
const policies=[1212,1221,1230,1239];
const tasks=[7540,7557,7574,7591,7608,7625];
const policyDraft=JSON.parse(sessionStorage.getItem('pilotDemoPolicies')||'{}');
const completed=new Set();
const tabs=[[6108,6110,6112,6114,6116],[5538,5540,5542,5544],[7525,7527,7529],[4884,4886,4889,4891]];
function applyFilters(){
  const q=(filters.query||'').toLowerCase();
  const rows=Array.from(app.querySelectorAll('[data-filterable]'));
  let visible=0,delta=0;
  for(const el of rows){
    const text=el.dataset.filterable;
    const ok=(!q||text.toLowerCase().includes(q))&&(!filters.category||filters.category.test(text))&&
      (!filters.owner||text.includes(filters.owner))&&(!filters.stage||text.includes(filters.stage));
    el.hidden=!ok;
    if(!ok)delta+=parseFloat(el.style.height)||0;
    else{visible++;el.style.translate='0 -'+delta+'px'}
  }
  if(rows.length&&!visible)notice('No matching synthetic records.');
}
function chooseTab(id){
  const group=tabs.find(t=>t.includes(id));
  const choice=label(byId(id));
  const matches={6116:/AI Review|Pending Client/,7527:/Court Rule|Court Filing/,7529:/A\. Rivera/,
    4886:/High Priority/,4889:/Unassigned/,4891:/Conflict Review/};
  filters.category=id===group[0]?null:matches[id]||new RegExp(choice,'i');
  for(const value of group){const e=app.querySelector('[data-node-id="5:'+value+'"]');if(e)e.dataset.on=String(id===value)}
  applyFilters();
}
function toggle(id,el){
  const next=el.getAttribute('aria-checked')!=='true';
  if(policies.includes(id))policyDraft[id]=next;
  else if(next)completed.add(id);else completed.delete(id);
  el.setAttribute('aria-checked',String(next));
}
function action(n){
  const id=Number(n.id.split(':')[1]), name=label(n);
  if(policies.includes(id)||tasks.includes(id))return e=>toggle(id,e.currentTarget);
  if(tabs.some(g=>g.includes(id)))return ()=>chooseTab(id);
  if(id===1068)return ()=>{sessionStorage.setItem('pilotDemoPolicies',JSON.stringify(policyDraft));notice('Saved simulated preferences in this tab. Review safeguards remain active.')};
  if(production&&[6584,7022,6586,7024,6652,6601,6657,7103,6788,7085,6773,8453].includes(id))
    return ()=>notice('Medical Specials is a separate preview rehearsal. Open the intake follow-up here.');
  if([6584,7022].includes(id))return ()=>review.change('paralegal');
  if([6586,7024].includes(id))return ()=>review.change('attorney');
  if(id===6652)return ()=>review.change('prepare');
  if([6601,6657,7103,6788].includes(id))return ()=>review.medical();
  if(id===7085)return ()=>review.state?.approved?review.medical():notice('No approved synthetic drafts.');
  if(id===7215)return ()=>unavailable('Audit notes');
  if([6773,8453].includes(id))return ()=>review.documentView();
  if([8422,8437,7196,7204].includes(id))return ()=>{
    const row=byId([8422,7196].includes(id)?8409:8424);
    const box=open(strings(row)[0]);box.append(make('p',strings(row).slice(1,-1).join(' · ')),make('p','Source excerpt unavailable. The custody record is synthetic.'));
  };
  if(id===7026)return ()=>open('Review policy').append(make('p','Only the simulated supervising attorney can approve a prepared revision for internal preview. Changing the draft invalidates that approval.'));
  if(id===7088||id===7083)return ()=>notice('Pending · I-10 Liability & Fault Chronology');
  if(intake&&[4793,7118].includes(id))return ()=>intake.show(id===7118);
  if(id===7118)return ()=>unavailable('Conflict & Intake Triage Memo');
  if(n.name==='Input'&&sampleMode&&name.startsWith(sampleSearch))return ()=>intake.searchSample();
  if(name.startsWith(searchHint)&&n.name==='Input')return findScreen;
  if(data.missing.includes(name)&&n.name==='Link')return ()=>unavailable(name);
  if(n.name.startsWith('Button')&&!n.name.includes(':shadow'))return ()=>unavailable(name==='3'?'Notifications':name||'Action unavailable');
}
function searchControl(n,el){
  const name=label(n);
  if(n.name==='Input'&&/^(Filter|Search)/.test(name)&&!name.startsWith(searchHint)){
    const input=make('input');input.type='search';input.placeholder=' ';input.setAttribute('aria-label',name);
    input.oninput=()=>{filters.query=input.value;applyFilters()};el.append(input);
  }
  if(['5:6120','5:6128'].includes(n.id)){
    const field=n.id==='5:6120'?'owner':'stage',select=make('select');
    select.setAttribute('aria-label',name);select.add(new Option(name,''));
    for(const value of new Set(fixtures.map(f=>f[field])))select.add(new Option(value,value));
    select.onchange=()=>{select.classList.toggle('changed',!!select.value);filters[field]=select.value;applyFilters()};el.append(select);
  }
}

// Text stays searchable. Baselines and advances come from the authored type layout.
const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
function ink(n,el){
  const canvas=svg('svg');canvas.classList.add('ink');
  canvas.setAttribute('width',n.box[2]);canvas.setAttribute('height',n.box[3]);
  for(const [index,color,odd] of n.ink||[]){
    const shape=svg('path');shape.setAttribute('d',data.paths[index]);shape.setAttribute('fill',color);
    if(odd)shape.setAttribute('fill-rule','evenodd');canvas.append(shape);
  }
  if(n.lines){
    const [family,style,size,color]=n.font;
    canvas.style.fontFamily='"'+family+'",'+(family.includes('Sans')?'Arial,sans-serif':'serif');
    canvas.style.fontSize=size+'px';
    canvas.style.fontWeight=style==='Bold'?700:style==='SemiBold'?600:400;
    if(style==='Italic')canvas.style.fontStyle='italic';
    for(const [x,y,value,width,positions] of n.lines){
      const line=svg('text');line.textContent=value;
      if(n.id==='5:1575'&&value.includes(fixtures[0].title)){
        const [before,after]=value.split(fixtures[0].title);
        const emphasis=svg('tspan');emphasis.textContent=fixtures[0].title;
        emphasis.setAttribute('fill','#fff');emphasis.setAttribute('font-weight','700');
        line.replaceChildren(before,emphasis,after);
      }
      line.style.whiteSpace='pre';line.style.fontVariantLigatures='none';
      line.setAttribute('fill',color||'#142836');line.setAttribute('y',y);
      line.setAttribute('x',positions?.length?positions.join(' '):x);
      if(!positions&&width>0){line.setAttribute('textLength',width);line.setAttribute('lengthAdjust','spacingAndGlyphs')}
      canvas.append(line);
    }
  }else canvas.setAttribute('aria-hidden','true');
  el.append(canvas);
}
function layer(n,interactive=true){
  const id=Number(n.id.split(':')[1]);
  const path=interactive&&destination(n),click=interactive&&!path&&action(n);
  const tag=n.name.startsWith('Aside')?'aside':n.name==='Header'?'header':n.name==='Main'?'main':n.name==='Nav'?'nav':n.name==='Heading 1'?'h1':'div';
  const el=path?link('',path):click?button('',click):make(tag);
  el.className='layer';el.dataset.nodeId=n.id;
  if(n.to)el.dataset.target=n.to;
  if(n.menuPath===current.path)el.setAttribute('aria-current','page');
  if(n.demoMenu){
    el.setAttribute('aria-label','Demo navigation');
    const note=make('p',sampleMode?'Fictional demo only. No sending, filing, or live services.':'Fictional data only. Actions are simulated. Intake, research and external services are disconnected.');
    note.className='demo-note';el.append(note);
  }
  if(path||click)el.setAttribute('aria-label',label(n)||n.name);
  if(click&&(policies.includes(id)||tasks.includes(id))){
    el.setAttribute('role','checkbox');
    const owner=Array.from(nodes.values()).find(a=>a.children?.includes(n));
    el.setAttribute('aria-label',policies.includes(id)?label(owner):'Complete task '+(tasks.indexOf(id)+1));
    el.setAttribute('aria-checked',String(policies.includes(id)?policyDraft[id]??true:completed.has(id)));
  }
  if(id===6657||id===7227)el.disabled=true;
  const [x,y,width,height]=n.box;
  Object.assign(el.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'},n.style);
  if(n.ink||n.lines)ink(n,el);
  if(/^(Row(?: |$)|ITEM \d|Task \d)/.test(n.name)&&n.name!=='Row header')el.dataset.filterable=label(n);
  const children=n.children||[];
  for(const child of (n.reverse?[...children].reverse():children))el.append(layer(child,interactive&&!path&&!click));
  if(interactive&&!path&&!click)searchControl(n,el);
  return el;
}
function desktop(screen){
  const frame=make('div');frame.className='frame';frame.dataset.nodeId=screen.id;
  frame.style.width='1280px';frame.style.height=Math.round(screen.frame.box[3])+'px';
  frame.style.backgroundColor=screen.frame.style.backgroundColor;
  for(const n of [...screen.frame.children].reverse()){
    if(selected&&!n.name.startsWith('Aside'))continue;
    frame.append(layer(n));
  }
  if(selected)frame.append(summary(selected));
  return frame;
}
function compact(screen){
  const box=make('div');box.className='compact';
  const menu=make('details'),nav=make('nav');
  menu.append(make('summary','☰   ZiaFlow  /  Legal'),nav);
  nav.setAttribute('aria-label','Demo navigation');
  for(const s of menuScreens)nav.append(link(menuName(s),s.path));
  box.append(menu,make('p','Fictional data · Simulated actions · No live services'),make('h1',selected?.title||screen.name));
  if(selected){box.append(summary(selected));return box}
  if(sampleMode)nav.append(button(sampleSearch,()=>intake.searchSample()));
  if(screen.key==='cases'){
    for(const f of fixtures){
      if(sampleMode&&f===fixtures[0]){
        const row=make('article');
        row.append(make('strong','DEMO-01 · Fictional intake'),make('p','Awaiting matter match'),link('Open sample','/intake'));
        box.append(row);
        continue;
      }
      const row=make('article');row.append(make('strong',f.title),make('p',f.docket),make('p',f.date+' · '+f.action),link('Open matter',fixturePath(f)));box.append(row);
    }
    return box;
  }
  if(!production&&['matter','queue','evidence'].includes(screen.key))box.append(button('Review Medical Specials',review.medical,true));
  if(screen.key==='home'){
    const directory=make('section');
    directory.setAttribute('aria-label','System Modules');
    for(const s of modules)directory.append(link(s.name,s.path));
    box.append(directory);
  }
  function block(n){
    if(n.id==='5:1641')return; // The five phone links replace the desktop directory.
    const path=destination(n),fn=action(n);
    if(path){box.append(link(label(n),path));return}
    if(fn&&n.name.startsWith('Button')){box.append(button(label(n)||n.name,fn,false,['5:6657','5:7227'].includes(n.id)));return}
    if(!strings(n).length)return;
    if(n.children?.length&&strings(n).length>10){n.children.forEach(block);return}
    const row=make('article');
    row.append(make('strong',strings(n)[0]),make('p',strings(n).slice(1).join(' · ')));
    for(const c of walk(n).slice(1)){
      const dest=destination(c),handler=action(c);
      if(dest)row.append(link(label(c),dest));
      else if(handler&&c.name.startsWith('Button'))row.append(button(label(c)||c.name,handler,false,['5:6657','5:7227'].includes(c.id)));
    }
    box.append(row);
  }
  const main=walk(screen.frame).find(n=>n.name==='Main');
  if(main)block(main);
  return box;
}
function syncReview(){
  const r=review.state;
  if(!r||selected)return;
  const get=id=>app.querySelector('[data-node-id="5:'+id+'"]');
  for(const id of [6584,6586,7022,7024]){
    const el=get(id);if(el&&r.attorney)el.dataset.on=String([6586,7024].includes(id));
  }
  if(r.prepared||r.attorney){
    const prep=get(6652);if(prep)prep.disabled=true;
    const replace=(id,value)=>{const el=get(id);if(!el)return;el.replaceChildren(make('span',value));const [family,style,size,color]=byId(id).font;Object.assign(el.style,{font:(style==='Regular'?400:600)+' '+size+'px/1.2 "'+family+'",sans-serif',color})};
    if(r.prepared){
      replace(6597,r.approved?'Approved for internal preview':'Attorney review required');
      replace(6599,r.instruction);replace(6622,'Redacted copy prepared');
      replace(6641,'Prepared · v1');replace(6647,r.copy);
      replace(6605,'Review copy');replace(6656,'Copy prepared');
      replace(7117,r.approved?'Approved':'Copy prepared');
      const approve=get(6657);
      if(approve&&r.attorney){
        approve.disabled=false;
        replace(6661,r.approved?'View approval':'Review for approval');
      }
      const head=get(6601);if(head)head.setAttribute('aria-label','Review copy');
    }
    if(r.attorney){
      replace(6650,'Simulated supervising attorney · Check the exact draft and sources in Review.');
      replace(7214,'Simulated supervising attorney · Review exact sources before approval.');
    }
  }
}
async function render(reset=true){
  delete app.dataset.ready;
  const renderId=++renderSerial;
  current=byPath.get(location.pathname)||byPath.get('/');
  const id=new URLSearchParams(location.search).get('case');
  selected=current.key==='matter'&&id?fixtures.slice(1).find(f=>String(f.id)===id):null;
  document.title=current.name+' · ZiaFlow Legal';
  if(reset)filters={};
  const strip=!sampleMode&&intake&&['cases','intake','evidence','queue'].includes(current.key)?await intake.bar(current.key):null;
  if(renderSerial!==renderId)return;
  app.replaceChildren(mobile.matches?compact(current):desktop(current));
  if(strip)app.prepend(strip);
  if(!selected&&['matter','queue','evidence'].includes(current.key)){
    try{if(!production&&!sampleMode){await review.load();syncReview()}}catch(err){notice(err.message)}
  }
  if(renderSerial===renderId)app.dataset.ready=current.id;
}
window.addEventListener('popstate',()=>{panel.close();render()});
window.addEventListener('keydown',e=>{
  if(e.key==='/'&&!panel.open&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();findScreen()}
});
window.addEventListener('unhandledrejection',e=>notice(e.reason?.message||'Service unavailable'));
mobile.addEventListener('change',()=>render());
await render();
