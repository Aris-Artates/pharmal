import { describe, expect, test } from 'vitest';
import { createMatcher, normalise, similarity } from '../src/index.ts';

const medicines = [
  { id: 'amox250', name: 'Amoxicillin', strength: '250 mg', form: 'capsule' },
  { id: 'amox500', name: 'Amoxicillin', strength: '500 mg', form: 'capsule' },
  { id: 'coamox', name: 'Amoxicillin + clavulanic acid', strength: '625 mg', form: 'tablet' },
  { id: 'amlo10', name: 'Amlodipine', strength: '10 mg', form: 'tablet' },
  { id: 'amlo5', name: 'Amlodipine', strength: '5 mg', form: 'tablet' },
  { id: 'cotrim', name: 'Co-trimoxazole', strength: '480 mg', form: 'tablet' },
  { id: 'prednisone', name: 'Prednisone', strength: '5 mg', form: 'tablet' },
  { id: 'prednisolone', name: 'Prednisolone', strength: '5 mg', form: 'tablet' },
];
const names = [
  ...medicines.map(({ id, name }) => ({ text: name, medicineId: id })),
  { text: 'Augmentin', medicineId: 'coamox' },
  { text: 'Norvasc', medicineId: 'amlo5' },
];
const match = createMatcher(medicines, names);
const ids = (typed: string) => match(typed).map(({ medicine }) => medicine.id);

test('normalise ignores case, accents and punctuation but keeps strengths intact', () => {
  expect(normalise('  Panadol®  EXTRA ')).toBe('panadol extra');
  expect(normalise('Paracétamol')).toBe('paracetamol');
  expect(normalise('Co-trimoxazole')).toBe('co trimoxazole');
  expect(normalise('Diclofenac 1% (0.5 g)')).toBe('diclofenac 1% 0.5 g');
});

test('similarity gives the scores Postgres pg_trgm gives', () => {
  expect(similarity('prednisone', 'prednisolone')).toBeCloseTo(0.714286, 5);
  expect(similarity('arnoxicillin', 'amoxicillin')).toBeCloseTo(0.5625, 5);
  expect(similarity('Amoxicillin', 'amoxicillin')).toBe(1);
  expect(similarity('ibuprofen', 'warfarin')).toBeLessThan(0.1);
});

describe('typing a name', () => {
  test('finds every strength from the first letters, smallest first', () => {
    expect(ids('aml')).toEqual(['amlo5', 'amlo10']);
  });

  test('finds a medicine by its brand and says which name matched', () => {
    expect(match('augm')).toEqual([{ medicine: medicines[2], matchedName: 'Augmentin', exact: true }]);
  });

  test('finds the second word of a name, below names that start with it', () => {
    expect(ids('clav')).toEqual(['coamox']);
  });

  test('treats hyphens, spaces and nothing the same', () => {
    for (const typed of ['co-trim', 'co trim', 'cotrim']) expect(ids(typed)).toEqual(['cotrim']);
  });

  test('narrows by strength and form when they are typed too', () => {
    expect(ids('amox 500')).toEqual(['amox500']);
    expect(ids('Amoxicillin 250mg cap')).toEqual(['amox250']);
  });

  test('still shows the medicine when that strength does not exist', () => {
    expect(ids('amlodipine 80')).toEqual(['amlo5', 'amlo10']);
  });

  test('waits for two letters', () => {
    expect(ids('a')).toEqual([]);
    expect(ids('  ')).toEqual([]);
  });
});

describe('names that are not in the list', () => {
  test('offers a similar name, marked as a guess', () => {
    const [first] = match('amoxicilin');
    expect(first).toMatchObject({ medicine: { name: 'Amoxicillin' }, exact: false });
  });

  test('offers nothing when nothing is close', () => {
    expect(ids('vitamin c')).toEqual([]);
  });
});

// Prednisone and prednisolone are different medicines with almost the same name.
describe('look-alike names', () => {
  test('a full name never brings up its look-alike', () => {
    expect(ids('prednisone')).toEqual(['prednisone']);
    expect(ids('prednisolone')).toEqual(['prednisolone']);
  });

  test('the letters they share bring up both, so the shopper chooses', () => {
    expect(ids('predniso').sort()).toEqual(['prednisolone', 'prednisone']);
  });
});
