import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/health',
  timeout: 90000,
  expect: { timeout: 15000 },
  workers: 1,
  forbidOnly: true,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report/health', open: 'never' }],
  ],
  outputDir: 'test-results/health',
  use: {
    baseURL: 'https://forevershining.org',
    actionTimeout: 15000,
    navigationTimeout: 30000,
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: process.env.CI ? 'retain-on-failure' : 'off',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
      grepInvert: /@nightly/,
    },
  ],
});
