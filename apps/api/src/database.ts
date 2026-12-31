import { setTimeout as sleep } from 'node:timers/promises';
import { Logger, type OnApplicationShutdown } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export type Tx = Parameters<Parameters<NodePgDatabase['transaction']>[0]>[0];

/** The only way to reach Postgres. Each method runs with the least access that job needs. */
export class Database implements OnApplicationShutdown {
  private readonly pool: Pool;

  /** Sign-in and memberships only. Medicines, prices and branches are refused here. */
  readonly login: NodePgDatabase;

  constructor(url: string) {
    this.pool = new Pool({
      connectionString: url,
      max: 5,
      // Fails on a login that isn't pharmal_api, and drops extra powers if it can take that role.
      onConnect: async (client) => void (await client.query('SET ROLE pharmal_api')),
    });
    this.pool.on('error', (error) => new Logger('Database').warn(`Lost an idle connection: ${error.message}`));
    this.login = drizzle(this.pool);
  }

  /** What anyone may see: the catalogue and live offers from verified pharmacies. */
  asShopper<T>(run: (tx: Tx) => Promise<T>): Promise<T> {
    return this.login.transaction(
      async (tx) => {
        await tx.execute(sql`SELECT set_config('role', 'pharmal_public', true)`);
        return run(tx);
      },
      { accessMode: 'read only' },
    );
  }

  /** One pharmacy's own data. Postgres hides every other pharmacy's rows, even if a query forgets to. */
  asPharmacy<T>(pharmacyId: string, run: (tx: Tx) => Promise<T>): Promise<T> {
    return this.login.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT set_config('role', 'pharmal_portal', true), set_config('app.org_id', ${pharmacyId}, true)`,
      );
      return run(tx);
    });
  }

  /** The local database starts alongside the API and may need a few seconds. */
  async waitUntilReady(seconds = 60): Promise<void> {
    for (let left = seconds * 2; ; left--) {
      try {
        await this.pool.query('SELECT 1');
        return;
      } catch (error) {
        if (left <= 0) throw error;
        await sleep(500);
      }
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
