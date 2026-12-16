import {expect,test} from '@playwright/test';
import type {RefundSummary} from '../src/pos/api';
test('manager chooses receiving shift for historical bill refund',async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'},orderId='22222222-2222-4222-8222-222222222222',paymentId='33333333-3333-4333-8333-333333333333',oldId='44444444-4444-4444-8444-444444444444',target='55555555-5555-4555-8555-555555555555';
 let summary:RefundSummary={order:{id:orderId,shift_id:oldId,status:'paid',revision:3,customer_name:'Historical bill',total:100000},payments:[{id:paymentId,method:'cash',amount:100000,reference:null,refunded:0,refundable:100000,mode:'manual_qa'}],refunds:[],paid:100000,refunded:0,refundable:100000,mode:'manual_qa'};
 let writes=0;
 await page.addInitScript(s=>sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s)),{token:'fixture-manager-token',merchant});
 await page.route('**/v1/**',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname,method=req.method();
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(path.endsWith('/auth/me'))return ok({id:'manager-fixture',userName:'Fixture manager',role:'Store Manager',merchant:[merchant]});
  if(path.endsWith('/terminals'))return ok([]);
  if(path.endsWith('/refund-shifts'))return ok({shifts:[{id:target,business_date:'2026-12-16',terminal_label:'Cashier 02'}],page:1,limit:20});
  if(path.endsWith('/refund-candidates'))return ok({orders:url.searchParams.get('refund_shift_id')===target?[{...summary.order,order_type:'takeaway',total:'100000',business_date:'2026-12-15',terminal_label:'Cashier 01'}]:[],page:1,limit:20});
  if(path.endsWith('/refunds')&&method==='GET'){expect(url.searchParams.get('refund_shift_id')).toBe(target);return ok(summary);}
  if(path.endsWith('/refunds')&&method==='POST'){
   const body=req.postDataJSON();expect(body).toMatchObject({kind:'refund',refund_shift_id:target,revision:3,entries:[{payment_id:paymentId,amount:25000}]});
   writes++;summary={...summary,order:{...summary.order,revision:4},payments:[{...summary.payments[0],refunded:25000,refundable:75000}],refunds:[{id:'refund-fixture',payment_id:paymentId,method:'cash',amount:25000,operation_id:body.idempotency_id,kind:'refund',reason:body.reason,refund_shift_id:target}],refunded:25000,refundable:75000};return ok(summary,201);
  }return ok(null,404);
 });
 await page.goto('/pos');await page.getByRole('button',{name:'Refund pembayaran',exact:true}).click();
 await page.getByRole('button',{name:'Pilih shift aktif lainnya'}).click();await page.getByLabel('Shift pengembalian').selectOption(target);
 await page.getByRole('button',{name:/Historical bill/}).click();await page.getByLabel('Nominal refund Tunai').fill('25000');
 await page.getByLabel('Alasan tindakan').fill('Later return fixture');await page.getByLabel('PIN persetujuan manager').fill('456789');
 await page.getByRole('checkbox').check();await page.getByRole('button',{name:'Setujui refund QA'}).click();
 await expect(page.getByText('Operasi refund QA tercatat.')).toBeVisible();expect(writes).toBe(1);
});