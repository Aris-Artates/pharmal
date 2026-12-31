import { expect, expectAccessible, test } from './test.ts';

// The shopper app's web version.

test('finds a medicine by its brand, and shows who has it', async ({ page }) => {
  await page.goto('app/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('searchbox', { name: 'Medicine or brand name' }).fill('biogesic');
  await expect(page.getByText('Also sold or known as Biogesic')).toBeVisible();
  await page.getByRole('link', { name: 'Paracetamol 500 mg tablet' }).click();

  await expect(page).toHaveURL(/\/app\/medicine\/paracetamol-500-mg-tablet$/);
  await expect(page.getByRole('status')).toHaveText('7 pharmacies have it near Manila');
  await expect(page.getByText('Lowest price').first()).toBeVisible();
  await expectAccessible(page);
});

test('says so when nothing matches', async ({ page }) => {
  await page.goto('app/');
  await page.getByRole('searchbox', { name: 'Medicine or brand name' }).fill('qqqq');
  await expect(page.getByRole('status')).toContainText('No medicine matches “qqqq”');
});

test('narrows the list with filters, and clears them again', async ({ page }) => {
  await page.goto('app/medicine/paracetamol-500-mg-tablet');
  const count = page.getByText(/pharmac(y has|ies have) it near Manila/);
  await expect(count).toHaveText(/^7 /);

  await page.getByRole('button', { name: 'Filters' }).click();
  const sheet = page.getByRole('dialog', { name: 'Filters' });
  await sheet.getByRole('radio', { name: '2 km' }).click();
  await sheet.getByRole('radio', { name: 'Duterteh Drugstore' }).click();
  await expect(sheet.getByText('Nothing matches')).toBeVisible();
  await sheet.getByRole('button', { name: 'Clear' }).click();
  await sheet.getByRole('radio', { name: 'Generic' }).click();
  await expectAccessible(page);
  await sheet.getByRole('button', { name: 'Show 6 pharmacies' }).click();

  await expect(count).toHaveText(/^6 /);
  await expect(page.getByRole('button', { name: 'Filters, 1 on' })).toBeVisible();
});

test('works from the keyboard alone', async ({ page }) => {
  await page.goto('app/medicine/paracetamol-500-mg-tablet');
  await page.getByRole('button', { name: 'Filters' }).focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Filters' });
  await sheet.getByRole('radio', { name: 'Branded' }).focus();
  await page.keyboard.press('Space');
  await expect(sheet.getByRole('radio', { name: 'Branded' })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Filters, 1 on' })).toBeVisible();
});

test('shows the pharmacies on a map', async ({ page, isMobile }) => {
  await page.goto('app/medicine/ibuprofen-200-mg-capsule');
  if (isMobile) await page.getByRole('radio', { name: 'Map' }).click();
  const pin = page.getByRole('button', { name: 'Duterteh Drugstore, Malate, ₱20.50' });
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Shabuprofen, 10 capsules')).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Directions to Duterteh Drugstore, Malate' })).toHaveAttribute(
    'href',
    /destination=14\.5672,120\.9927$/,
  );
  await expectAccessible(page);
});

test('looks in another city', async ({ page }) => {
  await page.goto('app/medicine/paracetamol-500-mg-tablet');
  await page.getByRole('button', { name: 'Searching near Manila. Change' }).click();
  await page.getByRole('button', { name: 'Cebu City' }).click();
  await expect(page.getByText('3 pharmacies have it near Cebu City')).toBeVisible();
});

test('looks around the shopper once they allow it, and remembers that', async ({ page, context }) => {
  await context.setGeolocation({ latitude: 7.0644, longitude: 125.6079 });
  await page.goto('app/medicine/ibuprofen-200-mg-capsule');
  await page.getByRole('button', { name: 'Searching near Manila. Change' }).click();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByRole('alert')).toBeVisible(); // not allowed yet

  await context.grantPermissions(['geolocation']);
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText('San Pedro, 50 m')).toBeVisible();
  await page.reload();
  await expect(page.getByText('San Pedro, 50 m')).toBeVisible();
});

test('can be kept on a home screen', async ({ page, request }) => {
  await page.goto('app/medicine/paracetamol-500-mg-tablet');
  const manifest = new URL((await page.locator('link[rel=manifest]').getAttribute('href'))!, page.url());
  const { name, start_url, icons } = await (await request.get(manifest.href)).json();
  expect(name).toBe('PharmaL');
  expect(new URL(start_url, manifest).pathname).toBe('/pharmal/app/');
  for (const { src } of icons) {
    expect((await request.get(new URL(src, manifest).href)).headers()['content-type']).toBe('image/png');
  }
});
