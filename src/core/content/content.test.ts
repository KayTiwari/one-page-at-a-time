import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseSource } from './parse'
import { pages, readableQuote, section, slicesForPage } from './pages'
import { pageQuestion, paragraphQuestions } from './questions'

describe('book content and original page references', () => {
  it('keeps the generated content in agreement with the canonical transcription', () => {
    const source = readFileSync(new URL('../../../content/source/05-how-it-works.txt', import.meta.url), 'utf8')
    expect(parseSource(source)).toEqual(section)
  })

  it('reassembles every paragraph exactly across printed page boundaries', () => {
    const all = pages.flatMap((page) => slicesForPage(section, page))
    for (const block of section.blocks) {
      const slices = all.filter((slice) => slice.block.id === block.id)
      expect(slices.map((slice) => block.text.slice(slice.start, slice.end)).join('')).toBe(block.text)
      expect(slices.filter((slice) => slice.endsParagraph)).toHaveLength(1)
      for (const range of block.emphasis) {
        expect(range.start).toBeGreaterThanOrEqual(0)
        expect(range.end).toBeLessThanOrEqual(block.text.length)
        expect(range.end).toBeGreaterThan(range.start)
      }
    }
    expect(new Set(section.blocks.map((block) => block.id)).size).toBe(section.blocks.length)
  })

  it('has an answerable check after every passage and on every original page', () => {
    const checks = [...Object.values(paragraphQuestions), ...pages.map(pageQuestion)]
    // Lists and the inventory table share one check with their lead-in, so passages < blocks.
    expect(Object.keys(paragraphQuestions).length).toBeGreaterThan(0)
    expect(Object.keys(paragraphQuestions).every((id) => section.blocks.some((block) => block.id === id))).toBe(true)
    for (const page of pages) expect(pageQuestion(page)).toBeTruthy()
    for (const question of checks) {
      expect(question.options[question.answer]).toBeTruthy()
      expect(new Set(question.options).size).toBe(question.options.length)
      expect(question.explanation.length).toBeGreaterThan(20)
    }
  })

  it('shows table quotes without their raw cell separators', () => {
    const table = section.blocks.find((block) => block.kind === 'table')!.text
    const quote = (from: string, to: string) => readableQuote(table.slice(table.indexOf(from), table.indexOf(to) + to.length))
    expect(quote('Mr. Brown', 'His attention')).toBe('Mr. Brown / His attention')
    expect(quote('Self-esteem (fear)\n| Told', 'Told my wife')).toBe('Self-esteem (fear)\nTold my wife')
    expect(quote('| His attention', 'His attention')).toBe('His attention')
    expect(readableQuote('Rarely have we seen a person fail')).toBe('Rarely have we seen a person fail')
  })

  it('keeps a paragraph intact when a printed page changes mid-sentence', () => {
    const book = parseSource('# Chapter 1 | Sample\n@id sample\n\n@page 1\n\nAn _honest_\n@page 2\nbeginning.\n\n1. Take a step.\n2. Take another.\n')
    expect(book.blocks[0].text).toBe('An honest beginning.')
    expect(book.blocks[0].emphasis).toEqual([{ start: 3, end: 9 }])
    expect(book.blocks[0].pageBreaks).toEqual([{ at: 10, page: 2 }])
    expect(slicesForPage(book, 1)[0].endsParagraph).toBe(false)
    expect(slicesForPage(book, 2)[0].continued).toBe(true)
    expect(book.blocks.slice(1).map((block) => block.label)).toEqual(['1.', '2.'])
  })
})
