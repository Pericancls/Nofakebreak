import { defineConfig } from '@playwright/test';

// Correr con `npm test` (levanta los emuladores de Firebase).
export default defineConfig({
  testDir: 'tests',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 393, height: 852 },
    launchOptions: { args: ['--mute-audio'] }, // sin pitidos al probar
  },
  webServer: {
    command: 'node tests/servidor.mjs',
    url: 'http://localhost:5173/',
    reuseExistingServer: true,
  },
});
