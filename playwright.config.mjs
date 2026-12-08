import { defineConfig, devices } from '@playwright/test';

// Tests run on an iPhone-sized screen, against the app served locally.
export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    ...devices['iPhone 13'],
    browserName: 'chromium',
    baseURL: 'http://127.0.0.1:8124/',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node tests/server.mjs 8124',
    url: 'http://127.0.0.1:8124/coach-builder.html',
    reuseExistingServer: !process.env.CI,
  },
});
