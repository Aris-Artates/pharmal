import {
  ApiError,
  BranchUpdate,
  ListingUpdate,
  metresBetween,
  NewBranch,
  NewListing,
  OfferSearch,
  type Branch,
  type City,
  type Client,
  type Listing,
  type Offer,
  type Place,
} from '@pharmal/contracts';
import { COUNTRY, createSampleData } from '@pharmal/sample';
import type { z } from 'zod';

// The API's job, done on the visitor's own device with the sample data, so the public demo needs no
// server. apps/api/test/behaviour.test.ts runs the same tests against this and the real API.

/** Keeps one visitor's changes. The website and the web app share one, so a new price shows up in both. */
export interface DemoStorage {
  read(): string | null;
  write(saved: string): void;
}

interface BranchRow extends Omit<Branch, 'currency' | 'listings'> {
  pharmacyId: string;
}
interface ListingRow extends Pick<Listing, 'id' | 'price' | 'units' | 'stock' | 'quantity' | 'confirmedAt'> {
  pharmacyId: string;
  branchId: string;
  productId: string;
}

/** Only what the visitor changed. Everything else is made fresh, so its dates stay recent. */
interface Saved {
  signedInAs: string | null;
  branches: Record<string, BranchRow>;
  listings: Record<string, ListingRow | null>; // null: removed
}

const MAX_OFFERS = 50;
const nothingSaved = (): Saved => ({ signedInAs: null, branches: {}, listings: {} });

