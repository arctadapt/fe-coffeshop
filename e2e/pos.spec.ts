import {expect,test} from '@playwright/test';
const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'};
const terminal={id:'22222222-2222-4222-8222-222222222222',label:'Kasir depan',terminal_credential:'a'.repeat(64)};
const shift={id:'33333333-3333-4333-8333-333333333333',status:'active',opening_cash:200000,business_date:'2026-12-02',opened_at:'2026-12-02T00:00:00Z'};
const actual={cash:195000,qris:0,debit:0,credit:0,transfer:0};
const comparison={actual_source:'cash_count_ledger_noncash',noncash_settlement_verified:false,mode:'simulation',revision:1,actual,expected:{...actual,cash:200000},differences:{...actual,cash:-5000},missingReasons:['cash']};
for(const loseResponse of [false,true])test('POS blind closing: '+(loseResponse?'lost response is recovered after reload':'normal response'),async({page})=>{
  let state='none';
  await page.setViewportSize({width:1280,height:900});
  await page.route('**/v1/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
    const body=req.postDataJSON()||{};
    const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
    if(path==='/v1/auth/login'){expect(body.userName).toBe('fixture');return ok({token:'fixture-token'});}
    expect(req.headers().authorization).toBe('Bearer fixture-token');
    if(path==='/v1/auth/me')return ok({id:'fixture',userName:'fixture',role:'Owner',merchant:[merchant]});
    expect(req.headers()['x-merchant-id']).toBe(merchant.id);
    if(path==='/v1/pos/access-policy')return ok({staff_cashier_required:false});
    if(path==='/v1/pos/terminals')return method==='POST'?ok(terminal,201):ok([{id:terminal.id,label:terminal.label,active:true}]);
    expect(req.headers()['x-pos-terminal-id']).toBe(terminal.id);
    expect(req.headers()['x-pos-terminal-credential']).toBe(terminal.terminal_credential);
    if(path.endsWith('/shifts/closing/channels')||path.endsWith('/closing-channels'))return ok({channels:[]});
  if(path.endsWith('/shifts/current'))return state==='none'?ok(null,404):ok({...shift,status:state});
    if(path.endsWith('/shifts/open')){expect(body).toEqual({pin:'001234',opening_cash:200000});state='active';return ok(shift,201);}
    if(path.endsWith('/shifts/closing')&&method==='POST'){expect(body).toEqual({actual_cash:195000});state='closing';return ok(comparison,201);}
    if(path.endsWith('/shifts/closing')&&method==='GET'){expect(state).toBe('closing');return ok(comparison);}
    if(path.endsWith('/shifts/close')){expect(body).toEqual({pin:'001234',revision:1,reasons:{cash:'Fixture discrepancy'},channel_reasons:{}});state='none';if(loseResponse)return route.abort();return ok({id:shift.id,status:'closed',closing_snapshot:comparison});}
    if(path.endsWith('/closing-snapshot')){expect(state).toBe('none');return ok({id:shift.id,status:'closed',closing_snapshot:comparison});}
    return ok(null,404);
  });
  await page.goto('/pos');
  if(process.env.VITE_POS_QA_ENABLED!=='1'){await expect(page.getByRole('heading',{name:'Simulasi POS kasir'})).toBeVisible();return;}
  await page.getByLabel('Username').fill('fixture');await page.getByLabel('Kata sandi').fill('fixture-password');
  await page.getByRole('button',{name:'Masuk',exact:true}).click();
  await page.getByRole('button',{name:'Fixture Coffee'}).click();
  await page.getByLabel('Nama terminal').fill('Kasir depan');
  await page.getByRole('button',{name:'Daftarkan terminal'}).click();
  await page.getByLabel('Modal awal tunai (Rp)').fill('200000');
  await page.getByLabel('PIN pribadi 6 digit').fill('001234');
  await page.getByRole('button',{name:'Buka shift',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Shift aktif'})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Shift aktif'})).toBeVisible();
  await page.getByRole('button',{name:'Tutup shift',exact:true}).click();
  await expect(page.getByRole('columnheader',{name:'Expected'})).toHaveCount(0);
  await page.getByLabel('Tunai · aktual (Rp)',{exact:true}).fill('195000');await expect(page.getByLabel('QRIS · aktual (Rp)',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Simpan deklarasi & bekukan kas'}).click();
  await expect(page.getByRole('columnheader',{name:'Expected'})).toBeVisible();
  await page.getByLabel('Alasan selisih Tunai').fill('Fixture discrepancy');
  await page.getByLabel('PIN pribadi 6 digit').fill('001234');
  await page.getByRole('button',{name:'Verifikasi & tutup shift'}).click();
  if(loseResponse){await expect(page.getByRole('alert')).toContainText('Status operasi belum terkonfirmasi');await expect(page.getByRole('button',{name:'Verifikasi & tutup shift'})).toHaveCount(0);await page.reload();await expect(page.getByText('Snapshot closing berhasil dipulihkan.')).toBeVisible();}
  await expect(page.getByRole('heading',{name:'Shift selesai'})).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
