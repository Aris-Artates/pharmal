import * as tables from '@pharmal/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { Database } from '../database.js';
import type { Env } from '../env.js';
import { sampleSignIn } from './sample-sign-in.js';

/** Portal logins. Shoppers never sign in. Google sign-in goes here once there is a Google client ID. */
export function createAuth(env: Env, database: Database) {
  return betterAuth({
    baseURL: env.portalUrl,
    basePath: '/api/auth',
    secret: env.authSecret,
    database: drizzleAdapter(database.login, {
      provider: 'pg',
      schema: {
        user: tables.appUser,
        session: tables.session,
        account: tables.account,
        verification: tables.verification,
      },
    }),
    advanced: { database: { generateId: false } }, // Postgres makes the ids
    plugins: env.isLocal ? [sampleSignIn()] : [],
  });
}

export type Auth = ReturnType<typeof createAuth>;