export function createDemoClient(storage: DemoStorage = inMemory(), now = Date.now()): Client {
  const sample = createSampleData(now);
  const medicineOf = byId(sample.medicines);
  const productOf = byId(sample.products);
  const pharmacyOf = byId(sample.pharmacies);
  const sampleBranches = sample.branches.map((b): BranchRow => ({ ...b, status: b.pin ? 'live' : 'draft' }));
  const sampleListings = sample.listings.map((l): ListingRow => ({ ...l, confirmedAt: l.confirmedAt.toISOString() }));

  function load(): Saved {
    try {
      return { ...nothingSaved(), ...(JSON.parse(storage.read() ?? '{}') as Partial<Saved>) };
    } catch {
      return nothingSaved();
    }
  }
  function save(change: (saved: Saved) => void): void {
    const saved = load();
    change(saved);
    storage.write(JSON.stringify(saved));
  }
  const branches = () => merge(sampleBranches, load().branches);
  const listings = () => merge(sampleListings, load().listings);

  function owner() {
    const { signedInAs } = load();
    const pharmacy = sample.pharmacies.find((p) => p.owner.id === signedInAs);
    if (!pharmacy) throw new ApiError(401, 'Sign in to continue');
    return pharmacy;
  }
  function requirePharmacy(pharmacyId: string): void {
    if (owner().id !== pharmacyId) throw new ApiError(404, 'No such pharmacy in your account');
  }
  function requireBranch(pharmacyId: string, branchId: string): BranchRow {
    const branch = branches().find((b) => b.id === branchId && b.pharmacyId === pharmacyId);
    if (!branch) throw new ApiError(404, 'No such branch in your pharmacy');
    return branch;
  }
  function requireListing(pharmacyId: string, listingId: string): ListingRow {
    const listing = listings().find((l) => l.id === listingId && l.pharmacyId === pharmacyId);
    if (!listing) throw new ApiError(404, 'No such item in your pharmacy');
    return listing;
  }

  function describeProduct(productId: string) {
    const { medicineId, kind, brandName, unit } = productOf.get(productId)!;
    const { name: medicine, strength, form } = medicineOf.get(medicineId)!;
    return { medicine, strength, form, kind, brandName, unit };
  }
  function toListing({ id, productId, price, units, stock, quantity, confirmedAt }: ListingRow): Listing {
    const unitPrice = perUnit(price, units);
    return { id, ...describeProduct(productId), price, units, unitPrice, stock, quantity, confirmedAt };
  }
  function toBranch({ id, name, addressLine, city, status, pin }: BranchRow): Branch {
    const count = listings().filter((l) => l.branchId === id).length;
    return { id, name, addressLine, city, currency: COUNTRY.currency, status, pin, listings: count };
  }
  function isPublic(branch: BranchRow): branch is BranchRow & { pin: Place } {
    return branch.status === 'live' && branch.pin !== null && pharmacyOf.get(branch.pharmacyId)!.status === 'verified';
  }

  return {
    catalogue: async () => ({
      medicines: sample.medicines,
      names: sample.names.map(({ text, medicineId }) => ({ text, medicineId })),
    }),

    cities: async () => {
      const pins = new Map<string, Place[]>();
      for (const branch of branches()) {
        if (isPublic(branch)) pins.set(branch.city, [...(pins.get(branch.city) ?? []), branch.pin]);
      }
      return [...pins]
        .map(([name, places]): City => {
          const middle = (key: keyof Place) => places.reduce((sum, place) => sum + place[key], 0) / places.length;
          return { name, countryCode: COUNTRY.code, branches: places.length, lat: middle('lat'), lng: middle('lng') };
        })
        .sort((a, b) => b.branches - a.branches || a.name.localeCompare(b.name));
    },

    searchOffers: async (input) => {
      const search = check(OfferSearch, input);
      const branchOf = byId(branches());
      const cheapest = new Map<string, Offer>();
      for (const listing of listings()) {
        const { medicineId, kind, brandName, unit } = productOf.get(listing.productId)!;
        const branch = branchOf.get(listing.branchId)!;
        const unitPrice = perUnit(listing.price, listing.units);
        if (medicineId !== search.medicineId || listing.stock === 'out' || !isPublic(branch)) continue;
        if (search.kind && search.kind !== kind) continue;
        if (search.pharmacyId && search.pharmacyId !== listing.pharmacyId) continue;
        if (search.maxUnitPrice !== undefined && unitPrice > search.maxUnitPrice) continue;
        const metres = metresBetween(search, branch.pin);
        if (metres > search.radiusKm * 1000) continue;
        const best = cheapest.get(branch.id);
        if (best && best.unitPrice <= unitPrice) continue;
        cheapest.set(branch.id, {
          branchId: branch.id,
          pharmacyId: branch.pharmacyId,
          pharmacy: pharmacyOf.get(branch.pharmacyId)!.name,
          branch: branch.name,
          addressLine: branch.addressLine,
          ...branch.pin,
          metres,
          kind,
          brandName,
          price: listing.price,
          currency: COUNTRY.currency,
          units: listing.units,
          unit,
          unitPrice,
          stock: listing.stock,
          confirmedAt: listing.confirmedAt,
        });
      }
      return [...cheapest.values()]
        .sort((a, b) => (search.sort === 'cheapest' ? a.unitPrice - b.unitPrice : 0) || a.metres - b.metres)
        .slice(0, MAX_OFFERS);
    },

    signInOptions: async () => ({
      sampleAccounts: sample.pharmacies.map(({ name, owner: { email, name: person } }) => ({
        email,
        name: person,
        pharmacy: name,
      })),
    }),
    signInAsSample: async (email) => {
      const pharmacy = sample.pharmacies.find((p) => p.owner.email === email);
      if (!pharmacy) throw new ApiError(404, 'No sample account has that email');
      save((saved) => (saved.signedInAs = pharmacy.owner.id));
    },
    signOut: async () => save((saved) => (saved.signedInAs = null)),
    me: async () => {
      const { id, name, status, owner: person } = owner();
      return { name: person.name, email: person.email, pharmacies: [{ id, name, status, role: 'owner' as const }] };
    },

    branches: async (pharmacyId) => {
      requirePharmacy(pharmacyId);
      return branches()
        .filter((b) => b.pharmacyId === pharmacyId)
        .map(toBranch)
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    addBranch: async (pharmacyId, input) => {
      requirePharmacy(pharmacyId);
      const { pin = null, ...details } = check(NewBranch, input);
      const branch: BranchRow = { id: crypto.randomUUID(), pharmacyId, ...details, pin, status: 'draft' };
      save((saved) => (saved.branches[branch.id] = branch));
      return toBranch(branch);
    },
    updateBranch: async (pharmacyId, branchId, input) => {
      requirePharmacy(pharmacyId);
      const update = check(BranchUpdate, input);
      const branch: BranchRow = { ...requireBranch(pharmacyId, branchId), ...update };
      if (branch.status === 'live' && !branch.pin) throw new ApiError(409, 'Place the map pin before going live');
      save((saved) => (saved.branches[branchId] = branch));
      return toBranch(branch);
    },

    products: async () => sample.products.map(({ id, packSize }) => ({ id, ...describeProduct(id), packSize })),
    listings: async (pharmacyId, branchId) => {
      requirePharmacy(pharmacyId);
      return listings()
        .filter((l) => l.pharmacyId === pharmacyId && l.branchId === branchId)
        .map(toListing)
        .sort((a, b) => a.medicine.localeCompare(b.medicine));
    },
    addListing: async (pharmacyId, branchId, input) => {
      requirePharmacy(pharmacyId);
      const { productId, price, units } = check(NewListing, input);
      requireBranch(pharmacyId, branchId);
      if (!productOf.has(productId)) throw new ApiError(404, 'No such product');
      if (listings().some((l) => l.branchId === branchId && l.productId === productId && l.units === units)) {
        throw new ApiError(409, 'That item is already listed at this branch');
      }
      const listing: ListingRow = {
        id: crypto.randomUUID(),
        pharmacyId,
        branchId,
        productId,
        price,
        units,
        stock: 'in_stock',
        quantity: null,
        confirmedAt: new Date().toISOString(),
      };
      save((saved) => (saved.listings[listing.id] = listing));
      return toListing(listing);
    },
    updateListing: async (pharmacyId, listingId, input) => {
      requirePharmacy(pharmacyId);
      const { price, stock } = check(ListingUpdate, input);
      const listing: ListingRow = {
        ...requireListing(pharmacyId, listingId),
        ...(price !== undefined && { price, confirmedAt: new Date().toISOString() }),
        ...(stock && { stock, quantity: stock === 'out' ? 0 : null }),
      };
      save((saved) => (saved.listings[listingId] = listing));
      return toListing(listing);
    },
    removeListing: async (pharmacyId, listingId) => {
      requirePharmacy(pharmacyId);
      requireListing(pharmacyId, listingId);
      save((saved) => (saved.listings[listingId] = null));
    },
  };
}

/** Remembers a visitor's changes in their browser, for the website and the web app. */
export function browserStorage(key = 'pharmal-demo'): DemoStorage {
  const memory = inMemory(); // for browsers that block storage
  return {
    read() {
      try {
        return localStorage.getItem(key);
      } catch {
        return memory.read();
      }
    },
    write(saved) {
      try {
        localStorage.setItem(key, saved);
      } catch {
        memory.write(saved);
      }
    },
  };
}

function inMemory(): DemoStorage {
  let saved: string | null = null;
  return { read: () => saved, write: (next) => void (saved = next) };
}

function check<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError(400, result.error.issues.map((issue) => issue.message).join(', '));
  return result.data;
}

const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((row) => [row.id, row]));

/** The sample rows with the visitor's changes on top. */
function merge<T extends { id: string }>(rows: T[], changes: Record<string, T | null>): T[] {
  const merged = byId(rows);
  for (const [id, row] of Object.entries(changes)) {
    if (row) merged.set(id, row);
    else merged.delete(id);
  }
  return [...merged.values()];
}

/** Four decimals, like the database's unit_price column. */
const perUnit = (price: number, units: number) => Math.round((price / units) * 10_000) / 10_000;
