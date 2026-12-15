// Offline manual import. The operator independently pins a synthetic row and its
// content digest in a private manifest before providing the projected JSON.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export async function readDocsFixture(manifest, readRow) {
  const {document,table,row,fixtureColumn,passageColumn,digest}=manifest;
  if (![document,table,row,fixtureColumn,passageColumn].every(id=>typeof id==='string' && id.trim()) ||
      fixtureColumn===passageColumn || !/^[a-f0-9]{64}$/.test(digest)) throw Error('Invalid fixture manifest');
  const columns=[fixtureColumn,passageColumn];
  const record=await readRow({document,table,row,columns});
  if (record?.document!==document || record.table!==table || record.row!==row ||
      !record.cells || Object.keys(record.cells).length!==2 ||
      record.cells[fixtureColumn]!=='DOCS-SYNTHETIC-ONLY' || typeof record.cells[passageColumn]!=='string')
    throw Error('Unverified fixture provenance');
  const passage=record.cells[passageColumn];
  if (!passage.trim() || createHash('sha256').update(passage).digest('hex')!==digest)
    throw Error('Missing or changed fixture passage');
  return {fixture:'DOCS-SYNTHETIC-ONLY',provenance:{document,table,row,columns,digest},
    passage,missing:['Verified DEMO-01 exhibit mapping'],exportable:false};
}

// node local-intake/docs-fixture.js PRIVATE_MANIFEST.json PRIVATE_PROJECTED_ROW.json
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const json=path=>JSON.parse(readFileSync(path,'utf8'));
  await readDocsFixture(json(process.argv[2]),()=>json(process.argv[3]));
  console.log('Synthetic fixture verified. DEMO-01 evidence missing. Export disabled.');
}
