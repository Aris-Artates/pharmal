import { z } from 'zod';

// Everything the API accepts and returns. The API, the website, the app and the demo all import from
// here, so a change that breaks one of them fails the type check.

const Stock = z.enum(['in_stock', 'low', 'out']);
export type Stock = z.infer<typeof Stock>;

const ProductKind = z.enum(['branded', 'generic']);
export type ProductKind = z.infer<typeof ProductKind>;

const Place = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type Place = z.infer<typeof Place>;

/** Above zero and in whole centavos. */
export const Price = z.number().positive().max(9_999_999).multipleOf(0.01);

// Shopper app -------------------------------------------------------------

export const Medicine = z.object({
  id: z.uuid(),
  name: z.string(),
  strength: z.string(),
  form: z.string(),
  needsPrescription: z.boolean(),
});
export type Medicine = z.infer<typeof Medicine>;

/** Every medicine plus every spelling people use for it. The app downloads this and matches names itself. */
export const Catalogue = z.object({
  medicines: z.array(Medicine),
  names: z.array(z.object({ text: z.string(), medicineId: z.uuid() })),
});
export type Catalogue = z.infer<typeof Catalogue>;

export const City = z.object({
  name: z.string(),
  countryCode: z.string(),
  branches: z.number(),
  ...Place.shape,
});
export type City = z.infer<typeof City>;

export const OfferSearch = z.object({
  medicineId: z.uuid(),
  ...Place.shape,
  radiusKm: z.number().positive().max(50).default(15),
  kind: ProductKind.optional(),
  pharmacyId: z.uuid().optional(),
  /** Per tablet, capsule or ml, so that packs of different sizes compare fairly. */
  maxUnitPrice: z.number().positive().optional(),
  sort: z.enum(['nearest', 'cheapest']).default('nearest'),
});
export type OfferSearch = z.input<typeof OfferSearch>;

/** The cheapest way to buy one medicine at one branch. */
export const Offer = z.object({
  branchId: z.uuid(),
  pharmacyId: z.uuid(),
  pharmacy: z.string(),
  branch: z.string(),
  addressLine: z.string(),
  ...Place.shape,
  metres: z.number(),
  kind: ProductKind,
  brandName: z.string().nullable(),
  price: z.number(),
  currency: z.string(),
  units: z.number(),
  unit: z.string(),
  unitPrice: z.number(),
  stock: Stock.exclude(['out']),
  confirmedAt: z.iso.datetime(),
});
export type Offer = z.infer<typeof Offer>;

// Pharmacy portal -----------------------------------------------------------

export const SignInOptions = z.object({
  /** Filled in only while the database runs on this computer, and in the demo. */
  sampleAccounts: z.array(z.object({ email: z.string(), name: z.string(), pharmacy: z.string() })),
});
export type SignInOptions = z.infer<typeof SignInOptions>;

export const Me = z.object({
  name: z.string(),
  email: z.string(),
  pharmacies: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      status: z.enum(['pending', 'verified', 'suspended']),
      role: z.enum(['owner', 'manager', 'staff']),
    }),
  ),
});
export type Me = z.infer<typeof Me>;

export const Branch = z.object({
  id: z.uuid(),
  name: z.string(),
  addressLine: z.string(),
  city: z.string(),
  currency: z.string(),
  status: z.enum(['draft', 'live', 'hidden']),
  pin: Place.nullable(),
  listings: z.number(),
});
export type Branch = z.infer<typeof Branch>;

const words = (max: number) => z.string().trim().min(1).max(max);

/** A new branch starts as a draft, which shoppers can't see. */
export const NewBranch = z.object({
  name: words(80),
  addressLine: words(160),
  city: words(80),
  pin: Place.optional(),
});
export type NewBranch = z.input<typeof NewBranch>;

export const BranchUpdate = NewBranch.partial().extend({ status: z.enum(['live', 'hidden']).optional() });
export type BranchUpdate = z.input<typeof BranchUpdate>;

/** Something a pharmacy can put on its shelves. */
export const Product = z.object({
  id: z.uuid(),
  medicine: z.string(),
  strength: z.string(),
  form: z.string(),
  kind: ProductKind,
  brandName: z.string().nullable(),
  packSize: z.number(),
  unit: z.string(),
});
export type Product = z.infer<typeof Product>;

export const Listing = z.object({
  id: z.uuid(),
  medicine: z.string(),
  strength: z.string(),
  form: z.string(),
  kind: ProductKind,
  brandName: z.string().nullable(),
  price: z.number(),
  units: z.number(),
  unit: z.string(),
  unitPrice: z.number(),
  stock: Stock,
  quantity: z.number().nullable(),
  confirmedAt: z.iso.datetime(),
});
export type Listing = z.infer<typeof Listing>;

export const NewListing = z.object({
  productId: z.uuid(),
  price: Price,
  units: z.int().positive().max(10_000),
});
export type NewListing = z.input<typeof NewListing>;

/** Sending a price, even the same one, marks it as checked today. Setting the stock clears the exact count. */
export const ListingUpdate = z
  .object({ price: Price.optional(), stock: Stock.optional() })
  .refine(({ price, stock }) => price !== undefined || stock !== undefined, 'Send a price, a stock level or both');
export type ListingUpdate = z.input<typeof ListingUpdate>;
