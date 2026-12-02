import {expect,test} from '@playwright/test';
import type {RefundSummary} from '../src/pos/api';
test('independent manager approves a partial QA refund and recovers a lost response',async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'};
 const orderId='22222222-2222-4222-8222-222222222222',paymentId='33333333-3333-4333-8333-333333333333',shiftId='44444444-4444-4444-8444-444444444444';
 let summary:RefundSummary={order:{id:orderId,shift_id:shiftId,status:'paid',revision:2,customer_name:'Fixture customer',total:100000},payments:[{id:paymentId,method:'cash',amount:100000,reference:null,refunded:0,refundable:100000}],refunds:[],paid:100000,refunded:0,refundable:100000,mode:'manual_qa'};
 let writes=0;
 await page.addInitScript(s=>sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s)),{token:'fixture-manager-token',merchant});
 await page.route('**/v1/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method(),body=req.postDataJSON()||{};
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(path.endsWith('/auth/me'))return ok({id:'manager-fixture',userName:'Fixture manager',role:'Store Manager',merchant:[merchant]});
  if(path.endsWith('/terminals'))return ok([]);
  if(path.endsWith('/refund-candidates'))return ok({orders:[{...summary.order,order_type:'dine_in',total:'100000',business_date:'2026-12-02',terminal_label:'Fixture terminal'}],page:1,limit:20});
  if(path.endsWith('/refunds')&&method==='GET')return ok(summary);
  if(path.endsWith('/refunds')&&method==='POST'){
   expect(body.kind).toBe('refund');expect(body.revision).toBe(2);expect(body.entries).toEqual([{payment_id:paymentId,amount:25000}]);expect(body.confirmed).toBe(true);
   writes++;summary={...summary,order:{...summary.order,revision:3},payments:[{...summary.payments[0],refunded:25000,refundable:75000}],refunds:[{id:'refund-fixture',payment_id:paymentId,method:'cash',amount:25000,operation_id:body.idempotency_id,kind:'refund',reason:body.reason}],refunded:25000,refundable:75000};return route.abort();
  }return ok(null,404);
 });
 await page.goto('/pos');
 await page.getByRole('button',{name:'Refund & Void',exact:true}).click();
 await page.getByRole('button',{name:/Fixture customer/}).click();
 await page.getByLabel('Nominal refund Tunai').fill('25000');
 await page.getByLabel('Alasan tindakan').fill('Fixture refund');
 await page.getByLabel('PIN persetujuan manager').fill('456789');
 await page.getByRole('checkbox').check();
 await page.getByRole('button',{name:'Setujui refund QA'}).click();
 await expect(page.getByRole('alert')).toBeVisible();
 const pending=await page.evaluate(()=>sessionStorage.getItem('coffee-shop:pos-qa:refund-pending:11111111-1111-4111-8111-111111111111:manager-fixture'));
 expect(pending).not.toContain('456789');
 await page.reload();await page.getByRole('button',{name:'Refund & Void',exact:true}).click();
 await expect(page.getByText('Operasi sebelumnya ditemukan di ledger refund.')).toBeVisible();
 await expect(page.getByText('Rp75.000',{exact:false}).first()).toBeVisible();expect(writes).toBe(1);
});
