import { describe, expect, it } from 'vitest'
import { checkFiles } from './generated'
import { book } from './pages'
import { passagesOf } from './passages'
import { lintChecks } from './check-rules'
import { loadChecks, type CheckFile } from './questions'
import type { Section } from './types'

const sample: Section = {
  id: 'sample', label: 'Chapter 1', title: 'Sample', group: 'Chapters', firstPage: 1, lastPage: 2,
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

describe.each(checkFiles.map((file) => [file.section, file] as const))('published checks for %s', (_, file) => {
  it('follow every authoring rule', () => {
    expect(lintChecks(book.find((section) => section.id === file.section)!, file)).toEqual([])
  })
})

describe('passage grouping', () => {
  const long = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ') + '.'
  const section = (blocks: Partial<Section['blocks'][number]>[]): Section => ({
    id: 'sample', label: 'Chapter 1', title: 'Sample', group: 'Chapters', firstPage: 1, lastPage: 2,
    blocks: blocks.map((block, i) => ({ id: `1.${i + 1}`, kind: 'paragraph', page: 1, text: long(50), emphasis: [], pageBreaks: [], ...block })),
  })

  it('keeps a list, table, or verse with the sentence that introduces it', () => {
    const grouped = passagesOf(section([{}, { text: `${long(45)} Here they are:` }, { kind: 'item' }, { kind: 'item' }, {}, { text: 'A verse follows:' }, { kind: 'verse' }]))
    expect(grouped).toEqual([['1.1'], ['1.2', '1.3', '1.4'], ['1.5'], ['1.6', '1.7']])
  })

  it('starts a new passage where a list of steps runs onto the next page', () => {
    const grouped = passagesOf(section([{ text: `${long(45)} The steps:` }, { kind: 'step' }, { kind: 'step' }, { kind: 'step', page: 2 }]))
    expect(grouped).toEqual([['1.1', '1.2', '1.3'], ['1.4']])
  })

  it('joins short passages to the one after, and short closing lines to the one before', () => {
    const grouped = passagesOf(section([{ text: 'A short line.' }, { text: 'Another.' }, {}, {}, { text: 'A closing line.' }]))
    expect(grouped).toEqual([['1.1', '1.2', '1.3'], ['1.4', '1.5']])
    expect(passagesOf(section([{ text: 'Only this.' }]))).toEqual([['1.1']])
  })
})

describe('check rules', () => {
  const text = 'An honest beginning matters to every reader who starts here.'
  const section: Section = { id: 'sample', label: 'Chapter 1', title: 'Sample', group: 'Chapters', firstPage: 1, lastPage: 1,
    blocks: [{ id: '1.1', kind: 'paragraph', page: 1, text, emphasis: [], pageBreaks: [] }] }
  const good = { prompt: 'What does the paragraph say matters?', options: ['A beginning', 'A long ending', 'A middle'], answer: 1,
    explanation: 'The paragraph says an honest beginning matters.' }
  const file = (edit: Partial<typeof good> = {}, page: Partial<typeof good> & { quote?: string } = {}): CheckFile => ({
    section: 'sample', paragraphs: [{ covers: ['1.1'], ...good, answer: 0, quote: 'honest beginning', ...edit }], pages: [{ page: 1, ...good, ...page }] })

  it('passes a file that follows the rules', () => {
    expect(lintChecks(section, file())).toEqual([])
  })

  it('names each broken rule', () => {
    const lint = (edit: Partial<typeof good> & { quote?: string }) => lintChecks(section, file(edit)).join(' | ')
    expect(lint({ explanation: 'It is about honesty — really.' })).toMatch(/explanation has a dash/)
    expect(lint({ prompt: 'What actually matters here?' })).toMatch(/prompt uses "actually"/)
    expect(lint({ explanation: 'It is about honesty, not perfection.' })).toMatch(/sets one thing against another/)
    expect(lint({ prompt: 'Which is about honesty rather than perfection?' })).toMatch(/sets one thing against another/)
    expect(lint({ explanation: 'Correct. The paragraph says so.' })).toMatch(/opens with a verdict/)
    expect(lint({ options: ['One', "The reader's own", 'Three'] })).toMatch(/straight quote/)
    expect(lint({ options: ['One', 'Two'] })).toMatch(/exactly three options/)
    expect(lint({ prompt: Array(21).fill('word').join(' ') + '?' })).toMatch(/prompt is 21 words/)
    expect(lint({ quote: undefined })).toMatch(/needs a quote/)
    expect(lint({ quote: 'not in the text' })).toMatch(/quote not found/)
    expect(lint({ explanation: 'The paragraph says willpower matters.' })).toMatch(/spell “will power”/)
    expect(lintChecks(section, file({}, { quote: 'An honest beginning matters' })).join(' | ')).toMatch(/Page 1 check: its quote is also underlined by the check after 1\.1/)
    expect(lintChecks(section, file({}, { quote: 'every reader who starts here' }))).toEqual([])
  })

  it('looks at a full set for answer positions, giveaway lengths, and repeated openings', () => {
    const filler = Array(45).fill('word').join(' ') + '.'
    const big: Section = { ...section, blocks: Array.from({ length: 12 }, (_, i) => ({ ...section.blocks[0], id: `1.${i + 1}`, text: `Block ${i + 1} ${filler}` })) }
    const set = (answerOf: (i: number) => number, optionsOf: (i: number) => string[], promptOf: (i: number) => string): CheckFile => ({
      section: 'sample', pages: [{ page: 1, ...good, prompt: 'Which idea ties this page together?', quote: 'word word word.' }],
      paragraphs: big.blocks.map((block, i) => ({ covers: [block.id], ...good, answer: answerOf(i), options: optionsOf(i), prompt: promptOf(i), quote: `Block ${i + 1} word` })),
    })
    const even = (i: number) => i % 3
    const level = () => ['First one', 'Second one', 'Third one']
    const varied = (i: number) => `Prompt ${i} asks what the paragraph says?`
    expect(lintChecks(big, set(even, level, varied))).toEqual([])
    expect(lintChecks(big, set(() => 1, level, varied)).join(' | ')).toMatch(/Option 2 is the answer in 100%/)
    expect(lintChecks(big, set(even, (i) => level().map((option, n) => n === i % 3 ? `${option}, at much greater length` : option), varied)).join(' | ')).toMatch(/longest option in 13 of 13/)
    expect(lintChecks(big, set(even, level, () => 'What does the paragraph say?')).join(' | ')).toMatch(/prompts open with "what does the"/)
  })

  it('holds a chapter to the passages on its worksheet', () => {
    const two: Section = { ...section, blocks: [...section.blocks, { ...section.blocks[0], id: '1.2', text: Array(45).fill('word').join(' ') + '.' }] }
    const split: CheckFile = { section: 'sample', pages: file().pages,
      paragraphs: [{ covers: ['1.1'], ...good, answer: 0, quote: 'honest beginning' }, { covers: ['1.2'], ...good, answer: 2, quote: 'word word' }] }
    expect(lintChecks(two, split).join(' | ')).toMatch(/Passage 1 should cover 1\.1, 1\.2/)
  })
})
