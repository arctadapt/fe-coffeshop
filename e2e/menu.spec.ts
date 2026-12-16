import { expect, test, type Page } from '@playwright/test';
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
  await page.route('**/v1/menu/**', async route => {
    expect(route.request().headers()['x-merchant-id']).toBe(MERCHANT);
    expect(route.request().headers().authorization).toBeUndefined();
    const path = new URL(route.request().url()).pathname;
    if (fail) return route.fulfill({ status: 503, json: { message: 'Fixture unavailable' } });
    const data = path.endsWith('/categories') ? [coffee, pastry]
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

test('four screens, addon choices, favorites, persisted cart and simulated checkout', async ({ page }, info) => {
  await menuFixture(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Mulai' })).toBeVisible();
  await capture(page, info.outputPath('01-onboarding.png'));
  await page.getByRole('button', { name: 'Mulai' }).click();
  await expect(page.getByRole('button', { name: 'Detail Es kopi susu' })).toBeVisible();
  await capture(page, info.outputPath('02-menu.png'));
  await page.getByRole('button', { name: 'Coffee', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Detail Butter croissant' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pilih opsi Es kopi susu' }).click();
  const add = page.getByRole('button', { name: /Tambah ke keranjang/ });
  await expect(add).toBeEnabled();
  const oat = page.getByRole('radio', { name: 'Oat milk' });
  await oat.focus(); await oat.press('Space'); await expect(oat).toBeChecked();
  await expect(add).toContainText(/29[.\s]?000/);
  await page.getByRole('button', { name: 'Simpan ke favorit' }).click();
  await expect(page.getByRole('button', { name: 'Hapus dari favorit' })).toBeVisible();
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
  await page.getByRole('button', { name: 'Checkout simulasi' }).click();
  await expect(page.getByRole('dialog')).toContainText('Tidak ada pesanan nyata');
  await page.getByRole('button', { name: 'Kembali ke menu', exact: true }).last().click();
  await expect(page.getByRole('button', { name: 'Detail Es kopi susu' })).toBeVisible();
});

test('320px viewport, reduced motion and API error state', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await menuFixture(page, true);
  await page.goto('/menu');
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
    await page.getByRole('button',{name:/Mulai/}).click();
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
    await expect(page.getByRole('button',{name:'Checkout simulasi'})).toBeEnabled();
  });
}
