import { z } from 'zod';

const Env = z.object({
  API_PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().default('postgres://pharmal_api@127.0.0.1:5433/postgres'),
  PORTAL_URL: z.string().default('http://localhost:3000'),
  AUTH_SECRET: z.string().min(32).optional(),
});

export interface Env {
  port: number;
  databaseUrl: string;
  portalUrl: string;
  authSecret: string;
  /**
   * True only while the database runs on this computer. It switches on password-free sample sign-in,
   * so it is worked out from the address and is not a setting that someone could leave on.
   */
  isLocal: boolean;
}

export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const { API_PORT, DATABASE_URL, PORTAL_URL, AUTH_SECRET } = Env.parse(source);
  const isLocal = ['127.0.0.1', 'localhost'].includes(new URL(DATABASE_URL).hostname);
  if (!isLocal && !AUTH_SECRET) throw new Error('Set AUTH_SECRET (32 or more random characters) for a live database.');
  return {
    port: API_PORT,
    databaseUrl: DATABASE_URL,
    portalUrl: PORTAL_URL,
    authSecret: AUTH_SECRET ?? 'only-for-the-local-sample-database',
    isLocal,
  };
}
