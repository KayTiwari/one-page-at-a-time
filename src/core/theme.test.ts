import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ACCENT_CONTRAST, MARK_CONTRAST, colorProblem, contrast, inkOn, isDark, luminance, PRESETS, PRESET_THEMES, readColors, resolveTheme, TEXT_CONTRAST, THEMES } from './theme'

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
/** The tokens of one theme's block in the stylesheet. */
function tokens(theme: string) {
  const block = css.match(new RegExp(`\\[data-theme='${theme}'\\] \\{([^}]*)\\}`))?.[1] ?? ''
  return Object.fromEntries([...block.matchAll(/^\s*(--[\w-]+|color-scheme): (.+);$/gm)].map((m) => [m[1], m[2]]))
}

describe('themes', () => {
  it('measures contrast as WCAG does', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1)
    expect(luminance('#000000')).toBe(0)
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21)
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 1)
    expect(inkOn('#ffe066')).toBe('#111111')
    expect(inkOn('#223344')).toBe('#ffffff')
  })

  it('lists every preset in Settings with the colors of its block in the stylesheet', () => {
    expect(THEMES).toEqual(['system', ...PRESET_THEMES, 'custom'])
    const names = new Set<string>()
    for (const theme of PRESET_THEMES) {
      const { colors, dark, name } = PRESETS[theme]
      const block = tokens(theme)
      expect({ theme, paper: block['--paper'], ink: block['--ink'], accent: block['--accent'], mark: block['--mark'] })
        .toEqual({ theme, ...colors })
      expect([theme, block['color-scheme']]).toEqual([theme, dark ? 'dark' : 'light'])
      expect([theme, isDark(colors.paper)]).toEqual([theme, dark])
      // The page check's focus ring is the accent as the page has it.
      expect([theme, block['--page-accent']]).toEqual([theme, colors.accent])
      names.add(name)
    }
    expect(names.size).toBe(PRESET_THEMES.length)
  })

  it('gives every preset the same tokens, each readable on its page', () => {
    const expected = Object.keys(tokens('paper')).sort()
    expect(expected.length).toBeGreaterThan(20)
    for (const theme of [...PRESET_THEMES, 'custom']) expect([theme, Object.keys(tokens(theme)).filter((k) => theme !== 'custom' || k !== 'color-scheme').sort()])
      .toEqual([theme, expected.filter((k) => theme !== 'custom' || k !== 'color-scheme')])
    for (const theme of PRESET_THEMES) {
      const t = tokens(theme)
      expect([theme, colorProblem(PRESETS[theme].colors)]).toEqual([theme, null])
      expect([theme, 'ink', contrast(t['--ink'], t['--paper']) >= 7]).toEqual([theme, 'ink', true])
      expect([theme, 'ink-soft', contrast(t['--ink-soft'], t['--paper']) >= 7]).toEqual([theme, 'ink-soft', true])
      expect([theme, 'muted', contrast(t['--muted'], t['--paper']) >= TEXT_CONTRAST]).toEqual([theme, 'muted', true])
      expect([theme, 'muted on soft', contrast(t['--muted'], t['--paper-soft']) >= TEXT_CONTRAST]).toEqual([theme, 'muted on soft', true])
      expect([theme, 'accent', contrast(t['--accent'], t['--paper']) >= ACCENT_CONTRAST]).toEqual([theme, 'accent', true])
      expect([theme, 'mark', contrast(t['--mark-ink'], t['--mark']) >= 7]).toEqual([theme, 'mark', true])
      expect([theme, 'mark on page', contrast(t['--mark'], t['--paper']) >= MARK_CONTRAST]).toEqual([theme, 'mark on page', true])
      expect([theme, 'band', contrast(t['--band-ink'], t['--band']) >= 7]).toEqual([theme, 'band', true])
      expect([theme, 'band muted', contrast(t['--band-muted'], t['--band']) >= TEXT_CONTRAST]).toEqual([theme, 'band muted', true])
      expect([theme, 'gold line', contrast(t['--gold-line'], t['--gold-haze']) >= ACCENT_CONTRAST]).toEqual([theme, 'gold line', true])
    }
  })

  it('turns away custom colors that cannot be read', () => {
    const good = { paper: '#102030', ink: '#f0f0f0', accent: '#ffcc00', mark: '#ff8800' }
    expect(readColors(good)).toEqual(good)
    expect(readColors({ ...good, extra: 1 })).toEqual(good)
    expect(colorProblem({ ...good, ink: '#304050' })).toBe('text')
    expect(colorProblem({ ...good, accent: '#203040' })).toBe('accent')
    expect(readColors({ ...good, ink: '#304050' })).toBeNull()
    expect(readColors({ ...good, accent: '#203040' })).toBeNull()
    for (const bad of [null, undefined, 'red', {}, { ...good, paper: 'red' }, { ...good, ink: '#FFF' }, { ...good, mark: '#12345' }, { ...good, accent: 7 },
      { ...good, paper: 'url(x)' }, { ...good, paper: '#10203G' }]) expect(readColors(bad)).toBeNull()
  })

  it('resolves the theme a page shows', () => {
    const custom = { paper: '#102030', ink: '#f0f0f0', accent: '#ffcc00', mark: '#ffe066' }
    expect(resolveTheme('system', null, false)).toEqual({ theme: 'paper', dark: false, vars: {} })
    expect(resolveTheme('system', custom, true)).toEqual({ theme: 'night', dark: true, vars: {} })
    expect(resolveTheme('sage', custom, true)).toEqual({ theme: 'sage', dark: false, vars: {} })
    expect(resolveTheme('black', null, false)).toEqual({ theme: 'black', dark: true, vars: {} })
    expect(resolveTheme('custom', null, true)).toEqual({ theme: 'night', dark: true, vars: {} })
    expect(resolveTheme('custom', custom, false)).toEqual({
      theme: 'custom', dark: true,
      vars: { '--custom-paper': '#102030', '--custom-ink': '#f0f0f0', '--custom-accent': '#ffcc00', '--custom-mark': '#ffe066', '--custom-mark-ink': '#111111' },
    })
    expect(resolveTheme('custom', { ...custom, paper: '#fafafa', ink: '#222222', accent: '#224488', mark: '#223344' }, true))
      .toMatchObject({ theme: 'custom', dark: false, vars: { '--custom-mark-ink': '#ffffff' } })
  })
})
