import {expect,test} from '@playwright/test';
import type {PrintDocument,PrintAttempt} from '../src/pos/api';
test('kitchen print queue tracks an uncertain attempt and an explicit reprint',async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'};
 const terminal={id:'22222222-2222-4222-8222-222222222222',label:'Fixture terminal',terminal_credential:'a'.repeat(64)};
 const shift={id:'33333333-3333-4333-8333-333333333333',status:'active',opening_cash:200000,business_date:'2026-12-02',opened_at:'2026-12-02T00:00:00Z'};
 const job:PrintDocument={id:'44444444-4444-4444-8444-444444444444',order_id:'55555555-5555-4555-8555-555555555555',shift_id:shift.id,kind:'kitchen_ticket',order_revision:2,created_at:shift.opened_at,printable:true,customer_name:'Fixture kitchen',snapshot:{order_id:'55555555-5555-4555-8555-555555555555',order_revision:2,customer_name:'Fixture kitchen',order_type:'takeaway',paid_at:shift.opened_at,merchant_name:'Fixture Coffee',mode:'qa',products:[{name:'Latte',qty:2,addons:[{name:'Extra shot',qty:2}]}]}};
 const attempts:PrintAttempt[]=[];
 await page.addInitScript(s=>{sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s));window.print=()=>{const n=Number(sessionStorage.getItem('fixture-print-count')||'0');sessionStorage.setItem('fixture-print-count',String(n+1));};},{token:'fixture-token',merchant,terminal});
 await page.route('**/v1/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method(),body=req.postDataJSON()||{};
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(path.endsWith('/auth/me'))return ok({id:'fixture',userName:'fixture',role:'Owner',merchant:[merchant]});
  if(path.endsWith('/terminals'))return ok([{...terminal,active:true}]);
  if(path.endsWith('/shifts/current'))return ok(shift);
  if(path.endsWith('/print-jobs'))return ok({jobs:[{...job,last_status:attempts[0]?.status,attempt_no:attempts[0]?.attempt_no}],page:1,limit:20});
  if(path.endsWith('/print-jobs/'+job.id))return ok({job,attempts});
  if(path.endsWith('/attempts')&&method==='POST'){
   expect(attempts[0]?.status).not.toBe('started');if(attempts.length)expect(body.reason).toBe('Fixture reprint');
   const a:PrintAttempt={id:body.idempotency_id,job_id:job.id,attempt_no:attempts.length+1,status:'started',reason:body.reason??null,result_note:null,created_at:shift.opened_at,completed_at:null};attempts.unshift(a);return ok({job,attempt:a,created:true},201);
  }
  if(path.endsWith('/result')&&method==='POST'){attempts[0]={...attempts[0],status:body.status,result_note:body.note??null,completed_at:shift.opened_at};return ok(attempts[0]);}
  return ok(null,404);
 });
 await page.goto('/pos');await page.getByRole('button',{name:'Antrean cetak',exact:true}).click();
 await page.getByRole('button',{name:/Kitchen ticket.*Fixture kitchen/}).click();
 await expect(page.getByText('Latte × 2',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Siapkan cetak',exact:true}).click();
 await page.getByRole('button',{name:'Buka dialog cetak'}).click();
 await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('fixture-print-count'))).toBe('1');
 await page.reload();await page.getByRole('button',{name:'Antrean cetak',exact:true}).click();
 await page.getByRole('button',{name:/Kitchen ticket.*Fixture kitchen/}).click();
 await expect(page.getByRole('button',{name:'Buka dialog cetak'})).toHaveCount(0);
 await page.getByLabel('Catatan hasil (wajib jika gagal atau tidak diketahui)').fill('Fixture uncertain');
 await page.getByRole('button',{name:'Hasil tidak diketahui',exact:true}).click();
 await page.getByLabel('Alasan cetak ulang').fill('Fixture reprint');
 await page.getByRole('button',{name:'Siapkan cetak ulang'}).click();
 await expect(page.getByText('SALINAN · CETAK ULANG 2')).toBeVisible();
 await page.getByRole('button',{name:'Buka dialog cetak'}).click();
 await page.getByRole('button',{name:'Cetak berhasil (konfirmasi)'}).click();
 await expect(page.getByText('#2 · Dikonfirmasi kasir')).toBeVisible();
 expect(attempts.map(a=>a.status)).toEqual(['confirmed','unknown']);
 await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('fixture-print-count'))).toBe('2');
});
