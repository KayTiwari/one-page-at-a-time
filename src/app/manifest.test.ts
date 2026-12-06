import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { APP_NAME, APP_SHORT_NAME } from '../core/brand'
import manifest from './manifest'

/** The width and height a PNG file states in its header. */
function pngSize(path: URL) {
  const bytes = readFileSync(path)
  expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`
}

describe('the web app manifest', () => {
  const made = manifest()

  it('names the app, opens it without the browser bars, and stays inside the site', () => {
    expect(made).toMatchObject({ name: APP_NAME, short_name: APP_SHORT_NAME, start_url: '/', scope: '/', display: 'standalone' })
    // A home screen cuts a long name short.
    expect(APP_SHORT_NAME.length).toBeLessThanOrEqual(12)
    // The marks of A.A.W.S. stay out of the name a store or a home screen shows.
    expect(`${made.name} ${made.short_name}`).not.toMatch(/A\.A\.|Alcoholics|Big Book/i)
  })

  it('lists icons that exist at the sizes it states, with the two sizes a phone asks for and one it may crop', () => {
    const icons = made.icons ?? []
    for (const icon of icons) {
      const file = new URL(`../../public${icon.src}`, import.meta.url)
      expect([icon.src, existsSync(file)]).toEqual([icon.src, true])
      expect([icon.src, pngSize(file)]).toEqual([icon.src, icon.sizes])
      expect(icon.type).toBe('image/png')
    }
    expect(icons.filter((icon) => icon.purpose === 'any').map((icon) => icon.sizes).sort()).toEqual(['192x192', '512x512'])
    expect(icons.some((icon) => icon.purpose === 'maskable' && icon.sizes === '512x512')).toBe(true)
    expect(pngSize(new URL('./apple-icon.png', import.meta.url))).toBe('180x180')
    // The tab icon for browsers that do not draw an SVG one: an .ico holding 16, 32, and 48 pixel pictures.
    const ico = readFileSync(new URL('./favicon.ico', import.meta.url))
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([0, 1, 3])
    expect([0, 1, 2].map((i) => ico.readUInt8(6 + 16 * i))).toEqual([16, 32, 48])
    expect(ico.subarray(ico.readUInt32LE(6 + 12) + 1, ico.readUInt32LE(6 + 12) + 4).toString('latin1')).toBe('PNG')
  })
})
