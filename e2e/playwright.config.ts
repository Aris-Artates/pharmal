import { defineConfig, devices } from '@playwright/test';

// Browser tests of the public demo. Build it first: npm run site:build

const url = 'http://localhost:4173/pharmal/';
const isCI = Boolean(process.env.CI);

export default defineConfig({
  outputDir: 'results',
  fullyParallel: true,
  timeout: 40_000,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never', outputFolder: 'results/report' }]] : 'list',
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
    // On a computer the installed Chrome will do. It has no graphics card on GitHub, so maps need the last flag.
    ...(!isCI && { channel: 'chrome' }),
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'computer', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...(!isCI && { channel: 'chrome' }) } },
  ],
  webServer: { command: 'node ../scripts/serve-site.ts', url, reuseExistingServer: !isCI },
});
