import { readFileSync } from 'node:fs';
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { postgis } from '@electric-sql/pglite-postgis';
import { is } from 'drizzle-orm';
import { getTableConfig, isPgEnum, PgTable } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { seedSampleData } from '../src/seed.ts';
import * as tables from '../src/tables.ts';

let db: PGlite;
let makatigbas: string;
let dimagiba: string;

const signInAs = (login: 'site_owner' | 'pharmal_api') => db.exec(`SET SESSION AUTHORIZATION ${login}`);

beforeAll(async () => {
  db = await PGlite.create({ extensions: { citext, postgis } });
  // The same powers as the user a Neon project starts with: it makes roles and tables but is no superuser.
  await db.exec(`
    CREATE EXTENSION postgis;
    CREATE EXTENSION citext;
    CREATE ROLE site_owner LOGIN CREATEROLE CREATEDB BYPASSRLS;
    GRANT ALL ON SCHEMA public TO site_owner`);
  await signInAs('site_owner');
  await db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  await seedSampleData(drizzle(db));
  makatigbas = await idOf('Makatigbas Pharmacy');
  dimagiba = await idOf('Botika Dimagiba');
});
afterAll(() => db.close());

// Unless a test says otherwise, it runs as the login the API uses.
beforeEach(() => signInAs('pharmal_api'));

const values = async <T>(from: PGlite | Transaction, query: string, params: unknown[] = []) =>
  (await from.query<{ v: T }>(query, params)).rows.map((row) => row.v);
const count = async (from: PGlite | Transaction, table: string) =>
  (await values<number>(from, `SELECT count(*)::int AS v FROM ${table}`))[0];
const idOf = async (pharmacy: string) => {
  const [id] = await values<string>(db, 'SELECT id AS v FROM organization WHERE name = $1', [pharmacy]);
  return id!;
};

/** Runs like one API request: switch role, name the pharmacy, then undo everything afterwards. */
async function as<T>(role: string, pharmacyId: string | null, run: (tx: Transaction) => Promise<T>): Promise<T> {
  let result: T;
  await db.transaction(async (tx) => {
    await tx.query(`SELECT set_config('role', $1, true), set_config('app.org_id', $2, true)`, [role, pharmacyId ?? '']);
    result = await run(tx);
    await tx.rollback();
  });
  return result!;
}

/** Tries one statement and undoes it, so a failed expectation leaves no trace. */
async function attempt(statement: string, params: unknown[] = []): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.query(statement, params);
    await tx.rollback();
  });
}

describe('one pharmacy', () => {
  test('sees its own branches, stock and team, and nobody else’s', async () => {
    await as('pharmal_portal', makatigbas, async (tx) => {
      expect(await count(tx, 'branch')).toBe(4);
      for (const table of ['branch', 'listing', 'member']) {
        expect(await values(tx, `SELECT DISTINCT organization_id AS v FROM ${table}`), table).toEqual([makatigbas]);
      }
      expect(await values(tx, 'SELECT id AS v FROM organization')).toEqual([makatigbas]);
    });
  });

  test('cannot change or delete another pharmacy’s stock', async () => {
    await as('pharmal_portal', makatigbas, async (tx) => {
      const change = await tx.query('UPDATE listing SET price = 1 WHERE organization_id = $1', [dimagiba]);
      const remove = await tx.query('DELETE FROM listing WHERE organization_id = $1', [dimagiba]);
      expect([change.affectedRows, remove.affectedRows]).toEqual([0, 0]);
    });
  });

  test('cannot add anything to another pharmacy, or hand its own over', async () => {
    const add = as('pharmal_portal', makatigbas, (tx) =>
      tx.query(
        `INSERT INTO branch (organization_id, name, address_line, city, country_code, currency, timezone)
         VALUES ($1, 'x', 'x', 'x', 'PH', 'PHP', 'Asia/Manila')`,
        [dimagiba],
      ),
    );
    await expect(add).rejects.toThrow(/row-level security/);
    const handOver = as('pharmal_portal', makatigbas, (tx) =>
      tx.query('UPDATE member SET organization_id = $1', [dimagiba]),
    );
    await expect(handOver).rejects.toThrow(/row-level security/);
  });

  test('sees nothing when a request forgets to say which pharmacy it is for', async () => {
    await as('pharmal_portal', null, async (tx) => {
      expect(await count(tx, 'listing')).toBe(0);
      expect(await count(tx, 'branch')).toBe(0);
    });
  });
});

