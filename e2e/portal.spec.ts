import type { Page } from '@playwright/test';
import { expect, expectAccessible, test } from './test.ts';

// The pharmacy portal, and what a change there does to the shopper app.

async function signIn(page: Page, pharmacy: string) {
  await page.goto('portal/');
  await page.getByRole('button', { name: pharmacy }).click();
  await expect(page.getByRole('heading', { name: 'Inventory' })).toBeVisible();
}

test('sends visitors who are not signed in to the sign-in page', async ({ page }) => {
  await page.goto('portal/branches/');
  await expect(page.getByRole('heading', { name: 'Sign in to your pharmacy' })).toBeVisible();
  await expectAccessible(page);
});

test('a new price reaches shoppers, and Undo brings the old one back', async ({ page, context }) => {
  await signIn(page, 'Duterteh Drugstore');
  await page.getByLabel('Branch').selectOption('Malate');
  const price = page.getByRole('textbox', { name: 'Price of Shabuprofen' });
  await expect(price).toHaveValue('20.50');
  await price.fill('18');
  await price.press('Enter');
  await expect(page.getByText('Shabuprofen is now ₱18.00.')).toBeVisible();
  const undo = page.getByRole('button', { name: 'Undo' });
  await undo.hover(); // the message stays for as long as the pointer is on it
  await expectAccessible(page);

  const shopper = await context.newPage();
  await shopper.goto('app/medicine/ibuprofen-200-mg-capsule');
  await expect(shopper.getByText('₱18.00', { exact: true }).first()).toBeVisible();

  await undo.click();
  await expect(price).toHaveValue('20.50');
  await shopper.reload();
  await expect(shopper.getByText('₱20.50', { exact: true }).first()).toBeVisible();
});

test('asks about a price that looks like a slip, and refuses one it can’t read', async ({ page }) => {
  await signIn(page, 'Botika Dimagiba');
  const price = page.getByRole('textbox', { name: 'Price of Ascorbic acid' });
  await price.fill('1975');
  await price.press('Enter');
  await expect(page.getByText('Ascorbic acid went from ₱19.75 to ₱1,975.00. Is that right?')).toBeVisible();

  await price.fill('5,50');
  await price.press('Enter');
  await expect(page.getByRole('alert').filter({ hasText: 'Type a price like 12.50' })).toBeVisible();
  await price.press('Escape');
  await expect(price).toHaveValue('1975.00');
});

test('adds an item and removes it again', async ({ page }) => {
  await signIn(page, 'Duterteh Drugstore');
  await page.getByRole('button', { name: 'Add an item' }).click();
  const dialog = page.getByRole('dialog', { name: /^Add an item to / });
  await dialog.getByRole('button', { name: 'Add item' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Choose a product first.');
  await dialog.getByRole('searchbox', { name: 'Product' }).fill('alaxan');
  await dialog.getByRole('radio', { name: /Alaxan FR/ }).check();
  await dialog.getByRole('textbox', { name: 'Price in pesos' }).fill('88.50');
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Add item' }).click();
  await expect(page.getByRole('textbox', { name: 'Price of Alaxan FR' })).toHaveValue('88.50');

  await page.getByRole('button', { name: 'Remove Alaxan FR, 10 capsules' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByRole('textbox', { name: 'Price of Alaxan FR' })).toHaveCount(0);
});

test('puts a branch on the map, and then in front of shoppers', async ({ page }) => {
  await signIn(page, 'Makatigbas Pharmacy');
  await page.getByRole('link', { name: 'Branches' }).click();
  await page.getByRole('button', { name: 'Edit Bajada' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit Bajada' });
  await expect(dialog.getByText('Click the map where your front door is.')).toBeVisible();
  await dialog.locator('canvas').click({ position: { x: 90, y: 120 } });
  await expect(dialog.getByRole('status')).toHaveText(/^At 7\.\d{5}, 125\.\d{5}\. Drag it to your front door\.$/);
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Go live with Bajada' }).click();
  await expect(page.getByText('Shoppers can find Bajada now.')).toBeVisible();
  await expectAccessible(page);
});

// The widths where the menu, the table and the panels change their places.
for (const width of [320, 768, 1024, 1280]) {
  test(`fits a window ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const overflow = async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await signIn(page, 'Makatigbas Pharmacy');
    await expect(page.getByRole('textbox', { name: 'Price of Norvasc' }).first()).toBeVisible();
    expect(await overflow(), 'how far the inventory sticks out').toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Add an item' }).click();
    await expect(page.getByRole('radio', { name: /Alaxan FR/ })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Branches' }).click();
    await expect(page.getByRole('button', { name: 'Hide Colon' })).toBeVisible();
    expect(await overflow(), 'how far the branches stick out').toBeLessThanOrEqual(0);
  });
}
