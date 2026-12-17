import { defineConfig, devices } from '@playwright/test';
const external = process.env.E2E_BASE_URL; // set to test the LIVE site instead of a local build
export default defineConfig({
  testDir: 'e2e',
  timeout: 30000,
  retries: external ? 2 : 0,
  reporter: [['list']],
  use: { baseURL: external || 'http://localhost:4173/offercheck/', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: external ? undefined : { command: process.env.CI ? 'node scripts/serve.mjs' : 'node scripts/build.mjs && node scripts/serve.mjs', url: 'http://localhost:4173/offercheck/', reuseExistingServer: true },
});
