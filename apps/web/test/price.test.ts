import { expect, test } from 'vitest';
import { looksLikeSlip, parsePrice } from '../src/features/inventory/price';

test('reads prices the way people type them', () => {
  expect(['12.5', '12', ' 12.50 ', '₱12.50', '1,250.75', '1250', '0.25'].map(parsePrice)).toEqual([
    12.5, 12, 12.5, 12.5, 1250.75, 1250, 0.25,
  ]);
});

test('refuses what could be misread', () => {
  for (const typed of ['', '5,50', '1,25', '12.505', '-3', '0', '0.00', 'free', '12..5', '10000000']) {
    expect(parsePrice(typed), typed).toBeUndefined();
  }
});

test('notices a slipped decimal point', () => {
  expect(looksLikeSlip(12.5, 1250)).toBe(true);
  expect(looksLikeSlip(12.5, 1.25)).toBe(true);
  expect(looksLikeSlip(12.5, 14)).toBe(false);
  expect(looksLikeSlip(12.5, 9)).toBe(false);
});
