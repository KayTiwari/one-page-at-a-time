import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseSource } from './parse'
import { blocks, book, firstPage, lastPage, pageAt, pages, readableQuote, sectionOf, slicesForPage, slicesOf } from './pages'
import { pageQuestion, paragraphQuestions, sectionsWithChecks } from './questions'

const sourceDir = new URL('../../../content/source/', import.meta.url)

describe('book content and original page references', () => {
  it('keeps the generated content in agreement with the canonical transcription', () => {
    const files = readdirSync(sourceDir).filter((name) => name.endsWith('.txt')).sort()
    expect(files.map((name) => parseSource(readFileSync(new URL(name, sourceDir), 'utf8')))).toEqual(book)
  })

  it('runs the chapters end to end with no page missing or shared', () => {
    expect(pages).toEqual(Array.from({ length: lastPage - firstPage + 1 }, (_, i) => firstPage + i))
    expect(new Set(blocks.map((block) => block.id)).size).toBe(blocks.length)
    book.forEach((section, i) => {
      expect(section.blocks[0].page).toBe(section.firstPage)
      if (i) expect(section.firstPage).toBe(book[i - 1].lastPage + 1)
      // A chapter opens at the top of a page and closes its last paragraph on its last page.
      expect(slicesOf(section, section.firstPage)[0].continued).toBe(false)
      expect(slicesOf(section, section.lastPage).at(-1)!.endsParagraph).toBe(true)
    })
    for (const page of pages) expect(slicesForPage(page).length).toBeGreaterThan(0)
    expect(slicesForPage(lastPage + 1)).toEqual([])
    expect(sectionOf(58)!.id).toBe('how-it-works')
  })

  it('reassembles every paragraph exactly across printed page boundaries', () => {
    const all = pages.flatMap((page) => slicesForPage(page))
    for (const block of blocks) {
      const slices = all.filter((slice) => slice.block.id === block.id)
      expect(slices.map((slice) => block.text.slice(slice.start, slice.end)).join('')).toBe(block.text)
      expect(slices.filter((slice) => slice.endsParagraph)).toHaveLength(1)
      for (const slice of slices) expect(pageAt(block.id, slice.start)).toBe(slice.page)
      for (const range of block.emphasis) {
        expect(range.start).toBeGreaterThanOrEqual(0)
        expect(range.end).toBeLessThanOrEqual(block.text.length)
        expect(range.end).toBeGreaterThan(range.start)
      }
    }
  })

  it('keeps the transcription free of typewriter punctuation and import leftovers', () => {
    for (const block of blocks) {
      expect(block.text, block.id).not.toMatch(/["'`]|--| {2}|\s[.,;:!?]|^\s|\s$|[_*\u00ad]/)
      expect(block.text.trim().length, block.id).toBeGreaterThan(0)
    }
  })

  it('has an answerable check after every passage and on every page of a chapter whose checks are written', () => {
    // Lists and the inventory table share one check with their lead-in, so passages < blocks.
    expect(Object.keys(paragraphQuestions).length).toBeGreaterThan(0)
    expect(Object.keys(paragraphQuestions).every((id) => blocks.some((block) => block.id === id))).toBe(true)
    for (const page of pages) {
      const question = pageQuestion(page)
      expect(!!question, `page ${page}`).toBe(sectionsWithChecks.has(sectionOf(page)!.id))
    }
    for (const question of [...Object.values(paragraphQuestions), ...pages.flatMap((page) => pageQuestion(page) ?? [])]) {
      expect(question.options[question.answer]).toBeTruthy()
      expect(new Set(question.options).size).toBe(question.options.length)
      expect(question.explanation.length).toBeGreaterThan(20)
    }
  })

  it('asks a question after every passage and on every page of the book', () => {
    expect([...sectionsWithChecks].sort()).toEqual(book.map((section) => section.id).sort())
    expect(Object.keys(paragraphQuestions)).toHaveLength(508)
    expect(pages.filter((page) => pageQuestion(page))).toHaveLength(164)
  })

  it('shows table quotes without their raw cell separators', () => {
    const table = blocks.find((block) => block.kind === 'table')!.text
    const quote = (from: string, to: string) => readableQuote(table.slice(table.indexOf(from), table.indexOf(to) + to.length))
    expect(quote('Mr. Brown', 'His attention')).toBe('Mr. Brown / His attention')
    expect(quote('Self-esteem (fear)\n| Told', 'Told my wife')).toBe('Self-esteem (fear)\nTold my wife')
    expect(quote('| His attention', 'His attention')).toBe('His attention')
    expect(readableQuote('Rarely have we seen a person fail')).toBe('Rarely have we seen a person fail')
  })

  it('keeps a paragraph intact when a printed page changes mid-sentence', () => {
    const section = parseSource('# Chapter 1 | Sample\n@id sample\n\n@page 1\n\nAn _honest_\n@page 2\nbeginning.\n\n1. Take a step.\n2. Take another.\n')
    expect(section.blocks[0].text).toBe('An honest beginning.')
    expect(section.blocks[0].emphasis).toEqual([{ start: 3, end: 9 }])
    expect(section.blocks[0].pageBreaks).toEqual([{ at: 10, page: 2 }])
    expect(slicesOf(section, 1)[0].endsParagraph).toBe(false)
    expect(slicesOf(section, 2)[0].continued).toBe(true)
    expect(section.blocks.slice(1).map((block) => block.label)).toEqual(['1.', '2.'])
  })

  it('keeps the lines of verse, and its italics, as one block', () => {
    const section = parseSource('# Chapter 1 | Sample\n@id sample\n\n@page 1\n\nA lead-in:\n\n@verse\n_First line\n\nSecond line_.\n@end\n\nAfter.\n')
    expect(section.blocks.map((block) => block.kind)).toEqual(['paragraph', 'verse', 'paragraph'])
    expect(section.blocks[1].text).toBe('First line\nSecond line.')
    expect(section.blocks[1].emphasis).toEqual([{ start: 0, end: 22 }])
    expect(blocks.filter((block) => block.kind === 'verse').map((block) => block.id)).toEqual(['1.3', '135.5'])
  })
})
