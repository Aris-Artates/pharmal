import { MEDICINES, PHARMACIES } from './data.ts';

const DAY = 24 * 60 * 60 * 1000;

type Stock = 'in_stock' | 'low' | 'out';

export interface SampleData {
  medicines: { id: string; name: string; strength: string; form: string; needsPrescription: boolean }[];
  products: {
    id: string;
    medicineId: string;
    kind: 'branded' | 'generic';
    brandName: string | null;
    packSize: number;
    unit: string;
  }[];
  /** Every spelling, for search. The product is filled in when the spelling is a brand name. */
  names: { text: string; medicineId: string; productId: string | null }[];
  pharmacies: {
    id: string;
    name: string;
    status: 'pending' | 'verified';
    owner: { id: string; name: string; email: string };
  }[];
  branches: {
    id: string;
    pharmacyId: string;
    name: string;
    addressLine: string;
    city: string;
    pin: { lat: number; lng: number } | null;
  }[];
  listings: {
    id: string;
    pharmacyId: string;
    branchId: string;
    productId: string;
    price: number;
    units: number;
    stock: Stock;
    quantity: number;
    confirmedAt: Date;
  }[];
}

/** The same ids, prices and stock every time. Only the dates move, so that prices stay recent. */
export function createSampleData(now = Date.now()): SampleData {
  const random = seededRandom(7);
  const id = () => makeUuid(random);
  const data: SampleData = { medicines: [], products: [], names: [], pharmacies: [], branches: [], listings: [] };
  const onSale: { productId: string; units: number; price: number; offBrand: boolean; always: boolean }[] = [];

  for (const m of MEDICINES) {
    const medicineId = id();
    const { name, strength, form, prescription: needsPrescription } = m;
    data.medicines.push({ id: medicineId, name, strength, form, needsPrescription });
    for (const text of [name, ...(m.also ?? [])]) data.names.push({ text, medicineId, productId: null });

    const addProduct = (brandName: string | null, units: number, price: number, offBrand = false) => {
      const productId = id();
      const kind = brandName ? 'branded' : 'generic';
      data.products.push({ id: productId, medicineId, kind, brandName, packSize: units, unit: m.unit });
      if (brandName) data.names.push({ text: brandName, medicineId, productId });
      // Every ordinary branch stocks generic paracetamol, so one search always has a full list of results.
      const always = offBrand || (!brandName && name === 'Paracetamol' && form === 'tablet');
      onSale.push({ productId, units, price, offBrand, always });
    };
    addProduct(null, ...m.generic);
    for (const [brand, pack] of Object.entries(m.brands ?? {})) addProduct(brand, ...pack);
    if (m.offBrand) addProduct(...m.offBrand, true);
  }

  for (const { name, status, owner, priceLevel, offBrandsOnly = false, branches } of PHARMACIES) {
    const pharmacyId = id();
    data.pharmacies.push({ id: pharmacyId, name, status, owner: { id: id(), ...owner } });

    for (const { pin, ...branch } of branches) {
      const branchId = id();
      data.branches.push({ id: branchId, pharmacyId, ...branch, pin: pin ? { lat: pin[0], lng: pin[1] } : null });
      if (!pin) continue;

      for (const item of onSale) {
        if (item.offBrand !== offBrandsOnly || !(item.always || random() < 0.74)) continue;
        const roll = random();
        const quantity = roll < 0.09 ? 0 : roll < 0.21 ? 1 + Math.floor(random() * 5) : 12 + Math.floor(random() * 90);
        const daysOld = random() < 0.12 ? 35 + random() * 25 : random() * 12;
        data.listings.push({
          id: id(),
          pharmacyId,
          branchId,
          productId: item.productId,
          price: roundTo25Centavos(item.price * priceLevel * (0.94 + random() * 0.12)),
          units: item.units,
          stock: quantity === 0 ? 'out' : quantity < 6 ? 'low' : 'in_stock',
          quantity,
          confirmedAt: new Date(now - daysOld * DAY),
        });
      }
    }
  }
  return data;
}

const roundTo25Centavos = (price: number) => Math.round(price * 4) / 4;

/** A valid version 4 id, made from the seeded numbers so that it never changes. */
function makeUuid(random: () => number): string {
  const digits = Array.from({ length: 32 }, () => Math.floor(random() * 16).toString(16));
  digits[12] = '4';
  digits[16] = '89ab'[Math.floor(random() * 4)]!;
  const hex = digits.join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

/** mulberry32: a small random number generator that repeats exactly for the same seed. */
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
