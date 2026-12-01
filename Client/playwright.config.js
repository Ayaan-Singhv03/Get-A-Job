import process from 'node:process';
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:4187',
    trace: 'retain-on-failure',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: [
    {
      command: 'node ../Server/scripts/test-server.js',
      url: 'http://localhost:4188/health/ready',
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      command: 'npm run dev -- --host localhost --port 4187 --strictPort',
      url: 'http://localhost:4187',
      reuseExistingServer: false,
      env: { VITE_BACKEND_URL: 'http://localhost:4188' },
    },
  ],
});
