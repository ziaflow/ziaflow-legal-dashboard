import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import pilot from '../api/pilot.js';

test('preview sample opens the case, source and unsent draft without login or private API access', async t=>{
  Object.assign(process.env,{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'codex/legal-expense-ledger',PILOT_PUBLISHABLE_KEY:'sb_publishable_fixture'});
  const server=createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    url.searchParams.set('route',url.pathname.slice(1));
    req.url='/api/pilot?'+url.searchParams;
    return pilot(req,res);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  for(const width of [1280,375]){
    const page=await browser.newPage({viewport:{width,height:950}});
    const writes=[], privateReads=[];
    page.on('request',r=>{
      if(r.method()!=='GET') writes.push(r.method());
      if(/\/pilot-intake\/(inquiry|source|prepare|login)/.test(r.url()))privateReads.push(r.url());
    });
    const click=label=>page.getByRole('button',{name:label,exact:true}).click();
    await page.goto(base+'/cases?sample=1');
    assert.equal(await page.locator('.intake-strip').count(),0);
    if(width<760)await page.locator('.compact summary').click();
    await page.getByRole('button',{name:/^Find in sample records/}).first().click();
    const search=page.getByRole('searchbox',{name:'Search the inquiry and attachments'});
    await search.fill('mysterious nonexistent phrase');
    assert.match(await page.getByRole('dialog').getByRole('status').innerText(),/No matching records/);
    await search.fill('milepost');
    assert.equal(await page.getByRole('dialog').getByRole('listitem').count(),1);
    await click('Crash report · p. 1');
    assert.match(await page.getByRole('dialog').innerText(),/milepost 152/);
    await click('Back to search');
    assert.equal(await search.inputValue(),'milepost');
    await click('Close');
    await page.getByRole('link',{name:'Open sample',exact:true}).click();
    await page.getByRole('button',{name:/^Open inquiry/}).first().click();
    await click('Crash report · p. 1');
    assert.match(await page.getByRole('dialog').innerText(),/FICTIONAL CRASH REPORT/);
    await click('Back to inquiry');
    await click('Repair and medical expenses');
    const dialog = page.getByRole('dialog');
    assert.match(await dialog.innerText(), /Partial subtotal of verified payments · \$750\.00/);
    assert.match(await dialog.innerText(), /Missing record · Itemized hospital statement/);
    assert.match(await dialog.innerText(), /Prewritten follow-up · Unsent/);
    for (const [label, excerpt] of [
      ['Repair estimate · p. 1, item R1','RE-14'],
      ['Insurance remittance · p. 2, row 4','INS-17'],
      ['Explanation of benefits · p. 1, service M1','Emergency department service M1']
    ]) {
      await click(label);
      assert.ok((await dialog.locator('blockquote').innerText()).includes(excerpt));
      await click('Back to expenses');
    }
    await click('Back to inquiry');
    await click('View in Human Review Queue');
    await page.getByRole('button',{name:/DEMO-01 · Intake follow-up/}).first().click();
    assert.match(await page.getByRole('dialog').innerText(),/Follow-up · Unsent/);
    assert.match(await page.getByRole('dialog').innerText(),/prewritten/i);
    assert.equal(await page.getByRole('button',{name:'Sign in as reviewer'}).count(),0);
    assert.deepEqual(writes,[]);
    assert.deepEqual(privateReads,[]);
    await page.close();
  }
  assert.equal((await fetch(base+'/pilot-intake/inquiry')).status,404);
  process.env.VERCEL_GIT_COMMIT_REF='codex/legal-pilot-matter-workflow';
  assert.equal((await fetch(base+'/pilot-intake/inquiry')).status,401);
  assert.equal((await fetch(base+'/pilot-intake/sample-fixture.js')).status,200);
  process.env.VERCEL_ENV='production';
  assert.equal((await fetch(base+'/pilot-intake/sample-fixture.js')).status,404);
  assert.equal((await fetch(base+'/cases?sample=1')).status,503);
  process.env.VERCEL_GIT_COMMIT_REF='codex/legal-pilot-intake-review';
  assert.equal((await fetch(base+'/pilot-intake/sample-fixture.js')).status,404);
  assert.doesNotMatch(await (await fetch(base+'/cases?sample=1')).text(), /data-sample-intake/);
});
