import type { Client, Place } from '@pharmal/contracts';
import { createDemoClient } from '@pharmal/demo';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { startApi } from './running-api.js';

// What shoppers and pharmacies can count on. Every test runs twice: against the real API, and against
// the demo that runs in the browser, so the public demo can't drift away from the real thing.

let api: Awaited<ReturnType<typeof startApi>>;
beforeAll(async () => void (api = await startApi()));
afterAll(() => api?.close());

const services: [string, () => Client][] = [
  ['the API', () => api.visitor()],
  ['the demo', () => createDemoClient()],
];

const MANILA: Place = { lat: 14.5906, lng: 120.9869 };
const NOBODY = '00000000-0000-4000-8000-000000000000';
const isToday = (date: string) => Date.now() - Date.parse(date) < 60_000;

async function medicine(client: Client, name: string, strength: string): Promise<string> {
  const { medicines } = await client.catalogue();
  return medicines.find((m) => m.name === name && m.strength === strength)!.id;
}

async function signIn(client: Client, email: string) {
  await client.signInAsSample(email);
  const pharmacy = (await client.me()).pharmacies[0]!;
  const branches = await client.branches(pharmacy.id);
  return { pharmacy: pharmacy.id, branch: (name: string) => branches.find((b) => b.name === name)! };
}

describe.each(services)('%s, for a shopper', (_, newVisitor) => {
  test('lists every medicine with the names people use for it', async () => {
    const { medicines, names } = await newVisitor().catalogue();
    const ids = new Set(medicines.map((m) => m.id));
    expect(names.every((name) => ids.has(name.medicineId))).toBe(true);
    expect(names.map((name) => name.text)).toEqual(expect.arrayContaining(['Paracetamol', 'Biogesic', 'Shabuprofen']));
  });

  test('lists cities by how many branches a shopper can visit', async () => {
    const cities = await newVisitor().cities();
    expect(cities.map((city) => `${city.name} ${city.branches}`)).toEqual(['Manila 7', 'Cebu City 3', 'Davao City 2']);
  });

  test('gives one offer per branch, nearest first', async () => {
    const shopper = newVisitor();
    const offers = await shopper.searchOffers({
      medicineId: await medicine(shopper, 'Paracetamol', '500 mg'),
      ...MANILA,
    });
    expect(offers).toHaveLength(7);
    expect(new Set(offers.map((offer) => offer.branchId)).size).toBe(7);
    const distances = offers.map((offer) => offer.metres);
    expect(distances).toEqual(distances.toSorted((a, b) => a - b));
  });

  test('sorts by price per tablet when asked', async () => {
    const shopper = newVisitor();
    const medicineId = await medicine(shopper, 'Paracetamol', '500 mg');
    const prices = (await shopper.searchOffers({ medicineId, ...MANILA, sort: 'cheapest' })).map((o) => o.unitPrice);
    expect(prices).toHaveLength(7);
    expect(prices).toEqual(prices.toSorted((a, b) => a - b));
  });

  test('filters by distance, kind, pharmacy and price', async () => {
    const shopper = newVisitor();
    const search = { medicineId: await medicine(shopper, 'Ibuprofen', '200 mg'), ...MANILA };
    const all = await shopper.searchOffers(search);

    const near = await shopper.searchOffers({ ...search, radiusKm: 1.5 });
    expect(near).toEqual(all.filter((offer) => offer.metres <= 1500));
    expect(near.length).toBeLessThan(all.length);

    const branded = await shopper.searchOffers({ ...search, kind: 'branded' });
    expect(new Set(branded.map((offer) => offer.kind))).toEqual(new Set(['branded']));

    const { pharmacyId } = all.find((offer) => offer.pharmacy === 'Botika Dimagiba')!;
    const dimagiba = await shopper.searchOffers({ ...search, pharmacyId });
    expect(dimagiba).toEqual(all.filter((offer) => offer.pharmacyId === pharmacyId));

    const middle = all.map((offer) => offer.unitPrice).toSorted((a, b) => a - b)[2]!;
    const affordable = await shopper.searchOffers({ ...search, maxUnitPrice: middle });
    expect(affordable).toEqual(all.filter((offer) => offer.unitPrice <= middle));
  });

  test('never shows a pharmacy that is still waiting for approval', async () => {
    const shopper = newVisitor();
    const { medicines } = await shopper.catalogue();
    const found = await Promise.all(medicines.map((m) => shopper.searchOffers({ medicineId: m.id, ...MANILA })));
    const pharmacies = new Set(found.flat().map((offer) => offer.pharmacy));
    expect([...pharmacies].sort()).toEqual([
      'Botika Dimagiba',
      'Catacutan Drug',
      'Duterteh Drugstore',
      'Makatigbas Pharmacy',
    ]);
  });

  test('sells off-brands at Duterteh Drugstore and nowhere else', async () => {
    const shopper = newVisitor();
    const search = { medicineId: await medicine(shopper, 'Ibuprofen', '200 mg'), ...MANILA, kind: 'branded' as const };
    for (const offer of await shopper.searchOffers(search)) {
      expect(offer.brandName === 'Shabuprofen', offer.pharmacy).toBe(offer.pharmacy === 'Duterteh Drugstore');
    }
  });

  test('says no to a search that makes no sense', async () => {
    const shopper = newVisitor();
    const search = { medicineId: NOBODY, ...MANILA };
    for (const nonsense of [{ medicineId: 'paracetamol' }, { radiusKm: 500 }, { lat: 95 }, { maxUnitPrice: 0 }]) {
      await expect(shopper.searchOffers({ ...search, ...nonsense })).rejects.toMatchObject({ status: 400 });
    }
    expect(await shopper.searchOffers(search)).toEqual([]);
  });
});

