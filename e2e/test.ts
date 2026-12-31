import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

export { expect };

/** Stands in for the real map, so the tests need no other site. Its shape still makes the map's worker run. */
const MAP_STYLE = {
  version: 8,
  sources: {
    land: {
      type: 'geojson',
      data: { type: 'Polygon', coordinates: [[[120, 5], [127, 5], [127, 19], [120, 19], [120, 5]]] }, // prettier-ignore
    },
  },
  layers: [
    { id: 'sea', type: 'background', paint: { 'background-color': '#b7d7e8' } },
    { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#f4efe6' } },
  ],
};

/** Every test also fails on an error in the browser's console, on any page it opens. */
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      context.on('weberror', (error) => errors.push(error.error().message));
      context.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await context.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ json: MAP_STYLE }));
      await use();
      expect(errors, 'errors in the browser console').toEqual([]);
    },
    { auto: true },
  ],
});

/** Checks the page against the accessibility rules a program can check, once nothing on it is still fading in. */
export async function expectAccessible(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const passing = document
      .getAnimations()
      .filter(({ effect }) => effect?.getComputedTiming().iterations !== Infinity);
    await Promise.allSettled(passing.map(({ finished }) => finished));
  });
  const { violations } = await new AxeBuilder({ page }).analyze();
  const found = violations.map(
    ({ id, help, nodes }) => `${id}: ${help}, at ${nodes.map((n) => n.target).join(' and ')}`,
  );
  expect(found, 'accessibility problems').toEqual([]);
}
