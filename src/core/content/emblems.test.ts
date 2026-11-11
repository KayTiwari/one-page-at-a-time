import { describe, expect, it } from 'vitest'
import { EMBLEMS } from './emblems'
import { book, slicesOf } from './pages'

describe('chapter pictures', () => {
  it('give every section of the book a picture', () => {
    expect(book.filter((section) => !EMBLEMS[section.id]).map((section) => section.id)).toEqual([])
  })

  it('quote their line exactly, from text printed on the page they name', () => {
    for (const [id, emblem] of Object.entries(EMBLEMS)) {
      const section = book.find((s) => s.id === id)
      expect(section, `${id} is a section of the book`).toBeDefined()
      const printed = slicesOf(section!, emblem.page).map((slice) => slice.block.text.slice(slice.start, slice.end))
      expect(printed.some((text) => text.includes(emblem.quote)), `${id}: "${emblem.quote}" on page ${emblem.page}`).toBe(true)
    }
  })

  it('keep each line short enough to sit under a title', () => {
    for (const [id, emblem] of Object.entries(EMBLEMS)) {
      expect(emblem.quote.split(/\s+/).length, id).toBeLessThanOrEqual(30)
    }
  })

  it('give each section a picture of its own', () => {
    const pictures = Object.values(EMBLEMS).map((emblem) => emblem.picture)
    expect(new Set(pictures).size).toBe(pictures.length)
  })
})
