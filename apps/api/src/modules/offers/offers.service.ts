import { Injectable } from '@nestjs/common';
import type { Offer, OfferSearch } from '@pharmal/contracts';
import { sql } from 'drizzle-orm';
import type { z } from 'zod';
import { Database } from '../../database.js';

@Injectable()
export class OffersService {
  constructor(private readonly database: Database) {}

  /** The cheapest matching offer at each branch inside the circle. */
  search(search: z.output<typeof OfferSearch>): Promise<Offer[]> {
    const { medicineId, lat, lng, radiusKm, kind, pharmacyId, maxUnitPrice, sort } = search;
    return this.database.asShopper(async (tx) => {
      const { rows } = await tx.execute<Offer & Record<string, unknown>>(sql`
        WITH me AS (SELECT ST_Point(${lng}, ${lat}, 4326)::geography AS point)
        SELECT * FROM (
          SELECT DISTINCT ON (o.branch_id)
                 o.branch_id AS "branchId", o.organization_id AS "pharmacyId", o.pharmacy,
                 o.branch, o.address_line AS "addressLine",
                 ST_Y(o.location::geometry) AS lat, ST_X(o.location::geometry) AS lng,
                 ST_Distance(o.location, me.point) AS metres,
                 o.kind, o.brand_name AS "brandName",
                 o.price::float8 AS price, o.currency, o.units_per_price AS units, o.pack_unit AS unit,
                 o.unit_price::float8 AS "unitPrice", o.stock, o.confirmed_at AS "confirmedAt"
          FROM public_offer o, me
          WHERE o.medicine_id = ${medicineId} AND ST_DWithin(o.location, me.point, ${radiusKm * 1000})
            ${kind ? sql`AND o.kind = ${kind}` : sql``}
            ${pharmacyId ? sql`AND o.organization_id = ${pharmacyId}` : sql``}
            ${maxUnitPrice === undefined ? sql`` : sql`AND o.unit_price <= ${maxUnitPrice}`}
          ORDER BY o.branch_id, o.unit_price
        ) cheapest_per_branch
        ORDER BY ${sort === 'cheapest' ? sql`"unitPrice", metres` : sql`metres`}
        LIMIT 50`);
      // Raw SQL returns timestamps as Postgres text, such as "2026-01-31 09:30:00+00".
      return rows.map((row) => ({ ...row, confirmedAt: new Date(row.confirmedAt).toISOString() }));
    });
  }
}
