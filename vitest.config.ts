import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{apps,packages}/*/test/**/*.test.ts'],
    hookTimeout: 90_000, // building a database with sample data takes about 10 seconds
  },
});
