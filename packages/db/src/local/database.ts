import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { postgis } from '@electric-sql/pglite-postgis';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { drizzle } from 'drizzle-orm/pglite';
import { seedSampleData } from '../seed.ts';

// A real Postgres 18 with PostGIS that runs inside Node, so development needs no Docker and no account.
// The API reaches it over the network like any Postgres; only its address changes for the live site.

const SCHEMA = new URL('../../schema.sql', import.meta.url);

/** Opens the database, creating it with sample data the first time. Leave out `dir` to keep it in memory. */
export async function openLocalDatabase(dir?: string, now?: number): Promise<PGlite> {
  const db = await PGlite.create({ dataDir: dir, extensions: { citext, postgis } });
  const { rows } = await db.query<{ ready: boolean }>(`SELECT to_regclass('organization') IS NOT NULL AS ready`);
  if (!rows[0]?.ready) {
    // One transaction, so stopping halfway leaves an empty database and not a broken one.
    await db.exec('BEGIN');
    await db.exec(readFileSync(SCHEMA, 'utf8'));
    await seedSampleData(drizzle(db), now);
    await db.exec('COMMIT');
  }
  // Every client gets the API's limited login, as on the live site.
  await db.exec('SET ROLE pharmal_api');
  return db;
}

/** Port 0 picks a free port. */
export async function serveDatabase(db: PGlite, port: number): Promise<{ url: string; close: () => Promise<void> }> {
  const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 20 });
  await server.start();
  return {
    url: `postgres://pharmal_api@${server.getServerConn()}/postgres`,
    close: async () => {
      await server.stop();
      await db.close();
    },
  };
}
