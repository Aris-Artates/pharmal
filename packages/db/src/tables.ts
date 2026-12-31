import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  char,
  customType,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

// Typed access to the tables in ../schema.sql, which is the source of truth. A test compares the two.
// Add a table here when code first needs it.

const citext = customType<{ data: string }>({ dataType: () => 'citext' });
/** Longitude first: ST_Point(lng, lat, 4326)::geography */
const geography = customType<{ data: string }>({ dataType: () => 'geography(Point,4326)' });
const money = (name: string, precision: number, scale: number) => numeric(name, { precision, scale, mode: 'number' });
const moment = (name: string) => timestamp(name, { withTimezone: true });
const id = () =>
  uuid('id')
    .primaryKey()
    .default(sql`uuidv7()`);
const createdAt = () => moment('created_at').notNull().defaultNow();
const updatedAt = () => moment('updated_at').notNull().defaultNow();

export const orgStatus = pgEnum('org_status', ['pending', 'verified', 'suspended']);
export const memberRole = pgEnum('member_role', ['owner', 'manager', 'staff']);
export const branchStatus = pgEnum('branch_status', ['draft', 'live', 'hidden']);
export const productKind = pgEnum('product_kind', ['branded', 'generic']);
export const stockStatus = pgEnum('stock_status', ['in_stock', 'low', 'out']);

export const organization = pgTable('organization', {
  id: id(),
  name: text('name').notNull(),
  licenceNo: text('licence_no'),
  status: orgStatus('status').notNull().default('pending'),
  createdAt: createdAt(),
});

// is_platform_admin is missing on purpose: the API's login may not write it.
export const appUser = pgTable('app_user', {
  id: id(),
  email: citext('email').notNull(),
  emailVerified: boolean('email_verified').notNull().default(false),
  name: text('full_name').notNull(),
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable('session', {
  id: id(),
  userId: uuid('user_id').notNull(),
  token: text('token').notNull(),
  expiresAt: moment('expires_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const account = pgTable('account', {
  id: id(),
  userId: uuid('user_id').notNull(),
  providerId: text('provider_id').notNull(),
  accountId: text('account_id').notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: moment('access_token_expires_at'),
  refreshTokenExpiresAt: moment('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const verification = pgTable('verification', {
  id: id(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: moment('expires_at').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const member = pgTable('member', {
  organizationId: uuid('organization_id').notNull(),
  userId: uuid('user_id').notNull(),
  role: memberRole('role').notNull().default('staff'),
});

export const branch = pgTable('branch', {
  id: id(),
  organizationId: uuid('organization_id').notNull(),
  name: text('name').notNull(),
  addressLine: text('address_line').notNull(),
  city: text('city').notNull(),
  countryCode: char('country_code', { length: 2 }).notNull(),
  currency: char('currency', { length: 3 }).notNull(),
  timezone: text('timezone').notNull(),
  location: geography('location'),
  pinConfirmedAt: moment('pin_confirmed_at'),
  status: branchStatus('status').notNull().default('draft'),
});

export const medicine = pgTable('medicine', {
  id: id(),
  genericName: text('generic_name').notNull(),
  strength: text('strength').notNull(),
  form: text('form').notNull(),
  needsPrescription: boolean('needs_prescription').notNull().default(true),
});

export const product = pgTable('product', {
  id: id(),
  medicineId: uuid('medicine_id').notNull(),
  kind: productKind('kind').notNull(),
  brandName: text('brand_name'),
  packSize: integer('pack_size').notNull(),
  packUnit: text('pack_unit').notNull(),
});

export const searchTerm = pgTable('search_term', {
  id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
  term: text('term').notNull(),
  medicineId: uuid('medicine_id').notNull(),
  productId: uuid('product_id'),
  source: text('source').notNull(),
});

export const listing = pgTable('listing', {
  id: id(),
  organizationId: uuid('organization_id').notNull(),
  branchId: uuid('branch_id').notNull(),
  productId: uuid('product_id').notNull(),
  price: money('price', 12, 2).notNull(),
  unitsPerPrice: integer('units_per_price').notNull(),
  unitPrice: money('unit_price', 14, 4)
    .notNull()
    .generatedAlwaysAs(sql`price / units_per_price`),
  stock: stockStatus('stock').notNull().default('in_stock'),
  quantity: integer('quantity'),
  confirmedAt: moment('confirmed_at').notNull().defaultNow(),
});
