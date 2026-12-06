// Draws the app's icons from src/app/icon.svg, for the home screen of a phone: `node scripts/make-icons.mjs`.
// It uses the browser the tests use. Run it again whenever icon.svg changes.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const svg = readFileSync(new URL('../src/app/icon.svg', import.meta.url), 'utf8')
// The manifest lists the first two. iPhones take the third, which Next links from the page, as it does favicon.ico below.
const icons = [['public/icons/icon-192.png', 192], ['public/icons/icon-512.png', 512], ['src/app/apple-icon.png', 180]]

const browser = await chromium.launch(process.platform === 'darwin' ? { channel: 'chrome' } : {})
for (const [file, size] of icons) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
  await page.screenshot({ path: fileURLToPath(new URL(`../${file}`, import.meta.url)), clip: { x: 0, y: 0, width: size, height: size } })
  await page.close()
  console.log(file, `${size}x${size}`)
}

// The tab icon for browsers that do not draw an SVG one, Safari among them: one .ico file holding three sizes.
// An .ico is a short list of entries followed by the pictures, which may be PNGs as they are.
const sizes = [16, 32, 48]
const pictures = []
// Next's reader of .ico files requires pictures with a transparency channel. A screenshot of an opaque picture has
// none, so each size is drawn on a canvas, whose PNGs always carry one.
const canvasPage = await browser.newPage()
for (const size of sizes) {
  const data = await canvasPage.evaluate(async ({ svg, size }) => {
    const image = new Image()
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    await image.decode()
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
    canvas.getContext('2d').drawImage(image, 0, 0, size, size)
    return canvas.toDataURL('image/png')
  }, { svg, size })
  pictures.push(Buffer.from(data.split(',')[1], 'base64'))
}
await canvasPage.close()
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(0, 0)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(sizes.length, 4)
let offset = head.length
sizes.forEach((size, i) => {
  const at = 6 + 16 * i
  head.writeUInt8(size, at)
  head.writeUInt8(size, at + 1)
  head.writeUInt16LE(1, at + 4)
  head.writeUInt16LE(32, at + 6)
  head.writeUInt32LE(pictures[i].length, at + 8)
  head.writeUInt32LE(offset, at + 12)
  offset += pictures[i].length
})
writeFileSync(fileURLToPath(new URL('../src/app/favicon.ico', import.meta.url)), Buffer.concat([head, ...pictures]))
console.log('src/app/favicon.ico', sizes.join(', '))
await browser.close()