describe.each(services)('%s, for a pharmacy owner', (_, newVisitor) => {
  test('shows their own pharmacy, branches and stock', async () => {
    const corazon = newVisitor();
    const { pharmacy, branch } = await signIn(corazon, 'corazon@makatigbas.example');
    expect((await corazon.me()).pharmacies).toEqual([
      { id: pharmacy, name: 'Makatigbas Pharmacy', status: 'verified', role: 'owner' },
    ]);
    const branches = await corazon.branches(pharmacy);
    expect(branches.map(({ name, status }) => `${name} ${status}`)).toEqual([
      'Bajada draft',
      'Colon live',
      'Ermita live',
      'Sampaloc live',
    ]);
    expect(branch('Bajada')).toMatchObject({ pin: null, listings: 0, currency: 'PHP' });
    expect(await corazon.listings(pharmacy, branch('Ermita').id)).toHaveLength(branch('Ermita').listings);
  });

  test('shows shoppers a new price straight away, checked today', async () => {
    const corazon = newVisitor();
    const { pharmacy, branch } = await signIn(corazon, 'corazon@makatigbas.example');
    const listings = await corazon.listings(pharmacy, branch('Ermita').id);
    const generic = listings.find((l) => l.medicine === 'Paracetamol' && l.form === 'tablet' && l.kind === 'generic')!;

    const changed = await corazon.updateListing(pharmacy, generic.id, { price: 9.25 });
    expect(changed).toMatchObject({ price: 9.25, unitPrice: 0.925, stock: generic.stock, quantity: generic.quantity });
    expect(isToday(changed.confirmedAt)).toBe(true);
    expect((await corazon.listings(pharmacy, branch('Ermita').id)).find((l) => l.id === generic.id)).toEqual(changed);

    const medicineId = await medicine(corazon, 'Paracetamol', '500 mg');
    const [cheapest] = await corazon.searchOffers({ medicineId, ...MANILA, sort: 'cheapest' });
    expect(cheapest).toMatchObject({ branch: 'Ermita', price: 9.25, confirmedAt: changed.confirmedAt });
  });

  test('hides an item from shoppers when it is out of stock, without calling the price checked', async () => {
    const jun = newVisitor();
    const { pharmacy, branch } = await signIn(jun, 'jun@dimagiba.example');
    const listings = await jun.listings(pharmacy, branch('Tondo').id);
    const inStock = listings.find((l) => l.medicine === 'Paracetamol' && l.form === 'tablet' && l.stock !== 'out')!;
    const medicineId = await medicine(jun, 'Paracetamol', '500 mg');
    const search = { medicineId, ...MANILA, pharmacyId: pharmacy, kind: inStock.kind };
    const inTondo = async () => (await jun.searchOffers(search)).filter((offer) => offer.branch === 'Tondo');
    expect(await inTondo()).toHaveLength(1);

    const out = await jun.updateListing(pharmacy, inStock.id, { stock: 'out' });
    expect(out).toMatchObject({ stock: 'out', quantity: 0, price: inStock.price, confirmedAt: inStock.confirmedAt });
    expect(await inTondo()).toEqual([]);

    expect(await jun.updateListing(pharmacy, inStock.id, { stock: 'low' })).toMatchObject({ quantity: null });
    expect(await inTondo()).toMatchObject([{ stock: 'low' }]);
  });

  test('adds an item once, and removes it', async () => {
    const dodong = newVisitor();
    const { pharmacy, branch } = await signIn(dodong, 'dodong@duterteh.example');
    const malate = branch('Malate').id;
    const biogesic = (await dodong.products()).find((product) => product.brandName === 'Biogesic')!;

    const added = await dodong.addListing(pharmacy, malate, { productId: biogesic.id, price: 5.5, units: 1 });
    expect(added).toMatchObject({ brandName: 'Biogesic', medicine: 'Paracetamol', unitPrice: 5.5, stock: 'in_stock' });
    expect(await dodong.listings(pharmacy, malate)).toHaveLength(branch('Malate').listings + 1);
    await expect(
      dodong.addListing(pharmacy, malate, { productId: biogesic.id, price: 6, units: 1 }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(dodong.addListing(pharmacy, malate, { productId: NOBODY, price: 6, units: 1 })).rejects.toMatchObject({
      status: 404,
    });

    await dodong.removeListing(pharmacy, added.id);
    expect(await dodong.listings(pharmacy, malate)).toHaveLength(branch('Malate').listings);
    await expect(dodong.removeListing(pharmacy, added.id)).rejects.toMatchObject({ status: 404 });
  });

  test('refuses prices that cannot be right, and keeps the old one', async () => {
    const corazon = newVisitor();
    const { pharmacy, branch } = await signIn(corazon, 'corazon@makatigbas.example');
    const [first] = await corazon.listings(pharmacy, branch('Colon').id);
    for (const price of [0, -5, 1.005, 10_000_000, Number.NaN]) {
      await expect(corazon.updateListing(pharmacy, first!.id, { price }), String(price)).rejects.toMatchObject({
        status: 400,
      });
    }
    await expect(corazon.updateListing(pharmacy, first!.id, {})).rejects.toMatchObject({ status: 400 });
    expect((await corazon.listings(pharmacy, branch('Colon').id)).find((l) => l.id === first!.id)).toEqual(first);
    for (const price of [0.01, 4.35, 1234.56]) {
      expect((await corazon.updateListing(pharmacy, first!.id, { price })).price).toBe(price);
    }
  });

  test('opens a new branch only once it has a map pin', async () => {
    const liza = newVisitor();
    const { pharmacy } = await signIn(liza, 'liza@catacutan.example');
    const added = await liza.addBranch(pharmacy, { name: '  Pasay ', addressLine: 'Libertad Street', city: 'Pasay' });
    expect(added).toMatchObject({ name: 'Pasay', status: 'draft', pin: null, listings: 0, currency: 'PHP' });
    await expect(liza.updateBranch(pharmacy, added.id, { status: 'live' })).rejects.toMatchObject({
      status: 409,
      message: 'Place the map pin before going live',
    });
    const cityNames = async () => (await liza.cities()).map((city) => city.name);

    const pin = { lat: 14.5478, lng: 121.0006 };
    expect(await liza.updateBranch(pharmacy, added.id, { pin })).toMatchObject({ status: 'draft', pin });
    expect(await cityNames()).not.toContain('Pasay');
    expect(await liza.updateBranch(pharmacy, added.id, { status: 'live' })).toMatchObject({ status: 'live', pin });
    expect(await cityNames()).toContain('Pasay');

    const product = (await liza.products()).find((p) => p.brandName === 'Kremil-S')!;
    await liza.addListing(pharmacy, added.id, { productId: product.id, price: 95, units: 10 });
    const medicineId = await medicine(liza, product.medicine, product.strength);
    const here = { medicineId, ...pin, radiusKm: 0.5 };
    expect(await liza.searchOffers(here)).toMatchObject([{ branch: 'Pasay', price: 95, ...pin }]);

    await liza.updateBranch(pharmacy, added.id, { status: 'hidden' });
    expect(await liza.searchOffers(here)).toEqual([]);
  });

  test('keeps one pharmacy out of another’s branches and stock', async () => {
    const corazon = newVisitor();
    const theirs = await signIn(corazon, 'corazon@makatigbas.example');
    const [item] = await corazon.listings(theirs.pharmacy, theirs.branch('Ermita').id);

    const jun = newVisitor();
    const { pharmacy } = await signIn(jun, 'jun@dimagiba.example');
    const [product] = await jun.products();
    const listing = { productId: product!.id, price: 1, units: 7 };
    const tries = [
      jun.branches(theirs.pharmacy),
      jun.listings(theirs.pharmacy, theirs.branch('Ermita').id),
      jun.updateListing(theirs.pharmacy, item!.id, { price: 1 }),
      // The same attempts through their own address.
      jun.updateListing(pharmacy, item!.id, { price: 1 }),
      jun.removeListing(pharmacy, item!.id),
      jun.addListing(pharmacy, theirs.branch('Ermita').id, listing),
      jun.updateBranch(pharmacy, theirs.branch('Ermita').id, { status: 'hidden' }),
      jun.branches(NOBODY),
    ];
    for (const result of await Promise.allSettled(tries)) {
      expect(result).toMatchObject({ status: 'rejected', reason: { status: 404 } });
    }
    expect(await jun.listings(pharmacy, theirs.branch('Ermita').id)).toEqual([]);
    expect(await corazon.listings(theirs.pharmacy, theirs.branch('Ermita').id)).toContainEqual(item);
  });

  test('signs them out for good', async () => {
    const jun = newVisitor();
    await jun.signInAsSample('jun@dimagiba.example');
    expect((await jun.me()).name).toBe('Jun Dimagiba');
    await jun.signOut();
    await expect(jun.me()).rejects.toMatchObject({ status: 401 });
  });
});

describe.each(services)('%s, for someone who is not signed in', (_, newVisitor) => {
  test('keeps the portal’s data closed', async () => {
    for (const attempt of [
      newVisitor().me(),
      newVisitor().branches(NOBODY),
      newVisitor().updateListing(NOBODY, NOBODY, { price: 1 }),
      newVisitor().addBranch(NOBODY, { name: 'x', addressLine: 'x', city: 'x' }),
    ]) {
      await expect(attempt).rejects.toMatchObject({ status: 401 });
    }
  });

  test('refuses an email that has no account', async () => {
    await expect(newVisitor().signInAsSample('nobody@example.com')).rejects.toMatchObject({ status: 404 });
  });
});
