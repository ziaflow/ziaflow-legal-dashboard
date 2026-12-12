import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import handler from '../morales-demo/server.mjs';

test('walk through the isolated HTTP Morales demo', async t => {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:'+server.address().port;
  let cookie = '';
  const call = async (path, method = 'GET', headers = {}) => {
    const res = await fetch(url+path,{method,redirect:'manual',headers:{...(cookie ? {Cookie:cookie}:{}),...headers}});
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return res;
  };
  assert.equal((await call('/evidence/EX-03/page/2')).status,403);
  const home = await call('/');
  const html = await home.text();
  assert.match(html,/href="\/evidence\/EX-03\/page\/2\?version=1"/);
  assert.match(html,/Ask the Workbench/);
  assert.match(html,/Authority search not available/);
  assert.match(html,/Redaction required: ER billing summary, page 2/);
  assert.match(html,/Preserved original \(read-only\)/);
  assert.match(html,/Separate redacted copy/);
  assert.match(html,/href="#redaction-review"/);
  assert.match(html,/href="#draft-review"/);
  const icons = [...html.matchAll(/src="(\/assets\/icon-[^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(icons).size, 7);
  for (const path of icons) {
    const asset = await call(path);
    assert.equal(asset.status, 200);
    assert.equal(asset.headers.get('content-type'), 'image/svg+xml');
    assert.match(await asset.text(), /<svg/);
  }

  assert.equal((await call('/evidence/EX-03/page/2')).status,403);
  assert.equal((await call('/actions/prepare','POST')).status,303);
  assert.equal((await call('/actions/approve','POST')).status,403);
  assert.equal((await call('/actions/attorney','POST',{Origin:'https://external.invalid'})).status,403);
  assert.equal((await call('/actions/attorney','POST')).status,303);
  const original = await call('/evidence/EX-03/page/2');
  assert.equal(original.status,200);
  assert.match(await original.text(),/EX-03 · Page 2/);
  assert.equal((await call('/preview')).status,409);
  assert.equal((await call('/actions/approve?version=unknown','POST')).status,409);
  const review = await (await call('/matter')).text();
  const approveUrl = review.match(/action="(\/actions\/approve\?version=[a-f0-9]{64})"/)[1];
  assert.equal((await call(approveUrl,'POST')).status,303);
  const preview = await call('/preview');
  assert.equal(preview.status,200);
  assert.equal(preview.headers.get('content-disposition'),null);
  const packet = await preview.text();
  assert.match(packet,/INTERNAL DEMO — NOT FOR FILING/);
  assert.deepEqual([...packet.matchAll(/<li><strong>(EX-[^ ]+) ·/g)].map(m=>m[1]),['EX-01','EX-02','EX-03-RED']);
  assert.doesNotMatch(packet,/EX-03 · Page 2|Restricted original/);
  assert.equal((await call('/actions/edit','POST')).status,303);
  assert.equal((await call('/preview')).status,409);
  assert.equal((await call('/api/packet/export')).status,404);
});
