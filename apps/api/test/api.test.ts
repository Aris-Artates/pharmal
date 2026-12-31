import { createClient, type OfferSearch } from '@pharmal/contracts';
import { createDemoClient } from '@pharmal/demo';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../src/app.js';
import { readEnv } from '../src/env.js';
import { listen, startApi } from './running-api.js';

// What only the real API can get wrong. The rest is in behaviour.test.ts.

const now = Date.now();
let api: Awaited<ReturnType<typeof startApi>>;
beforeAll(async () => void (api = await startApi(now)));
afterAll(() => api?.close());

describe('search', () => {
  test('finds the cheapest offer at each branch, and misses none', async () => {
    const shopper = api.visitor();
    const { medicines } = await shopper.catalogue();
    const [manila] = await shopper.cities();
    for (const { id, name } of medicines) {
      const expected = await api.asOwner<{ branchId: string; unitPrice: number }>(
        `SELECT l.branch_id AS "branchId", min(l.unit_price)::float8 AS "unitPrice"
         FROM listing l
         JOIN product p ON p.id = l.product_id
         JOIN branch b ON b.id = l.branch_id
         JOIN organization o ON o.id = l.organization_id
         WHERE p.medicine_id = $1 AND l.stock <> 'out' AND b.status = 'live' AND o.status = 'verified'
           AND ST_Distance(b.location, ST_Point($2, $3, 4326)::geography) <= 15000
         GROUP BY l.branch_id`,
        [id, manila!.lng, manila!.lat],
      );
      const byBranch = (rows: { branchId: string; unitPrice: number }[]) =>
        Object.fromEntries(rows.map((row) => [row.branchId, row.unitPrice]));
      const offers = await shopper.searchOffers({ medicineId: id, lat: manila!.lat, lng: manila!.lng });
      expect(byBranch(offers), name).toEqual(byBranch(expected));
    }
  });

  test('gives the same answers as the demo, for every medicine, city and filter', async () => {
    const [real, demo] = [api.visitor(), createDemoClient(undefined, now)];
    const { medicines, names } = await real.catalogue();
    const demoCatalogue = await demo.catalogue();
    expect(new Set(medicines.map((m) => JSON.stringify(m)))).toEqual(
      new Set(demoCatalogue.medicines.map((m) => JSON.stringify(m))),
    );
    expect(names).toEqual(demoCatalogue.names);

    const filters: Partial<OfferSearch>[] = [
      {},
      { sort: 'cheapest' },
      { kind: 'branded', sort: 'cheapest' },
      { kind: 'generic', radiusKm: 2 },
      { maxUnitPrice: 6 },
    ];
    let compared = 0;
    for (const { lat, lng } of await real.cities()) {
      for (const { id: medicineId } of medicines) {
        for (const filter of filters) {
          const search = { medicineId, lat, lng, ...filter };
          const [theirs, ours] = await Promise.all([real.searchOffers(search), demo.searchOffers(search)]);
          const withoutDistance = (offers: typeof ours) => offers.map((offer) => ({ ...offer, metres: 0 }));
          expect(withoutDistance(ours)).toEqual(withoutDistance(theirs));
          ours.forEach((offer, i) => expect(Math.abs(offer.metres / theirs[i]!.metres - 1)).toBeLessThan(0.006));
          compared += ours.length;
        }
      }
    }
    expect(compared).toBeGreaterThan(500);
  });
});

describe('signing in', () => {
  test('gives a cookie that scripts and other sites cannot use', async () => {
    const owner = api.visitor();
    await owner.signInAsSample('corazon@makatigbas.example');
    expect(owner.lastSetCookie()).toMatch(/HttpOnly/i);
    expect(owner.lastSetCookie()).toMatch(/SameSite=Lax/i);
  });

  test('without a password does not exist once the database is a live one', async () => {
    const live = await createApp(
      readEnv({ DATABASE_URL: 'postgres://pharmal_api@db.example.com/pharmal', AUTH_SECRET: 'x'.repeat(32) }),
    );
    try {
      const client = createClient(await listen(live));
      expect(await client.signInOptions()).toEqual({ sampleAccounts: [] });
      await expect(client.signInAsSample('corazon@makatigbas.example')).rejects.toMatchObject({ status: 404 });
    } finally {
      await live.close();
    }
  });
});
