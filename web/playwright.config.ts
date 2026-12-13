import { defineConfig } from '@playwright/test';

// Uses Playwright's own Chromium (npx playwright install chromium). Set CHROMIUM_PATH to use another browser.
const chrome = process.env.CHROMIUM_PATH || undefined;
export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  workers: 1, // tests share one seeded database
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'e2e/results.json' }]],
  globalSetup: './e2e/global-setup.ts',
  use: { baseURL: 'http://localhost:5180', launchOptions: { executablePath: chrome, args: ['--no-sandbox'] }, screenshot: 'only-on-failure', trace: 'off' },
  webServer: [
    { command: 'npm -w server run start', cwd: '..', url: 'http://localhost:4001/api/health', reuseExistingServer: true, env: { NODE_ENV: 'test', PORT: '4001' } },
    { command: 'npx vite preview --host 127.0.0.1 --port 5180 --strictPort', url: 'http://localhost:5180', reuseExistingServer: true },
  ],
});
