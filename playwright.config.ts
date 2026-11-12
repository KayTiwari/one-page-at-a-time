import { defineConfig, devices } from '@playwright/test'

// On a Mac the Chrome projects use the installed Chrome.
const chrome = process.platform === 'darwin' ? { launchOptions: { channel: 'chrome' } } : {}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3040',
    trace: { mode: 'retain-on-failure', screenshots: false },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 }, ...chrome } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', ...chrome } },
    // Safari's engine, on a desktop and on an iPhone: `npm run test:e2e:safari`, after `npx playwright install webkit`.
    ...(process.env.SAFARI ? [
      { name: 'safari', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 1000 } } },
      { name: 'iphone', use: { ...devices['iPhone 13'] } },
    ] : []),
  ],
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3040',
    url: 'http://127.0.0.1:3040',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
})
