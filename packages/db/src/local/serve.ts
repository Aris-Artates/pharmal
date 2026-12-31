import { existsSync } from 'node:fs';
import { DATA_DIR, PORT } from './config.ts';
import { openLocalDatabase, serveDatabase } from './database.ts';

if (!existsSync(DATA_DIR)) console.log('Creating the database with sample data. This takes up to half a minute, once.');
const db = await openLocalDatabase(DATA_DIR).catch((error: unknown) => {
  console.error(
    'The local database could not be opened. Run "npm run db:reset" to start again with fresh sample data.',
  );
  throw error;
});
// The first distance search after a start takes a few seconds, so do one before anyone is waiting.
await db.exec(`
  BEGIN;
  SET LOCAL ROLE pharmal_public;
  SELECT count(ST_Distance(location, ST_Point(0, 0, 4326)::geography)) FROM public_offer;
  COMMIT`);
const server = await serveDatabase(db, PORT);
console.log(`Database ready at ${server.url}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void server.close().finally(() => process.exit(0)));
}
