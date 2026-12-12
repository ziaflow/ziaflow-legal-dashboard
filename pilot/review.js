// Use the unmodified PR #5 signed session, role checks and version-bound actions.
// Its HTML stays detached. Only text and the approval revision enter this UI.
export function reviewTools({open,button,notice,go,refresh}) {
  let state;
  const parse = html=>new DOMParser().parseFromString(html,'text/html');
  const endpoint = '/simulation/';
  async function load() {
    const response=await fetch(endpoint+'review.html');
    if(!response.ok) throw Error('The synthetic review service is unavailable.');
    const doc=parse(await response.text());
    const text=selector=>doc.querySelector(selector)?.textContent.trim()||'';
    const action=doc.querySelector('form[action*="approveq"]')?.getAttribute('action');
    const revision=action && new URL(action,location.origin).searchParams.get('revision');
    if(!revision)throw Error('No draft revision is available.');
    state={summary:text('.demo-state'),copy:text('[data-node-id="5:7181"]'),draft:text('.passage p'),
      instruction:text('[data-node-id="76:2"]'),approved:!!doc.querySelector('a[href*="preview"]'),
      attorney:!!doc.querySelector('[data-node-id="5:7024"][disabled]'),revision,
      prepared:text('[data-node-id="5:7181"]').includes('EX-03-RED v1'),
      disabled:!!doc.querySelector('[data-node-id="5:7227"][disabled]')};
    return state;
  }
  async function change(action,revision) {
    const url=endpoint+'actions/'+action+(revision?'?revision='+encodeURIComponent(revision):'');
    const res=await fetch(url,{method:'POST',redirect:'manual'});
    if(res.type!=='opaqueredirect'&&!res.ok) {
      notice(res.status===409?'Draft changed. Review the new revision.':'The current role cannot perform that action.');
      return;
    }
    await refresh();
    await medical();
  }
  async function documentView(preview=false){
    const res=await fetch(endpoint+(preview?'preview':'evidence/EX-03/page/2'));
    const doc=parse(await res.text()), title=doc.querySelector('h1')?.textContent||'Unavailable';
    const panel=open(title);
    for(const node of doc.querySelectorAll('main > p,main li,main blockquote,h2,details')){
      if(node.querySelector('a'))continue;
      panel.append(node.cloneNode(true));
    }
    panel.append(button('Back to draft',medical));
  }
  async function medical() {
    const current=await load();
    const box=open('Medical Specials & Damages Summary');
    const line=t=>{const p=document.createElement('p');p.textContent=t;box.append(p)};
    line(current.summary.replace('Reset demo','').replace('Open watermarked packet preview',''));
    box.append(button('Paralegal',()=>change('paralegal'),!current.attorney),
      button('Supervising Attorney',()=>change('attorney'),current.attorney));
    line(current.instruction);
    line(current.draft.replace(/EX-03, page 2$/,''));
    box.append(button('EX-03, page 2',()=>documentView(false)));
    line(current.copy);
    if(!current.prepared)line('Preparing the copy uses a separate prewritten sample. The original stays restricted.');
    else line('For internal preview only · EX-01 v1, EX-02 v1 and EX-03-RED v1.');
    if(!current.prepared)box.append(button('Prepare redacted copy',()=>change('prepare'),false,current.attorney));
    const approve=button('Simulate approval',()=>change('approveq',current.revision),true,current.disabled);
    box.append(approve);
    if(current.approved)box.append(button('Open watermarked packet preview',()=>documentView(true),true));
    box.append(button('Simulate draft edit',()=>change('editq')),button('Reset demo',()=>change('reset')),
      button('Evidence & Exhibits',()=>go('/evidence')),button('Human Review Queue',()=>go('/queue')));
  }
  return {load,medical,change,documentView,get state(){return state}};
}
