import { expect, test, type Page } from '@playwright/test';
const TABLE = '22222222-2222-4222-8222-222222222222';
const MERCHANT = '11111111-1111-4111-8111-111111111111';
const coffee = { id: 'coffee', name: 'Coffee', image_path: null };
const pastry = { id: 'pastry', name: 'Pastry', image_path: null };
const latte = {
  id: 'latte', name: 'Es kopi susu', price: 24000, desc: 'Espresso dan susu dingin',
  image_path: '/coffee-fallback.svg', category_id: coffee.id, category: coffee,
  addons: [
    { id: 'medium', name: 'Medium', type: 'size', price: 0 },
    { id: 'large', name: 'Large', type: 'size', price: 3000 },
    { id: 'whole', name: 'Whole milk', type: 'milk', price: 0 },
    { id: 'oat', name: 'Oat milk', type: 'milk', price: 5000 },
    { id: 'regular', name: 'Regular', type: 'sugar', price: 0 },
  ],
};
const croissant = { id: 'croissant', name: 'Butter croissant', price: 18000, desc: null, image_path: null, category_id: pastry.id, category: pastry, addons: [] };
async function menuFixture(page: Page, fail = false) {
  let payment: {id:string;amount:number}|null=null;
  await page.route('**/v1/menu/**', async route => {
    expect(route.request().headers()['x-merchant-id']).toBe(MERCHANT);
    expect(route.request().headers().authorization).toBeUndefined();
    const path = new URL(route.request().url()).pathname;
    if(path.endsWith('/demo/tables/01'))return route.fulfill({json:{data:{token:TABLE}}});
    if(path.endsWith('/tables/'+TABLE))return route.fulfill({json:{data:{label:'Meja 01',ordering_enabled:true}}});
    if(path.endsWith('/quote')){
      const body=route.request().postDataJSON();
      const lines=body.lines.map((line:{product_id:string;qty:number;addon_ids:string[]})=>{
        const p=line.product_id===latte.id?latte:croissant;
        const addons=p.addons.filter(a=>line.addon_ids.includes(a.id));
        return {name:p.name,qty:line.qty,options:addons.map(a=>a.name),line_total:(p.price+addons.reduce((n,a)=>n+a.price,0))*line.qty};
      });
      const subtotal=lines.reduce((n:number,l:{line_total:number})=>n+l.line_total,0);
      return route.fulfill({json:{data:{table_label:'Meja 01',currency:'IDR',lines,subtotal,taxes:[],total_tax:0,total:subtotal,payment_available:true,quoted_at:new Date().toISOString()}}});
    }
    if(path.endsWith('/qris')){
      const body=route.request().postDataJSON();
      expect(body.payment_method).toBe('qris');
      payment={id:body.idempotency_id,amount:body.expected_total};
      return route.fulfill({json:{data:{...payment,status:'pending',mode:'customer_gateway_sandbox',payment_method:'qris',qr_url:'https://api.sandbox.midtrans.com/v2/qris/test-transaction/qr-code'}}});
    }
    if(payment&&path.endsWith('/qris/'+payment.id))return route.fulfill({json:{data:{...payment,status:'settled',mode:'customer_gateway_sandbox',payment_method:'qris',qr_url:null}}});
    if (fail) return route.fulfill({ status: 503, json: { message: 'Fixture unavailable' } });
    const data = path.endsWith('/best-sellers') ? [latte] : path.endsWith('/categories') ? [coffee, pastry]
      : path.endsWith('/products') ? [latte, croissant]
      : path.endsWith('/latte') ? latte : null;
    return route.fulfill({ status: data ? 200 : 404, json: { status: data ? 200 : 404, message: 'Fixture only', data, errors: [] } });
  });
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
async function capture(page: Page, path: string) {
  await noOverflow(page);
  await page.screenshot({ path, fullPage: true, animations: 'disabled' });
}

test('QR table menu, curated best sellers, persisted cart and sandbox checkout', async ({ page }, info) => {
  await menuFixture(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Mulai/ })).toBeVisible();
  await capture(page, info.outputPath('01-onboarding.png'));
  await page.getByRole('button', { name: /Mulai/ }).click();
  await expect(page).toHaveURL(/\/pos/);
  await page.goto('/demo/table/01');
  await expect(page.getByRole('button', { name: 'Detail Es kopi susu' })).toBeVisible();
  await expect(page.getByRole('heading',{name:'Best Seller'})).toBeVisible();
  await expect(page.locator('.menu-brand')).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Daftar produk Best Seller'}).getByRole('button',{name:'Detail Es kopi susu'})).toBeVisible();
  await capture(page, info.outputPath('02-menu.png'));
  await page.getByRole('button', { name: 'Coffee', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Detail Butter croissant' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pilih opsi Es kopi susu' }).click();
  const add = page.getByRole('button', { name: /Tambah ke keranjang/ });
  await expect(add).toBeEnabled();
  const oat = page.getByRole('radio', { name: 'Oat milk' });
  await oat.focus(); await oat.press('Space'); await expect(oat).toBeChecked();
  await expect(add).toContainText(/29[.\s]?000/);
  await expect(page.getByRole('button', { name: /favorit/i })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name:'Navigasi utama' }).getByRole('button')).toHaveCount(2);
  await capture(page, info.outputPath('03-detail.png'));
  await add.click();
  await expect(page.getByRole('button', { name: 'Detail Es kopi susu' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('button', { name: /Keranjang/ }).click();
  await expect(page.getByRole('heading', { name: 'Keranjangmu' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Es kopi susu' })).toBeVisible();
  await page.getByRole('button', { name: 'Tambah Es kopi susu' }).click();
  await expect(page.locator('.qty')).toHaveText('2');
  await capture(page, info.outputPath('04-cart.png'));
  await page.getByRole('button', { name: 'Lanjut checkout' }).click();
  await page.getByRole('button', { name: /Bayar QRIS/ }).click();
  await expect(page.getByAltText('QRIS Midtrans Sandbox')).toBeVisible();
  await capture(page, info.outputPath('05-qris.png'));
  await page.getByRole('button', { name: /Cek status pembayaran/ }).click();
  await expect(page.getByText('Pembayaran sandbox terverifikasi.')).toBeVisible();
  await page.getByRole('button', { name: 'Selesai', exact:true }).click();
  await expect(page.getByRole('button', { name: 'Detail Es kopi susu' })).toBeVisible();
});

test('320px viewport, reduced motion and API error state', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await menuFixture(page, true);
  await page.goto('/table/'+TABLE);
  await expect(page.getByText('Menu tidak dapat dimuat. Coba lagi.')).toBeVisible();
  await noOverflow(page);
  expect(await page.locator('.screen').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
});

for (const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]) {
  test(`responsive customer flow at ${width}x${height}`, async ({page}) => {
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    await menuFixture(page);
    await page.goto('/welcome');
    await expect(page.getByRole('heading',{name:/Good coffee/})).toBeVisible();
    await noOverflow(page);
    await page.goto('/demo/table/01');
    await expect(page.getByRole('button',{name:'Detail Es kopi susu'})).toBeVisible();
    await noOverflow(page);
    await page.getByRole('button',{name:'Pilih opsi Es kopi susu'}).click();
    const add=page.getByRole('button',{name:/Tambah ke keranjang/});
    await expect(add).toBeEnabled();
    await noOverflow(page);
    await add.click();
    await page.getByRole('navigation',{name:'Navigasi utama'}).getByRole('button',{name:/Keranjang/}).click();
    await expect(page.getByRole('heading',{name:'Es kopi susu'})).toBeVisible();
    await noOverflow(page);
    await page.getByRole('button',{name:'Lanjut checkout'}).click();
    await expect(page.getByRole('button',{name:/Bayar QRIS/})).toBeEnabled();
    await noOverflow(page);
    await page.getByRole('button',{name:/Bayar QRIS/}).click();
    await expect(page.getByAltText('QRIS Midtrans Sandbox')).toBeVisible();
    await noOverflow(page);
  });
}


test('menu waits for best sellers and keeps the catalog on menu/cart navigation', async ({page}) => {
  await menuFixture(page);
  let bestSellerRequests=0;
  let releaseBestSellers!:()=>void;
  const ready=new Promise<void>(resolve=>{releaseBestSellers=resolve;});
  await page.route('**/v1/menu/best-sellers',async route=>{
    bestSellerRequests++;
    await ready;
    await route.fulfill({json:{data:[latte]}});
  });
  await page.goto('/table/'+TABLE);
  try {
    await expect.poll(()=>bestSellerRequests).toBeGreaterThan(0);
    // A fast ordinary catalog response must not render the menu before curation arrives.
    await expect(page.getByRole('button',{name:'Detail Butter croissant'})).toHaveCount(0);
  } finally {releaseBestSellers();}
  await expect(page.getByRole('heading',{name:'Best Seller'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Detail Butter croissant'})).toBeVisible();
  const initial=bestSellerRequests;
  const requests:string[]=[];
  page.on('request',request=>{
    const path=new URL(request.url()).pathname;
    if(/\/v1\/menu\/(best-sellers|products|categories)$/.test(path))requests.push(path);
  });
  const nav=page.getByRole('navigation',{name:'Navigasi utama'});
  for(let i=0;i<2;i++){
    await nav.getByRole('button',{name:/Keranjang/}).click();
    await expect(page.getByRole('heading',{name:'Keranjangmu'})).toBeVisible();
    await nav.getByRole('button',{name:'Menu',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Best Seller'})).toBeVisible();
    await expect(page.getByRole('button',{name:'Detail Butter croissant'})).toBeVisible();
  }
  expect(bestSellerRequests).toBe(initial);
  expect(requests).toEqual([]);
});

test('scoped demo QR keeps the curated menu when switching pages',async({page})=>{
 await menuFixture(page);
 const scope='1234567890abcdef1234567890abcdef';
 const scopes:string[]=[];
 await page.route('**/v1/menu/best-sellers*',async route=>{
  scopes.push(new URL(route.request().url()).searchParams.get('scope')||'');
  return route.fulfill({json:{data:[croissant]}});
 });
 await page.goto('/demo/table/01?demo='+scope);
 const section=page.getByRole('region',{name:'Daftar produk Best Seller'});
 await expect(section.getByRole('button',{name:'Detail Butter croissant'})).toBeVisible();
 await expect(page).toHaveURL(new RegExp('demo='+scope));
 const nav=page.getByRole('navigation',{name:'Navigasi utama'});
 await nav.getByRole('button',{name:/Keranjang/}).click();
 await nav.getByRole('button',{name:'Menu',exact:true}).click();
 await expect(section.getByRole('button',{name:'Detail Butter croissant'})).toBeVisible();
 expect(scopes.length).toBeGreaterThan(0);
 expect(scopes.every(s=>s===scope)).toBe(true);
});

test('demo POS saves best sellers without a manually entered code and creates a scoped QR', async ({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await menuFixture(page);
 let savedScope='';
 await page.route('**/v1/menu/demo/best-sellers/*',async route=>{
  expect(route.request().method()).toBe('PUT');
  const authorization=route.request().headers().authorization||'';
  expect(authorization).toMatch(/^Bearer [a-f0-9]{64}$/);
  savedScope=new URL(route.request().url()).pathname.split('/').pop()||'';
  expect(savedScope).toMatch(/^[a-f0-9]{32}$/);
  expect(route.request().postDataJSON().product_ids).toContain(croissant.id);
  await route.fulfill({json:{data:{product_ids:[latte.id,croissant.id]}}});
 });
 await page.goto('/pos/demo');
 await page.getByRole('button',{name:'Buka shift demo'}).click();
 const nav=page.getByRole('navigation',{name:'Navigasi kasir'});
 await nav.getByRole('button',{name:'Kelola Best Seller'}).click();
 const editor=page.locator('.bestseller-manager');
 await expect(editor.getByRole('button',{name:/Butter croissant/})).toBeVisible();
 await expect(editor.locator('input[type=password]')).toHaveCount(0);
 await editor.getByRole('button',{name:/Butter croissant/}).click();
 await editor.getByRole('button',{name:'Simpan Best Seller'}).click();
 await expect(editor.getByRole('status')).toContainText('Best Seller berhasil disimpan');
 await nav.getByRole('button',{name:'Kelola meja'}).click();
 await page.getByRole('button',{name:'Lihat QR'}).first().click();
 const value=await page.getByRole('dialog').getByLabel('Tautan menu').inputValue();
 expect(new URL(value).searchParams.get('demo')).toBe(savedScope);
});


for(const width of [390,1440]){
 test('bestseller editor keeps catalog position when selecting multiple products at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await menuFixture(page);
  const catalog=Array.from({length:18},(_,i)=>({...croissant,id:'product-'+i,name:'Menu '+String(i+1).padStart(2,'0')}));
  await page.route('**/v1/menu/products?*',route=>route.fulfill({json:{data:catalog}}));
  await page.route('**/v1/menu/best-sellers*',route=>route.fulfill({json:{data:[]}}));
  await page.goto('/pos/demo');
  await page.getByRole('button',{name:'Buka shift demo'}).click();
  await page.getByRole('navigation',{name:'Navigasi kasir'}).getByRole('button',{name:'Kelola Best Seller'}).click();
  const editor=page.locator('.bestseller-manager');
  const region=editor.getByRole('region',{name:'Daftar katalog'});
  const product=(i:number)=>region.getByRole('button',{name:new RegExp('Menu '+String(i).padStart(2,'0'))});
  await expect(product(1)).toBeVisible();
  for(let i=1;i<=8;i++){
   await product(i).scrollIntoViewIfNeeded();
   const box=await region.boundingBox();
   expect(box).not.toBeNull();
   const previous=await region.evaluate(el=>el.scrollTop);
   await product(i).click();
   await expect(product(i)).toHaveAttribute('aria-pressed','true');
   expect(await region.evaluate(el=>el.scrollTop)).toBe(previous);
   const next=await region.boundingBox();
   expect(Math.abs(next!.y-box!.y)).toBeLessThan(2);
   expect(Math.abs(next!.height-box!.height)).toBeLessThan(2);
  }
  await expect(product(9)).toBeDisabled();
  if(width===390)await editor.getByRole('button',{name:/Pilihan 8\/8/}).click();
  const selected=editor.getByRole('region',{name:'Daftar pilihan Best Seller'});
  await expect(selected.locator('.bestseller-order')).toHaveCount(8);
  await selected.getByRole('button',{name:'Hapus Menu 08'}).click();
  await expect(selected.locator('.bestseller-order')).toHaveCount(7);
  if(width===390)await editor.getByRole('button',{name:/Katalog 18/}).click();
  await expect(product(9)).toBeEnabled();
  await expect(editor.getByRole('button',{name:'Simpan Best Seller'})).toBeEnabled();
  await noOverflow(page);
 });
}
