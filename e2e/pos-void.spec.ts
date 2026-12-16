import {expect,test} from '@playwright/test';
import type {VoidDetail} from '../src/pos/api';
test('manager previews quantity correction and exact simulated cash refund',async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'},orderId='22222222-2222-4222-8222-222222222222';
 let detail:VoidDetail={cash_refund_eligible:true,taxes:[],paid:80000,blocked:false,history:[],order:{id:orderId,revision:2,status:'pending',customer_name:'Void fixture',total:90000,table:null,products:[{id:'33333333-3333-4333-8333-333333333333',name:'Drink',qty:3,price:30000,subtotal:90000,addons:[],line_index:0,kitchen_status:'new'}]}};
 let writes=0;
 await page.addInitScript(s=>sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s)),{token:'fixture-manager-token',merchant});
 await page.route('**/v1/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(path.endsWith('/auth/me'))return ok({id:'manager-fixture',userName:'Fixture manager',role:'Store Manager',merchant:[merchant]});
  if(path.endsWith('/terminals'))return ok([]);
  if(path.endsWith('/void-candidates'))return ok({orders:detail.order.status==='pending'?[{...detail.order,order_type:'takeaway',total:'90000',table_info:null,shift_id:'44444444-4444-4444-8444-444444444444'}]:[],page:1,limit:20});
  if(path.endsWith('/voids')&&method==='GET')return ok(detail);
  if(path.endsWith('/voids')&&method==='POST'){
   const body=req.postDataJSON();
   expect(body).toMatchObject({kind:'line',line_index:0,quantity:2,refund_cash:50000,revision:2,confirmed:true});
   const result={operation_id:body.idempotency_id,order_id:orderId,status:'paid' as const,revision:3,previous_total:90000,total:30000,paid:80000,refund_amount:50000,net_paid:30000,remaining:0,removed:[{...detail.order.products[0],qty:2,subtotal:60000}],kitchen_changes:[]};writes++;
   detail={...detail,blocked:true,order:{...detail.order,status:'paid',revision:3,total:30000,products:[{...detail.order.products[0],qty:1,subtotal:30000}]},history:[{id:body.idempotency_id,kind:'line',order_revision:2,reason:body.reason,result,created_at:new Date().toISOString()}]};
   return ok(result,201);
  }return ok(null,404);
 });
 await page.goto('/pos');await page.getByRole('button',{name:'Void item / Cancel bill'}).click();
 await page.getByRole('button',{name:/Void fixture/}).click();
 await page.getByLabel('Item yang dibatalkan').selectOption('0');
 await page.getByLabel('Jumlah yang dibatalkan').fill('2');
 await expect(page.getByText('Refund tunai QA',{exact:true}).locator('..')).toContainText(/Rp\s*50\.000/);
 await page.getByLabel('Alasan koreksi').fill('Fixture quantity correction');
 await page.getByLabel('PIN manager').fill('456789');await page.getByRole('checkbox').check();
 await page.getByRole('button',{name:'Setujui koreksi'}).click();
 await expect(page.getByRole('status')).toContainText(/Refund tunai QA Rp\s*50\.000/);expect(writes).toBe(1);
});
