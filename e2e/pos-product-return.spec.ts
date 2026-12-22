import {expect,test} from '@playwright/test';
import type {RefundSummary} from '../src/pos/api';
test('manager records delivered product return with exact refund and disposition',async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'},orderId='22222222-2222-4222-8222-222222222222',paymentId='33333333-3333-4333-8333-333333333333',shiftId='44444444-4444-4444-8444-444444444444';
 const product={id:'55555555-5555-4555-8555-555555555555',name:'Latte',qty:3,price:30000,subtotal:90000,addons:[],line_index:0,returnable_qty:3};
 let summary:RefundSummary={order:{id:orderId,shift_id:shiftId,status:'paid',revision:2,customer_name:'Delivered guest',total:90000},payments:[{id:paymentId,method:'cash',amount:90000,reference:null,refunded:0,refundable:90000,mode:'manual_qa'}],refunds:[],paid:90000,refunded:0,refundable:90000,mode:'manual_qa',return_eligible:true,return_products:[product],return_taxes:[],product_returns:[]};
 let writes=0;
 await page.addInitScript(s=>sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s)),{token:'fixture-manager-token',merchant});
 await page.route('**/v1/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(path.endsWith('/auth/me'))return ok({id:'manager-fixture',userName:'Fixture manager',role:'Store Manager',merchant:[merchant]});
  if(path.endsWith('/terminals'))return ok([]);
  if(path.endsWith('/refund-candidates'))return ok({orders:[{...summary.order,order_type:'takeaway',total:'90000',business_date:'2026-12-16',terminal_label:'Cashier 01'}],page:1,limit:20});
  if(path.endsWith('/refunds')&&method==='GET')return ok(summary);
  if(path.endsWith('/refunds')&&method==='POST'){
   const body=req.postDataJSON();expect(body).toMatchObject({kind:'refund',revision:2,return_items:[{line_index:0,quantity:1,disposition:'discarded'}],entries:[{payment_id:paymentId,amount:30000}]});writes++;
   summary={...summary,order:{...summary.order,revision:3},payments:[{...summary.payments[0],refunded:30000,refundable:60000}],refunded:30000,refundable:60000,return_products:[{...product,returnable_qty:2}],product_returns:[{operation_id:body.idempotency_id,line_index:0,quantity:1,disposition:'discarded',product_snapshot:{...product,qty:1,subtotal:30000},shift_id:shiftId,created_at:new Date().toISOString()}]};
   return ok(summary,201);
  }return ok(null,404);
 });
 await page.goto('/pos');await page.getByRole('button',{name:'Refund pembayaran',exact:true}).click();await page.getByRole('button',{name:/Delivered guest/}).click();
 await page.getByLabel('Retur produk yang sudah diantar').check();await page.getByLabel('Jumlah retur Latte').fill('1');await page.getByLabel('Kondisi retur Latte').selectOption('discarded');
 await page.getByLabel('Nominal refund Tunai').fill('29000');await page.getByLabel('Alasan tindakan').fill('Fixture return');await page.getByLabel('PIN persetujuan manager').fill('456789');await page.getByLabel('Saya mengonfirmasi pengembalian simulasi QA.').check();
 await expect(page.getByRole('button',{name:'Setujui refund QA'})).toBeDisabled();
 await page.getByLabel('Nominal refund Tunai').fill('30000');await page.getByLabel('Saya mengonfirmasi pengembalian simulasi QA.').check();await page.getByRole('button',{name:'Setujui refund QA'}).click();
 await expect(page.getByText('Retur · 1 × Latte')).toBeVisible();expect(writes).toBe(1);
});
