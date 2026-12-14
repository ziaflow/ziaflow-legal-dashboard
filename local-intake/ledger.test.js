import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inquiry, verifiedPayments} from './fixture.js';

test('only a unique posted allocation backed by the line source contributes', () => {
  const {lines:[repair, medical],records} = inquiry.ledger;
  const payment = records.find(record => record.kind === 'posted-payment');
  const candidates = [payment,
    {...payment},
    {...payment, transaction:'unallocated', line:null},
    {...payment, transaction:'estimate', kind:'estimate'},
    {...payment, transaction:'eob', kind:'eob'},
    {...payment, transaction:'unsupported', id:'absent'},
    {...payment, transaction:'unknown', cents:null}
  ];
  assert.equal(verifiedPayments(repair,candidates),75000);
  assert.equal(verifiedPayments(medical,candidates),0);
  assert.equal(verifiedPayments(repair,[payment,{...payment,cents:76000}]),0);
});
