import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseSource } from './parse'
import { blocks, book, lastPage, nextPage, pageAt, pageFromLabel, pageLabel, pages, prevPage, readableQuote, sectionOf, slicesForPage, slicesOf, startPage } from './pages'
import { pageQuestion, paragraphQuestions, sectionsWithChecks } from './questions'

const sourceDir = new URL('../../../content/source/', import.meta.url)

describe('book content and original page references', () => {
  it('keeps the generated content in agreement with the canonical transcription', () => {
    const files = readdirSync(sourceDir).filter((name) => name.endsWith('.txt')).sort()
    expect(files.map((name) => parseSource(readFileSync(new URL(name, sourceDir), 'utf8')))).toEqual(book)
  })

  it('runs the sections end to end with no page shared, and the chapters with none missing', () => {
    expect(pages).toEqual([...new Set(pages)].sort((a, b) => a - b))
    expect(pages.filter((page) => page >= 1 && page <= 164)).toEqual(Array.from({ length: 164 }, (_, i) => i + 1))
    expect(book.filter((section) => section.group === 'Chapters')).toHaveLength(11)
    expect(new Set(blocks.map((block) => block.id)).size).toBe(blocks.length)
    pages.forEach((page, i) => {
      expect(nextPage(page)).toBe(pages[i + 1])
      expect(prevPage(page)).toBe(pages[i - 1])
    })
    expect(startPage).toBe(1)
    book.forEach((section, i) => {
      expect(section.blocks[0].page).toBe(section.firstPage)
      if (i) expect(section.firstPage).toBeGreaterThan(book[i - 1].lastPage)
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
    // 49 passages and 19 pages of front matter, then 508 passages and 164 pages of chapters.
    expect(Object.keys(paragraphQuestions)).toHaveLength(557)
    expect(pages.filter((page) => pageQuestion(page))).toHaveLength(183)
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

  it('numbers the front matter in roman numerals that sort before page 1', () => {
    expect(['xi', 'xxiii', 'xxx', '1', '164', '571'].map((label) => pageLabel(pageFromLabel(label)!))).toEqual(['xi', 'xxiii', 'xxx', '1', '164', '571'])
    expect(pageFromLabel('xi')!).toBeLessThan(pageFromLabel('xxx')!)
    expect(pageFromLabel('xxx')!).toBeLessThan(1)
    expect(['', '0', '-3', '4.5', 'iiii', 'page', 'XI'].map(pageFromLabel)).toEqual(Array(7).fill(undefined))
    const section = parseSource('# | Preface\n@id preface\n@group Front matter\n\n@page xi\n\nThis is the\n@page xii\nsecond edition.\n\nAnother paragraph.\n')
    expect(section).toMatchObject({ label: '', title: 'Preface', group: 'Front matter', firstPage: pageFromLabel('xi'), lastPage: pageFromLabel('xii') })
    expect(section.blocks.map((block) => block.id)).toEqual(['xi.1', 'xii.1'])
    expect(section.blocks[0].pageBreaks).toEqual([{ at: 12, page: pageFromLabel('xii') }])
    expect(() => parseSource('# | Preface\n@id preface\n\n@page xii\n\nText.\n\n@page xi\n\nMore.\n')).toThrow(/Invalid page marker/)
    expect(parseSource('# Chapter 1 | Sample\n@id sample\n\n@page 1\n\nText.\n').group).toBe('Chapters')
  })

  it('places the second edition footnotes on the pages that print them', () => {
    const notes = blocks.flatMap((block) => (block.notes ?? []).map((note) => ({ page: pageLabel(pageAt(block.id, note.at - 1)), text: note.text })))
    expect(notes.map((note) => note.page)).toEqual(['25', '27', '34', '47', '150', '155', '156', '161', '162', '164'])
    expect(notes[0].text).toBe('Fully explained—Appendix II.')
    for (const block of blocks.filter((b) => b.notes)) expect(block.text).not.toContain('*')
  })

  it('keeps a footnote beside its paragraph and out of the text', () => {
    const section = parseSource('# Chapter 1 | Sample\n@id sample\n\n@page 1\n\nNearly all have _recovered_. They have solved the problem.\n@note have recovered. | Fully explained in Appendix II.\n\nNext.\n')
    expect(section.blocks[0].text).toBe('Nearly all have recovered. They have solved the problem.')
    expect(section.blocks[0].notes).toEqual([{ at: 26, text: 'Fully explained in Appendix II.' }])
    expect(section.blocks[1].notes).toBeUndefined()
    expect(() => parseSource('# Chapter 1 | Sample\n@id sample\n\n@page 1\n\nThe the the.\n@note the | Which one?\n')).toThrow(/appear once/)
    expect(() => parseSource('# Chapter 1 | Sample\n@id sample\n\n@page 1\n\n@note words | No paragraph yet.\n')).toThrow(/Misplaced footnote/)
  })

  it('keeps the lines of verse, and its italics, as one block', () => {
    const section = parseSource('# Chapter 1 | Sample\n@id sample\n\n@page 1\n\nA lead-in:\n\n@verse\n_First line\n\nSecond line_.\n@end\n\nAfter.\n')
    expect(section.blocks.map((block) => block.kind)).toEqual(['paragraph', 'verse', 'paragraph'])
    expect(section.blocks[1].text).toBe('First line\nSecond line.')
    expect(section.blocks[1].emphasis).toEqual([{ start: 0, end: 22 }])
    // Lines the book sets one under another: the note over the first Foreword, the doctor's signature, and two verses.
    expect(blocks.filter((block) => block.kind === 'verse').map((block) => block.id)).toEqual(['xiii.1', 'xxiv.2', '1.3', '135.5'])
  })
})
