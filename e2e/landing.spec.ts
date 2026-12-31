import { expect, expectAccessible, test } from './test.ts';

// The landing page.

test('leads to the download, the app and the portal', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ang gamot na hanap mo, baka nasa kanto lang.');
  await expect(page.getByRole('link', { name: 'Download for Android' }).first()).toHaveAttribute(
    'href',
    'https://github.com/Aris-Artates/pharmal/releases/latest/download/pharmal.apk',
  );

  await page.getByRole('link', { name: 'Open it in your browser' }).first().click();
  await expect(page.getByRole('searchbox', { name: 'Medicine or brand name' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'Try the pharmacy portal' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to your pharmacy' })).toBeVisible();
  await page.getByRole('link', { name: 'PharmaL, back to the front page' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('nasa kanto lang');
});

test('has no dead links or missing pictures', async ({ page, request }) => {
  await page.goto('');
  const links = await page.getByRole('link').evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href));
  for (const link of new Set(links)) {
    const { origin, hash } = new URL(link);
    if (origin !== new URL(page.url()).origin) continue;
    if (hash) await expect(page.locator(hash), link).toBeAttached();
    else expect((await request.get(link)).status(), link).toBe(200);
  }

  for (const picture of await page.locator('img').all()) {
    await picture.scrollIntoViewIfNeeded(); // they load when they are about to be seen
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  const preview = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(preview).toMatch(/^https:\/\/aris-artates\.github\.io\/pharmal\/opengraph-image/);
  const { pathname } = new URL(preview!);
  expect((await request.get(pathname)).headers()['content-type']).toBe('image/png');
});

test('fits the screen and reads well', async ({ page }) => {
  await page.goto('');
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

// A browser without toolbars, such as Zen, gives the page a window as tall as the screen.
for (const [width, height] of [
  [1920, 1080],
  [2560, 1440],
  [1280, 1000],
  [1366, 650],
  [3440, 1440],
] as const) {
  test(`fills a window of ${width} by ${height} with the first section`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('');
    const bottomOf = (selector: string) =>
      page.locator(selector).evaluate((element) => Math.round(element.getBoundingClientRect().bottom));
    expect(await bottomOf('.hero')).toBe(height);
    expect(await bottomOf('.hero a >> text=Download for Android')).toBe(height);
    expect(await bottomOf('video')).toBe(height);

    // And the headline has room.
    const spare = await page.getByRole('heading', { level: 1 }).evaluate((h1) => {
      const header = h1.previousElementSibling!.getBoundingClientRect();
      return { sideways: h1.clientWidth - h1.scrollWidth, above: h1.getBoundingClientRect().top - header.bottom };
    });
    expect(spare.sideways).toBeGreaterThanOrEqual(0);
    expect(spare.above).toBeGreaterThanOrEqual(0);
  });
}

test('plays the film, and pauses it on request', async ({ page }) => {
  await page.goto('');
  const film = page.locator('video');
  const time = () => film.evaluate((video: HTMLVideoElement) => video.currentTime);
  await expect.poll(time).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(film).toHaveJSProperty('paused', true);
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(film).toHaveJSProperty('paused', false);
});

test('leaves the film still for people who asked for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  const button = page.getByRole('button', { name: 'Play' });
  await expect.poll(async () => (await button.boundingBox())?.width).toBeGreaterThan(80); // large, as it is needed
  await expect(page.locator('video')).toHaveJSProperty('paused', true);
  await button.click();
  await expect(page.locator('video')).toHaveJSProperty('paused', false);
});
