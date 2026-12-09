import { readdirSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import section from '../src/core/content/generated/05-how-it-works.json' with { type: 'json' }
import checks from '../content/checks/how-it-works.json' with { type: 'json' }
import firstChapterChecks from '../content/checks/bills-story.json' with { type: 'json' }
import { pageLabel } from '../src/core/content/page-labels'
import { PRESETS, PRESET_THEMES } from '../src/core/theme'
import recordings from '../src/core/narration/recordings.json' with { type: 'json' }
import { clickText, drawHighlight, highlightText, KEY, navigatePage, openChapter, openCheck, openReader, openSettings, paragraphAction, players, ready, savedState, seedState, selectText, setMode, showContents } from './helpers/reader'
import { drainVoice, emitVoiceWord, endVoice, failVoice, finishVoice, rateIn, startVoice, voiceHistory, voicesListed } from './helpers/voice'

const block = (id: string) => section.blocks.find((b) => b.id === id)!
const recordedVoices = Object.entries(recordings.voices).map(([id, voice]) => ({ id, uri: `recorded:${id}`, name: voice.name }))
const checkSelector = (id: string) => `[data-check="${id}"]`
const EDITION_ID = 'basic-text-v1'
const paragraphQuestions = Object.fromEntries(checks.paragraphs.map((q) => [q.covers.at(-1)!, { ...q, id: `paragraph:${q.covers.at(-1)}` }]))
const pageQuestion = (number: number) => checks.pages.find((q) => q.page === number)!
const generated = new URL('../src/core/content/generated/', import.meta.url)
const chapters = readdirSync(generated).filter((name) => name.endsWith('.json')).sort()
  .map((name) => JSON.parse(readFileSync(new URL(name, generated), 'utf8')) as typeof section)

test('reader navigation fits desktop and phones and restores the chosen page', async ({ page }) => {
  await openReader(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await navigatePage(page, 63)
  expect(new URL(page.url()).searchParams.has('page')).toBe(false)
  await page.reload()
  await ready(page)
  await expect(page.getByRole('article', { name: 'Page 63', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Play narration', exact: true })).toBeEnabled()
  await showContents(page)
  await expect(page.getByRole('button', { name: 'Page 63', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Source and edition', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Source and edition', exact: true })).toContainText('pages 1 to 164')
})

test('page links apply once and offer the saved passage without overwriting it', async ({ page }) => {
  await openReader(page, { path: '/?page=58&from=shared', seed: seedState({ page: 66, blockId: '66.2', offset: 120 }) })
  await expect(page.getByRole('article', { name: 'Page 58', exact: true })).toBeVisible()
  await expect(page.locator('.return-notice')).toContainText('Your saved place is page 66.')
  expect(new URL(page.url()).searchParams.get('from')).toBe('shared')
  expect(new URL(page.url()).searchParams.has('page')).toBe(false)
  expect(await savedState(page)).toMatchObject({ page: 66, blockId: '66.2', offset: 120 })
  await page.getByRole('button', { name: 'Go to page 66', exact: true }).click()
  await expect(page.locator('[id="block-66.2"]')).toBeFocused()
  await navigatePage(page, 67)
  await page.reload()
  await ready(page)
  await expect(page.getByRole('article', { name: 'Page 67', exact: true })).toBeVisible()
  expect(new URL(page.url()).searchParams.has('page')).toBe(false)
})

test('a wrong answer names the page when the supporting line starts on an earlier one', async ({ page }) => {
  // The line for 69.4 begins at the foot of page 69 and ends on page 70, where the check is shown.
  await openReader(page, { path: '/?page=70' })
  const question = paragraphQuestions['69.4']
  const card = page.locator(checkSelector(question.id))
  await openCheck(card)
  await card.locator('.option').nth((question.answer + 1) % question.options.length).click()
  await expect(card.locator('.check-verdict')).toContainText('Look at the underlined line, which starts on page 69.')
  // "Counsel with" is on page 69, so the underline on this page begins at the next word.
  await expect(page.locator('.check-quote').first()).toHaveText('persons')
})

test('checks show evidence, retain the chosen answer, and persist page completion', async ({ page }) => {
  await openReader(page)
  const question = paragraphQuestions['58.1']
  const card = page.locator(checkSelector(question.id))
  const wrong = (question.answer + 1) % question.options.length
  await openCheck(card)
  await card.locator('.option').nth(wrong).click()
  await expect(card.locator('.check-verdict')).toContainText('Not quite.')
  await expect(card.locator('.check-verdict')).toContainText('It reads:')
  await expect(page.locator('.check-quote').first()).toBeVisible()
  await expect(card.locator('.option').nth(question.answer)).toBeDisabled()
  expect((await savedState(page)).answers[question.id]).toBe(question.options[wrong])
  await card.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(card).toHaveAttribute('data-state', 'collapsed')
  await expect(page.locator('[id="block-58.2"]')).toBeFocused()
  // Answered, it is one line again: the question, marked Answered. A tap on it shows the answers and the reader's own.
  await expect(card.locator('.check-toggle')).toHaveText(new RegExp(`^${question.prompt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*Answered$`))
  await card.locator('.check-toggle').click()
  await expect(card).toHaveAttribute('data-state', 'review')
  await card.getByRole('button', { name: 'Hide', exact: true }).click()
  const skipped = page.locator(checkSelector('paragraph:58.2'))
  await openCheck(skipped)
  await skipped.getByRole('button', { name: 'Skip', exact: true }).click()
  await expect(skipped).toContainText('Skipped')
  await skipped.locator('.check-toggle').click()
  await expect(skipped).toHaveAttribute('data-state', 'open')
  await skipped.getByRole('button', { name: 'Hide', exact: true }).click()
  const recap = page.locator(checkSelector('page:58'))
  await openCheck(recap)
  await recap.locator('.option').nth(pageQuestion(58).answer).click()
  await expect(recap.locator('.check-verdict')).toHaveText('Right.')
  await recap.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page 59', exact: true })).toBeVisible()
  await page.reload()
  await ready(page)
  const saved = await savedState(page)
  expect(saved.completed).toEqual(expect.arrayContaining([question.id, 'paragraph:58.2', 'page:58']))
  expect(saved.answers['paragraph:58.2']).toBeUndefined()
  await navigatePage(page, 58)
  await expect(page.locator(checkSelector(question.id))).toHaveAttribute('data-state', 'collapsed')
})

test('lists and the inventory table use grouped passage checks', async ({ page }) => {
  await openReader(page, { path: '/?page=59' })
  await expect(page.locator('[data-check^="paragraph:"]')).toHaveCount(3)
  await expect(page.locator(checkSelector('paragraph:59.13'))).toHaveCount(1)
  await expect(page.locator(checkSelector('paragraph:59.3'))).toHaveCount(0)
  await navigatePage(page, 60)
  await expect(page.locator(checkSelector('paragraph:60.6'))).toHaveCount(1)
  await expect(page.locator(checkSelector('paragraph:60.4'))).toHaveCount(0)
  await expect(page.locator(checkSelector('paragraph:60.8'))).toHaveCount(0)
  await navigatePage(page, 61)
  await expect(page.locator(checkSelector('paragraph:60.8'))).toHaveCount(1)
  await navigatePage(page, 65)
  await expect(page.getByRole('table', { name: 'Resentment inventory', exact: true })).toBeVisible()
  await expect(page.getByRole('columnheader')).toHaveCount(3)
  await expect(page.locator(checkSelector('paragraph:65.2'))).toHaveCount(0)
  await expect(page.locator(checkSelector('paragraph:65.3'))).toHaveCount(1)
})

test('selected text anchors, note edits, and styles survive text size changes and reload', async ({ page }) => {
  await openReader(page)
  const quote = await selectText(page, '58.1', 0, 24)
  await page.getByRole('toolbar', { name: 'Selected text' }).getByRole('button', { name: 'Highlight', exact: true }).click()
  await expect(page.locator('[data-passage="58.1"] .hl-gold').first()).toBeVisible()
  await selectText(page, '58.2', 0, 30)
  await page.getByRole('toolbar', { name: 'Selected text' }).getByRole('button', { name: 'Add note', exact: true }).click()
  await page.getByLabel('Note', { exact: true }).fill('What does willingness mean for me today?')
  await page.getByRole('radio', { name: 'Ink', exact: true }).check()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  const settings = await openSettings(page)
  await settings.getByRole('button', { name: 'Text size 26', exact: true }).click()
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  await page.reload()
  await ready(page)
  const restored = await savedState(page)
  expect(restored.annotations[0].anchors).toEqual([{ blockId: '58.1', start: 0, end: 24, quote }])
  expect(restored.preferences.fontSize).toBe(26)
  await page.getByRole('button', { name: 'Notes', exact: true }).click()
  const notes = page.getByRole('dialog', { name: 'Notes', exact: true })
  await expect(notes.locator('.note-item')).toHaveCount(2)
  await notes.getByRole('button', { name: 'Edit note', exact: true }).click()
  await page.getByLabel('Note', { exact: true }).fill('A revised thought for later.')
  await page.getByRole('radio', { name: 'Dotted', exact: true }).check()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(notes.getByText('A revised thought for later.', { exact: true })).toBeVisible()
  await notes.locator('.note-item').nth(1).getByRole('button', { name: 'Go to passage', exact: true }).click()
  await expect(notes).not.toBeVisible()
  await expect(page.locator('[data-passage="58.2"] .hl-dotted').first()).toBeVisible()
  await expect(page.locator('[id="block-58.2"]')).toBeFocused()
})

test('a selection across paragraphs stores separate exact anchors', async ({ page }) => {
  await openReader(page)
  const start = block('58.1').text.length - 15
  await selectText(page, '58.1', start, 18, '58.2')
  await page.getByRole('toolbar', { name: 'Selected text' }).getByRole('button', { name: 'Highlight', exact: true }).click()
  expect((await savedState(page)).annotations[0].anchors).toEqual([
    { blockId: '58.1', start, end: block('58.1').text.length, quote: block('58.1').text.slice(start) },
    { blockId: '58.2', start: 0, end: 18, quote: block('58.2').text.slice(0, 18) },
  ])
  await page.reload()
  await ready(page)
  await expect(page.locator('[data-passage="58.1"] .hl-gold').first()).toHaveCount(1)
  await expect(page.locator('[data-passage="58.2"] .hl-gold').first()).toHaveCount(1)
})

test('closing an unsaved note asks before discarding and allows editing to continue', async ({ page }) => {
  await openReader(page)
  await paragraphAction(page, 'Add a note to paragraph 1')
  const editor = page.getByRole('dialog', { name: 'Add a note', exact: true })
  await editor.getByLabel('Note', { exact: true }).fill('Keep this draft while I think.')
  await page.keyboard.press('Escape')
  await expect(editor.getByRole('group', { name: 'Discard this note?', exact: true })).toBeVisible()
  await editor.getByRole('button', { name: 'Keep editing', exact: true }).click()
  await expect(editor.getByLabel('Note', { exact: true })).toBeFocused()
  await expect(editor.getByLabel('Note', { exact: true })).toHaveValue('Keep this draft while I think.')
  await page.mouse.click(2, 2)
  await expect(editor).toBeVisible()
  await expect(editor.getByRole('button', { name: 'Save', exact: true })).toBeVisible()
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(editor.getByText('Discard this note?', { exact: true })).toBeVisible()
  await editor.getByRole('button', { name: 'Keep editing', exact: true }).click()
  await editor.getByRole('button', { name: 'Close', exact: true }).click()
  await editor.getByRole('button', { name: 'Discard', exact: true }).click()
  await expect(editor).not.toBeVisible()
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull()
  await page.getByRole('button', { name: 'Notes', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Notes', exact: true }).locator('.note-item')).toHaveCount(0)
})

test('notes can be deleted, undone, and permanently removed after reload', async ({ page }) => {
  await openReader(page)
  await highlightText(page, '58.1', 0, 20)
  await page.getByRole('button', { name: 'Notes', exact: true }).click()
  const notes = page.getByRole('dialog', { name: 'Notes', exact: true })
  await notes.getByRole('button', { name: 'Delete', exact: true }).click()
  expect((await savedState(page)).annotations).toHaveLength(0)
  await notes.getByRole('button', { name: 'Undo', exact: true }).click()
  expect((await savedState(page)).annotations).toHaveLength(1)
  await notes.getByRole('button', { name: 'Delete', exact: true }).click()
  await notes.getByRole('button', { name: 'Close', exact: true }).click()
  await page.reload()
  await ready(page)
  await expect(page.locator('.hl-gold')).toHaveCount(0)
  expect((await savedState(page)).annotations).toEqual([])
})

test('settings work by keyboard, restore focus, and persist theme and reading mode', async ({ page }) => {
  await openReader(page)
  const opener = page.getByRole('button', { name: 'Settings', exact: true })
  await opener.focus()
  await page.keyboard.press('Enter')
  const settings = page.getByRole('dialog', { name: 'Settings', exact: true })
  await settings.getByRole('button', { name: 'Night', exact: true }).focus()
  await page.keyboard.press('Enter')
  await settings.getByRole('radio', { name: 'Off', exact: true }).check()
  await settings.getByRole('radio', { name: 'Test UK Local', exact: true }).check()
  // Settings closes before the slider has rested, and the speed still counts.
  await settings.getByLabel('Speed', { exact: true }).fill('1.25')
  await page.keyboard.press('Escape')
  await expect(settings).not.toBeVisible()
  await expect(opener).toBeFocused()
  await page.reload()
  await ready(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await expect(page.locator('[data-check]')).toHaveCount(0)
  expect((await savedState(page)).preferences).toMatchObject({ theme: 'night', mode: 'quiet', voiceURI: 'test-local-en-gb', rate: 1.25 })
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-local-en-gb', rate: await rateIn(page, 1.25) })
})

test('single-key shortcuts can be disabled and stay inactive inside forms and dialogs', async ({ page }) => {
  await openReader(page)
  const settings = await openSettings(page)
  const shortcuts = settings.getByRole('group', { name: 'Keyboard shortcuts', exact: true })
  await shortcuts.getByRole('button', { name: 'Off', exact: true }).click()
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  await page.locator('#reader').focus()
  await page.keyboard.press(']')
  await page.keyboard.press('n')
  await page.keyboard.press('k')
  await expect(page.getByRole('article', { name: 'Page 58', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await voiceHistory(page)).toHaveLength(0)
  await openSettings(page)
  await shortcuts.getByRole('button', { name: 'On', exact: true }).click()
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  await page.locator('#reader').focus()
  await page.keyboard.press(']')
  await expect(page.getByRole('article', { name: 'Page 59', exact: true })).toBeVisible()
  await paragraphAction(page, 'Add a note to paragraph 1')
  await page.getByLabel('Note', { exact: true }).fill('n [ ] k 1 2 3')
  await page.keyboard.press(']')
  await expect(page.getByRole('article', { name: 'Page 59', exact: true })).toBeAttached()
  await expect(page.getByLabel('Note', { exact: true })).toHaveValue('n [ ] k 1 2 3]')
  expect(await voiceHistory(page)).toHaveLength(0)
})

test('sentence and word tracking follow voice events and ignore late events after pause', async ({ page }) => {
  await openReader(page, { autoStart: false })
  await highlightText(page, '58.1', 0, 20)
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  await expect(page.locator('.spoken-sentence')).toHaveCount(0)
  await startVoice(page)
  await expect(page.locator('.spoken-sentence').first()).toBeVisible()
  await expect(page.locator('.dock-status')).toHaveText('Sentence by sentence')
  await expect(page.locator('.spoken-word')).toHaveCount(0)
  await emitVoiceWord(page, 0, 6)
  await expect(page.locator('.spoken-word.hl-gold')).toHaveText('Rarely')
  await expect(page.locator('.dock-status')).toHaveText('Word by word')
  const history = await voiceHistory(page)
  await page.getByRole('button', { name: 'Pause narration', exact: true }).click()
  await emitVoiceWord(page, 7, 4, history.length - 1)
  await finishVoice(page, history.length - 1)
  await expect(page.locator('.spoken-word')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Play narration', exact: true })).toBeVisible()
  expect(await voiceHistory(page)).toHaveLength(history.length)
  await expect(page.locator('.spoken-sentence.hl-gold').first()).toBeVisible()
})

test('a question starts open, and Collapse questions folds every one to its question', async ({ page }) => {
  await openReader(page)
  const question = paragraphQuestions['58.1']
  const card = page.locator(checkSelector(question.id))
  const line = card.getByRole('button', { name: question.prompt, exact: true })
  const second = page.locator(checkSelector('paragraph:58.2'))
  const recap = page.locator(checkSelector('page:58'))
  // Open: the answers show under the question, in reach of the keyboard.
  await expect(card).toHaveAttribute('data-state', 'open')
  await expect(line).toHaveAttribute('aria-expanded', 'true')
  await expect(card.locator('.option').first()).toBeVisible()
  expect(await card.locator('.check-body').evaluate((el) => (el as HTMLElement).inert)).toBe(false)
  await expect(recap).toHaveAttribute('data-state', 'open')

  // The question line folds it away and unfolds it, and so does Hide.
  await line.click()
  await expect(card).toHaveAttribute('data-state', 'folded')
  await expect(line).toBeFocused()
  await line.click()
  await expect(card).toHaveAttribute('data-state', 'open')
  await card.getByRole('button', { name: 'Hide', exact: true }).click()
  await expect(card).toHaveAttribute('data-state', 'folded')

  // Collapse questions folds every question on the page.
  const toggle = async (to: 'On' | 'Off') => {
    const settings = await openSettings(page)
    const group = settings.getByRole('group', { name: 'Collapse questions', exact: true })
    await expect(group.getByRole('button', { name: to === 'On' ? 'Off' : 'On', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await group.getByRole('button', { name: to, exact: true }).click()
    await expect(group.getByRole('button', { name: to, exact: true })).toHaveAttribute('aria-pressed', 'true')
    await settings.getByRole('button', { name: 'Close', exact: true }).click()
  }
  await toggle('On')
  for (const each of [card, second, recap]) await expect(each).toHaveAttribute('data-state', 'folded')
  expect((await savedState(page)).preferences.collapseChecks).toBe(true)
  // Turned off, it opens them all again, the one the reader closed included. Turned on, it folds the one they opened.
  await second.locator('.check-toggle').click()
  await expect(second).toHaveAttribute('data-state', 'open')
  await toggle('Off')
  for (const each of [card, second, recap]) await expect(each).toHaveAttribute('data-state', 'open')
  await toggle('On')
  for (const each of [card, second, recap]) await expect(each).toHaveAttribute('data-state', 'folded')

  // The choice is kept. Closed, a question is one line, out of reach of the keyboard and of screen readers.
  await page.reload()
  await ready(page)
  await expect(page.locator('[data-check]').first()).toHaveAttribute('data-state', 'folded')
  await expect(page.locator('[data-check][data-state="open"]')).toHaveCount(0)
  await expect(recap.getByRole('button', { name: pageQuestion(58).prompt, exact: true })).toBeVisible()
  await expect(line).toHaveAttribute('aria-expanded', 'false')
  await expect(card.locator('.option').first()).toBeHidden()
  expect(await card.locator('.check-body').evaluate((el) => (el as HTMLElement).inert)).toBe(true)
  const closed = (await card.boundingBox())!.height
  // The whole line is the control, wide and tall enough for a finger.
  const box = (await line.boundingBox())!
  expect(box.height).toBeGreaterThanOrEqual(44)
  expect(box.width).toBeGreaterThan(200)

  // It unfolds over about half a second and does not jump open.
  await line.click()
  await expect(card).toHaveAttribute('data-state', 'open')
  await expect(line).toHaveAttribute('aria-expanded', 'true')
  const early = (await card.boundingBox())!.height
  await expect(card.locator('.option').first()).toBeVisible()
  await expect.poll(async () => (await card.boundingBox())!.height, { timeout: 3000 }).toBeGreaterThan(closed + 120)
  const full = (await card.boundingBox())!.height
  expect(early).toBeLessThan(full)
  expect(await card.locator('.check-body').evaluate((el) => getComputedStyle(el).transitionDuration)).toContain('0.56s')
  await expect(card).toBeFocused()

  // Opened, a question is answered as before, and then shows as answered.
  await card.locator('.option').nth(question.answer).click()
  await card.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(card).toHaveAttribute('data-state', 'collapsed')
  await expect(card).toContainText('Answered')
  await expect(card.locator('.option').first()).toBeHidden()

  // The voice reads the next paragraph, stops at its question, and that question opens for an answer.
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  await drainVoice(page)
  await expect(second).toHaveAttribute('data-state', 'open')
  await expect(second).toBeFocused()
  await expect(page.locator(checkSelector('paragraph:58.3'))).toHaveAttribute('data-state', 'folded')
})

test('with reduced motion a question opens at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openReader(page, { seed: seedState({}, { collapseChecks: true }) })
  const card = page.locator(checkSelector('paragraph:58.1'))
  await expect(card).toHaveAttribute('data-state', 'folded')
  await card.locator('.check-toggle').click()
  await expect(card.locator('.option').first()).toBeVisible()
  expect(await card.locator('.check-body').evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s')
  expect(await card.locator('.option').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
})

test('the lock screen names the chapter and page, and its buttons play, pause, and step', async ({ page }) => {
  // The buttons belong to the device. The test keeps what the reader hands the browser for them, and presses those.
  await page.addInitScript(() => {
    const held: Record<string, (() => void) | null> = {}
    Object.assign(window, { __lockScreen: held })
    // Patched on the prototype: Safari's engine drops a method set on the object itself.
    const set = MediaSession.prototype.setActionHandler
    MediaSession.prototype.setActionHandler = function (action, handler) { held[action] = handler as (() => void) | null; set.call(this, action, handler) }
  })
  const press = (action: string) => page.evaluate((name) => (window as unknown as { __lockScreen: Record<string, () => void> }).__lockScreen[name](), action)
  const shown = () => page.evaluate(() => {
    const { metadata, playbackState } = navigator.mediaSession
    return { title: metadata?.title, artist: metadata?.artist, album: metadata?.album, art: metadata?.artwork.map((image) => image.src.replace(location.origin, '')), state: playbackState }
  })
  await openReader(page, { seed: seedState({}, { mode: 'quiet' }) })
  await expect.poll(shown).toEqual({ title: 'How It Works', artist: 'Page 58', album: 'One Page at a Time', art: ['/icons/icon-192.png', '/icons/icon-512.png'], state: 'paused' })
  expect(await page.evaluate(() => Object.keys((window as unknown as { __lockScreen: object }).__lockScreen).sort())).toEqual(['nexttrack', 'pause', 'play', 'previoustrack', 'stop'])

  await press('play')
  await expect(page.getByRole('button', { name: 'Pause narration', exact: true })).toBeVisible()
  expect((await voiceHistory(page)).at(-1)!.text).toBe('Rarely have we seen a person fail who has thoroughly followed our path.')
  await expect.poll(async () => (await shown()).state).toBe('playing')
  // Play while it is playing changes nothing.
  const before = (await voiceHistory(page)).length
  await press('play')
  expect((await voiceHistory(page)).length).toBe(before)

  await press('nexttrack')
  await expect.poll(async () => (await savedState(page)).blockId).toBe('58.2')
  await expect(page.getByRole('button', { name: 'Pause narration', exact: true })).toBeVisible()
  await press('previoustrack')
  await expect.poll(async () => (await savedState(page)).blockId).toBe('58.1')

  await press('pause')
  await expect(page.getByRole('button', { name: 'Play narration', exact: true })).toBeVisible()
  await expect.poll(async () => (await shown()).state).toBe('paused')

  // Another page is named as soon as it shows.
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect.poll(async () => (await shown()).artist).toBe('Page 59')
})

test('guided narration pauses for a passage question and Continue resumes at the next paragraph', async ({ page }) => {
  await openReader(page)
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page))[0].text).toBe('Rarely have we seen a person fail who has thoroughly followed our path.')
  await drainVoice(page)
  const card = page.locator(checkSelector('paragraph:58.1'))
  await expect(card).toBeFocused()
  await expect(page.locator('.dock-status')).toHaveText('Stopped for a question')
  await card.locator('.option').nth(paragraphQuestions['58.1'].answer).click()
  await card.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Pause narration', exact: true })).toBeVisible()
  expect((await voiceHistory(page)).at(-1)?.text).toMatch(/^Our stories/)
})

test('page narration finishes a sentence across the folio before the question and resumes after it', async ({ page }) => {
  await openReader(page)
  await setMode(page, 'At the end of each page')
  await expect(page.locator('[data-check]')).toHaveCount(1)
  await paragraphAction(page, 'Read aloud from paragraph 4')
  const wholeSentence = block('58.4').text.slice(0, block('58.4').text.indexOf('!') + 1)
  expect((await voiceHistory(page)).at(-1)?.text).toBe(wholeSentence)
  await drainVoice(page)
  const recap = page.locator(checkSelector('page:58'))
  await expect(recap).toBeFocused()
  await expect(page.getByRole('article', { name: 'Page 58', exact: true })).toBeVisible()
  await recap.locator('.option').nth(pageQuestion(58).answer).click()
  await recap.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page 59', exact: true })).toBeVisible()
  expect((await voiceHistory(page)).at(-1)?.text).toBe('Without help it is too much for us.')
  await expect(page.getByRole('button', { name: 'Pause narration', exact: true })).toBeVisible()
})

test('questions off reads on into the next chapter without stopping, and can be turned back on', async ({ page }) => {
  await openReader(page, { seed: seedState({ page: 71, blockId: '70.4', offset: 53 }, { mode: 'quiet' }) })
  await expect(page.locator('[data-check]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect(await drainVoice(page, 12)).toBe(12)
  await expect(page.getByRole('heading', { name: 'Into Action', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause narration', exact: true })).toBeVisible()
  expect((await voiceHistory(page)).some((voice) => voice.text.startsWith('Having made our personal inventory'))).toBe(true)
  await page.getByRole('button', { name: 'Pause narration', exact: true }).click()
  await page.getByRole('button', { name: 'Previous page', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page 71', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Turn questions on', exact: true }).click()
  await expect(page.locator(checkSelector('page:71'))).toBeVisible()
})

test('narration stops at the end of the book', async ({ page }) => {
  await openReader(page, { seed: seedState({ page: 164, blockId: '164.1', offset: 0 }, { mode: 'quiet' }) })
  await expect(page.getByRole('button', { name: 'Next page', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect(await drainVoice(page, 200)).toBeLessThan(200)
  await expect(page.locator('.toast')).toHaveText('End of the book.')
  await expect(page.getByRole('button', { name: 'Play narration', exact: true })).toBeVisible()
  await expect(page.getByRole('article', { name: 'Page 164', exact: true })).toBeVisible()
})

test('selection offers narration from its sentence using pointer and touch controls', async ({ page, isMobile }) => {
  await openReader(page)
  const text = block('58.1').text
  const start = text.indexOf('Those who') + 6
  await selectText(page, '58.1', start, start + 12)
  const action = page.getByRole('toolbar', { name: 'Selected text' }).getByRole('button', { name: 'Read aloud from here', exact: true })
  if (isMobile) await action.tap()
  else await action.click()
  expect((await voiceHistory(page)).at(-1)?.text).toMatch(/^Those who/)
  await expect(page.getByRole('toolbar', { name: 'Selected text' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Pause narration', exact: true })).toBeVisible()
})

test('external voice interruption stops playback and late events cannot continue it', async ({ page }) => {
  await openReader(page)
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  await emitVoiceWord(page, 7, 4)
  const before = (await savedState(page)).offset
  await failVoice(page, 'interrupted')
  await expect(page.getByRole('button', { name: 'Play narration', exact: true })).toBeVisible()
  await expect(page.locator('.toast')).toHaveText('Read-aloud stopped.')
  await finishVoice(page, 0)
  expect(await voiceHistory(page)).toHaveLength(1)
  expect((await savedState(page)).offset).toBe(before)
})

test('two tabs share notes, answers, settings, and deletions while keeping their own page', async ({ page, context }) => {
  await openReader(page)
  const other = await context.newPage()
  await openReader(other, { path: '/?page=60' })
  await page.bringToFront()
  await paragraphAction(page, 'Add a note to paragraph 1')
  await page.getByLabel('Note', { exact: true }).fill('Written in the first tab.')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await other.bringToFront()
  await other.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect.poll(async () => (await savedState(other)).annotations.map((a) => a.note)).toEqual(['Written in the first tab.'])
  await expect(other.getByRole('article', { name: 'Page 61', exact: true })).toBeVisible()
  await expect(page.getByRole('article', { name: 'Page 58', exact: true })).toBeVisible()
  const question = paragraphQuestions['58.1']
  await page.bringToFront()
  await openCheck(page.locator(checkSelector(question.id)))
  await page.locator(checkSelector(question.id)).locator('.option').nth(question.answer).click()
  await other.bringToFront()
  const settings = await openSettings(other)
  await settings.getByRole('button', { name: 'Night', exact: true }).click()
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  await expect.poll(async () => (await savedState(other)).answers[question.id]).toBe(question.options[question.answer])
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await other.getByRole('button', { name: 'Notes', exact: true }).click()
  const notes = other.getByRole('dialog', { name: 'Notes', exact: true })
  await notes.getByRole('button', { name: 'Delete', exact: true }).click()
  await notes.getByRole('button', { name: 'Close', exact: true }).click()
  await page.bringToFront()
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  expect((await savedState(page)).annotations).toEqual([])
  expect((await savedState(page)).answers[question.id]).toBe(question.options[question.answer])
  await expect(other.getByRole('article', { name: 'Page 61', exact: true })).toBeVisible()
  await other.close()
})

test('legacy styles migrate and unreadable notes and unknown saved fields survive writes', async ({ page }) => {
  const annotation = (id: string, color: string, blockId: string, quote: string) => ({
    id, color, editionId: EDITION_ID, anchors: [{ blockId, start: 0, end: quote.length, quote }], quote, note: id, createdAt: '2026-11-01',
  })
  const stale = annotation('old note', 'gold', '58.1', 'A quote absent from this transcription')
  const seed = seedState({ annotations: [
    annotation('one', 'sage', '58.1', block('58.1').text.slice(0, 18)),
    annotation('two', 'rose', '58.2', block('58.2').text.slice(0, 18)), stale,
  ], completed: ['paragraph:58.1', 'page:58'], futureField: { retained: true } })
  delete (seed as Partial<typeof seed>).answers
  await openReader(page, { seed })
  await expect(page.locator('[data-passage="58.1"] .hl-ink').first()).toHaveCount(1)
  await expect(page.locator('[data-passage="58.2"] .hl-dotted').first()).toHaveCount(1)
  // A check marked done by a build that saved no answers shows again, open like any other not yet answered.
  await expect(page.locator(checkSelector('paragraph:58.1'))).toHaveAttribute('data-state', 'open')
  await highlightText(page, '58.3', 0, 12)
  const saved = await savedState(page)
  expect(saved.annotations).toContainEqual(stale)
  expect(saved.futureField).toEqual({ retained: true })
  expect(saved.annotations.slice(0, 2).map((a) => a.color)).toEqual(['ink', 'dotted'])
  await page.getByRole('button', { name: 'Notes', exact: true }).click()
  const notes = page.getByRole('dialog', { name: 'Notes', exact: true })
  await expect(notes.getByRole('heading', { name: 'Passage changed', exact: true })).toBeVisible()
  await expect(notes.getByText('old note', { exact: true })).toBeVisible()
})

test('reading and notes work without the voice API', async ({ page }) => {
  await openReader(page, { speech: false })
  await expect(page.getByRole('button', { name: 'Play narration', exact: true })).toBeDisabled()
  await expect(page.locator('.voice-notice')).toHaveText('Read-aloud is not available in this browser.')
  await highlightText(page, '58.1', 0, 20)
  await expect(page.locator('[data-passage="58.1"] .hl-gold').first()).toBeVisible()
  await selectText(page, '58.2', 0, 12)
  await expect(page.getByRole('toolbar', { name: 'Selected text' }).getByRole('button', { name: 'Read aloud from here' })).toBeDisabled()
})

test('corrupt saved data stays intact and edits remain in the current session', async ({ page }) => {
  await openReader(page)
  await page.evaluate((key) => localStorage.setItem(key, '{corrupt'), KEY)
  await page.goto('/?page=58')
  await ready(page)
  await expect(page.getByText('This browser is not saving.', { exact: false })).toBeVisible()
  await highlightText(page, '58.1', 0, 20)
  await expect(page.locator('[data-passage="58.1"] .hl-gold').first()).toBeVisible()
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('{corrupt')
})

test('the inventory remains usable on a narrow viewport with the largest text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await openReader(page, { path: '/?page=65', seed: seedState({}, { fontSize: 26 }) })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const table = page.getByRole('table', { name: 'Resentment inventory', exact: true })
  await expect(table.getByRole('columnheader')).toHaveCount(3)
  await expect(table.getByRole('cell').first()).toBeVisible()
  await highlightText(page, '65.3', 0, 12)
  await expect(table.locator('.hl-gold').first()).toHaveCount(1)
})

test('a new reader starts at page 1 and moves between chapters from Contents', async ({ page }) => {
  await openReader(page, { path: '/' })
  await expect(page.getByRole('article', { name: 'Page 1', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Bill’s Story', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await openChapter(page, 'How It Works')
  await expect(page.getByRole('article', { name: 'Page 58', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'How It Works', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await openChapter(page, 'A Vision for You')
  await expect(page.getByRole('article', { name: 'Page 151', exact: true })).toBeVisible()
  await expect((await showContents(page)).locator('.toc-row')).toHaveCount(15)
  await expect(page.getByRole('group', { name: 'Pages 151 to 164', exact: true }).last()).toBeVisible()
  await expect(page.getByText('Page 151 of 164', { exact: true }).last()).toBeVisible()
  expect((await savedState(page)).page).toBe(151)
})

test('the front matter comes before page 1, in Contents, by turning back, and by a page link', async ({ page }) => {
  await openReader(page, { path: '/' })
  await page.getByRole('button', { name: 'Previous page', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page xxx', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The Doctor’s Opinion', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page 1', exact: true })).toBeVisible()
  await openChapter(page, 'Preface')
  await expect(page.getByRole('article', { name: 'Page xi', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Previous page', exact: true })).toBeDisabled()
  await expect(page.getByRole('figure')).toContainText('every alcoholic reader may find a reflection of him or herself in it.')
  const contents = await showContents(page)
  await expect(contents.getByText('Front matter', { exact: true })).toBeVisible()
  await expect(contents.getByText('Page xi, before page 1', { exact: true })).toBeVisible()
  expect((await savedState(page)).page).toBe(-989)
  // The blank page xxii is skipped, and a link can name a page in roman numerals.
  await page.goto('/?page=xxi')
  await ready(page)
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page xxiii', exact: true })).toBeVisible()
  await expect(page.getByRole('figure')).toContainText('I earnestly advise every alcoholic to read this book through')
  await expect(page.locator(checkSelector('page:xxiii'))).toBeVisible()
})

test('page keys and buttons cross from one chapter into the next', async ({ page }) => {
  await openReader(page, { path: '/?page=71' })
  await page.locator('#reader').focus()
  await page.keyboard.press(']')
  await expect(page.getByRole('article', { name: 'Page 72', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Into Action', exact: true })).toBeVisible()
  await expect(page.locator('.passage-block').first().locator('.continuation')).toHaveCount(0)
  await page.getByRole('button', { name: 'Previous page', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page 71', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'How It Works', exact: true })).toBeVisible()
})

test('verse keeps its printed lines and is read one line at a time', async ({ page }) => {
  await openReader(page, { path: '/' })
  const verse = page.locator('[data-passage="1.3"]')
  await expect(verse).toHaveClass(/kind-verse/)
  const lines = await verse.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size
  })
  expect(lines).toBe(6)
  await paragraphAction(page, 'Read aloud from paragraph 3')
  expect(await drainVoice(page, 6)).toBe(6)
  const spoken = (await voiceHistory(page)).map((voice) => voice.text)
  expect(spoken[0]).toBe('“Here lies a Hampshire Grenadier')
  expect(spoken[5]).toBe('Or by pot.”')
  expect(spoken.every((text) => !/[\n|_]/.test(text))).toBe(true)
  await page.goto('/?page=135')
  await ready(page)
  await expect(page.locator('[data-passage="135.5"] .em').first()).toBeVisible()
  await expect(page.locator('[data-passage="135.5"]')).toContainText('Easy Does It')
})

test('a highlight saved by the one-chapter build still shows', async ({ page }) => {
  const quote = block('58.1').text.slice(0, 33)
  const old = { id: 'old-1', editionId: 'how-it-works-transcription-v1', anchors: [{ blockId: '58.1', start: 0, end: 33, quote }], quote, note: 'kept', color: 'gold', createdAt: '2026-11-08T10:00:00Z' }
  await openReader(page, { seed: seedState({ page: 58, blockId: '58.1', annotations: [old] }) })
  await expect(page.locator('[data-passage="58.1"] .hl-gold').first()).toBeVisible()
  await page.getByRole('button', { name: 'Notes', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Notes', exact: true })).toContainText('kept')
  await page.getByRole('dialog', { name: 'Notes', exact: true }).getByRole('button', { name: 'Close', exact: true }).click()
  await highlightText(page, '58.2', 0, 18)
  expect((await savedState(page)).annotations.map((annotation) => annotation.editionId)).toEqual([EDITION_ID, EDITION_ID])
})

test('every chapter asks its questions on its first and last page', async ({ page }) => {
  await openReader(page, { path: '/' })
  for (const chapter of chapters) {
    // Front matter pages are numbered in roman numerals, in links, labels, and check ids alike.
    for (const number of [chapter.firstPage, chapter.lastPage].map(pageLabel)) {
      await page.goto(`/?page=${number}`)
      await ready(page)
      await expect(page.getByRole('article', { name: `Page ${number}`, exact: true })).toBeVisible()
      await expect(page.locator(checkSelector(`page:${number}`))).toBeVisible()
      await expect(page.locator('.checks-off')).toHaveCount(0)
    }
    // A chapter's last passage ends on its last page, so its check is there too.
    await expect(page.locator(checkSelector(`paragraph:${chapter.blocks.at(-1)!.id}`))).toBeVisible()
  }
})

test('a new reader is read page 1 and stopped at each of its questions', async ({ page }) => {
  await openReader(page, { path: '/' })
  const first = firstChapterChecks.paragraphs[0]
  const second = firstChapterChecks.paragraphs[1]
  expect(first.covers).toEqual(['1.1'])
  expect(second.covers).toEqual(['1.2', '1.3'])
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page))[0].text).toMatch(/^War fever ran high/)
  await emitVoiceWord(page, 4, 5)
  await expect(page.locator('.spoken-word')).toHaveText('fever')
  await drainVoice(page)
  const card = page.locator(checkSelector('paragraph:1.1'))
  await expect(card).toBeFocused()
  await expect(page.locator('.dock-status')).toHaveText('Stopped for a question')
  await card.locator('.option').nth(first.answer).click()
  await expect(card.locator('.check-verdict')).toHaveText('Right.')
  await card.getByRole('button', { name: 'Continue', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)?.text).toBe('We landed in England.')
  // The tombstone verse shares a question with the sentence that introduces it.
  await drainVoice(page)
  await expect(page.locator(checkSelector('paragraph:1.2'))).toHaveCount(0)
  await expect(page.locator(checkSelector('paragraph:1.3'))).toBeFocused()
  expect((await voiceHistory(page)).at(-1)?.text).toBe('Or by pot.”')
  // A wrong answer underlines the two lines of the verse that settle the question.
  await page.locator(checkSelector('paragraph:1.3')).locator('.option').nth((second.answer + 1) % 3).click()
  const underlined = page.locator('[data-passage="1.3"] .check-quote')
  await expect(underlined.first()).toHaveText('Who')
  await expect(underlined.last()).toHaveText('beer.')
})

test('footnotes stay hidden until Settings turns them on, and the voice never reads them', async ({ page }) => {
  await openReader(page, { path: '/?page=25' })
  await expect(page.locator('.footnotes, .note-mark')).toHaveCount(0)
  const settings = await openSettings(page)
  await settings.getByRole('group', { name: 'Footnotes', exact: true }).getByRole('button', { name: 'On', exact: true }).click()
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  expect((await savedState(page)).preferences.footnotes).toBe(true)
  await expect(page.getByRole('complementary', { name: 'Footnotes', exact: true })).toHaveText('* Fully explained—Appendix II.')
  const passage = page.locator('[data-passage="25.2"]')
  await expect(passage.locator('.note-mark')).toHaveCount(1)
  expect(await passage.locator('.note-mark').evaluate((mark) => getComputedStyle(mark, '::after').content)).toBe('"*"')
  // The asterisk sits after "experiences" and is no part of the text: the voice reads the sentence without it.
  await paragraphAction(page, 'Read aloud from paragraph 3')
  expect((await voiceHistory(page)).at(-1)?.text).toContain('deep and effective spiritual experiences which have revolutionized')
  await page.getByRole('button', { name: 'Pause narration', exact: true }).click()
  // A highlight drawn across the asterisk keeps the text's own offsets.
  const quote = await selectText(page, '25.2', 90, 120)
  await page.getByRole('toolbar', { name: 'Selected text' }).getByRole('button', { name: 'Highlight', exact: true }).click()
  expect(quote).not.toContain('*')
  expect((await savedState(page)).annotations[0].anchors).toEqual([{ blockId: '25.2', start: 90, end: 120, quote }])
  // A page whose note belongs to a paragraph that began on the page before.
  await page.goto('/?page=34')
  await ready(page)
  await expect(page.getByRole('complementary', { name: 'Footnotes', exact: true })).toContainText('True when this book was first published.')
  await page.goto('/?page=33')
  await ready(page)
  await expect(page.locator('.footnotes')).toHaveCount(0)
})

test('the Highlighter draws whole words, and a tap on a highlight changes or removes it', async ({ page }) => {
  await openReader(page)
  const text = block('58.1').text
  await page.getByRole('button', { name: 'Highlighter', exact: true }).click()
  const pen = page.getByRole('toolbar', { name: 'Highlighter', exact: true })
  await expect(pen).toBeVisible()
  // From inside the first word to inside "seen": the highlight snaps out to whole words.
  await drawHighlight(page, '58.1', 2, text.indexOf('seen') + 2)
  const end = text.indexOf('seen') + 'seen'.length
  expect((await savedState(page)).annotations.map((a) => a.anchors)).toEqual([[{ blockId: '58.1', start: 0, end, quote: text.slice(0, end) }]])
  await pen.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(pen).toHaveCount(0)

  await page.locator('[data-passage="58.1"] [data-annotation]').first().click()
  const bar = page.getByRole('toolbar', { name: 'Highlight', exact: true })
  await bar.getByRole('button', { name: 'Dotted', exact: true }).click()
  await expect(page.locator('[data-passage="58.1"] .hl-dotted').first()).toBeVisible()
  expect((await savedState(page)).preferences.highlightStyle).toBe('dotted')
  await bar.getByRole('button', { name: 'Remove highlight', exact: true }).click()
  expect((await savedState(page)).annotations).toEqual([])
  await page.locator('.toast').getByRole('button', { name: 'Undo', exact: true }).click()
  expect((await savedState(page)).annotations.map((a) => a.color)).toEqual(['dotted'])
})

const wholeParagraph = (id: string, color: string, blockId = '58.1') => ({
  id, color, editionId: EDITION_ID, anchors: [{ blockId, start: 0, end: block(blockId).text.length, quote: block(blockId).text }],
  quote: block(blockId).text, note: '', createdAt: '2026-11-09T12:00:00.000Z',
})

test('a note on a paragraph an earlier build highlighted opens that highlight with its own style', async ({ page }) => {
  await openReader(page, { seed: seedState({ annotations: [wholeParagraph('old', 'ink')] }) })
  await paragraphAction(page, 'Add a note to paragraph 1')
  const editor = page.getByRole('dialog', { name: 'Add a note', exact: true })
  await expect(editor.getByRole('radio', { name: 'Ink', exact: true })).toBeChecked()
  await editor.getByLabel('Note', { exact: true }).fill('Kept with its style.')
  await editor.getByRole('button', { name: 'Save', exact: true }).click()
  expect((await savedState(page)).annotations.map((a) => [a.color, a.note])).toEqual([['ink', 'Kept with its style.']])
})

test('a note on a paragraph highlights nothing, and shows as a mark that opens it', async ({ page }) => {
  await openReader(page)
  // Save with nothing written saves nothing.
  await paragraphAction(page, 'Add a note to paragraph 1')
  const editor = page.getByRole('dialog', { name: 'Add a note', exact: true })
  await expect(editor.getByRole('radio')).toHaveCount(0)
  await editor.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(editor).toHaveCount(0)
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull()
  await paragraphAction(page, 'Add a note to paragraph 1')
  await editor.getByLabel('Note', { exact: true }).fill('Honesty is the whole of it.')
  await editor.getByRole('button', { name: 'Save', exact: true }).click()
  expect((await savedState(page)).annotations.map((a) => [a.color, a.note])).toEqual([['none', 'Honesty is the whole of it.']])
  await expect(page.locator('[data-passage="58.1"] .hl')).toHaveCount(0)
  // The paragraph's note button opens the same note again.
  await paragraphAction(page, 'Add a note to paragraph 1')
  await expect(page.getByRole('dialog', { name: 'Edit note', exact: true }).getByLabel('Note', { exact: true })).toHaveValue('Honesty is the whole of it.')
  await page.getByRole('dialog', { name: 'Edit note', exact: true }).getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.locator('[data-passage="58.1"]').getByRole('button', { name: 'Your note', exact: true }).click()
  const bar = page.getByRole('toolbar', { name: 'Note', exact: true })
  await expect(bar.getByRole('button', { name: 'Gold', exact: true })).toHaveCount(0)
  await bar.getByRole('button', { name: 'Remove note', exact: true }).click()
  expect((await savedState(page)).annotations).toEqual([])
  await page.locator('.toast').getByRole('button', { name: 'Undo', exact: true }).click()
  expect((await savedState(page)).annotations.map((a) => a.note)).toEqual(['Honesty is the whole of it.'])
})

test('highlights piled on one paragraph are one highlight, and one removal clears the paragraph', async ({ page }) => {
  await openReader(page, { seed: seedState({ annotations: [wholeParagraph('a', 'gold'), wholeParagraph('b', 'gold'), wholeParagraph('c', 'gold')] }) })
  await clickText(page, '58.1', 40)
  await page.getByRole('toolbar', { name: 'Highlight', exact: true }).getByRole('button', { name: 'Remove highlight', exact: true }).click()
  await expect(page.locator('[data-passage="58.1"] .hl')).toHaveCount(0)
  expect((await savedState(page)).annotations).toEqual([])
  // A highlight drawn over another joins it.
  await highlightText(page, '58.2', 0, 20)
  await highlightText(page, '58.2', 10, 40)
  expect((await savedState(page)).annotations.map((a) => a.anchors.map((x) => [x.start, x.end]))).toEqual([[[0, 40]]])
})

test('the eraser removes a highlight with a click, and clears only the words it is dragged across', async ({ page }) => {
  await openReader(page)
  const words = [...block('58.1').text.matchAll(/\S+/g)].map((word) => ({ start: word.index, end: word.index + word[0].length }))
  const spans = async () => (await savedState(page)).annotations.map((a) => a.anchors.map((x) => [x.start, x.end]))
  await page.getByRole('button', { name: 'Highlighter', exact: true }).click()
  const pen = page.getByRole('toolbar', { name: 'Highlighter', exact: true })
  await drawHighlight(page, '58.1', words[0].start + 1, words[9].end - 2)
  expect(await spans()).toEqual([[[0, words[9].end]]])
  await pen.getByRole('button', { name: 'Eraser', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-pen', 'erase')
  // A drag across two words in the middle leaves a highlight on either side.
  await drawHighlight(page, '58.1', words[4].start, words[5].end - 1)
  expect(await spans()).toEqual([[[0, words[3].end]], [[words[6].start, words[9].end]]])
  // A click removes the highlight under it, whole. A click on plain text does nothing.
  await clickText(page, '58.1', words[1].start + 1)
  expect(await spans()).toEqual([[[words[6].start, words[9].end]]])
  await clickText(page, '58.1', words[14].start + 1)
  expect(await spans()).toEqual([[[words[6].start, words[9].end]]])
  await clickText(page, '58.1', words[7].start + 1)
  expect(await spans()).toEqual([])
  await page.locator('.toast').getByRole('button', { name: 'Undo', exact: true }).click()
  expect(await spans()).toEqual([[[words[6].start, words[9].end]]])
  // A marker style puts the eraser down.
  await pen.getByRole('button', { name: 'New highlights in Gold', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-pen', 'draw')
  await pen.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-pen')
})

test('with a highlight open, a tap elsewhere only closes it, and selected text takes over its bar', async ({ page }) => {
  await openReader(page, { seed: seedState({ annotations: [{ ...wholeParagraph('a', 'gold'), anchors: [{ blockId: '58.1', start: 0, end: 20, quote: block('58.1').text.slice(0, 20) }], quote: block('58.1').text.slice(0, 20) }] }) })
  const bar = page.getByRole('toolbar', { name: 'Highlight', exact: true })
  await page.getByRole('button', { name: 'Highlighter', exact: true }).click()
  await clickText(page, '58.1', 5)
  await expect(bar).toBeVisible()
  await clickText(page, '58.1', 200)
  await expect(bar).toHaveCount(0)
  expect((await savedState(page)).annotations).toHaveLength(1)
  // A short stroke that stays inside a highlight opens it, as a tap does.
  await drawHighlight(page, '58.1', 2, 12)
  await expect(bar).toBeVisible()
  expect((await savedState(page)).annotations).toHaveLength(1)
  await page.getByRole('toolbar', { name: 'Highlighter', exact: true }).getByRole('button', { name: 'Done', exact: true }).click()
  // Without the Highlighter: a tap opens the bar, and selecting text swaps it for the selection's toolbar.
  await clickText(page, '58.1', 5)
  await expect(bar).toBeVisible()
  await selectText(page, '58.1', 30, 60)
  await expect(bar).toHaveCount(0)
})

test('on wide screens Contents opens beside the page, retracts, and stays as the reader left it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones show Contents in a sheet')
  await openReader(page)
  const rail = page.getByRole('navigation', { name: 'Contents' })
  await expect(rail).toHaveCount(0)
  await page.getByRole('button', { name: 'Contents', exact: true }).click()
  await expect(rail).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect((await savedState(page)).preferences.contentsOpen).toBe(true)
  await page.reload()
  await ready(page)
  await expect(rail).toBeVisible()
  await page.getByRole('button', { name: 'Hide contents', exact: true }).click()
  await expect(rail).toHaveCount(0)
  expect((await savedState(page)).preferences.contentsOpen).toBe(false)
})

test('a theme and a typeface apply at once and survive a reload', async ({ page }) => {
  await openReader(page)
  const settings = await openSettings(page)
  await settings.getByRole('button', { name: 'Warm', exact: true }).click()
  await settings.getByRole('button', { name: 'Literata', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'warm')
  await expect(page.locator('html')).toHaveAttribute('data-font', 'literata')
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  await page.reload()
  await ready(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'warm')
  await expect(page.locator('html')).toHaveAttribute('data-font', 'literata')
  expect(await page.locator('.passage').first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Literata')
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(247, 240, 225)')
})

test('a phone can put the reader on its home screen: a manifest, its icons, and an icon for iPhones', async ({ page, request }) => {
  await openReader(page)
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
  const reply = await request.get(href!)
  expect(reply.ok()).toBe(true)
  const manifest = await reply.json()
  expect(manifest).toMatchObject({ name: 'One Page at a Time', short_name: 'One Page', start_url: '/', display: 'standalone' })
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3)
  for (const icon of manifest.icons) {
    const image = await request.get(icon.src)
    expect([icon.src, image.status(), image.headers()['content-type']]).toEqual([icon.src, 200, 'image/png'])
  }
  // Browsers that do not draw an SVG tab icon, Safari among them, ask for this one.
  expect((await request.get('/favicon.ico')).headers()['content-type']).toBe('image/x-icon')
  expect(await page.locator('link[rel="icon"][href^="/favicon.ico"]').count()).toBe(1)
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')
  expect((await request.get(apple!)).headers()['content-type']).toBe('image/png')
  expect(await page.locator('meta[name="mobile-web-app-capable"], meta[name="apple-mobile-web-app-capable"]').first().getAttribute('content')).toBe('yes')
})

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`
/** What a theme puts on the page: its name, the page color, and the color the browser's own bar is asked to take. */
const themeShown = (page: Page) => page.evaluate(() => ({
  theme: document.documentElement.dataset.theme, scheme: document.documentElement.dataset.scheme,
  paper: getComputedStyle(document.body).backgroundColor, ink: getComputedStyle(document.body).color,
  bar: [...new Set([...document.querySelectorAll('meta[name="theme-color"]')].map((meta) => meta.getAttribute('content')))],
}))

test('every theme has its own page color, on its tile, on the page, and on the browser bar', async ({ page }) => {
  await openReader(page)
  const settings = await openSettings(page)
  const tiles = new Set<string>()
  for (const theme of PRESET_THEMES) {
    const { name, colors, dark } = PRESETS[theme]
    const tile = settings.getByRole('button', { name, exact: true })
    // The tile is drawn in the theme's colors before it is chosen.
    const drawn = await tile.evaluate((el) => `${getComputedStyle(el).backgroundColor} ${getComputedStyle(el).color}`)
    expect(drawn).toBe(`${rgb(colors.paper)} ${rgb(colors.ink)}`)
    tiles.add(drawn)
    await tile.click()
    await expect(tile).toHaveAttribute('aria-pressed', 'true')
    expect(await themeShown(page)).toEqual({ theme, scheme: dark ? 'dark' : 'light', paper: rgb(colors.paper), ink: rgb(colors.ink), bar: [colors.paper] })
  }
  expect(tiles.size).toBe(PRESET_THEMES.length)
  expect((await savedState(page)).preferences.theme).toBe(PRESET_THEMES.at(-1))
})

test('a Custom theme starts from the theme on screen, takes the reader\'s colors, and is there after a reload', async ({ page }) => {
  await openReader(page, { seed: seedState({}, { theme: 'forest' }) })
  const settings = await openSettings(page)
  await settings.getByRole('button', { name: 'Custom', exact: true }).click()
  const editor = settings.getByRole('group', { name: 'Custom theme colors' })
  await expect(editor).toBeVisible()
  // Nothing on the page changes at first: the colors are Forest's.
  expect(await themeShown(page)).toMatchObject({ theme: 'custom', scheme: 'dark', paper: rgb(PRESETS.forest.colors.paper) })
  expect((await savedState(page)).preferences).toMatchObject({ theme: 'custom', customTheme: PRESETS.forest.colors })

  // A light page under light text cannot be read, so the page keeps Forest's colors and says why.
  await editor.getByLabel('Page', { exact: true }).fill('#f3efe6')
  await expect(editor.getByRole('status')).toContainText('The text is too close to the page color to read.')
  expect(await themeShown(page)).toMatchObject({ paper: rgb(PRESETS.forest.colors.paper) })
  expect((await savedState(page)).preferences.customTheme).toEqual(PRESETS.forest.colors)
  await editor.getByLabel('Text', { exact: true }).fill('#2a2622')
  await expect(editor.getByRole('status')).toContainText('The accent is too close to the page color to see.')
  await editor.getByLabel('Accent', { exact: true }).fill('#7a1f3d')
  await expect(editor.getByRole('status')).toHaveCount(0)
  await editor.getByLabel('Highlight', { exact: true }).fill('#3355aa')
  const mine = { paper: '#f3efe6', ink: '#2a2622', accent: '#7a1f3d', mark: '#3355aa' }
  expect(await themeShown(page)).toEqual({ theme: 'custom', scheme: 'light', paper: rgb(mine.paper), ink: rgb(mine.ink), bar: [mine.paper] })
  expect((await savedState(page)).preferences.customTheme).toEqual(mine)

  // The spoken word takes the highlight, with white on it because the highlight is dark.
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  await page.reload()
  await ready(page)
  expect(await themeShown(page)).toEqual({ theme: 'custom', scheme: 'light', paper: rgb(mine.paper), ink: rgb(mine.ink), bar: [mine.paper] })
  await page.getByRole('button', { name: 'Play narration', exact: true }).first().click()
  await startVoice(page)
  await emitVoiceWord(page, 0, 6)
  const word = page.locator('.spoken-word').first()
  await expect(word).toBeVisible()
  expect(await word.evaluate((el) => `${getComputedStyle(el).backgroundColor} ${getComputedStyle(el).color}`)).toBe(`${rgb(mine.mark)} rgb(255, 255, 255)`)

  // Copying a theme replaces all four colors, and another theme keeps the custom colors for later.
  const again = await openSettings(page)
  await again.getByLabel('Start from', { exact: true }).selectOption('rose')
  expect(await themeShown(page)).toMatchObject({ theme: 'custom', paper: rgb(PRESETS.rose.colors.paper) })
  await again.getByRole('button', { name: 'Night', exact: true }).click()
  await expect(again.getByRole('group', { name: 'Custom theme colors' })).toHaveCount(0)
  expect(await themeShown(page)).toMatchObject({ theme: 'night', bar: ['#141414'] })
  expect(await page.locator('html').getAttribute('style') ?? '').not.toContain('--custom')
  expect((await savedState(page)).preferences).toMatchObject({ theme: 'night', customTheme: PRESETS.rose.colors })
})

test('Settings fits the screen, and every control in it is big enough for a finger', async ({ page }) => {
  await openReader(page, { seed: seedState({}, { theme: 'custom', customTheme: PRESETS.sage.colors }) })
  const settings = await openSettings(page)
  const found = await settings.evaluate((dialog) => {
    const phone = window.innerWidth < 768
    const small = [...dialog.querySelectorAll<HTMLElement>('button, select, input, textarea')].filter((el) => el.checkVisibility()).flatMap((el) => {
      const { width, height } = (el.closest('label') ?? el).getBoundingClientRect()
      const least = phone ? 44 : 36
      return width < least - 0.5 || height < least - 0.5 ? [`${el.getAttribute('aria-label') ?? el.textContent} ${Math.round(width)}x${Math.round(height)}`] : []
    })
    const tiles = [...dialog.querySelectorAll('.theme-option')].map((tile) => tile.getBoundingClientRect())
    const cut = [...dialog.querySelectorAll<HTMLElement>('.theme-name, .custom-color-name, .voice-name')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent)
    return { sideways: dialog.scrollWidth - dialog.clientWidth, page: document.documentElement.scrollWidth - window.innerWidth, small, cut, perRow: tiles.filter((tile) => tile.top === tiles[0].top).length, phone }
  })
  expect(found).toMatchObject({ sideways: 0, page: 0, small: [], cut: [] })
  // On a phone the fourteen themes take five rows of three.
  if (found.phone) expect(found.perRow).toBe(3)
})

test('a chapter opens with its picture and the line it is drawn from, and Contents shows every picture', async ({ page }) => {
  await openReader(page, { path: '/' })
  const opening = page.getByRole('figure')
  await expect(opening).toContainText('I felt lifted up, as though the great clean wind of a mountain top blew through and through.')
  await expect(opening).toContainText('Page 14')
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page 2', exact: true })).toBeVisible()
  await expect(page.getByRole('figure')).toHaveCount(0)
  await openChapter(page, 'There Is a Solution')
  await expect(page.getByRole('figure')).toContainText('We are like the passengers of a great liner')
  await expect((await showContents(page)).locator('.toc-art svg')).toHaveCount(15)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('a chapter picture draws itself in, and is whole at once under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openReader(page)
  const line = page.locator('.emblem-art path').first()
  expect(await line.evaluate((el) => getComputedStyle(el).strokeDasharray)).toBe('none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  expect(await line.evaluate((el) => getComputedStyle(el).strokeDasharray)).not.toBe('none')
})

test('Settings lists the voices on the device, plays a sample of each, and saves the one chosen', async ({ page }) => {
  await openReader(page)
  const settings = await openSettings(page)
  const voices = settings.getByRole('radiogroup', { name: 'Voice', exact: true })
  // Automatic, the recorded voices, and the three device voices of the test harness.
  await expect(voices.getByRole('radio')).toHaveCount(4 + recordedVoices.length)
  await expect(voices.getByRole('radio', { name: 'Automatic', exact: true })).toBeChecked()
  await expect(voices).toContainText('The best voice found on this device: Test US Local')
  await expect(voices).toContainText('United Kingdom')
  await voices.getByRole('button', { name: 'Hear Test UK Local', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-local-en-gb', text: 'Rarely have we seen a person fail who has thoroughly followed our path.' })
  await expect(voices.getByRole('button', { name: 'Stop Test UK Local', exact: true })).toBeVisible()
  await voices.getByRole('radio', { name: 'Test US Network Needs a connection', exact: true }).check()
  expect((await savedState(page)).preferences.voiceURI).toBe('test-network-en-us')
})

test('a chapter with a recording is read by its recorded voice at the chosen speed, and the words follow the sound', async ({ page }) => {
  await openReader(page, { seed: seedState({ page: 1, blockId: '1.1' }, { rate: 2, mode: 'quiet' }), recorded: true })
  test.skip(!await page.evaluate(() => new Audio().canPlayType('audio/mp4; codecs="mp4a.40.2"')), 'This browser build cannot play the recordings')
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  await expect(page.locator('.spoken-word').first()).toBeVisible()
  await expect(page.locator('.dock-status')).toHaveText('Word by word')
  // The recording plays at the slider's speed as it is, with no device voice speaking.
  expect((await players(page))[0]).toMatchObject({ rate: 2, paused: false, volume: 0 })
  expect((await players(page))[0].src).toMatch(/\/narration\/heart\/1\.1\.m4a$/)
  expect(await voiceHistory(page)).toHaveLength(0)
  const spokenAt = async () => Number(await page.locator('.spoken-word').first().getAttribute('data-offset'))
  await expect.poll(spokenAt).toBeGreaterThan(60)
  // Pause stops the sound, and Listen picks up at that word of the same recording.
  await page.getByRole('button', { name: 'Pause narration', exact: true }).click()
  expect((await players(page))[0].paused).toBe(true)
  const paused = (await savedState(page)).offset
  expect(paused).toBeGreaterThan(60)
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await players(page))[0].src).toMatch(/\/narration\/heart\/1\.1\.m4a#t=\d/)
  await expect.poll(spokenAt).toBeGreaterThan(paused)
  // A device voice the reader chooses reads the same chapter in place of the recording.
  const settings = await openSettings(page)
  await settings.getByRole('radio', { name: 'Test US Local', exact: true }).check()
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  const pause = page.getByRole('button', { name: 'Pause narration', exact: true })
  if (await pause.isVisible()) await pause.click()
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  await expect.poll(async () => (await voiceHistory(page)).length).toBeGreaterThan(0)
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-local-en-us', rate: await rateIn(page, 2) })
  expect((await players(page))[0].paused).toBe(true)
})

test('a recorded voice chosen for a chapter it has not recorded hands over to a device voice, and says so', async ({ page }) => {
  await openReader(page, { seed: seedState({}, { voiceURI: 'recorded:heart', mode: 'quiet' }), recorded: true })
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  await expect(page.locator('.toast')).toHaveText('There is no Heart recording of How It Works yet, so a voice from this device is reading.')
  await expect.poll(async () => (await voiceHistory(page)).length).toBeGreaterThan(0)
  expect(await players(page)).toHaveLength(0)
})

test('Settings lists the recorded voices with the chapters they read, and plays a sample of each', async ({ page }) => {
  await openReader(page, { recorded: true })
  const settings = await openSettings(page)
  const voices = settings.getByRole('radiogroup', { name: 'Voice', exact: true })
  await expect(voices).toContainText('A recorded voice where a chapter has one')
  for (const voice of recordedVoices) {
    await expect(voices.getByRole('radio', { name: new RegExp(`^${voice.name} `) })).toBeVisible()
    await voices.getByRole('button', { name: `Hear ${voice.name}`, exact: true }).click()
    expect((await players(page)).at(-1)!.src).toContain(`/narration/${voice.id}/sample.m4a`)
    await expect(voices.getByRole('button', { name: `Stop ${voice.name}`, exact: true })).toBeVisible()
    await voices.getByRole('button', { name: `Stop ${voice.name}`, exact: true }).click()
    await expect(voices.getByRole('button', { name: `Hear ${voice.name}`, exact: true })).toBeVisible()
  }
  await voices.getByRole('radio', { name: new RegExp(`^${recordedVoices[0].name} `) }).check()
  expect((await savedState(page)).preferences.voiceURI).toBe(recordedVoices[0].uri)
  // A chapter with no recording is still read by a device voice.
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-local-en-us' })
})

test('the chosen voice reads from the first Listen, in a browser that lists its voices only when asked', async ({ page }) => {
  await openReader(page, { seed: seedState({}, { voiceURI: 'test-local-en-gb' }), lazyVoices: true })
  // The reader asks as it opens. Otherwise the first to ask would be Listen, and the default voice would read the passage.
  await expect.poll(() => voicesListed(page)).toBe(true)
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-local-en-gb' })
})

test('narration leaves a pause after a sentence and a longer one after a passage, each shorter at speed', async ({ page }) => {
  // A voice makes these pauses itself when it reads sentences together. The reader speaks one sentence at a time, so
  // the pauses are the reader's to leave: 250 ms and 500 ms at 1×, divided by the square root of the speed.
  await openReader(page, { seed: seedState({}, { mode: 'quiet', rate: 2 }) })
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect(await endVoice(page)).toEqual([177])
  await expect.poll(async () => (await voiceHistory(page)).length).toBe(2)
  const passage = block('58.1').text.trimEnd()
  while (!passage.endsWith((await voiceHistory(page)).at(-1)!.text)) await finishVoice(page)
  expect(await endVoice(page)).toEqual([354])
  await expect.poll(async () => (await voiceHistory(page)).at(-1)!.text).toMatch(/^Our stories/)
  // Pausing the reading during a pause ends it there, and Listen then starts at the next sentence.
  expect(await endVoice(page)).toEqual([177])
  await page.getByRole('button', { name: 'Pause narration', exact: true }).click()
  const spoken = (await voiceHistory(page)).length
  await page.waitForTimeout(300)
  expect(await voiceHistory(page)).toHaveLength(spoken)
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)!.text).toMatch(/^If you have decided/)
})

test('reading speed is a slider from half speed to double, and its number sets it back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones set the speed in Settings')
  await openReader(page)
  const slider = page.getByRole('slider', { name: 'Reading speed', exact: true })
  await expect(slider).toHaveAttribute('min', '0.5')
  await expect(slider).toHaveAttribute('max', '2')
  // Nothing is saved until the first change, so this reads the speed without assuming there is saved data.
  const rate = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').preferences?.rate, KEY)
  await slider.fill('1.65')
  await expect(page.getByRole('button', { name: 'Speed 1.65×. Reset to 1×', exact: true })).toBeVisible()
  await expect.poll(rate).toBe(1.65)
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ rate: await rateIn(page, 1.65) })
  await page.getByRole('button', { name: 'Speed 1.65×. Reset to 1×', exact: true }).click()
  await expect.poll(rate).toBe(1)
  await expect(slider).toHaveValue('1')
})

test('the voice is given the rate that plays at the speed shown, which depends on the browser', async ({ page }, testInfo) => {
  // Chrome on Windows, which the desktop project says it is, passes a rate on as it is. Safari's engine plays a rate of 2
  // at four times normal speed and 0.5 at three quarters, and every iPhone browser runs on it, so the other projects
  // are given a converted rate.
  const [double, slow] = testInfo.project.name === 'desktop' ? [2, 0.75] : [1.333, 0.5]
  await openReader(page, { seed: seedState({}, { rate: 2 }) })
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-local-en-us', rate: double })
  expect(await rateIn(page, 2)).toBe(double)
  // A sample plays at the reading speed, converted the same way.
  const settings = await openSettings(page)
  await settings.getByLabel('Speed', { exact: true }).fill('0.75')
  await expect.poll(async () => (await savedState(page)).preferences.rate).toBe(0.75)
  await settings.getByRole('button', { name: 'Hear Test UK Local', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-local-en-gb', rate: slow })
  await settings.getByRole('button', { name: 'Hear Test US Network', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-network-en-us', rate: slow })
  await settings.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: 'Play narration', exact: true }).click()
  expect((await voiceHistory(page)).at(-1)).toMatchObject({ voiceURI: 'test-local-en-us', rate: slow })
})
