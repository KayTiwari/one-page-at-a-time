import { expect, type Locator, type Page } from '@playwright/test'
import type { Preferences, ReaderState } from '../../src/core/storage'
import { installVoiceHarness } from './voice'

export const KEY = 'one-page-at-a-time:v1'
export type Saved = Omit<ReaderState, 'unreadable' | 'extra'> & Record<string, unknown>

export const seedState = (patch: Record<string, unknown> = {}, preferences: Partial<Preferences> = {}): Saved => ({
  version: 1, page: 58, blockId: '58.1', offset: 0, annotations: [], completed: [], answers: {}, ...patch,
  preferences: {
    fontSize: 20, theme: 'system', rate: 1, mode: 'guided', voiceURI: '', shortcuts: true, footnotes: false,
    font: 'source-serif', highlightStyle: 'gold', contentsOpen: false, customTheme: null, collapseChecks: false, ...preferences,
  },
})

export const savedState = (page: Page): Promise<Saved> => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), KEY)

export async function ready(page: Page) {
  await expect(page.locator('article.page')).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-restoring')
}

/**
 * Opens the reader. With no path and no seed it opens How It Works through a page link, where most flows are
 * tested: a reader with nothing saved would otherwise start at page 1.
 */
export async function openReader(page: Page, options: { path?: string; seed?: unknown; speech?: boolean; autoStart?: boolean; lazyVoices?: boolean; recorded?: boolean } = {}) {
  if (options.speech !== false) await installVoiceHarness(page, { autoStart: options.autoStart, lazy: options.lazyVoices })
  else await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }))
  // Recorded voices play real sound files. Most flows are tested with the device voice harness, so the recordings
  // are switched off unless a test asks for them, and then they play at no volume.
  if (options.recorded) await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    const players: HTMLMediaElement[] = []
    Object.assign(window, { __players: players })
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      this.volume = 0
      if (!players.includes(this)) players.push(this)
      return play.call(this)
    }
  })
  else await page.addInitScript(() => Object.defineProperty(window, 'Audio', { configurable: true, value: undefined }))
  if (options.seed !== undefined) await page.addInitScript(({ key, value }) => {
    // Seed once per tab so reload tests exercise saved changes.
    if (sessionStorage.getItem('reader-test-seeded')) return
    localStorage.setItem(key, JSON.stringify(value))
    sessionStorage.setItem('reader-test-seeded', 'yes')
  }, { key: KEY, value: options.seed })
  await page.goto(options.path ?? (options.seed === undefined ? '/?page=58' : '/'))
  await ready(page)
}

/** The audio elements that have played in a page opened with `recorded`, oldest first. */
export const players = (page: Page) => page.evaluate(() => (window as unknown as { __players: HTMLMediaElement[] }).__players
  // `src` is what the page asked for. `currentSrc` trails it for a moment after a change.
  .map((player) => ({ src: player.src, rate: player.playbackRate, paused: player.paused, seconds: player.currentTime, volume: player.volume })))

export async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  return page.getByRole('dialog', { name: 'Settings', exact: true })
}

export async function setMode(page: Page, name: 'After each paragraph' | 'At the end of each page' | 'Off') {
  const settings = await openSettings(page)
  await settings.getByRole('radio', { name, exact: true }).check()
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
}

export async function navigatePage(page: Page, number: number) {
  const grid = page.getByRole('group', { name: 'Pages 58 to 71', exact: true })
  if (!await grid.isVisible()) await page.getByRole('button', { name: 'Contents', exact: true }).click()
  await page.getByRole('group', { name: 'Pages 58 to 71', exact: true }).getByRole('button', { name: `Page ${number}`, exact: true }).click()
  await expect(page.getByRole('article', { name: `Page ${number}`, exact: true })).toBeVisible()
}

/** Shows Contents unless it is already showing: the rail on wide screens, the sheet elsewhere. */
export async function showContents(page: Page) {
  const nav = page.getByRole('navigation', { name: 'Contents' }).last()
  if (!await nav.isVisible()) await page.getByRole('button', { name: 'Contents', exact: true }).click()
  await expect(nav).toBeVisible()
  return nav
}

