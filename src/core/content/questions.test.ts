import { describe, expect, it } from 'vitest'
import { checkFiles } from './generated'
import { book } from './pages'
import { loadChecks, type CheckFile } from './questions'
import type { Section } from './types'

const sample: Section = {
  id: 'sample', label: 'Chapter 1', title: 'Sample', firstPage: 1, lastPage: 2,
  blocks: [
    { id: '1.1', kind: 'paragraph', page: 1, text: 'An honest beginning matters.', emphasis: [], pageBreaks: [{ at: 10, page: 2 }] },
    { id: '2.1', kind: 'paragraph', page: 2, text: 'Here is the list:', emphasis: [], pageBreaks: [] },
    { id: '2.2', kind: 'step', page: 2, label: '1.', text: '1. Take a step.', emphasis: [], pageBreaks: [] },
  ],
}
const ask = { prompt: 'Which?', options: ['One', 'Two', 'Three'], answer: 1, explanation: 'Because the text says so.' }
const valid = (): CheckFile => ({
  section: 'sample',
  paragraphs: [{ covers: ['1.1'], ...ask, quote: 'honest beginning' }, { covers: ['2.1', '2.2'], ...ask, quote: 'Take a step' }],
  pages: [{ page: 1, ...ask, quote: 'An honest' }, { page: 2, ...ask, quote: 'beginning matters' }],
})

describe('check validation', () => {
  it('places each check after its passage and locates quotes in the text', () => {
    const checks = loadChecks(sample, valid())
    expect(Object.keys(checks.paragraphs)).toEqual(['1.1', '2.2'])
    expect(checks.paragraphs['2.2'].quote).toEqual({ blockId: '2.2', start: 3, end: 14 })
    expect(checks.pages[2].quote).toEqual({ blockId: '1.1', start: 10, end: 27 })
  })

  it('rejects checks that would land in the wrong place or quote the wrong words', () => {
    const broken = (edit: (f: CheckFile) => void) => { const f = valid(); edit(f); return () => loadChecks(sample, f) }
    expect(broken((f) => { f.paragraphs[0].covers = ['9.9'] })).toThrow(/unknown block/)
    expect(broken((f) => { f.paragraphs[1].covers = ['2.2', '2.1'] })).toThrow(/not consecutive/)
    expect(broken((f) => { f.paragraphs.pop() })).toThrow(/without a paragraph check/)
    expect(broken((f) => { f.paragraphs[0].quote = 'honest  beginning' })).toThrow(/quote not found/)
    expect(broken((f) => { f.pages[0].quote = 'beginning matters' })).toThrow(/quote not found/)
    expect(broken((f) => { f.pages.pop() })).toThrow(/Page 2 has no page check/)
    expect(broken((f) => { f.paragraphs[0].answer = 3 })).toThrow(/answer out of range/)
    expect(broken((f) => { f.section = 'other' })).toThrow(/Checks are for/)
  })
})

describe.each(checkFiles.map((file) => [file.section, file] as const))('authored checks for %s', (_, file) => {
  const section = book.find((s) => s.id === file.section)!
  const all = [...file.paragraphs, ...file.pages]
  const words = (s: string) => s.trim().split(/\s+/).length
  const ours = (c: (typeof all)[number]) => [c.prompt, c.explanation, ...c.options]

  it('loads against the parsed text with one check per passage and page', () => {
    const checks = loadChecks(section, file)
    expect(Object.keys(checks.pages)).toHaveLength(section.lastPage - section.firstPage + 1)
    expect(file.paragraphs.every((c) => c.quote)).toBe(true)
  })

  it('offers three options and keeps to the length limits', () => {
    for (const c of all) {
      expect(c.options, c.prompt).toHaveLength(3)
      expect(words(c.prompt), c.prompt).toBeLessThanOrEqual(20)
      for (const option of c.options) expect(words(option), option).toBeLessThanOrEqual(16)
      expect(words(c.explanation), c.explanation).toBeLessThanOrEqual(35)
      if (c.quote) expect(words(c.quote), c.quote).toBeLessThanOrEqual(30)
    }
  })

  it('follows the copy rules in everything written for the app', () => {
    for (const text of all.flatMap(ours)) {
      expect(text, text).not.toMatch(/\u2014/)
      expect(text, text).not.toMatch(/\bactually\b/i)
      expect(text, text).not.toMatch(/!/)
      expect(text, text).not.toMatch(/^(correct|wrong)\b/i)
    }
  })

  it('spreads the correct option across positions', () => {
    const counts = [0, 1, 2].map((i) => all.filter((c) => c.answer === i).length)
    for (const count of counts) expect(count / all.length).toBeLessThanOrEqual(0.45)
  })
})
