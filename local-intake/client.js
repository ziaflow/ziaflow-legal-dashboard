const hosted = document.body.hasAttribute('data-hosted-intake');
const sampleMode = document.body.hasAttribute('data-sample-intake');
const fixture = sampleMode ? (await import('/pilot-intake/sample-fixture.js')).inquiry : null;
const root = hosted ? '/pilot-intake/' : '/local-intake/';
const style = document.createElement('link');
style.rel = 'stylesheet';
style.href = root+'intake.css';
document.head.append(style);

export function intakeTools({open, button, go, make, panel, notice, refresh, rename}) {
  let active = Boolean(fixture), sourceQuery = '';
  const sampleSources = fixture?.sources.map(({id,title,fact})=>({id,title,fact}));
  const sampleReview = fixture ? {
    item:'sample-review', summary:sampleSources, draft:fixture.draft, status:'unsent'
  } : null;
  rename(4796, hosted?'Open inquiry':'Open sample');
  rename(7125, 'DEMO-01 · Intake follow-up');
  rename(7123, hosted?'Unsent only':'Local only');
  rename(7130, 'Review only');
  if (sampleMode) {
    rename(7121, 'Unsent');
    rename(7132, '3 sample sources');
  }

  async function request(path, data) {
    if(fixture){
      if(path==='inquiry') return {id:fixture.id,subject:fixture.subject,sources:sampleSources,review:sampleReview};
      if(path.startsWith('source/')){
        const source=fixture.sources.find(({id})=>path==='source/'+id);
        return source ? {title:source.title,content:source.text} : null;
      }
      return null; // Sample mode has no API writes, login or session.
    }
    const response = await fetch(root + path, data === undefined ? {} : {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
    });
    if (response.status===403) {
      active=false;
      return {denied:true};
    }
    if (response.status===401 || (!hosted && response.status===404)) {
      active = false;
      return null;
    }
    if (response.status===409) return response.json();
    if (!response.ok) throw Error('Intake unavailable. Try again from Client Intake.');
    return response.json();
  }

  function login() {
    const box = open(hosted?'Reviewer sign-in':'Local reviewer sign-in');
    const form = make('form');
    const email=make('input');
    if (hosted) {
      email.type='email';
      email.id='reviewer-email';
      email.autocomplete='username';
      email.required=true;
      const address=make('label','Email');
      address.htmlFor=email.id;
      form.append(address,email);
    }
    const input = make('input');
    input.type = 'password';
    input.required = true;
    input.autocomplete = 'off';
    input.id = 'local-password';
    const label = make('label',hosted?'Password':'Disposable local password');
    label.htmlFor = input.id;
    const error = make('p');
    error.setAttribute('role','alert');
    const submit = make('button','Sign in');
    submit.className = 'primary';
    form.append(label,input,submit,error);
    box.append(make('p',hosted?'Sign in with a Zia Legal demo account. Use synthetic data only.':'Fixture account “reviewer” · Local SQLite only. Never enter a real account password.'),form);
    (hosted?email:input).focus();
    form.onsubmit = async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const result = await request('login',hosted?{email:email.value.trim(),password:input.value}:{name:'reviewer',password:input.value});
        if (!result || result.denied) {
          error.textContent = hosted?'Sign-in failed. Check your demo credentials.':'Local sign-in failed. Check the disposable password.';
          return;
        }
        panel.close();
        await refresh();
      } catch {
        error.textContent='Sign-in is unavailable. Try again later.';
      } finally {
        input.value = '';
        submit.disabled = false;
      }
    };
  }

  async function logout() {
    await request('logout',{});
    active = false;
    panel.close();
    panel.querySelector('section').replaceChildren();
    await refresh();
  }

  async function source(ref, from) {
    const result = await request('source/' + ref.id);
    if (!result || result.denied) {
      panel.close();
      await refresh();
      return notice('Source unavailable. Check your reviewer access.');
    }
    const box = open(result.title);
    const excerpt = make('blockquote',result.content);
    excerpt.className = 'intake-text';
    const back = from === 'search' ? 'Back to search' : from === 'evidence' ? 'Back to inquiry sources' : from === 'review' ? 'Back to review' : 'Back to inquiry';
    box.append(excerpt,button(back,()=>from === 'search' ? searchSample() : from === 'evidence' ? showSources() : show(from === 'review')));
  }

  function searchSample() {
    const box = open('Find in sample records');
    const input = make('input');
    input.type = 'search';
    input.id = 'sample-source-search';
    input.value = sourceQuery;
    const label = make('label','Search the inquiry and attachments');
    label.htmlFor = input.id;
    const status = make('p');
    status.setAttribute('role','status');
    const results = make('ul');
    const renderMatches = () => {
      sourceQuery = input.value;
      const terms = sourceQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const hits = fixture.sources.filter(source=>terms.every(term=>
        (source.title+' '+source.text).toLowerCase().includes(term)));
      status.textContent = terms.length === 0 ? 'Showing all three sample records.' :
        hits.length ? hits.length+(hits.length===1?' matching record.':' matching records.') :
        'No matching records. Try another word; the demo does not infer missing facts.';
      results.replaceChildren(...hits.map(ref=>{
        const item=make('li');
        item.append(button(ref.title,()=>source(ref,'search')));
        const matchedLine = ref.text.split('\n').find(line=>line.trim() &&
          terms.some(term=>line.toLowerCase().includes(term)));
        if(matchedLine)item.append(make('p',matchedLine));
        return item;
      }));
    };
    input.addEventListener('input',renderMatches);
    box.append(make('p','Searches the three fictional records only. No web or legal research.'),label,input,status,results);
    renderMatches();
    input.focus();
  }

  async function showSources() {
    const record = await request('inquiry');
    if (!record || record.denied) return refresh();
    const box = open(record.id + ' · Inquiry sources');
    box.append(make('p','Synthetic intake documents. The possible matter match has not been confirmed.'));
    for (const ref of record.sources) box.append(button(ref.title,()=>source(ref,'evidence')));
    box.append(button('Return to Client Intake',()=>go('/intake')));
  }

  async function show(queue) {
    if (!active) return login();
    const record = await request('inquiry');
    if (!record || record.denied) {
      await refresh();
      return login();
    }
    const {review, sources} = record;
    if (queue && !review) return go('/intake');
    if (!queue) {
      const message = await request('source/message');
      if (!message || message.denied) return login();
      const box = open(record.subject);
      const body = make('blockquote',message.content);
      body.className = 'intake-text';
      box.append(make('strong',record.id + ' · ' + message.title),body,make('h3','Two synthetic attachments'));
      for (const ref of sources.filter(s=>s.id !== 'message')) box.append(button(ref.title,()=>source(ref,'inquiry')));
      box.append(make('p','The sample uses a prewritten summary and follow-up. A possible matter match still needs attorney review. Nothing will be sent.'));
      if (review) box.append(button('View in Human Review Queue',()=>go('/queue'),true));
      else box.append(button('Prepare for attorney review',async event=>{
        const prepare = event.currentTarget;
        prepare.disabled = true;
        try {
          const saved = await request('prepare',{});
          if (!saved || saved.denied) return login();
          go('/queue');
        } finally {
          prepare.disabled = false;
        }
      },true));
      return;
    }
    const box = open(record.id + ' · Intake follow-up');
    box.append(make('small',sampleMode?'Sample review · Prewritten':('Awaiting attorney review · ' + review.item.slice(0,8))),make('h3','Intake summary'));
    for (const ref of review.summary) {
      const row = make('div');
      row.className = 'intake-citation';
      row.append(make('span',ref.fact),button(ref.title,()=>source(ref,'review')));
      box.append(row);
    }
    const draft = make('blockquote',review.draft);
    draft.className = 'intake-text';
    box.append(make('h3','Follow-up · Unsent'),draft,
      make('small','Prewritten demo draft · Potential matter match unresolved · Sending disabled'),
      make('p'),button('Return to Client Intake',()=>go('/intake')));
    if (!hosted && !sampleMode) {
      const state = await request('packet/inspect',{});
      if (!state?.fingerprint) return login();
      const editor = make('textarea');
      editor.setAttribute('aria-label','Synthetic follow-up draft');
      editor.value = review.draft;
      const authority = make('input');
      authority.setAttribute('aria-label','Synthetic authority');
      authority.value = state.authority;
      box.append(make('h3','Internal synthetic packet · Revision '+state.revision),editor,authority,
        make('p',state.reasons.join(' ') || (state.approved?'Approved':'Ready for reviewer approval')));
      box.append(button('Save revision',async()=>{
        const result = await request('packet/edit',{revision:state.revision,draft:editor.value,authority:authority.value});
        if (result?.blocked) notice(result.blocked);
        await show(true);
      }));
      const act = button(state.approved?'Download internal packet':'Approve revision',async()=>{
        if (!state.approved) {
          const result = await request('packet/approve',{fingerprint:state.fingerprint});
          if (result?.blocked) notice(result.blocked);
          return show(true);
        }
        const response = await fetch(root+'packet/export',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({fingerprint:state.fingerprint})});
        if (!response.ok) return show(true);
        const url = URL.createObjectURL(await response.blob());
        const link = make('a','Download');
        link.href=url;
        link.download='DEMO-01-internal.json';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      });
      act.disabled=Boolean(state.reasons.length);
      const dirty=()=>{act.disabled=true;};
      editor.oninput=dirty;
      authority.oninput=dirty;
      box.append(act);
    }
  }

  async function bar(key) {
    let record;
    try {
      record = await request('inquiry');
    } catch {
      notice(hosted?'Could not load the inquiry. Reload to try again.':'Could not load the local inquiry. Check the loopback server and reload.');
    }
    active = Boolean(record && !record.denied);
    const queued = Boolean(record?.review);
    rename(7121, !active ? 'Sign in' : queued ? 'Unsent' : 'Not queued');
    rename(7132, queued ? '3 sources · Review pending' : hosted?'Synthetic sample':'Local sample');
    const strip = make('section');
    strip.className = 'intake-strip';
    strip.setAttribute('aria-label','Synthetic intake');
    const info = make('div');
    const queue = key === 'queue';
    const evidence = key === 'evidence';
    const cases = key === 'cases';
    info.append(make('small',sampleMode?'Fictional walkthrough · No account or live records':hosted?'Synthetic intake · No delivery':'Local fixture · SQLite · No delivery'),
      make('strong',record?.denied?'Signed in · Access denied for this matter':!active ? 'Sign in to review the synthetic intake' :
        queue && !queued ? 'No drafts awaiting review' :
        queue ? 'DEMO-01 · Intake follow-up · Unsent' :
        evidence ? 'DEMO-01 · Inquiry sources' :
        cases ? 'DEMO-01 · Intake awaiting matter match' : 'DEMO-01 · ' + record.subject));
    strip.append(info);
    if (record?.denied) strip.append(button('Sign out',logout));
    else if (!active) strip.append(button('Sign in as reviewer',login,true));
    else {
      const nav = make('nav');
      nav.setAttribute('aria-label','DEMO-01 workflow');
      for (const [step, path, label] of [
        ['cases','/cases','Cases & Matters'],
        ['intake','/intake','Client Intake'],
        ['evidence','/evidence','Inquiry sources'],
        ['queue','/queue','Human Review Queue']
      ]) {
        const item = make('a',label);
        item.href = sampleMode ? path+'?sample=1' : path;
        if (step === key) item.setAttribute('aria-current','page');
        item.onclick = event => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          go(path);
        };
        nav.append(item);
      }
      strip.append(button(cases ? 'Open DEMO-01 intake' :
        evidence ? 'View inquiry sources' : queue ? queued ? 'Review follow-up' : 'Go to Client Intake' : 'Open message',
      ()=>cases ? go('/intake') : evidence ? showSources() : show(queue),true));
      if(sampleMode)strip.append(button('Find in sample records',searchSample));
      else strip.append(button('Sign out',logout));
      strip.append(nav);
    }
    return strip;
  }

  return {bar,show,searchSample};
}
