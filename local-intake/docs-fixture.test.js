import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readDocsFixture} from './docs-fixture.js';

test('manual Docs gateway accepts only the pinned separate synthetic row and passage',async()=>{
  const passage='Fictional training passage';
  const manifest={document:'mock-doc',table:'mock-table',row:'mock-row',fixtureColumn:'label',passageColumn:'excerpt',
    digest:createHash('sha256').update(passage).digest('hex')};
  const cells={label:'DOCS-SYNTHETIC-ONLY',excerpt:passage};
  const row={document:manifest.document,table:manifest.table,row:manifest.row,cells};
  const imported=await readDocsFixture(manifest,async request=>{
    assert.deepEqual(request,{document:row.document,table:row.table,row:row.row,columns:['label','excerpt']});
    return row;
  });
  assert.equal(imported.exportable,false);
  assert.equal(imported.provenance.digest,manifest.digest);
  for (const changed of [{row:'other'},{table:'other'},{document:'other'},{cells:{...cells,label:'DEMO-01'}},
    {cells:{...cells,excerpt:'changed'}},{cells:{...cells,approval:true}},{cells:{label:cells.label}}])
    await assert.rejects(readDocsFixture(manifest,()=>({...row,...changed})));
});
