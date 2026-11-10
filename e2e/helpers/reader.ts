import { expect, type Page } from '@playwright/test'
import type { Preferences, ReaderState } from '../../src/core/storage'
import { installVoiceHarness } from './voice'

export const KEY = 'one-page-at-a-time:v1'
export type Saved = Omit<ReaderState, 'unreadable' | 'extra'> & Record<string, unknown>

export const seedState = (patch: Record<string, unknown> = {}, preferences: Partial<Preferences> = {}): Saved => ({
  version: 1, page: 58, blockId: '58.1', offset: 0, annotations: [], completed: [], answers: {}, ...patch,
  preferences: { fontSize: 20, theme: 'system', rate: 1, mode: 'guided', voiceURI: '', shortcuts: true, footnotes: false, ...preferences },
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
export async function openReader(page: Page, options: { path?: string; seed?: unknown; speech?: boolean; autoStart?: boolean } = {}) {
  if (options.speech !== false) await installVoiceHarness(page, { autoStart: options.autoStart })
  else await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }))
  if (options.seed !== undefined) await page.addInitScript(({ key, value }) => {
    // Seed once per tab so reload tests exercise saved changes.
    if (sessionStorage.getItem('reader-test-seeded')) return
    localStorage.setItem(key, JSON.stringify(value))
    sessionStorage.setItem('reader-test-seeded', 'yes')
  }, { key: KEY, value: options.seed })
  await page.goto(options.path ?? (options.seed === undefined ? '/?page=58' : '/'))
  await ready(page)
}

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

/** Opens a chapter at its first page from Contents: the rail on desktop, the sheet elsewhere. */
export async function openChapter(page: Page, title: string) {
  const contents = page.getByRole('button', { name: 'Contents', exact: true })
  if (await contents.isVisible()) await contents.click()
  await page.getByRole('navigation', { name: 'Contents' }).last().locator('.toc-row', { hasText: title }).click()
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
