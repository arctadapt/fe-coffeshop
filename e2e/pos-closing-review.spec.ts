import {test,expect} from '@playwright/test';
test('local QA review panels show queued orders and daily blockers without writes',async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'};
 const terminal={id:'22222222-2222-4222-8222-222222222222',label:'Fixture terminal',terminal_credential:'a'.repeat(64)};
 const shift={id:'33333333-3333-4333-8333-333333333333',status:'active',opening_cash:200000,business_date:'2026-12-02',opened_at:'2026-12-02T00:00:00Z'};
 const writes:string[]=[];
 await page.addInitScript(s=>sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s)),{token:'fixture-token',merchant,terminal});
 await page.route('**/v1/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(method!=='GET'){writes.push(path);return ok(null,405);}
  if(path.endsWith('/auth/me'))return ok({id:'fixture',userName:'fixture',role:'Owner',merchant:[merchant]});
  if(path.endsWith('/terminals'))return ok([{id:terminal.id,label:terminal.label,active:true}]);
  if(path.endsWith('/shifts/current'))return ok(shift);
  if(path.endsWith('/handovers'))return ok({orders:[{id:'fixture-handover',order_id:'fixture-order',source_shift_id:'fixture-source',business_date:shift.business_date,queued_revision:3,queued_at:shift.opened_at,customer_name:'Fixture handover customer',order_type:'takeaway',total:'100000',paid:'40000'}],page:1,limit:20});
  if(path.endsWith('/handovers/closing-preview'))return ok({shift_id:shift.id,page:1,limit:20,orders:[],pending_count:0,blocked_order_count:0,unresolved_gateway_count:0,open_print_count:0,requires_handover:false,can_queue:true});
  if(path.endsWith('/daily-closings/'+shift.business_date+'/preview'))return ok({business_date:shift.business_date,status:'open',counts:{unresolved_shifts:1},blockers:['unresolved_shifts'],summary:null,can_initiate:true,can_finalize:false,closing_shift_id:null});
  return ok(null,404);
 });
 await page.goto('/pos');
 await page.getByRole('button',{name:'Serah terima pesanan',exact:true}).click();
 await expect(page.getByText('Fixture handover customer',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Preview closing',exact:true}).click();
 await expect(page.getByText('Tidak ada pesanan yang memerlukan handover.')).toBeVisible();
 await expect(page.getByRole('columnheader',{name:'Expected'})).toHaveCount(0);
 await page.getByRole('button',{name:'Kembali',exact:true}).click();
 await page.getByRole('button',{name:'Review closing harian',exact:true}).click();
 await page.getByRole('button',{name:'Muat laporan harian',exact:true}).click();
 await expect(page.getByText('Shift belum selesai · 1',{exact:true})).toBeVisible();
 await expect(page.getByText('Syarat inisiasi tersedia.')).toBeVisible();
 await expect(page.getByText('Penerimaan bersih QA',{exact:true})).toHaveCount(0);
 expect(writes).toEqual([]);
});
