import { expect, test } from 'vitest';
import { readEnv } from '../src/env.js';

const AUTH_SECRET = 'x'.repeat(32);

test('with no settings, the API uses the database on this computer', () => {
  expect(readEnv({})).toMatchObject({ isLocal: true, port: 4000 });
});

test('only a database on this computer counts as local', () => {
  for (const host of ['db.example.com', 'localhost.example.com', '127.0.0.1.example.com', '10.0.0.5']) {
    expect(readEnv({ DATABASE_URL: `postgres://pharmal_api@${host}/x`, AUTH_SECRET }).isLocal, host).toBe(false);
  }
});

test('a live database needs its own secret', () => {
  const DATABASE_URL = 'postgres://pharmal_api@db.example.com/x';
  expect(() => readEnv({ DATABASE_URL })).toThrow(/AUTH_SECRET/);
  expect(() => readEnv({ DATABASE_URL, AUTH_SECRET: 'short' })).toThrow(/AUTH_SECRET/);
});
