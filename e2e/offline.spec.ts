import { expect, test } from '@playwright/test'

// Runs against the built app (`npm run test:e2e:offline`): a development build registers no service worker.

test('the book opens with no connection once it has been opened with one', async ({ page, context }) => {
  await page.goto('/?page=58')
  await expect(page.getByRole('article', { name: 'Page 58', exact: true })).toBeVisible()
  // The worker takes charge and keeps the files this page loaded. The Source panel says when that is done.
  await page.waitForFunction(() => navigator.serviceWorker.ready.then(() => !!navigator.serviceWorker.controller), null, { timeout: 20000 })
  await page.getByRole('button', { name: 'Contents', exact: true }).first().click()
  await page.getByRole('button', { name: 'Source and edition', exact: true }).last().click()
  const source = page.getByRole('dialog', { name: 'Source and edition' })
  await expect(source.getByRole('status')).toContainText('saved on this device', { timeout: 20000 })
  const kept = await page.evaluate(async () => (await (await caches.open('reader-v1')).keys()).map((request) => new URL(request.url).pathname))
  expect(kept).toContain('/')
  expect(kept.filter((path) => path.endsWith('.js')).length).toBeGreaterThan(2)
  expect(kept.some((path) => path.endsWith('.css'))).toBe(true)
  expect(kept.some((path) => path.endsWith('.woff2'))).toBe(true)
  // Recorded sound is fetched as it plays and is not kept.
  expect(kept.filter((path) => path.startsWith('/narration/'))).toEqual([])
  await source.getByRole('button', { name: 'Close', exact: true }).click()

  await context.setOffline(true)
  // The network is gone for the worker too: something it never kept cannot be had.
  expect(await page.evaluate(() => fetch(`/manifest.webmanifest?fresh=${Date.now()}`).then(() => 'answered', () => 'no answer'))).toBe('no answer')

  // A reload, and a link to another page, both open from the device, set in the book's own typeface.
  await page.reload()
  await expect(page.locator('article.page')).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-restoring')
  await page.goto('/?page=60')
  await expect(page.getByRole('article', { name: 'Page 60', exact: true })).toBeVisible()
  await expect(page.locator('.passage').first()).not.toBeEmpty()
  expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('20px "Source Serif 4 Variable"')))).toBe(true)
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.app-header')!).position)).toBe('sticky')

  // The reader still works: a page turn, and a question that folds and unfolds.
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Page 61', exact: true })).toBeVisible()
  const card = page.locator('[data-check]').first()
  await expect(card.locator('.option').first()).toBeVisible()
  await card.locator('.check-toggle').click()
  await expect(card.locator('.option').first()).toBeHidden()
  await card.locator('.check-toggle').click()
  await expect(card.locator('.option').first()).toBeVisible()

  // Back on the network, the page comes from the server again and the worker stays in charge.
  await context.setOffline(false)
  await page.reload()
  await expect(page.locator('article.page')).toBeVisible()
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
})
