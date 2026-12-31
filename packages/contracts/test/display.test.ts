import { expect, test } from 'vitest';
import { ageInDays, formatAge, formatMoney, formatPack, formatUnitPrice, medicineSlug } from '../src/index.ts';

const now = Date.parse('2026-06-15T12:00:00Z');
const hoursAgo = (hours: number) => new Date(now - hours * 60 * 60 * 1000).toISOString();

test('prices keep two decimals and the currency symbol', () => {
  expect(formatMoney(2.5, 'PHP')).toBe('₱2.50');
  expect(formatMoney(1234.5, 'PHP')).toBe('₱1,234.50');
});

test('unit prices under ten centavos get a third decimal, so they can be compared', () => {
  expect(formatUnitPrice(5.425, 'PHP', 'tablet')).toBe('₱5.43 per tablet');
  expect(formatUnitPrice(0.0495, 'PHP', 'ml')).toBe('₱0.050 per ml');
});

test('packs read naturally', () => {
  expect(formatPack(20, 'tablet')).toBe('20 tablets');
  expect(formatPack(1, 'inhaler')).toBe('1 inhaler');
  expect(formatPack(100, 'ml')).toBe('100 ml');
});

test('ages count whole days and never go negative', () => {
  expect(formatAge(hoursAgo(3), now)).toBe('today');
  expect(formatAge(hoursAgo(30), now)).toBe('yesterday');
  expect(formatAge(hoursAgo(24 * 9 + 1), now)).toBe('9 days ago');
  expect(ageInDays(hoursAgo(-5), now)).toBe(0); // a phone whose clock runs slow
});

test('page addresses are readable', () => {
  expect(medicineSlug({ name: 'Ibuprofen', strength: '200 mg', form: 'capsule' })).toBe('ibuprofen-200-mg-capsule');
  expect(medicineSlug({ name: 'Diclofenac', strength: '1%', form: 'gel' })).toBe('diclofenac-1-gel');
});
