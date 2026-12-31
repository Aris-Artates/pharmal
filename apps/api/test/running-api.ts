import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { createClient } from '@pharmal/contracts';
import { openLocalDatabase, serveDatabase } from '@pharmal/db/local';
import { createApp } from '../src/app.js';
import { readEnv } from '../src/env.js';

/** The whole API over real HTTP, on a fresh in-memory copy of the sample database. */
export async function startApi(now = Date.now()) {
  const db = await openLocalDatabase(undefined, now);
  const server = await serveDatabase(db, 0);
  const app = await createApp(readEnv({ DATABASE_URL: server.url }));
  const url = await listen(app);

  return {
    /** The client both apps use, plus the cookie storage a browser would add. */
    visitor() {
      let cookie = '';
      let lastSetCookie = '';
      const client = createClient(url, async (input, init) => {
        const headers = { ...(init?.headers as Record<string, string>), cookie };
        const response = await fetch(input, { ...init, headers });
        const [setCookie] = response.headers.getSetCookie();
        if (setCookie) {
          lastSetCookie = setCookie;
          cookie = setCookie.split(';')[0]!;
        }
        return response;
      });
      return { ...client, lastSetCookie: () => lastSetCookie };
    },

    /** Asks the database directly, with no access rules, to check the API's answers. */
    async asOwner<T>(query: string, params: unknown[] = []): Promise<T[]> {
      return db.transaction(async (tx) => {
        await tx.exec('SET LOCAL ROLE postgres');
        return (await tx.query<T>(query, params)).rows;
      });
    },

    async close() {
      await app.close();
      await server.close();
    },
  };
}

export async function listen(app: NestExpressApplication): Promise<string> {
  await app.listen(0, '127.0.0.1');
  return `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
}
