import { defineConfig } from '@playwright/test';

/**
 * Rooktests tegen een echte Ladybug in Frank!Framework 10.3.0 (zie README): de dev server proxyt /api
 * naar http://127.0.0.1:18084/iaf/ladybug met admin/admin. Draait er al een dev server op 4310, dan
 * wordt die hergebruikt.
 */
const url = process.env.LADYBUG_URL ?? 'http://127.0.0.1:4310';

export default defineConfig({
  testDir: './test/browser',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  use: {
    baseURL: url,
    browserName: 'chromium',
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'npm start',
    url,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
