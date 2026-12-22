import {expect,test} from '@playwright/test';
test('granted kitchen staff see kitchen only, without cashier setup',async({page})=>{
 test.skip(process.env.VITE_POS_QA_ENABLED!=='1','Local QA only');
 const merchant={id:'11111111-1111-4111-8111-111111111111',merchant_name:'Fixture Coffee'};
 await page.addInitScript(s=>sessionStorage.setItem('coffee-shop:pos-qa:session:v1',JSON.stringify(s)),{token:'fixture-barista-token',merchant});
 const paths:string[]=[];
 await page.route('**/v1/**',async route=>{
  const path=new URL(route.request().url()).pathname;paths.push(path);
  const ok=(data:unknown,status=200)=>route.fulfill({status,json:{data}});
  if(path.endsWith('/auth/me'))return ok({id:'barista-fixture',userName:'Fixture barista',role:'Store Staff',merchant:[merchant]});
  if(path.endsWith('/kitchen/access'))return ok({role:'barista',permissions:['kitchen.read','kitchen.advance','kitchen.acknowledge']});
  if(path.endsWith('/kitchen/tickets'))return ok({tickets:[],page:1,limit:30,overdue_count:0});
  return ok(null,403);
 });
 await page.goto('/pos');await expect(page.getByRole('heading',{name:'Antrean kitchen'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Registrasi terminal'})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Pengaturan manager'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Buka shift',exact:true})).toHaveCount(0);
 expect(paths.some(p=>p.endsWith('/terminals'))).toBe(false);
});
