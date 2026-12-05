/**
 * Themes. A preset is one block of tokens in `src/app/globals.css`, chosen by `data-theme`. The Custom theme is four
 * colors the reader picks, and the stylesheet works the other tokens out from them.
 */
export type PresetTheme = 'paper' | 'warm' | 'sepia' | 'sage' | 'mist' | 'rose' | 'night' | 'dusk' | 'slate' | 'forest' | 'plum' | 'black'
/** System follows the device: Paper by day, Night after dark. */
export type Theme = 'system' | PresetTheme | 'custom'
/** The page, its text, the color of focus and selected controls, and the highlight that marks the spoken word. */
export type ThemeColors = { paper: string; ink: string; accent: string; mark: string }

/** Each preset's name and hint as Settings shows them, and the four colors a Custom theme starts from. They match the token blocks, and a test holds them to it. */
export const PRESETS: Record<PresetTheme, { name: string; hint: string; dark: boolean; colors: ThemeColors }> = {
  paper: { name: 'Paper', hint: 'White and black', dark: false, colors: { paper: '#ffffff', ink: '#111111', accent: '#111111', mark: '#ffe066' } },
  warm: { name: 'Warm', hint: 'Less blue light', dark: false, colors: { paper: '#f7f0e1', ink: '#3b2f23', accent: '#8a4a12', mark: '#f0c45a' } },
  sepia: { name: 'Sepia', hint: 'Tan paper', dark: false, colors: { paper: '#ead9b8', ink: '#33261a', accent: '#7a3b10', mark: '#eda92a' } },
  sage: { name: 'Sage', hint: 'Green paper', dark: false, colors: { paper: '#dfe8d2', ink: '#1c2818', accent: '#2a5a30', mark: '#e9bd24' } },
  mist: { name: 'Mist', hint: 'Blue gray paper', dark: false, colors: { paper: '#dee6ef', ink: '#162030', accent: '#1d4c7c', mark: '#f2c230' } },
  rose: { name: 'Rose', hint: 'Pink paper', dark: false, colors: { paper: '#f3e1de', ink: '#33191c', accent: '#8c2f43', mark: '#f2c230' } },
  night: { name: 'Night', hint: 'Dark', dark: true, colors: { paper: '#141414', ink: '#ebe9e5', accent: '#ebe9e5', mark: '#f2c94c' } },
  dusk: { name: 'Dusk', hint: 'Dark, with the least blue light', dark: true, colors: { paper: '#1a140f', ink: '#ebd8b6', accent: '#e8a64a', mark: '#d9993a' } },
  slate: { name: 'Slate', hint: 'Dark blue', dark: true, colors: { paper: '#152131', ink: '#e1e8f1', accent: '#8fbdf0', mark: '#f2c94c' } },
  forest: { name: 'Forest', hint: 'Dark green', dark: true, colors: { paper: '#11241a', ink: '#e0ebe2', accent: '#9bd3a0', mark: '#e8c24a' } },
  plum: { name: 'Plum', hint: 'Dark purple', dark: true, colors: { paper: '#21152a', ink: '#ece2f1', accent: '#d3a4ee', mark: '#f2c94c' } },
  black: { name: 'Black', hint: 'True black', dark: true, colors: { paper: '#000000', ink: '#e6e6e6', accent: '#e6e6e6', mark: '#f2c94c' } },
}
export const PRESET_THEMES = Object.keys(PRESETS) as PresetTheme[]
export const THEMES: Theme[] = ['system', ...PRESET_THEMES, 'custom']

/** Text needs this much contrast with the page (WCAG AA for body text), and the accent this much (AA for controls). */
export const TEXT_CONTRAST = 4.5
export const ACCENT_CONTRAST = 3
/** Below this the highlight is hard to tell from the page. The theme still applies, with a warning. */
export const MARK_CONTRAST = 1.25

const HEX = /^#[0-9a-f]{6}$/
export const isHex = (value: unknown): value is string => typeof value === 'string' && HEX.test(value)

/** Relative luminance of a `#rrggbb` color, from 0 (black) to 1 (white), as WCAG defines it. */
export function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio of two colors, from 1 (the same) to 21 (black on white). */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** A page is dark when white text reads better on it than black. */
export const isDark = (paper: string) => luminance(paper) < 0.179
/** Black or white, whichever reads better on a color. */
export const inkOn = (color: string) => luminance(color) < 0.179 ? '#ffffff' : '#111111'

export type ColorProblem = 'text' | 'accent'
/** What stops a set of colors from being used: text or an accent too close to the page to read. */
export function colorProblem(colors: ThemeColors): ColorProblem | null {
  if (contrast(colors.ink, colors.paper) < TEXT_CONTRAST) return 'text'
  if (contrast(colors.accent, colors.paper) < ACCENT_CONTRAST) return 'accent'
  return null
}

/** Saved custom colors if they are four colors a page can be read in, and null otherwise. */
export function readColors(value: unknown): ThemeColors | null {
  const { paper, ink, accent, mark } = (value ?? {}) as Record<string, unknown>
  if (!isHex(paper) || !isHex(ink) || !isHex(accent) || !isHex(mark)) return null
  const colors = { paper, ink, accent, mark }
  return colorProblem(colors) ? null : colors
}

/** The theme a page shows: its `data-theme`, whether it is dark, and the properties a Custom theme sets on the page. */
export type Applied = { theme: PresetTheme | 'custom'; dark: boolean; vars: Record<string, string> }

export function resolveTheme(theme: Theme, custom: ThemeColors | null, systemDark: boolean): Applied {
  if (theme === 'custom' && custom) {
    return {
      theme: 'custom', dark: isDark(custom.paper),
      vars: {
        '--custom-paper': custom.paper, '--custom-ink': custom.ink, '--custom-accent': custom.accent,
        '--custom-mark': custom.mark, '--custom-mark-ink': inkOn(custom.mark),
      },
    }
  }
  const preset = theme === 'system' || theme === 'custom' ? (systemDark ? 'night' : 'paper') : theme
  return { theme: preset, dark: PRESETS[preset].dark, vars: {} }
}

export const CUSTOM_VARS = ['--custom-paper', '--custom-ink', '--custom-accent', '--custom-mark', '--custom-mark-ink']

/** Puts a theme on the page, and gives the browser's own bar the page color. */
export function applyTheme(root: HTMLElement, applied: Applied) {
  root.dataset.theme = applied.theme
  root.dataset.scheme = applied.dark ? 'dark' : 'light'
  for (const name of CUSTOM_VARS) {
    if (applied.vars[name]) root.style.setProperty(name, applied.vars[name])
    else root.style.removeProperty(name)
  }
  const paper = applied.theme === 'custom' ? applied.vars['--custom-paper'] : PRESETS[applied.theme].colors.paper
  root.ownerDocument.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', paper))
}
