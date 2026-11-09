import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3040',
    trace: { mode: 'retain-on-failure', screenshots: false },
    launchOptions: process.platform === 'darwin' ? { channel: 'chrome' } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3040',
    url: 'http://127.0.0.1:3040',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
})
