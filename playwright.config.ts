import { defineConfig, devices } from '@playwright/test'

// On a Mac the Chrome projects use the installed Chrome.
const chrome = process.platform === 'darwin' ? { launchOptions: { channel: 'chrome' } } : {}

// `npm run test:e2e:offline` builds the app and runs offline.spec.ts against the built server, since only a
// production build registers the service worker. The everyday projects run against the dev server and skip that file.
const offline = !!process.env.OFFLINE
const built = 'http://127.0.0.1:3041'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: offline ? built : 'http://127.0.0.1:3040',
    trace: { mode: 'retain-on-failure', screenshots: false },
  },
  projects: offline ? [
    { name: 'offline', testMatch: /offline\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 }, ...chrome } },
    { name: 'offline-phone', testMatch: /offline\.spec\.ts/, use: { ...devices['Pixel 7'], ...chrome } },
  ] : [
    { name: 'desktop', testIgnore: /offline\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 }, ...chrome } },
    { name: 'mobile', testIgnore: /offline\.spec\.ts/, use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', ...chrome } },
    // Safari's engine, on a desktop and on an iPhone: `npm run test:e2e:safari`, after `npx playwright install webkit`.
    ...(process.env.SAFARI ? [
      { name: 'safari', testIgnore: /offline\.spec\.ts/, use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 1000 } } },
      { name: 'iphone', testIgnore: /offline\.spec\.ts/, use: { ...devices['iPhone 13'] } },
    ] : []),
  ],
  webServer: offline ? {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3041',
    url: built,
    reuseExistingServer: false,
    timeout: 60000,
  } : {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3040',
    url: 'http://127.0.0.1:3040',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
})
