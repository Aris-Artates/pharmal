import { medicineSlug } from '@pharmal/contracts';
import { expect, test } from 'vitest';
import { createSampleData } from '../src/index.ts';

const now = Date.parse('2026-06-15T12:00:00Z');

test('gives the same ids and prices every time, with dates that stay recent', () => {
  const later = createSampleData(now + 24 * 60 * 60 * 1000);
  const first = createSampleData(now);
  const withoutDates = (data: typeof first) => ({
    ...data,
    listings: data.listings.map((l) => ({ ...l, confirmedAt: 0 })),
  });
  expect(withoutDates(later)).toEqual(withoutDates(first));
  expect(later.listings[0]!.confirmedAt.getTime() - first.listings[0]!.confirmedAt.getTime()).toBe(86_400_000);
});

test('gives every medicine its own page address', () => {
  const { medicines } = createSampleData(now);
  expect(new Set(medicines.map(medicineSlug)).size).toBe(medicines.length);
});
