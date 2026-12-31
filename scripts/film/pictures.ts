import { chromium, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Takes the pictures of the app and the portal that the landing page shows, and the one that goes with links
// to the site. Run it again when they look different, after `npm run site:build` and while `npm run site:serve`
// runs:  node scripts/film/pictures.ts

const site = 'http://localhost:4173/pharmal/';
const folder = new URL('../../apps/web/src/features/landing/pictures/', import.meta.url);
const preview = new URL('../../apps/web/src/app/opengraph-image.png', import.meta.url);

/** How far the map moves, so that the pharmacies sit to the right of the bay. */
const BAY = { x: 190, y: -190 };

const browser = await chromium.launch({ channel: 'chrome' });
await Promise.all([
  (async () => {
    // The search and what it finds, as wide as the field.
    const page = await open({ width: 390, height: 844 }, 3);
    await page.goto('app/');
    const field = page.getByRole('searchbox');
    await field.fill('biogesic');
    const found = page.getByRole('link', { name: 'Paracetamol 500 mg tablet' });
    await found.waitFor();
    const [top, bottom] = [(await field.boundingBox())!, (await found.boundingBox())!];
    const edges = { x: bottom.x - 1, width: bottom.width + 2 };
    await write(
      await page.screenshot({ clip: { ...edges, y: top.y - 4, height: bottom.y + bottom.height - top.y + 5 } }),
      'search',
    );
  })(),
  (async () => {
    // The map alone, moved so that Manila Bay leaves room for a text, and without the ferry lines there.
    const page = await open({ width: 1000, height: 1400 }, 1.5);
    await page.route('**/styles/**', async (route) => {
      const style = (await (await route.fetch()).json()) as { layers: { id: string }[] };
      style.layers = style.layers.filter(({ id }) => !id.includes('ferry'));
      await route.fulfill({ json: style });
    });
    await page.goto('app/medicine/paracetamol-500-mg-tablet');
    await page.locator('.maplibregl-map').waitFor();
    await page.addStyleTag({
      content: `.maplibregl-map { position: fixed !important; inset: 0; z-index: 9; width: 100vw !important; height: 100vh !important }
        .maplibregl-ctrl { display: none !important }`,
    });
    await page.waitForTimeout(500);
    await page.mouse.move(400, 700);
    await page.mouse.down();
    await page.mouse.move(400 + BAY.x, 700 + BAY.y, { steps: 20 });
    await page.waitForTimeout(300); // so it stops without gliding on
    await page.mouse.up();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // the map draws a little after its last download
    await write(await page.screenshot(), 'map', 74);
  })(),
  (async () => {
    // A price that looks like a slip, and the question the portal asks about it.
    const page = await open({ width: 1240, height: 1010 }, 2);
    await page.goto('portal/sign-in/');
    await page.getByRole('button', { name: 'Makatigbas Pharmacy' }).click();
    await page.getByLabel('Branch').selectOption('Ermita');
    await page.getByRole('searchbox').fill('paracetamol');
    const price = page.getByRole('textbox', { name: 'Price of Paracetamol' }).last();
    await price.fill('1425');
    await price.press('Enter');
    await page.getByText('Is that right?').waitFor();
    await page.waitForTimeout(500);
    const { x, y } = (await page.getByRole('heading', { name: 'Inventory' }).boundingBox())!;
    const left = x - 32; // without the menu
    await write(
      await page.screenshot({ clip: { x: left, y: y - 32, width: 1240 - left, height: 1010 - y + 32 } }),
      'portal',
    );
  })(),
  (async () => {
    // The top of the landing page without its buttons, and with the film at the map.
    const page = await open({ width: 1200, height: 630 }, 1);
    await page.goto('');
    await page.addStyleTag({
      content:
        'nav, video + button, h1 + div p + p, h1 + div + div { display: none !important } h1 + div { display: block !important }',
    });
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

async function write(png: Buffer, name: string, quality = 86): Promise<void> {
  const { size } = await sharp(png)
    .webp({ quality })
    .toFile(fileURLToPath(new URL(`${name}.webp`, folder)));
  console.log(`${name}.webp`, `${Math.round(size / 1024)} KB`);
}
