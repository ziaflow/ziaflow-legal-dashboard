import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleIntake} from '../pilot-backend.js';
import {openStore} from './store.js';
import {inquiry} from './fixture.js';

test('hosted adapter and local store expose the same supported fixture and deny revoked access',async t=>{
  const local=openStore(':memory:');
  t.after(()=>local.close());
  const saved=local.prepare('reviewer');
  let allowed=true;
  const reads=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(options.headers.Authorization,'Bearer fixture-session');
    assert.equal(options.method,'GET');
    const path=new URL(url).pathname;
    reads.push(path);
    if (path==='/rest/v1/pilot_inbox') return Response.json(allowed?[{subject:inquiry.subject,message:inquiry.sources[0].text}]:[]);
    if (path==='/rest/v1/pilot_queue') return Response.json([saved.review]);
    const source=inquiry.sources.find(ref=>path==='/storage/v1/object/authenticated/pilot-demo-01/'+ref.id+'.txt');
    assert.ok(source);
    return new Response(source.text);
  });
  async function request(path,method='GET',cookie='__Host-pilot_session=fixture-session'){
    const req={method,headers:{cookie,host:'fixture.invalid',origin:'https://fixture.invalid','content-type':'application/json'}};
    const result={};
    await handleIntake(req,{
      writeHead(status){result.status=status;},
      end(body){result.body=JSON.parse(body);},
      setHeader(){}
    },path);
    return result;
  }
  assert.equal((await request('inquiry','GET','')).status,401);
  assert.deepEqual((await request('inquiry')).body,JSON.parse(JSON.stringify(saved)));
  for (const ref of inquiry.sources) {
    assert.deepEqual((await request('source/'+ref.id)).body,{...local.source('reviewer',ref.id)});
  }
  const state=local.packet('reviewer','inspect',{});
  assert.ok(local.packet('reviewer','export',state).blocked);
  for (const action of ['approve','edit','export']) {
    const result=await request('packet/'+action,'POST');
    assert.equal(result.status,405);
    assert.deepEqual(result.body,{});
  }
  allowed=false;
  for (const path of ['inquiry',...inquiry.sources.map(ref=>'source/'+ref.id)]) {
    reads.length=0;
    assert.deepEqual(await request(path),{status:403,body:{denied:true}});
    assert.deepEqual(reads,['/rest/v1/pilot_inbox']);
  }
  assert.equal(local.get('unassigned'),null);
  assert.equal(local.packet('unassigned','export',state),null);
});
