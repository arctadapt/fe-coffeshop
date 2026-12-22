import {expect,test} from '@playwright/test';
import type {PosOrder,OrderBody} from '../src/pos/api';
for(const lostResponse of [false,true])test('cashier creates, edits and cancels an unpaid order'+(lostResponse?' after lost response':''),async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'};
 const terminal={id:'22222222-2222-4222-8222-222222222222',label:'Fixture terminal',terminal_credential:'a'.repeat(64)};
 const shift={id:'33333333-3333-4333-8333-333333333333',status:'active',opening_cash:200000,business_date:'2026-12-02',opened_at:'2026-12-02T00:00:00Z'};
 const product={id:'44444444-4444-4444-8444-444444444444',name:'Cafe Latte',price:25000,category:{id:'coffee',name:'Coffee'},addons:[]};
 const table={id:'77777777-7777-4777-8777-777777777777',label:'Meja 01'};
 let order:PosOrder|null=null;
 let quoteCount=0,createCount=0;
 const make=(body:OrderBody,id:string,revision:number):PosOrder=>{const qty=body.products[0].qty;return {id,revision,shift_id:shift.id,status:'pending',customer_name:body.customer_name,order_type:body.order_type,created_at:shift.opened_at,snapshot:{...(body.table_id?{table}:{}),products:[{id:product.id,qty,addons:[],name:product.name,price:25000,subtotal:qty*25000}],subtotal:qty*25000,total_tax:qty*2500,total:qty*27500}}};
 await page.setViewportSize({width:1280,height:900});
 await page.addInitScript(s=>sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s)),{token:'fixture-token',merchant,terminal});
 await page.addInitScript(()=>{window.print=()=>{document.documentElement.dataset.receiptPrinted='yes';};});
 await page.route('**/v1/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
  const body=req.postDataJSON()||{};
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(path.endsWith('/auth/me'))return ok({id:'fixture',userName:'fixture',role:'Owner',merchant:[merchant]});
  if(path.endsWith('/terminals'))return ok([{...terminal,active:true}]);
  if(path.endsWith('/shifts/current'))return ok(shift);
  if(path.endsWith('/tables'))return ok({tables:[table],page:1,limit:50});
  if(path.endsWith('/catalog'))return ok({products:[product],page:1,limit:30});
  if(path.endsWith('/orders')&&method==='GET')return ok({orders:order?.status==='pending'?[order]:[],page:1,limit:20});
  if(path.endsWith('/orders/quote')){quoteCount++;return ok({snapshot:make(body,'fixture',1).snapshot,quote_hash:'quote-'+quoteCount});}
  if(path.endsWith('/orders')&&method==='POST'){expect(body.quote_hash).toBe('quote-1');expect(body.order_type).toBe('dine_in');expect(body.table_id).toBe(table.id);expect(body.products).toEqual([{id:product.id,qty:1,addons:[]}]);createCount++;order=make(body,body.idempotency_id,1);if(lostResponse)return route.abort();return ok(order,201);}
  if(order&&path.endsWith('/orders/'+order.id)&&method==='PUT'){expect(body.quote_hash).toBe('quote-2');expect(body.revision).toBe(1);expect(body.order_type).toBe('takeaway');expect(body.table_id).toBeUndefined();order=make(body,order.id,2);return ok(order);}
  if(order&&path.endsWith('/orders/'+order.id+'/cancel')){expect(body.revision).toBe(2);expect(body.reason).toBe('Fixture cancellation');order={...order,status:'cancelled',revision:3};return ok(order);}
  if(order&&path.endsWith('/orders/'+order.id))return ok(order);
  return ok(null,404);
 });
 await page.goto('/pos');
 await page.getByRole('button',{name:'Kelola pesanan kasir'}).click();
 await expect(page.getByRole('button',{name:/Cafe Latte/})).toBeDisabled();
 await page.getByRole('button',{name:'Meja 01 Pilih meja'}).click();
 await expect(page.getByRole('button',{name:'Meja 01 Dipilih'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:/Cafe Latte/}).click();
 await page.getByLabel('Nama pelanggan').fill('Fixture customer');
 await page.getByRole('button',{name:'Tinjau harga server'}).click();
 await expect(page.getByText('Konfirmasi harga server')).toBeVisible();
 await page.getByRole('button',{name:'Simpan pesanan',exact:true}).click();
 if(lostResponse){await expect(page.getByRole('alert')).toBeVisible();await page.reload();await page.getByRole('button',{name:'Kelola pesanan kasir'}).click();await page.getByRole('button',{name:'Pulihkan pesanan pending'}).click();await expect(page.getByText('Pesanan sebelumnya berhasil ditemukan.')).toBeVisible();}else await expect(page.getByText('Pesanan tersimpan.')).toBeVisible();
 expect(createCount).toBe(1);
 await expect(page.getByRole('button',{name:'Meja 01 Dipilih'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Cetak struk sebelum pembayaran'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-receipt-printed','yes');
 await page.emulateMedia({media:'print'});
 await expect(page.getByText('STRUK SEMENTARA · BELUM DIBAYAR')).toBeVisible();
 await expect(page.getByLabel('Struk sebelum pembayaran').getByText(/Meja 01/)).toBeVisible();
 await page.emulateMedia({media:'screen'});
 await page.getByRole('button',{name:'Takeaway',exact:true}).click();
 await expect(page.getByRole('button',{name:'Cetak struk sebelum pembayaran'})).toBeDisabled();
 await page.getByRole('button',{name:'Tambah Cafe Latte',exact:true}).click();
 await page.getByRole('button',{name:'Tinjau harga server'}).click();
 await page.getByRole('button',{name:'Simpan perubahan'}).click();
 await expect(page.getByText('Perubahan pesanan tersimpan.')).toBeVisible();
 await expect(page.getByText(/Total.*55.000.*pending/)).toBeVisible();
 await page.getByLabel('Alasan pembatalan').fill('Fixture cancellation');
 await page.getByRole('button',{name:'Batalkan pesanan'}).click();
 await expect(page.getByText('Pesanan dibatalkan.')).toBeVisible();
 await expect(page.getByText('Belum ada pesanan pending.')).toBeVisible();
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
