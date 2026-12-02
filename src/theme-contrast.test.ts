import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('./app/globals.css', import.meta.url), 'utf8')
const THEMES = ['paper', 'warm', 'night', 'dusk'] as const

/** The token block of one theme. Paper is also `:root`. */
function tokens(theme: string) {
  const start = css.indexOf(theme === 'paper' ? ':root, [data-theme=\'paper\']' : `[data-theme='${theme}']`)
  const block = css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start))
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1], m[2]]))
}

const channel = (hex: string, at: number) => {
  const c = parseInt(hex.slice(at, at + 2), 16) / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// Pairs the interface sets text in, with the least contrast WCAG 2.1 asks of that kind of text.
const PAIRS: [string, string, number][] = [
  ['ink', 'paper', 7], ['ink-soft', 'paper', 7], ['muted', 'paper', 4.5], ['muted', 'paper-soft', 4.5],
  ['accent', 'paper', 4.5], ['page-accent', 'paper', 4.5], ['ink', 'paper-soft', 7], ['ink', 'accent-haze', 4.5],
  ['mark-ink', 'mark', 7], ['band-ink', 'band', 7], ['band-muted', 'band', 4.5], ['gold-line', 'paper', 3],
  ['ink', 'gold-haze', 7],
]

describe('theme contrast', () => {
  for (const theme of THEMES) {
    const t = tokens(theme)
    it(`${theme} defines every color it is checked on`, () => {
      for (const [a, b] of PAIRS) { expect(t[a], a).toBeDefined(); expect(t[b], b).toBeDefined() }
    })
    for (const [a, b, min] of PAIRS) {
      it(`${theme}: ${a} on ${b} is at least ${min}:1`, () => {
        expect(ratio(t[a], t[b])).toBeGreaterThanOrEqual(min)
      })
    }
  }
})
