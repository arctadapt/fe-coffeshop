import {expect,test} from '@playwright/test';
test('dedicated cashier attaches terminal and cannot see manager tools',async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'};
 const terminal={id:'22222222-2222-4222-8222-222222222222',label:'Fixture terminal',terminal_credential:'a'.repeat(64)};
 const requests:string[]=[];
 await page.addInitScript(s=>sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s)),{token:'fixture-cashier-token',merchant});
 await page.route('**/v1/**',async route=>{
  const path=new URL(route.request().url()).pathname;requests.push(path);
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(path.endsWith('/auth/me'))return ok({id:'cashier-fixture',userName:'Fixture cashier',role:'Store Staff',merchant:[merchant]});
  if(path.endsWith('/kitchen/access'))return ok(null,403);
  if(path.endsWith('/cashier/access'))return ok({role:'cashier'});
  if(path.endsWith('/cashier/terminal'))return ok({id:terminal.id,label:terminal.label});
  if(path.endsWith('/shifts/current'))return ok(null,404);
  return ok(null,403);
 });
 await page.goto('/pos');await expect(page.getByRole('heading',{name:'Hubungkan terminal kasir'})).toBeVisible();
 await page.getByLabel('ID terminal').fill(terminal.id);await page.getByLabel('Kredensial terminal').fill(terminal.terminal_credential);
 await page.getByRole('button',{name:'Verifikasi terminal'}).click();await expect(page.getByRole('heading',{name:'Buka shift'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Pengaturan manager'})).toHaveCount(0);
 expect(requests.some(p=>p.endsWith('/terminals'))).toBe(false);
});
