import { Injectable } from '@nestjs/common';
import type { Catalogue, City, Product } from '@pharmal/contracts';
import { medicine, product, searchTerm } from '@pharmal/db';
import { eq, sql } from 'drizzle-orm';
import { Database } from '../../database.js';

@Injectable()
export class CatalogueService {
  constructor(private readonly database: Database) {}

  catalogue(): Promise<Catalogue> {
    return this.database.asShopper(async (tx) => ({
      medicines: await tx
        .select({
          id: medicine.id,
          name: medicine.genericName,
          strength: medicine.strength,
          form: medicine.form,
          needsPrescription: medicine.needsPrescription,
        })
        .from(medicine),
      names: await tx.select({ text: searchTerm.term, medicineId: searchTerm.medicineId }).from(searchTerm),
    }));
  }

  /** What a pharmacy can choose from when it adds an item. */
  products(): Promise<Product[]> {
    return this.database.asShopper((tx) =>
      tx
        .select({
          id: product.id,
          medicine: medicine.genericName,
          strength: medicine.strength,
          form: medicine.form,
          kind: product.kind,
          brandName: product.brandName,
          packSize: product.packSize,
          unit: product.packUnit,
        })
        .from(product)
        .innerJoin(medicine, eq(medicine.id, product.medicineId)),
    );
  }

  /** Cities with a live branch, and the middle of their branches, for when we don't know where the shopper is. */
  cities(): Promise<City[]> {
    return this.database.asShopper(async (tx) => {
      const { rows } = await tx.execute<City & Record<string, unknown>>(sql`
        SELECT name, "countryCode", branches, ST_Y(middle) AS lat, ST_X(middle) AS lng
        FROM (
          SELECT city AS name, country_code AS "countryCode", count(*)::int AS branches,
                 ST_Centroid(ST_Collect(location::geometry)) AS middle
          FROM public_branch
          GROUP BY city, country_code
        ) c
        ORDER BY branches DESC, name`);
      return rows;
    });
  }
}
