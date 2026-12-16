import {test,expect} from '@playwright/test';
test('hosted POS supports open bills, revisions, split payment and shift handover without operational APIs',async({page})=>{
 const requests:string[]=[];
 page.on('request',r=>{if(/\/v1\//.test(new URL(r.url()).pathname))requests.push(r.url());});
 await page.route('**/v1/**',r=>r.abort());
 await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();
 const nav=page.getByRole('navigation',{name:'Navigasi kasir'});
 const latte=page.getByRole('button',{name:'Tambah Caffe Latte dari katalog',exact:true});
 await expect(latte).toBeDisabled();
 await page.getByRole('button',{name:'Meja 02 Pilih meja'}).click();
 await expect(page.getByRole('group',{name:'Pilih meja demo'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Ubah meja'})).toBeVisible();await latte.click();await page.getByRole('button',{name:'Tambah ke keranjang',exact:true}).click();
 await page.getByRole('button',{name:'Bayar nanti'}).click();
 await expect(page.getByRole('heading',{name:'Daftar pesanan'})).toBeVisible();
 await expect(page.getByLabel('Dokumen demo')).toContainText('KITCHEN TICKET DEMO');
 await expect(page.getByLabel('Dokumen demo')).toContainText('Meja 02');
 await page.getByRole('button',{name:'Tambah menu'}).click();await latte.click();await page.getByRole('button',{name:'Tambah ke keranjang',exact:true}).click();
 await page.getByRole('button',{name:'Simpan tambahan'}).click();
 await page.getByRole('button',{name:'Bayar tagihan'}).click();
 await page.getByLabel('Nominal pembayaran (Rp)').fill('10000');await page.getByRole('button',{name:'Catat pembayaran demo'}).click();
 await page.getByRole('button',{name:'Kembali ke daftar pesanan'}).click();
 await page.getByRole('button',{name:'Bayar sebagian',exact:true}).click();
 await expect(page.locator('.pos-bill-card')).toContainText('Bayar sebagian');
 await page.getByRole('button',{name:'Tambah menu',exact:true}).click();
 await expect(page.getByText('Pesanan terkonfirmasi',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Kurangi Caffe Latte'})).toHaveCount(0);
 await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();
 await page.getByRole('button',{name:'Simpan tambahan'}).click();
 await expect(page.locator('.pos-bill-card')).toContainText('Bayar sebagian');
 await nav.getByRole('button',{name:'Kelola meja'}).click();const occupiedCard=page.locator('.hosted-table-card').filter({hasText:'Meja 02'});await expect(occupiedCard).toContainText('Open bill');await expect(occupiedCard.getByRole('button',{name:'Tandai kosong'})).toBeDisabled();
 await nav.getByRole('button',{name:'Closing shift'}).click();
 await page.getByLabel('Tunai · aktual (Rp)',{exact:true}).fill('210000');
 await expect(page.getByRole('button',{name:'Simpan deklarasi demo'})).toBeDisabled();
 await page.getByRole('checkbox',{name:/Konfirmasi serah terima/}).check();
 await page.getByRole('button',{name:'Simpan deklarasi demo'}).click();await page.getByRole('button',{name:'Konfirmasi closing demo'}).click();
 await page.getByRole('button',{name:'Buka shift berikutnya'}).click();await page.getByRole('button',{name:'Buka shift demo'}).click();
 await nav.getByRole('button',{name:/Daftar pesanan/}).click();await page.getByRole('button',{name:'Bayar tagihan'}).click();
 await expect(page.getByLabel('Nominal pembayaran (Rp)')).toHaveValue('57000');
 await page.getByRole('button',{name:'Catat pembayaran demo'}).click();
 await expect(page.getByRole('heading',{name:'Riwayat transaksi'})).toBeVisible();
 await expect(page.getByLabel('Dokumen demo')).toContainText('STRUK LUNAS');
 await nav.getByRole('button',{name:'Kelola meja'}).click();const settledCard=page.locator('.hosted-table-card').filter({hasText:'Meja 02'});await expect(settledCard).toContainText('Digunakan · tidak ada open bill');await settledCard.getByRole('button',{name:'Tandai kosong'}).click();await expect(settledCard).toContainText('Tersedia');
 await nav.getByRole('button',{name:'Pesanan baru',exact:true}).click();
 await page.getByRole('button',{name:'Takeaway',exact:true}).click();await latte.click();await page.getByRole('button',{name:'Tambah ke keranjang',exact:true}).click();await page.getByRole('button',{name:'Bayar sekarang'}).click();await page.getByRole('button',{name:'Catat pembayaran demo'}).click();
 await expect(page.getByLabel('Dokumen demo')).toContainText('Takeaway');
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(requests).toEqual([]);
});


test('cashier catalogue scrolls independently while sidebar, table and payment stay visible',async({page})=>{
 await page.setViewportSize({width:1024,height:768});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/pos/demo');
 await page.getByRole('button',{name:'Buka shift demo'}).click();
 await page.getByRole('button',{name:'Meja 02 Pilih meja'}).click();
 const catalog=page.getByRole('region',{name:'Daftar menu POS'});
 const payment=page.getByRole('button',{name:'Bayar sekarang',exact:true});
 await expect(catalog).toBeVisible();
 await expect(payment).toBeVisible();
 await expect.poll(()=>catalog.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
 const before=await payment.boundingBox();
 const table=page.getByRole('button',{name:'Ubah meja'});
 const tableBefore=await table.boundingBox();
 await catalog.hover();
 await page.mouse.wheel(0,600);
 await expect.poll(()=>catalog.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
 expect(await payment.boundingBox()).toEqual(before);
 expect(await table.boundingBox()).toEqual(tableBefore);
 expect(await page.evaluate(()=>({y:window.scrollY,overflow:document.documentElement.scrollHeight-window.innerHeight}))).toEqual({y:0,overflow:0});
 await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();
 await expect(payment).toBeEnabled();
 await expect(payment).toBeInViewport();
 await page.setViewportSize({width:390,height:844});
 await expect(catalog).toBeVisible();
 await expect(page.getByRole('button',{name:/1 item ·/})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('custom options preserve separate variants, price and kitchen document',async({page})=>{
 await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();
 await page.getByRole('button',{name:'Meja 02 Pilih meja'}).click();
 const latte=page.getByRole('button',{name:'Tambah Caffe Latte dari katalog',exact:true});
 await latte.click();let dialog=page.getByRole('dialog');
 await dialog.getByText('Large',{exact:false}).first().click();await dialog.getByText('Less sugar',{exact:true}).click();
 await dialog.getByText('Oat milk',{exact:false}).first().click();
 await dialog.getByRole('button',{name:'Tambah ke keranjang',exact:true}).click();
 await latte.click();await page.getByRole('dialog').getByRole('button',{name:'Tambah ke keranjang',exact:true}).click();
 await expect(page.locator('.hosted-cart-items .pos-cart-line')).toHaveCount(2);
 await expect(page.locator('.hosted-cart-items')).toContainText('Less sugar');
 await expect(page.locator('.hosted-cart-items')).toContainText('Oat milk');
 await page.getByRole('button',{name:'Bayar nanti'}).click();
 await expect(page.getByLabel('Dokumen demo')).toContainText('Less sugar');
 await expect(page.getByLabel('Dokumen demo')).toContainText('Oat milk');
 await page.getByRole('button',{name:'Bayar tagihan'}).click();
 await expect(page.getByLabel('Nominal pembayaran (Rp)')).toHaveValue('62000');
});
test('table manager moves and merges open bills',async({page})=>{await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();const nav=page.getByRole('navigation',{name:'Navigasi kasir'});for(const n of ['01','02']){await nav.getByRole('button',{name:'Pesanan baru',exact:true}).click();await page.getByRole('button',{name:'Meja '+n+' Pilih meja'}).click();await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();await page.getByRole('button',{name:'Bayar nanti'}).click();}await nav.getByRole('button',{name:'Kelola meja'}).click();const card=(n:string)=>page.locator('.hosted-table-card').filter({hasText:'Meja '+n});await card('01').getByRole('button',{name:'Pindah meja'}).click();await page.getByLabel('Meja tujuan').selectOption('Meja 03');await page.getByRole('button',{name:'Konfirmasi pindah'}).click();await expect(card('01')).toContainText('Digunakan · tidak ada open bill');await expect(card('03')).toContainText('Open bill');await card('03').getByRole('button',{name:'Gabung meja'}).click();await page.getByLabel('Meja tujuan').selectOption('Meja 02');await page.getByRole('button',{name:'Konfirmasi gabung'}).click();await expect(card('03')).toContainText('Digunakan · tidak ada open bill');await nav.getByRole('button',{name:/Daftar pesanan/}).click();await expect(page.locator('.pos-bill-card').filter({has:page.getByRole('heading',{name:'Meja 02',exact:true})})).toContainText(/30[. ]000/);await expect(page.locator('.pos-bill-card').filter({has:page.getByRole('heading',{name:'Meja 03',exact:true})})).toContainText('Digabung');});

test('kitchen initial and addition tickets advance independently',async({page})=>{await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();const nav=page.getByRole('navigation',{name:'Navigasi kasir'});await page.getByRole('button',{name:'Meja 02 Pilih meja'}).click();await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();await page.getByRole('button',{name:'Bayar nanti'}).click();await page.getByRole('button',{name:'Tambah menu',exact:true}).click();await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();await page.getByRole('button',{name:'Simpan tambahan'}).click();await nav.getByRole('button',{name:'Kitchen display'}).click();await expect(page.locator('.kitchen-ticket')).toHaveCount(2);const initial=page.locator('.kitchen-ticket').filter({hasText:'PESANAN AWAL'});const added=page.locator('.kitchen-ticket').filter({hasText:'TAMBAHAN'});await expect(added).toContainText('1 × Espresso');await initial.getByRole('button',{name:'Mulai proses'}).click();await initial.getByRole('button',{name:'Tandai siap'}).click();await initial.getByRole('button',{name:'Tandai diantar'}).click();await expect(added.getByRole('button',{name:'Mulai proses'})).toBeVisible();await expect(initial).toHaveCount(0);await page.getByRole('button',{name:'Riwayat kitchen'}).click();await expect(initial).toBeVisible();});

test('QRIS terminal selection records provider and shows totals only after blind declaration',async({page})=>{await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();await page.getByRole('button',{name:'Takeaway',exact:true}).click();await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();await page.getByRole('button',{name:'Bayar sekarang'}).click();await page.getByRole('button',{name:'QRIS (simulasi)',exact:true}).click();await expect(page.getByRole('button',{name:'Catat pembayaran demo'})).toBeDisabled();await page.getByRole('group',{name:'Terminal pembayaran'}).getByRole('button',{name:/BCA/}).click();await page.getByRole('button',{name:'Catat pembayaran demo'}).click();await page.getByRole('navigation',{name:'Navigasi kasir'}).getByRole('button',{name:'Closing shift'}).click();await expect(page.getByText('Rincian penerimaan per terminal',{exact:true})).toHaveCount(0);await page.getByLabel('Tunai · aktual (Rp)',{exact:true}).fill('200000');await page.getByRole('button',{name:'Simpan deklarasi demo'}).click();await expect(page.getByText('Rincian penerimaan per terminal',{exact:true})).toBeVisible();await page.getByText('Rincian penerimaan per terminal',{exact:true}).click();await expect(page.locator('.demo-row').filter({hasText:'QRIS (simulasi) · BCA / EDC 01'})).toContainText(/15[. ]000/);await expect(page.getByRole('button',{name:'Konfirmasi closing demo'})).toBeEnabled();});

test('shift receipt review supports checking EDC and cash without re-entering noncash totals',async({page})=>{await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();await page.getByRole('button',{name:'Takeaway',exact:true}).click();await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();await page.getByRole('button',{name:'Bayar sekarang'}).click();await page.getByRole('button',{name:'QRIS (simulasi)',exact:true}).click();await page.getByRole('group',{name:'Terminal pembayaran'}).getByRole('button',{name:/BCA/}).click();await page.getByRole('button',{name:'Catat pembayaran demo'}).click();await page.getByRole('navigation',{name:'Navigasi kasir'}).getByRole('button',{name:'Cek transaksi shift'}).click();await expect(page.getByRole('heading',{name:'Cek transaksi shift'})).toBeVisible();await expect(page.locator('.demo-row').filter({hasText:'QRIS (simulasi) · BCA / EDC 01'})).toContainText(/15[. ]000/);await expect(page.getByRole('row').filter({hasText:'DEMO-001'})).toContainText('Lunas');await page.getByRole('textbox',{name:'Cari transaksi'}).fill('not-found');await expect(page.getByText('Tidak ada hasil',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Reset filter'}).click();await page.getByLabel('Filter metode pembayaran').selectOption('Tunai');await expect(page.getByText('Tidak ada hasil',{exact:true})).toBeVisible();await page.getByLabel('Filter metode pembayaran').selectOption('QRIS (simulasi)');await expect(page.getByRole('row').filter({hasText:'DEMO-001'})).toBeVisible();await page.getByRole('button',{name:'Lanjut hitung uang tunai'}).click();await expect(page.getByLabel('Tunai · aktual (Rp)')).toBeVisible();await expect(page.getByRole('textbox')).toHaveCount(1);await page.getByLabel('Tunai · aktual (Rp)').fill('200000');await page.getByRole('button',{name:'Simpan deklarasi demo'}).click();await expect(page.getByRole('button',{name:'Konfirmasi closing demo'})).toBeEnabled();});


test('receipt review uses compact mobile layout and search',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();await page.getByRole('navigation',{name:'Navigasi kasir'}).getByRole('button',{name:'Cek transaksi shift'}).click();await expect(page.getByRole('heading',{name:'Cek transaksi shift'})).toBeVisible();await expect(page.getByRole('textbox',{name:'Cari transaksi'})).toBeVisible();await expect(page.getByRole('button',{name:'Lanjut hitung uang tunai'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);});

test('transaction history has searchable settled bills and receipt details',async({page})=>{await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();await page.getByRole('button',{name:'Takeaway',exact:true}).click();await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();await page.getByRole('button',{name:'Bayar sekarang'}).click();await page.getByRole('button',{name:'Catat pembayaran demo'}).click();await expect(page.getByRole('heading',{name:'Riwayat transaksi'})).toBeVisible();await expect(page.locator('.history-table tbody tr')).toHaveCount(1);await page.getByRole('textbox',{name:'Cari riwayat transaksi'}).fill('missing');await expect(page.getByText('Tidak ada transaksi yang cocok')).toBeVisible();await page.getByRole('button',{name:'Reset filter'}).click();await page.getByLabel('Filter pembayaran riwayat').selectOption('Debit');await expect(page.locator('.history-table tbody tr')).toHaveCount(0);await page.getByLabel('Filter pembayaran riwayat').selectOption('Tunai');await page.getByRole('button',{name:'Lihat struk DEMO-001'}).click();await expect(page.getByLabel('Dokumen demo')).toContainText('STRUK LUNAS');await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);});


test('shift summary reflects actual demo receipts, open bills and table status',async({page})=>{await page.goto('/pos/demo');await page.getByRole('button',{name:'Buka shift demo'}).click();const nav=page.getByRole('navigation',{name:'Navigasi kasir'});await nav.getByRole('button',{name:'Ringkasan',exact:true}).click();await expect(page.getByRole('heading',{name:'Ringkasan shift 1'})).toBeVisible();await expect(page.getByText('Belum ada pesanan',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Buat pesanan',exact:true}).click();await page.getByRole('button',{name:'Meja 01 Pilih meja'}).click();await page.getByRole('button',{name:'Tambah Espresso dari katalog',exact:true}).click();await page.getByRole('button',{name:'Bayar nanti'}).click();await nav.getByRole('button',{name:'Ringkasan',exact:true}).click();await expect(page.locator('.summary-metric').filter({hasText:'Open bill'})).toContainText(/Rp\s*15[. ]000/);await expect(page.getByRole('button',{name:'Meja 01 · Open bill'})).toBeVisible();await expect(page.locator('.summary-metric-main')).toContainText(/Rp\s*0/);await page.getByRole('button',{name:/Tagihan belum lunas/}).click();await page.getByRole('button',{name:'Bayar tagihan'}).click();await page.getByRole('button',{name:'Catat pembayaran demo'}).click();await nav.getByRole('button',{name:'Ringkasan',exact:true}).click();await expect(page.locator('.summary-metric-main')).toContainText(/Rp\s*15[. ]000/);await expect(page.getByRole('button',{name:'Meja 01 · Digunakan'})).toBeVisible();await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);});
