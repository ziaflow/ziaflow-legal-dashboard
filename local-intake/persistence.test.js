import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:http';
import pilot from '../api/pilot.js';
import {enabled} from '../pilot-backend.js';
import {once} from 'node:events';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {startLocal} from './server.js';
import {inquiry} from './fixture.js';

test('local only · reviewer, draft and three exact sources survive a fresh session and database reopen', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'intake-smoke-'));
  const filename = join(dir, 'test.sqlite');
  const passwords = {reviewer:randomBytes(24).toString('hex'), other:randomBytes(24).toString('hex')};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  let server, page, base;
  const errors = [];
  const stop = async () => {
    if (!server?.listening) return;
    server.close();
    await once(server,'close');
  };
  t.after(async () => {
    await browser.close();
    await stop();
    rmSync(dir,{recursive:true,force:true});
  });
  const start = async (path, width) => {
    server = startLocal({filename,passwords});
    await once(server,'listening');
    base = 'http://127.0.0.1:' + server.address().port;
    const context = await browser.newContext({viewport:{width,height:970}});
    page = await context.newPage();
    page.setDefaultTimeout(4500);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if (new URL(r.url()).origin !== base) errors.push('External request')});
    await page.goto(base+path);
    await button('Sign in as reviewer').waitFor();
  };
  const button = name => page.getByRole('button',{name,exact:true});
  const click = name => button(name).click();
  const login = async () => {
    await click('Sign in as reviewer');
    await page.getByLabel('Disposable local password').fill(passwords.reviewer);
    await click('Sign in');
    await button('Sign out').waitFor();
  };
  const api = path => base + '/local-intake/' + path;
  const record = async () => (await page.request.get(api('inquiry'))).json();
  const post = (name,data={}) => page.request.post(api(name),{headers:{origin:base},data});

  await start('/cases',1280);
  assert.equal(await page.getByRole('navigation',{name:'DEMO-01 workflow'}).count(),0);
  assert.equal((await page.request.get(api('source/report'))).status(),401);
  assert.equal((await post('prepare')).status(),401);
  assert.equal((await post('login',{name:'reviewer',password:'invalid'})).status(),401);
  assert.equal((await page.request.get(api('fixture.js'))).status(),401);
  await login();
  assert.equal((await record()).review,undefined);
  assert.equal((await page.request.get(api('fixture.js'))).status(),404);
  assert.equal((await page.request.post(api('prepare'),{data:{},headers:{origin:'https://example.invalid'}})).status(),403);
  await click('Open DEMO-01 intake');
  await page.getByRole('navigation',{name:'DEMO-01 workflow'}).getByRole('link',{name:'Inquiry sources'}).click();
  await click('View inquiry sources');
  await click(inquiry.sources[1].title);
  assert.equal(await page.getByRole('dialog').locator('blockquote').textContent(),inquiry.sources[1].text);
  await click('Back to inquiry sources');
  await click('Return to Client Intake');
  await click('Open message');
  let dialog = page.getByRole('dialog');
  assert.equal(await dialog.locator('blockquote').textContent(),inquiry.sources[0].text);
  for (const ref of inquiry.sources.slice(1)) {
    await click(ref.title);
    await button('Back to inquiry').waitFor();
    assert.equal(await dialog.locator('blockquote').textContent(),ref.text);
    await click('Back to inquiry');
  }
  await click('Prepare for attorney review');
  await button('Review follow-up').waitFor();
  assert.equal(new URL(page.url()).pathname,'/queue');
  const saved = await record();
  assert.ok(saved.review.item);
  assert.equal(saved.review.status,'unsent');
  assert.equal(saved.review.draft,inquiry.draft);
  assert.deepEqual(await (await post('prepare')).json(),saved);
  await page.locator('[data-node-id="5:7118"]').click();
  await dialog.getByText('Follow-up · Unsent').waitFor();
  assert.equal(await dialog.locator('blockquote').textContent(),saved.review.draft);
  await click('Close');
  const old = (await page.context().cookies()).find(c=>c.name==='local_intake');
  assert.ok(old.httpOnly);
  await click('Sign out');
  await button('Sign in as reviewer').waitFor();
  assert.equal((await page.request.get(api('inquiry'),{headers:{cookie:'local_intake='+old.value}})).status(),401);
  assert.equal((await post('login',{name:'other',password:passwords.other})).status(),200);
  assert.equal((await page.request.get(api('inquiry'))).status(),404);
  assert.equal((await post('prepare',{reviewer:'reviewer'})).status(),404);
  for (const ref of inquiry.sources) assert.equal((await page.request.get(api('source/'+ref.id))).status(),404);
  await page.context().close();
  await stop();

  await start('/queue',375);
  dialog = page.getByRole('dialog');
  assert.equal((await page.request.get(api('inquiry'))).status(),401);
  await login();
  await click('Review follow-up');
  await dialog.getByText('Follow-up · Unsent').waitFor();
  assert.deepEqual(await record(),saved);
  assert.equal(await dialog.locator('blockquote').textContent(),saved.review.draft);
  assert.equal(await dialog.getByRole('button',{name:/send|file|approve/i}).count(),0);
  for (const ref of inquiry.sources) {
    await dialog.getByText(ref.fact,{exact:true}).waitFor();
    await click(ref.title);
    await button('Back to review').waitFor();
    assert.equal(await dialog.locator('blockquote').textContent(),ref.text);
    await click('Back to review');
  }
  await dialog.getByText('Follow-up · Unsent').waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click('Close');
  await click('Sign out');
  await button('Sign in as reviewer').waitFor();
  assert.deepEqual(errors,[]);
});

test('the ordinary Vercel adapter cannot serve the loopback fixture or API', async t => {
  const server = createServer(pilot).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const route = path => fetch('http://127.0.0.1:' + server.address().port + '/api/pilot?route=' + encodeURIComponent(path));
  for (const path of ['intake','queue']) {
    const response = await route(path);
    assert.equal(response.status,200);
    assert.doesNotMatch(await response.text(), /data-local-intake/);
  }
  for (const path of ['client.js','fixture.js','inquiry','source/report','source/discharge','prepare']) {
    assert.equal((await route('local-intake/' + path)).status,404);
  }
});

test('new workflow branch enables hosted intake in Preview only', t => {
  const vars = ['VERCEL_ENV','VERCEL_GIT_COMMIT_REF','PILOT_PUBLISHABLE_KEY'];
  const before = vars.map(k=>[k,process.env[k]]);
  t.after(()=>{for(const [key,value] of before) {
    if(value === undefined) delete process.env[key]; else process.env[key]=value;
  }});
  process.env.PILOT_PUBLISHABLE_KEY='sb_publishable_fixture';
  process.env.VERCEL_GIT_COMMIT_REF='codex/legal-pilot-matter-workflow';
  process.env.VERCEL_ENV='preview';
  assert.equal(enabled(),true);
  process.env.VERCEL_ENV='production';
  assert.equal(enabled(),false);
  process.env.VERCEL_GIT_COMMIT_REF='codex/legal-pilot-intake-review';
  assert.equal(enabled(),true);
  process.env.VERCEL_GIT_COMMIT_REF='unrelated';
  assert.equal(enabled(),false);
  process.env.VERCEL_ENV='preview';
  assert.equal(enabled(),false);
});
