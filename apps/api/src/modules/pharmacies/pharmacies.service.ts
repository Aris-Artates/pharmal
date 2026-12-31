import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Branch, BranchUpdate, Listing, ListingUpdate, NewBranch, NewListing, Place } from '@pharmal/contracts';
import { branch, listing, medicine, product } from '@pharmal/db';
import { COUNTRY } from '@pharmal/sample';
import { eq, sql } from 'drizzle-orm';
import { Database, type Tx } from '../../database.js';

@Injectable()
export class PharmaciesService {
  constructor(private readonly database: Database) {}

  // No query here filters by pharmacy: asPharmacy makes Postgres do it. Another pharmacy's row looks
  // like one that does not exist.

  branches(pharmacyId: string): Promise<Branch[]> {
    return this.database.asPharmacy(pharmacyId, (tx) => selectBranches(tx).orderBy(branch.name));
  }

  addBranch(pharmacyId: string, { pin, ...details }: NewBranch): Promise<Branch> {
    return this.database.asPharmacy(pharmacyId, async (tx) => {
      const [added] = await tx
        .insert(branch)
        .values({
          organizationId: pharmacyId,
          ...details,
          countryCode: COUNTRY.code,
          currency: COUNTRY.currency,
          timezone: COUNTRY.timezone,
          ...(pin && pinColumns(pin)),
        })
        .returning({ id: branch.id });
      return findBranch(tx, added!.id);
    });
  }

  updateBranch(pharmacyId: string, branchId: string, { pin, ...changes }: BranchUpdate): Promise<Branch> {
    return this.database.asPharmacy(pharmacyId, async (tx) => {
      const current = await findBranch(tx, branchId);
      if (changes.status === 'live' && !(pin ?? current.pin)) {
        throw new ConflictException('Place the map pin before going live');
      }
      const set = { ...changes, ...(pin && pinColumns(pin)) };
      if (Object.keys(set).length > 0) await tx.update(branch).set(set).where(eq(branch.id, branchId));
      return findBranch(tx, branchId);
    });
  }

  listings(pharmacyId: string, branchId: string): Promise<Listing[]> {
    return this.database.asPharmacy(pharmacyId, async (tx) =>
      (await selectListings(tx).where(eq(listing.branchId, branchId)).orderBy(medicine.genericName)).map(toListing),
    );
  }

  addListing(pharmacyId: string, branchId: string, { productId, price, units }: NewListing): Promise<Listing> {
    return this.database.asPharmacy(pharmacyId, async (tx) => {
      await findBranch(tx, branchId);
      if ((await tx.$count(product, eq(product.id, productId))) === 0) throw new NotFoundException('No such product');
      const [added] = await tx
        .insert(listing)
        .values({ organizationId: pharmacyId, branchId, productId, price, unitsPerPrice: units })
        .onConflictDoNothing()
        .returning({ id: listing.id });
      if (!added) throw new ConflictException('That item is already listed at this branch');
      return findListing(tx, added.id);
    });
  }

  updateListing(pharmacyId: string, listingId: string, { price, stock }: ListingUpdate): Promise<Listing> {
    return this.database.asPharmacy(pharmacyId, async (tx) => {
      await tx
        .update(listing)
        .set({
          ...(price !== undefined && { price, confirmedAt: sql`now()` }),
          ...(stock && { stock, quantity: stock === 'out' ? 0 : null }),
        })
        .where(eq(listing.id, listingId));
      return findListing(tx, listingId);
    });
  }

  removeListing(pharmacyId: string, listingId: string): Promise<void> {
    return this.database.asPharmacy(pharmacyId, async (tx) => {
      const removed = await tx.delete(listing).where(eq(listing.id, listingId)).returning({ id: listing.id });
      if (removed.length === 0) throw new NotFoundException('No such item in your pharmacy');
    });
  }
}

/** A pin counts as confirmed because the only way to send one is to place it on the map. */
const pinColumns = ({ lat, lng }: Place) => ({
  location: sql`ST_Point(${lng}, ${lat}, 4326)::geography`,
  pinConfirmedAt: sql`now()`,
});

const selectBranches = (tx: Tx) =>
  tx
    .select({
      id: branch.id,
      name: branch.name,
      addressLine: branch.addressLine,
      city: branch.city,
      currency: branch.currency,
      status: branch.status,
      pin: sql<Branch['pin']>`CASE WHEN ${branch.location} IS NOT NULL THEN jsonb_build_object(
        'lat', ST_Y(${branch.location}::geometry), 'lng', ST_X(${branch.location}::geometry)) END`,
      listings: tx.$count(listing, eq(listing.branchId, branch.id)),
    })
    .from(branch);

async function findBranch(tx: Tx, branchId: string): Promise<Branch> {
  const [found] = await selectBranches(tx).where(eq(branch.id, branchId));
  if (!found) throw new NotFoundException('No such branch in your pharmacy');
  return found;
}

const selectListings = (tx: Tx) =>
  tx
    .select({
      id: listing.id,
      medicine: medicine.genericName,
      strength: medicine.strength,
      form: medicine.form,
      kind: product.kind,
      brandName: product.brandName,
      price: listing.price,
      units: listing.unitsPerPrice,
      unit: product.packUnit,
      unitPrice: listing.unitPrice,
      stock: listing.stock,
      quantity: listing.quantity,
      confirmedAt: listing.confirmedAt,
    })
    .from(listing)
    .innerJoin(product, eq(product.id, listing.productId))
    .innerJoin(medicine, eq(medicine.id, product.medicineId));

const toListing = (row: Omit<Listing, 'confirmedAt'> & { confirmedAt: Date }): Listing => ({
  ...row,
  confirmedAt: row.confirmedAt.toISOString(),
});

async function findListing(tx: Tx, listingId: string): Promise<Listing> {
  const [found] = await selectListings(tx).where(eq(listing.id, listingId));
  if (!found) throw new NotFoundException('No such item in your pharmacy');
  return toListing(found);
}
