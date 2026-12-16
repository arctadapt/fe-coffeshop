import test from 'node:test';
import assert from 'node:assert/strict';
import {confirmBill,recordPayment,remainingOf,expectedFor,handover,occupied} from './pos/demoBills.ts';
test('open bill reserves table, supports revisions and preserves payments across shifts',()=>{
 const item={id:'latte',name:'Latte',price:25000,qty:1};
 let bills=confirmBill([], [item],'Meja 01',1);
 assert.equal(remainingOf(bills[0]),25000);
 assert.throws(()=>confirmBill(bills,[item],'Meja 01',1));
 bills=confirmBill(bills,[{...item,qty:2}],'Meja 01',1,bills[0].id);
 bills=recordPayment(bills,bills[0].id,'Tunai',10000,1);
 assert.throws(()=>confirmBill(bills,[item],'Meja 01',1,bills[0].id));
 assert.throws(()=>recordPayment(bills,bills[0].id,'Tunai',40001,1));
 bills=handover(bills,1,2);
 bills=recordPayment(bills,bills[0].id,'Tunai',40000,2);
 assert.equal(remainingOf(bills[0]),0);assert.equal(occupied(bills,'Meja 01'),undefined);
 assert.equal(expectedFor(bills,1,200000).Tunai,210000);
 assert.equal(expectedFor(bills,2,200000).Tunai,240000);
});
