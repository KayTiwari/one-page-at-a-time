import { describe, expect, it } from 'vitest'
import { firstPaintScript } from './first-paint'
import { encodeState, initialState, STORAGE_KEY, type Preferences } from './storage'
import { applyTheme, resolveTheme, PRESET_THEMES, type Theme } from './theme'

/** A page's root element, as far as the script and applyTheme use it. */
function fakePage() {
  const attrs: Record<string, string> = {}
  const vars: Record<string, string> = {}
  const metas = [{ content: '#ffffff' }, { content: '#141414' }].map((meta) => ({ ...meta, setAttribute(name: string, value: string) { if (name === 'content') this.content = value } }))
  const document = { querySelectorAll: () => metas, addEventListener: () => {} }
  const dataset = new Proxy({}, { set: (_, key: string, value: string) => { attrs[`data-${key}`] = value; return true } })
  const root = {
    setAttribute: (name: string, value: string) => { attrs[name] = value },
    removeAttribute: (name: string) => { delete attrs[name] },
    style: { setProperty: (name: string, value: string) => { vars[name] = value }, removeProperty: (name: string) => { delete vars[name] } },
    dataset, ownerDocument: document,
  }
  return { attrs, vars, metas, root, document: { ...document, documentElement: root } }
}

/** Runs the first-paint script against saved data. */
function firstPaint(saved: string | null, systemDark = false, search = '') {
  const page = fakePage()
  new Function('document', 'localStorage', 'matchMedia', 'location', 'setTimeout', firstPaintScript)(
    page.document, { getItem: (key: string) => key === STORAGE_KEY ? saved : null }, () => ({ matches: systemDark }), { search }, () => 0)
  return page
}

const save = (preferences: Record<string, unknown>) => JSON.stringify({ ...JSON.parse(encodeState(initialState)), preferences: { ...initialState.preferences, ...preferences } })
const custom = { paper: '#102030', ink: '#f0f0f0', accent: '#ffcc00', mark: '#ffe066' }

describe('the first-paint script', () => {
  it('sets what the reader will set once it loads, for every theme', () => {
    const cases: [Partial<Preferences>, boolean][] = [
      ...(['system', ...PRESET_THEMES] as Theme[]).flatMap((theme): [Partial<Preferences>, boolean][] => [[{ theme }, false], [{ theme }, true]]),
      [{ theme: 'custom', customTheme: custom }, false],
      [{ theme: 'custom', customTheme: { ...custom, paper: '#f4f4f0', ink: '#1a1a1a', accent: '#224488', mark: '#223344' } }, true],
      [{ theme: 'custom', customTheme: null }, true],
      [{ theme: 'sage', customTheme: custom }, true],
    ]
    for (const [preferences, systemDark] of cases) {
      const script = firstPaint(save(preferences), systemDark)
      const app = fakePage()
      applyTheme(app.root as unknown as HTMLElement, resolveTheme(preferences.theme!, preferences.customTheme ?? null, systemDark))
      const seen = (page: ReturnType<typeof fakePage>) => ({ theme: page.attrs['data-theme'], scheme: page.attrs['data-scheme'], vars: page.vars, bar: page.metas.map((m) => m.content) })
      expect([preferences, systemDark, seen(script)]).toEqual([preferences, systemDark, seen(app)])
    }
  })

  it('follows the system when nothing usable is saved', () => {
    const theme = (saved: string | null, dark = false) => firstPaint(saved, dark).attrs['data-theme']
    expect(theme(null)).toBe('paper')
    expect(theme(null, true)).toBe('night')
    expect(theme('not json', true)).toBe('night')
    expect(theme(save({ theme: 'light' }), true)).toBe('paper')
    expect(theme(save({ theme: 'dark' }))).toBe('night')
    expect(theme(save({ theme: 'neon' }))).toBe('paper')
    expect(theme(save({ theme: 'constructor' }), true)).toBe('night')
    // Custom colors that cannot be read, or are not colors, are not put on the page.
    for (const bad of [{ ...custom, ink: '#203040' }, { ...custom, accent: '#102030' }, { ...custom, paper: 'red;background:url(x)' }, { ...custom, mark: 5 }, 'x']) {
      const page = firstPaint(save({ theme: 'custom', customTheme: bad }), true)
      expect([bad, page.attrs['data-theme'], page.vars]).toEqual([bad, 'night', {}])
    }
  })

  it('sets the typeface and the rail, and hides the page while a saved place is restored', () => {
    const fresh = firstPaint(null)
    expect(fresh.attrs).toMatchObject({ 'data-font': 'source-serif', 'data-contents': 'closed' })
    expect('data-restoring' in fresh.attrs).toBe(false)
    const back = firstPaint(JSON.stringify({ ...JSON.parse(save({ font: 'literata', contentsOpen: true })), page: 60, blockId: '60.2' }))
    expect(back.attrs).toMatchObject({ 'data-font': 'literata', 'data-contents': 'open', 'data-restoring': '' })
    expect('data-restoring' in firstPaint(null, false, '?page=58').attrs).toBe(true)
  })
})
