import test from 'node:test';
import assert from 'node:assert/strict';
import {confirmBill,recordPayment,remainingOf,expectedFor,handover,occupied,mergeItem,itemKey,totalOf,occupyTable,releaseTable,moveBill,mergeBills,channelTotals} from './pos/demoBills.ts';
test('open bill reserves table, supports revisions and preserves payments across shifts',()=>{
 const item={id:'latte',name:'Latte',price:25000,qty:1};
 let bills=confirmBill([], [item],'Meja 01',1);
 assert.equal(remainingOf(bills[0]),25000);
 assert.throws(()=>confirmBill(bills,[item],'Meja 01',1));
 bills=confirmBill(bills,[item],'Meja 01',1,bills[0].id);
 bills=recordPayment(bills,bills[0].id,'Tunai',10000,1);
 bills=confirmBill(bills,[item],'Meja 01',1,bills[0].id);
 assert.equal(remainingOf(bills[0]),65000);
 assert.equal(bills[0].payments[0].amount,10000);
 assert.throws(()=>recordPayment(bills,bills[0].id,'Tunai',65001,1));
 bills=handover(bills,1,2);
 bills=recordPayment(bills,bills[0].id,'Tunai',65000,2);
 assert.equal(remainingOf(bills[0]),0);assert.equal(occupied(bills,'Meja 01'),undefined);
 assert.equal(expectedFor(bills,1,200000).Tunai,210000);
 assert.equal(expectedFor(bills,2,200000).Tunai,265000);
});

test('variants merge only with identical options and retain surcharges',()=>{
 const base={id:'latte',name:'Caffe Latte',qty:1,price:26000};
 const regular={...base,options:[{id:'normal',type:'sugar',name:'Normal',price:0}]};
 const less={...base,price:31000,options:[{id:'less',type:'sugar',name:'Less sugar',price:0},{id:'large',type:'size',name:'Large',price:5000}]};
 let items=mergeItem([],regular);items=mergeItem(items,less);items=mergeItem(items,less);
 assert.equal(items.length,2);assert.notEqual(itemKey(regular),itemKey(less));assert.equal(items[1].qty,2);assert.equal(totalOf(items),88000);
 const bills=confirmBill([],items,'Meja 01',1);assert.equal(bills[0].items[1].options?.[0].name,'Less sugar');
});
test('settled bills cannot be appended',()=>{const item={id:'x',name:'Espresso',price:15000,qty:1};let bills=confirmBill([], [item],null,1);bills=recordPayment(bills,bills[0].id,'Tunai',15000,1);assert.throws(()=>confirmBill(bills,[item],null,1,bills[0].id));});

test('occupancy survives settlement until explicitly released',()=>{const item={id:'espresso',name:'Espresso',price:15000,qty:1};let bills=confirmBill([], [item],'Meja 01',1);const inUse=occupyTable([],'Meja 01');assert.throws(()=>releaseTable(inUse,bills,'Meja 01'));bills=recordPayment(bills,bills[0].id,'Tunai',15000,1);assert.deepEqual(inUse,['Meja 01']);assert.deepEqual(releaseTable(inUse,bills,'Meja 01'),[]);assert.deepEqual(occupyTable(inUse,'Meja 01'),inUse);});

test('move and merge keep original payment, archive the absorbed bill and retain occupancy',()=>{const item={id:'espresso',name:'Espresso',price:15000,qty:1};let bills=confirmBill([], [item],'Meja 01',1);bills=confirmBill(bills,[item],'Meja 02',1);bills=recordPayment(bills,bills[0].id,'Tunai',5000,1);assert.throws(()=>moveBill(bills,['Meja 01','Meja 02'],bills[0].id,'Meja 02',1));bills=moveBill(bills,['Meja 01','Meja 02'],bills[0].id,'Meja 03',1);assert.equal(bills[0].table,'Meja 03');const bothPaid=recordPayment(bills,bills[1].id,'Tunai',1000,1);assert.throws(()=>mergeBills(bothPaid,bills[0].id,bills[1].id,1));bills=mergeBills(bills,bills[0].id,bills[1].id,1);assert.equal(bills[0].table,'Meja 02');assert.equal(remainingOf(bills[0]),25000);assert.equal(bills[1].mergedInto,bills[0].id);assert.equal(remainingOf(bills[1]),0);assert.equal(expectedFor(bills,1,0).Tunai,5000);assert.equal(occupied(bills,'Meja 02')?.id,bills[0].id);});

test('channel attribution separates two terminals without double counting method totals',()=>{const item={id:'x',name:'Espresso',price:15000,qty:2};let bills=confirmBill([], [item],null,1);assert.throws(()=>recordPayment(bills,bills[0].id,'QRIS (simulasi)',10000,1));bills=recordPayment(bills,bills[0].id,'QRIS (simulasi)',10000,1,'edc-0-0');bills=recordPayment(bills,bills[0].id,'QRIS (simulasi)',20000,1,'edc-1-0');assert.equal(expectedFor(bills,1,0)['QRIS (simulasi)'],30000);assert.equal(channelTotals(bills,1).find(c=>c.id==='edc-0-0')?.received,10000);assert.equal(channelTotals(bills,1).find(c=>c.id==='edc-1-0')?.received,20000);});
