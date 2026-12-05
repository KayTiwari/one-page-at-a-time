// Draws the app's icons from src/app/icon.svg, for the home screen of a phone: `node scripts/make-icons.mjs`.
// It uses the browser the tests use. Run it again whenever icon.svg changes.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const svg = readFileSync(new URL('../src/app/icon.svg', import.meta.url), 'utf8')
// The manifest lists the first two. iPhones take the third, which Next links from the page.
const icons = [['public/icons/icon-192.png', 192], ['public/icons/icon-512.png', 512], ['src/app/apple-icon.png', 180]]

const browser = await chromium.launch(process.platform === 'darwin' ? { channel: 'chrome' } : {})
for (const [file, size] of icons) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
  await page.screenshot({ path: fileURLToPath(new URL(`../${file}`, import.meta.url)), clip: { x: 0, y: 0, width: size, height: size } })
  await page.close()
  console.log(file, `${size}x${size}`)
}
await browser.close()
