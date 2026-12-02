import test from 'node:test';
import assert from 'node:assert/strict';
import {demoOrders,orderTotal,demoShifts,shiftReport,dailyReport} from './pos/demoFixtures.ts';
test('portfolio examples keep opening cash outside revenue and offsetting differences visible',()=>{
 const report=dailyReport();
 assert.equal(report.revenue,1690000);
 assert.equal(report.opening,400000);
 assert.equal(report.refunds,10000);
 assert.equal(report.absoluteDifference,10000);
 assert.equal(shiftReport(demoShifts[0]).differences[0],-5000);
 assert.equal(shiftReport(demoShifts[1]).differences[0],5000);
 assert.equal(orderTotal(demoOrders[1])-demoOrders[1].received,60000);
});
