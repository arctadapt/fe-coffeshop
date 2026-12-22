import test from 'node:test';
import assert from 'node:assert/strict';
import {qrMatrix} from './pos/tableQr.ts';

test('QR v8-L matches independent reference matrix for a table URL',()=>{
 const m=qrMatrix('https://example.com/table/12345678-1234-1234-1234-123456789012');
 assert.equal(m.length,49);
 assert.ok(m.every(row=>row.length===49));
 let hash=2166136261;
 for(const row of m)for(const bit of row)hash=Math.imul(hash^Number(bit),16777619)>>>0;
 assert.equal(hash,0x72fb2867);
});
test('rejects invalid or oversized URLs',()=>{
 assert.throws(()=>qrMatrix(''));
 assert.throws(()=>qrMatrix('a'.repeat(193)));
});
