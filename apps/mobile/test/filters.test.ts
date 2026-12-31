import { expect, test } from 'vitest';
import { countFilters, NO_FILTERS, priceSteps } from '../src/features/results/filters';

test('offers round prices that split the results', () => {
  expect(priceSteps([3.25, 4.1, 4.75, 5.5, 6, 8.25, 11])).toEqual([5, 6, 9]);
  expect(priceSteps([0.42, 0.55, 0.61, 0.8, 1.2])).toEqual([0.6, 0.7, 0.8]);
  expect(priceSteps([100, 180, 240, 260, 900])).toEqual([200, 250, 300]);
  expect(priceSteps([1.08, 1.23, 1.23, 1.25, 1.25, 1.3, 1.43])).toEqual([1.25, 1.3]);
});

test('offers no price that would hide nothing', () => {
  expect(priceSteps([])).toEqual([]);
  expect(priceSteps([5])).toEqual([]);
  expect(priceSteps([4.75, 4.8, 4.8])).toEqual([]);
});

test('keeps the chosen price on offer after moving to another city', () => {
  expect(priceSteps([4.75, 4.8, 4.8], 6)).toEqual([6]);
});

test('counts what hides results, not the order', () => {
  expect(countFilters(NO_FILTERS)).toBe(0);
  expect(countFilters({ ...NO_FILTERS, sort: 'cheapest' })).toBe(0);
  expect(countFilters({ ...NO_FILTERS, kind: 'generic', radiusKm: 2 })).toBe(2);
});
