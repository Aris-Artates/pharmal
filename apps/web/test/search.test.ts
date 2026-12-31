import { expect, test } from 'vitest';
import { matches } from '../src/features/inventory/search.ts';

const biogesic = { medicine: 'Paracetamol', brandName: 'Biogesic', strength: '500 mg', form: 'tablet' };
const generic = { ...biogesic, brandName: null };

test.each(['', '  ', 'para', 'BIOGESIC', 'biogesic 500', '500 paracetamol', ' tablet  biogesic '])(
  'finds it by “%s”',
  (typed) => expect(matches(typed, biogesic)).toBe(true),
);

test('needs every word', () => {
  expect(matches('biogesic 250', biogesic)).toBe(false);
});

test('finds what has no brand as generic', () => {
  expect(matches('generic paracetamol', generic)).toBe(true);
  expect(matches('generic paracetamol', biogesic)).toBe(false);
});
