import { COUNTRY, createSampleData } from '@pharmal/sample';
import { sql } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as t from './tables.ts';

/** Fills an empty database with the sample data. Runs as the owner. */
export async function seedSampleData(db: PgDatabase<PgQueryResultHKT>, now = Date.now()): Promise<void> {
  const data = createSampleData(now);

  await db
    .insert(t.medicine)
    .values(data.medicines.map(({ name, ...medicine }) => ({ ...medicine, genericName: name })));
  await db.insert(t.product).values(data.products.map(({ unit, ...product }) => ({ ...product, packUnit: unit })));
  await db
    .insert(t.searchTerm)
    .values(data.names.map(({ text, ...ids }) => ({ ...ids, term: text, source: 'sample' })));

  await db.insert(t.organization).values(
    // One second apart, so the sign-in page lists them in the order they are written.
    data.pharmacies.map(({ id, name, status }, i) => ({ id, name, status, createdAt: new Date(now + i * 1000) })),
  );
  await db.insert(t.appUser).values(data.pharmacies.map(({ owner }) => ({ ...owner, emailVerified: true })));
  await db
    .insert(t.member)
    .values(data.pharmacies.map(({ id, owner }) => ({ organizationId: id, userId: owner.id, role: 'owner' as const })));

  await db.insert(t.branch).values(
    data.branches.map(({ pharmacyId, pin, ...branch }) => ({
      ...branch,
      organizationId: pharmacyId,
      countryCode: COUNTRY.code,
      currency: COUNTRY.currency,
      timezone: COUNTRY.timezone,
      ...(pin && {
        location: sql`ST_Point(${pin.lng}, ${pin.lat}, 4326)::geography`,
        pinConfirmedAt: new Date(now),
        status: 'live' as const,
      }),
    })),
  );
  await db.insert(t.listing).values(
    data.listings.map(({ pharmacyId, units, ...listing }) => ({
      ...listing,
      organizationId: pharmacyId,
      unitsPerPrice: units,
    })),
  );
}
