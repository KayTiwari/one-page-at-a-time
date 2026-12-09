import { describe, expect, it } from 'vitest'
import { blockById, EARLIER_EDITION_IDS, EDITION_ID } from './content/pages'
import { decodeState, encodeState, initialState, isAnchor, type ReaderState } from './storage'

/** Saved data as a build writes it, with any fields replaced or added. */
const saved = (patch: Record<string, unknown> = {}) => ({ ...JSON.parse(encodeState(initialState)), ...patch })
const load = (patch: Record<string, unknown> = {}) => decodeState(JSON.stringify(saved(patch)))

describe('private reading state', () => {
  const block = blockById('58.1')!
  const anchor = { blockId: block.id, start: 0, end: 20, quote: block.text.slice(0, 20) }
  const annotation = { id: 'note-1', editionId: EDITION_ID, anchors: [anchor], quote: anchor.quote, note: 'My own thought', color: 'gold', createdAt: '2026-11-07T12:00:00Z' }

  it('restores a saved annotation with its exact passage and personal note', () => {
    const state = {
      ...initialState, annotations: [annotation], page: 60, blockId: '60.2', offset: 12,
      completed: ['page:58', 'paragraph:58.1'], answers: { 'paragraph:58.1': 'An option the reader chose' },
      preferences: { ...initialState.preferences, theme: 'night', fontSize: 24, mode: 'page', shortcuts: false },
    } as ReaderState
    expect(decodeState(encodeState(state))).toEqual(state)
    expect(Object.keys(JSON.parse(encodeState(state)))).not.toContain('unreadable')
  })

  it('migrates highlight styles from earlier builds and keeps unknown ones aside', () => {
    const colors = ['sage', 'gold', 'rose', 'ink', 'accent', 'dotted', 'teal', 'constructor']
    const loaded = load({ annotations: colors.map((color, i) => ({ ...annotation, id: `n${i}`, color })) })
    expect(loaded.annotations.map((a) => a.color)).toEqual(['ink', 'gold', 'dotted', 'ink', 'dotted', 'dotted'])
    expect(loaded.unreadable).toMatchObject([{ id: 'n6', color: 'teal' }, { id: 'n7', color: 'constructor' }])
  })

  it('keeps a chosen theme, turns the earlier light and dark into Paper and Night, and follows the system otherwise', () => {
    const theme = (value: unknown) => load({ preferences: { ...initialState.preferences, theme: value } }).preferences.theme
    const presets = ['paper', 'warm', 'sepia', 'sage', 'mist', 'rose', 'night', 'dusk', 'slate', 'forest', 'plum', 'black', 'system']
    expect(presets.map(theme)).toEqual(presets)
    expect(theme('light')).toBe('paper')
    expect(theme('dark')).toBe('night')
    expect(theme('neon')).toBe('system')
    expect(theme(undefined)).toBe('system')
    expect(initialState.preferences.theme).toBe('system')
    // A Custom theme needs four colors a page can be read in. Without them it follows the system.
    const custom = { paper: '#102030', ink: '#f0f0f0', accent: '#ffcc00', mark: '#ffe066' }
    const themed = (patch: Record<string, unknown>) => { const { theme, customTheme } = load({ preferences: { ...initialState.preferences, ...patch } }).preferences; return { theme, customTheme } }
    expect(themed({ theme: 'custom', customTheme: custom })).toEqual({ theme: 'custom', customTheme: custom })
    expect(themed({ theme: 'warm', customTheme: custom })).toEqual({ theme: 'warm', customTheme: custom })
    expect(themed({ theme: 'custom' })).toEqual({ theme: 'system', customTheme: null })
    expect(themed({ theme: 'custom', customTheme: { ...custom, ink: '#203040' } })).toEqual({ theme: 'system', customTheme: null })
    expect(themed({ theme: 'custom', customTheme: { ...custom, paper: 'red' } })).toEqual({ theme: 'system', customTheme: null })
    const prefs = (patch: Record<string, unknown>) => load({ preferences: { ...initialState.preferences, ...patch } }).preferences
    expect(prefs({ font: 'literata', highlightStyle: 'dotted', contentsOpen: true })).toMatchObject({ font: 'literata', highlightStyle: 'dotted', contentsOpen: true })
    // Questions start open unless the reader turned on Collapse questions. The older checksOpen, closed by default, is dropped.
    expect(prefs({ collapseChecks: true }).collapseChecks).toBe(true)
    expect(prefs({ collapseChecks: 'yes' }).collapseChecks).toBe(false)
    expect(prefs({ checksOpen: false })).not.toHaveProperty('checksOpen')
    expect(prefs({ checksOpen: false }).collapseChecks).toBe(false)
    expect(initialState.preferences.collapseChecks).toBe(false)
    expect(prefs({ font: 'comic', highlightStyle: 'pink', contentsOpen: 'yes' })).toMatchObject({ font: 'source-serif', highlightStyle: 'gold', contentsOpen: false })
  })

  it('turns keyboard shortcuts on unless the reader turned them off', () => {
    const shortcuts = (value: unknown) => load({ preferences: { ...initialState.preferences, shortcuts: value } }).preferences.shortcuts
    expect(shortcuts(false)).toBe(false)
    expect(shortcuts(true)).toBe(true)
    expect(shortcuts(undefined)).toBe(true)
    expect(shortcuts('no')).toBe(true)
  })

  it('hides anchors whose text no longer matches the book, and writes them back unchanged', () => {
    expect(isAnchor({ ...anchor, quote: 'Different text' })).toBe(false)
    expect(isAnchor({ ...anchor, start: -1 })).toBe(false)
    expect(isAnchor({ ...anchor, end: block.text.length + 1 })).toBe(false)
    const other = { ...annotation, id: 'other-edition', editionId: 'another-edition' }
    const stale = { ...annotation, id: 'stale', note: 'A long personal note', anchors: [{ ...anchor, quote: 'stale' }] }
    const loaded = load({ annotations: [annotation, other, stale] })
    expect(loaded.annotations.map((a) => a.id)).toEqual(['note-1'])
    expect(loaded.unreadable).toEqual([other, stale])
    const written = JSON.parse(encodeState({ ...loaded, page: 61, blockId: '60.8', offset: 430 }))
    expect(written.annotations).toEqual([annotation, other, stale])
  })

  it('keeps highlights saved by the build that held one chapter, under the current edition id', () => {
    const loaded = load({ annotations: [{ ...annotation, editionId: EARLIER_EDITION_IDS[0] }] })
    expect(loaded.annotations).toEqual([annotation])
    expect(loaded.unreadable).toEqual([])
  })

  it('moves an anchor to its quote when the text around it shifted', () => {
    const quote = 'Rarely have we seen'
    const moved = { ...annotation, anchors: [{ blockId: block.id, start: 5, end: 5 + quote.length, quote }] }
    expect(load({ annotations: [moved] }).annotations[0].anchors[0]).toEqual({ blockId: block.id, start: 0, end: quote.length, quote })
    // A quote that appears more than once in the block cannot be placed with confidence.
    const twice = { ...annotation, anchors: [{ blockId: block.id, start: 1, end: 3, quote: 'th' }] }
    expect(load({ annotations: [twice] }).unreadable).toHaveLength(1)
  })

  it('carries fields saved by other builds through every write', () => {
    const loaded = load({ futureField: { kept: true } })
    expect(loaded.extra).toEqual({ futureField: { kept: true } })
    expect(JSON.parse(encodeState({ ...loaded, page: 59 }))).toMatchObject({ futureField: { kept: true }, page: 59, version: 1 })
  })

  it('keeps any reading speed from half to double, on a step of 0.05', () => {
    const rate = (saved: unknown) => load({ preferences: { rate: saved } }).preferences.rate
    expect([0.5, 0.85, 1.15, 2].map(rate)).toEqual([0.5, 0.85, 1.15, 2])
    expect([0.1, 99, 1.234, 1.26].map(rate)).toEqual([0.5, 2, 1.25, 1.25])
    expect([undefined, '1.5', NaN, null].map(rate)).toEqual([1, 1, 1, 1])
  })

  it('sanitizes invalid preferences, positions, and answers without discarding valid notes', () => {
    const loaded = load({ page: -9, blockId: 'missing', offset: Infinity, preferences: { rate: 'fast', fontSize: -10, mode: 'invalid' }, answers: { a: 'kept', b: 3, c: null }, annotations: [annotation] })
    expect(loaded.page).toBe(initialState.page)
    expect(loaded.blockId).toBe(initialState.blockId)
    expect(loaded.preferences).toEqual(initialState.preferences)
    expect(loaded.answers).toEqual({ a: 'kept' })
    expect(loaded.annotations[0].note).toBe('My own thought')
  })

  it('moves a position that is not printed on the saved page to the start of that page', () => {
    // 58.4 continues onto page 59 at offset 54, so offset 10 is on page 58.
    expect(load({ page: 59, blockId: '58.4', offset: 60 })).toMatchObject({ page: 59, blockId: '58.4', offset: 60 })
    expect(load({ page: 59, blockId: '58.4', offset: 10 })).toMatchObject({ page: 59, blockId: '58.4', offset: 54 })
    expect(load({ page: 61, blockId: '58.1', offset: 0 })).toMatchObject({ page: 61, blockId: '60.8', offset: 430 })
  })

  it('reopens checks marked by builds that did not record answers, since those checks were rewritten', () => {
    const legacy = saved({ completed: ['paragraph:58.1', 'paragraph:58.2', 'page:58'] })
    delete legacy.answers
    const loaded = decodeState(JSON.stringify(legacy))
    expect(loaded.answers).toEqual({})
    expect(loaded.completed).toEqual([])
    // A skip saved by this build has no answer and stays done.
    expect(load({ completed: ['paragraph:58.1'], answers: {} }).completed).toEqual(['paragraph:58.1'])
  })

  it('throws on corrupt or unknown data so callers can leave it untouched', () => {
    expect(() => decodeState('{bad json')).toThrow()
    expect(() => decodeState('{"version":2}')).toThrow()
    expect(decodeState(null)).toEqual(initialState)
  })
})
