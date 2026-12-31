import { chromium, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Takes the pictures of the app and the portal that the landing page shows, and the one that goes with links
// to the site. Run it again when they look different, after `npm run site:build` and while `npm run site:serve`
// runs:  node scripts/film/pictures.ts

const site = 'http://localhost:4173/pharmal/';
const folder = new URL('../../apps/web/src/features/landing/pictures/', import.meta.url);
const preview = new URL('../../apps/web/src/app/opengraph-image.png', import.meta.url);

const browser = await chromium.launch({ channel: 'chrome' });
await Promise.all([
  onPhone(async (page) => {
    await page.goto('app/');
    await page.getByRole('searchbox').fill('biogesic');
    await page.getByText('Also sold or known as Biogesic').waitFor();
    await save(page, 'have', (await page.getByRole('heading', { level: 1 }).boundingBox())!.y - 14);
  }),
  onPhone(async (page) => {
    await page.goto('app/medicine/ibuprofen-200-mg-capsule');
    await filter(page, 'Generic', '2 km');
    const card = page.getByText('Makatigbas Pharmacy').first();
    await card.evaluate((element) => element.scrollIntoView({ block: 'start' }));
    await save(page, 'how-much', (await card.boundingBox())!.y - 30);
  }),
  onPhone(async (page) => {
    await page.goto('app/medicine/paracetamol-500-mg-tablet');
    await filter(page, 'Generic', '2 km');
    await page.getByRole('radio', { name: 'Map' }).click();
    await page.getByRole('button', { name: /^Makatigbas Pharmacy, Ermita/ }).click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // the map draws a little after its last download
    await save(page, 'where', (await page.locator('.maplibregl-map').boundingBox())!.y + 104);
  }),
  (async () => {
    const page = await open({ width: 1240, height: 780 }, 2);
    await page.goto('portal/sign-in/');
    await page.getByRole('button', { name: 'Makatigbas Pharmacy' }).click();
    await page.getByLabel('Branch').selectOption('Ermita');
    await page.getByRole('searchbox').fill('paracetamol');
    await page.getByRole('heading', { name: 'Inventory' }).click(); // so nothing has the focus
    await write(await page.screenshot(), 'portal');
  })(),
  (async () => {
    // The top of the landing page without its buttons, and with the film at the map.
    const page = await open({ width: 1200, height: 630 }, 1);
    await page.goto('');
    await page.addStyleTag({ content: 'nav, video + button, h1 + p ~ * { display: none !important }' });
    await page.locator('video').evaluate(async (video: HTMLVideoElement) => {
      video.currentTime = 16.5;
      await new Promise((resolve) => video.addEventListener('seeked', resolve, { once: true }));
    });
    await sharp(await page.screenshot())
      .png({ palette: true, quality: 90 })
      .toFile(fileURLToPath(preview));
    console.log('opengraph-image.png');
  })(),
]);
await browser.close();

async function open(viewport: { width: number; height: number }, deviceScaleFactor: number): Promise<Page> {
  return browser.newPage({ baseURL: site, viewport, deviceScaleFactor, reducedMotion: 'reduce' });
}

async function onPhone(take: (page: Page) => Promise<void>): Promise<void> {
  await take(await open({ width: 390, height: 844 }, 3));
}

async function filter(page: Page, ...choices: string[]): Promise<void> {
  await page.getByRole('button', { name: 'Filters' }).click();
  for (const name of choices) await page.getByRole('radio', { name, exact: true }).click();
  await page.getByRole('button', { name: /^Show \d/ }).click();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
}

/** Saves a piece of the phone's screen that is as wide as the phone. */
async function save(page: Page, name: string, y: number): Promise<void> {
  await write(await page.screenshot({ clip: { x: 0, y, width: 390, height: 336 } }), name);
}

async function write(png: Buffer, name: string): Promise<void> {
  const { size } = await sharp(png)
    .webp({ quality: 86 })
    .toFile(fileURLToPath(new URL(`${name}.webp`, folder)));
  console.log(`${name}.webp`, `${Math.round(size / 1024)} KB`);
}