describe('shoppers', () => {
  test('see live branches of verified pharmacies only', async () => {
    await as('pharmal_public', null, async (tx) => {
      expect(await count(tx, 'public_branch')).toBe(12);
      const pharmacies = await values(tx, 'SELECT DISTINCT pharmacy AS v FROM public_offer ORDER BY 1');
      expect(pharmacies).toEqual(['Botika Dimagiba', 'Catacutan Drug', 'Duterteh Drugstore', 'Makatigbas Pharmacy']);
      expect(await values(tx, `SELECT stock AS v FROM public_offer WHERE stock = 'out'`)).toEqual([]);
    });
  });

  test('stop seeing a pharmacy as soon as it is suspended', async () => {
    await signInAs('site_owner');
    await db.transaction(async (tx) => {
      await tx.query(`UPDATE organization SET status = 'suspended' WHERE id = $1`, [dimagiba]);
      expect(await values(tx, `SELECT listing_id AS v FROM public_offer WHERE pharmacy = 'Botika Dimagiba'`)).toEqual(
        [],
      );
      await tx.rollback();
    });
  });

  test('never see exact quantities or the tables behind the public views', async () => {
    const { fields } = await as('pharmal_public', null, (tx) => tx.query('SELECT * FROM public_offer LIMIT 1'));
    expect(fields.map((field) => field.name)).not.toContain('quantity');
    for (const table of ['listing', 'branch', 'organization', 'app_user', 'session']) {
      const read = as('pharmal_public', null, (tx) => count(tx, table));
      await expect(read, table).rejects.toThrow(/permission denied/);
    }
  });

  test('cannot write to anything', async () => {
    await signInAs('site_owner');
    const writable = await values(
      db,
      `SELECT relname AS v FROM pg_class
       WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'v') AND pg_get_userbyid(relowner) = 'site_owner'
         AND (has_any_column_privilege('pharmal_public', oid, 'INSERT, UPDATE') OR has_table_privilege('pharmal_public', oid, 'DELETE, TRUNCATE'))`,
    );
    expect(writable).toEqual([]);
  });
});

describe('the API’s own login', () => {
  test('reads no shop data until it says who it is working for', async () => {
    for (const table of ['listing', 'branch', 'medicine', 'public_offer']) {
      await expect(count(db, table), table).rejects.toThrow(/permission denied/);
    }
  });

  test('cannot become the owner', async () => {
    await expect(db.exec('SET ROLE site_owner')).rejects.toThrow(/permission denied/);
  });

  test('cannot make anyone a platform admin', async () => {
    await expect(db.query('UPDATE app_user SET is_platform_admin = true')).rejects.toThrow(/permission denied/);
    const add = db.query(
      `INSERT INTO app_user (email, full_name, is_platform_admin) VALUES ('x@x.example', 'x', true)`,
    );
    await expect(add).rejects.toThrow(/permission denied/);
  });
});

describe('the tables refuse', () => {
  beforeEach(() => signInAs('site_owner'));

  test('stock that pairs one pharmacy with another’s branch', async () => {
    await expect(
      attempt(
        `INSERT INTO listing (organization_id, branch_id, product_id, price, units_per_price)
         SELECT $1, b.id, p.id, 5, 999 FROM branch b, product p WHERE b.organization_id = $2 LIMIT 1`,
        [makatigbas, dimagiba],
      ),
    ).rejects.toThrow(/foreign key/);
  });

  test('a live branch without a confirmed map pin', async () => {
    await expect(attempt(`UPDATE branch SET status = 'live' WHERE name = 'Bajada'`)).rejects.toThrow(/confirmed_pin/);
  });

  test('a branded product without a brand name', async () => {
    await expect(attempt(`UPDATE product SET kind = 'branded', brand_name = NULL`)).rejects.toThrow(/needs_brand_name/);
  });

  test('a price of zero and stock below zero', async () => {
    await expect(attempt('UPDATE listing SET price = 0')).rejects.toThrow(/price_check/);
    await expect(attempt('UPDATE listing SET quantity = -1')).rejects.toThrow(/quantity_check/);
  });
});

describe('schema.sql', () => {
  beforeEach(() => signInAs('site_owner'));

  test('protects every table that holds one pharmacy’s data', async () => {
    const unprotected = await values(
      db,
      `SELECT c.relname AS v FROM pg_class c
       JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname IN ('organization_id', 'import_job_id')
       WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND NOT c.relrowsecurity`,
    );
    expect(unprotected).toEqual([]);
  });

  const drizzleTables = Object.values(tables).filter((value) => is(value, PgTable));
  test.each(drizzleTables.map((table) => [getTableConfig(table).name, table] as const))(
    '%s has the columns that tables.ts expects',
    async (name, table) => {
      const { rows } = await db.query<{ name: string; type: string; required: boolean; filled: boolean }>(
        `SELECT attname AS name, format_type(atttypid, atttypmod) AS type, attnotnull AS required,
                atthasdef OR attidentity <> '' AS filled
         FROM pg_attribute WHERE attrelid = $1::regclass AND attnum > 0 AND NOT attisdropped`,
        [name],
      );
      const { columns } = getTableConfig(table);
      const expected = columns.map((column) => ({
        name: column.name,
        type: column
          .getSQLType()
          .replace(', ', ',')
          .replace(/^char\(/, 'character('),
        required: column.notNull,
        filled: column.hasDefault || column.generated !== undefined || column.generatedIdentity !== undefined,
      }));
      expect(rows).toEqual(expect.arrayContaining(expected));

      // A required column that tables.ts leaves out would make every insert fail.
      const known = new Set(columns.map((column) => column.name));
      expect(rows.filter((column) => column.required && !column.filled && !known.has(column.name))).toEqual([]);
    },
  );

  const enums = Object.values(tables).flatMap((value) => (isPgEnum(value) ? [value] : []));
  test.each(enums.map((type) => [type.enumName, type.enumValues] as const))(
    '%s has the values that tables.ts expects',
    async (name, expected) => {
      const labels = await values(
        db,
        'SELECT enumlabel AS v FROM pg_enum WHERE enumtypid = $1::regtype ORDER BY enumsortorder',
        [name],
      );
      expect(labels).toEqual(expected);
    },
  );
});