/** Opens a chapter at its first page from Contents. */
export async function openChapter(page: Page, title: string) {
  await (await showContents(page)).locator('.toc-row', { hasText: title }).click()
  await ready(page)
}

/** Focus reveals paragraph tools for readers using a keyboard on touch devices. */
export async function paragraphAction(page: Page, name: string) {
  const button = page.getByRole('button', { name, exact: true })
  await button.focus()
  await button.click()
}

/** Set an exact DOM selection across rendered spans; physical long-press selection needs device QA. */
export async function selectText(page: Page, blockId: string, start: number, end: number, endBlockId = blockId) {
  await page.locator(`[data-passage="${blockId}"]`).scrollIntoViewIfNeeded()
  const quote = await page.evaluate(({ blockId, start, end, endBlockId }) => {
    const point = (id: string, at: number): [Node, number] => {
      const passage = document.querySelector<HTMLElement>(`[data-passage="${id}"]`)!
      let remaining = at - Number(passage.dataset.start)
      const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const length = node.textContent!.length
        if (remaining <= length) return [node, remaining]
        remaining -= length
      }
      throw new Error(`Selection offset ${at} is outside ${id}`)
    }
    const range = document.createRange()
    range.setStart(...point(blockId, start))
    range.setEnd(...point(endBlockId, end))
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    document.querySelector(`[data-passage="${endBlockId}"]`)!.dispatchEvent(new Event('pointerup', { bubbles: true }))
    return range.toString()
  }, { blockId, start, end, endBlockId })
  await expect(page.getByRole('toolbar', { name: 'Selected text', exact: true })).toBeVisible()
  return quote
}

/** Highlights text by selecting it and choosing Highlight. */
export async function highlightText(page: Page, blockId: string, start: number, end: number) {
  const quote = await selectText(page, blockId, start, end)
  await page.getByRole('toolbar', { name: 'Selected text' }).getByRole('button', { name: 'Highlight', exact: true }).click()
  return quote
}

/** The middle of the character at an offset of a block's text, on screen. */
export function textPoint(page: Page, blockId: string, offset: number) {
  return page.locator(`[data-passage="${blockId}"]`).evaluate((passage, at) => {
    const base = Number((passage as HTMLElement).dataset.start)
    const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT)
    let remaining = at - base
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const length = node.textContent!.length
      if (remaining < length) {
        const range = document.createRange()
        range.setStart(node, remaining)
        range.setEnd(node, remaining + 1)
        const rect = range.getBoundingClientRect()
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      }
      remaining -= length
    }
    throw new Error(`Offset ${at} is outside ${(passage as HTMLElement).dataset.passage}`)
  }, offset)
}

/** A click on the text at an offset, as a mouse makes it: on a highlight, or with the Highlighter or the eraser in hand. */
export async function clickText(page: Page, blockId: string, offset: number) {
  await page.locator(`[data-passage="${blockId}"]`).scrollIntoViewIfNeeded()
  const at = await textPoint(page, blockId, offset)
  await page.mouse.click(at.x, at.y)
}

/** Drags across the text with the Highlighter or the eraser, from the word at one offset to the word at another. */
export async function drawHighlight(page: Page, blockId: string, from: number, to: number) {
  await page.locator(`[data-passage="${blockId}"]`).scrollIntoViewIfNeeded()
  const start = await textPoint(page, blockId, from)
  const end = await textPoint(page, blockId, to)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move((start.x + end.x) / 2, (start.y + end.y) / 2, { steps: 4 })
  await page.mouse.move(end.x, end.y, { steps: 4 })
  await page.mouse.up()
}

/** Unfolds a question if it is closed, and waits for its answers. Questions start open unless Collapse questions is on. */
export async function openCheck(card: Locator) {
  const state = await card.getAttribute('data-state')
  if (state === 'folded' || state === 'collapsed') await card.locator('.check-toggle').click()
  await expect(card.locator('.options')).toBeVisible()
}
