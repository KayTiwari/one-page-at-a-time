import { describe, expect, it } from 'vitest'
import { blocks, book, pages, slicesForPage, slicesOf } from '../content/pages'
import { sentenceAt, sentenceRanges, skipSentence, speechText, trimRange } from './sentences'

const DASH = '\u2014'
const section = book.find((s) => s.id === 'how-it-works')!
const split = (text: string, maxLength?: number) => sentenceRanges(text, maxLength).map((range) => {
  const { start, end } = trimRange(text, range)
  return text.slice(start, end)
})

function expectCoverage(text: string, maxLength?: number) {
  const ranges = sentenceRanges(text, maxLength)
  ranges.forEach((range, i) => {
    expect(range.start).toBe(i ? ranges[i - 1].end : 0)
    expect(range.end).toBeGreaterThan(range.start)
  })
  expect(ranges.at(-1)?.end ?? 0).toBe(text.length)
}

describe('sentence ranges', () => {
  it('splits at sentence punctuation and covers the text in order', () => {
    const text = 'Half measures availed us nothing. We stood at the turning point! Did we? Yes...  We did.'
    expect(split(text)).toEqual(['Half measures availed us nothing.', 'We stood at the turning point!', 'Did we?', 'Yes...', 'We did.'])
    expect(sentenceRanges(text)[0]).toEqual({ start: 0, end: 34 })
    expectCoverage(text)
    expect(sentenceRanges('')).toEqual([])
    expect(sentenceRanges('   ')).toEqual([{ start: 0, end: 3 }])
    expect(split('No closing punctuation')).toEqual(['No closing punctuation'])
  })

  it('keeps abbreviations, initials, and dotted forms inside a sentence', () => {
    expect(split('We met Mr. Brown, Mrs. Jones, Ms. Lee, and Dr. Smith on St. James Street. Then we left.'))
      .toEqual(['We met Mr. Brown, Mrs. Jones, Ms. Lee, and Dr. Smith on St. James Street.', 'Then we left.'])
    expect(split('Martin Luther King Jr. Day and the Sr. Center closed. We stayed home.'))
      .toEqual(['Martin Luther King Jr. Day and the Sr. Center closed.', 'We stayed home.'])
    expect(split('Use a short form, e.g. Mr. Brown, i.e. The form on page 65. Then sign.'))
      .toEqual(['Use a short form, e.g. Mr. Brown, i.e. The form on page 65.', 'Then sign.'])
    expect(split('Bill W. Smith read the A.A. Grapevine in the U.S. Post Office. So did I. Then we left.'))
      .toEqual(['Bill W. Smith read the A.A. Grapevine in the U.S. Post Office.', 'So did I.', 'Then we left.'])
  })

  it('ends a sentence at etc. only before a capitalized word', () => {
    expect(split('Pens, paper, etc. are on the desk. We packed pens, paper, etc. Then we left.'))
      .toEqual(['Pens, paper, etc. are on the desk.', 'We packed pens, paper, etc.', 'Then we left.'])
  })

  it('keeps closing quotes and parentheses with the sentence they end', () => {
    expect(split('Many of us exclaimed, “What an order! I can’t go through with it.” Do not be discouraged.'))
      .toEqual(['Many of us exclaimed, “What an order!', 'I can’t go through with it.”', 'Do not be discouraged.'])
    expect(split('We were “burned up.” (It was plain.) He said "Go." Then he left.'))
      .toEqual(['We were “burned up.”', '(It was plain.)', 'He said "Go."', 'Then he left.'])
    expect(split('“Is it?” she asked. “Yes!” he said.')).toEqual(['“Is it?” she asked.', '“Yes!” he said.'])
  })

  it('keeps a leading list label with the first sentence', () => {
    expect(split('1. We admitted we were powerless over alcohol.')).toEqual(['1. We admitted we were powerless over alcohol.'])
    expect(split('12. Having had a spiritual awakening. We carried this message.'))
      .toEqual(['12. Having had a spiritual awakening.', 'We carried this message.'])
    expect(split('(a) That we were alcoholic and could not manage our own lives.'))
      .toEqual(['(a) That we were alcoholic and could not manage our own lives.'])
    expect(split('See Step 3. Made a decision.')).toEqual(['See Step 3.', 'Made a decision.'])
  })

  it('never ends a sentence at an em-dash', () => {
    expect(split(`To get it${DASH}then you are ready. We deal with alcohol${DASH}cunning, baffling, powerful! Without help it is too much.`))
      .toEqual([`To get it${DASH}then you are ready.`, `We deal with alcohol${DASH}cunning, baffling, powerful!`, 'Without help it is too much.'])
    expect(split(`Why?${DASH}Because we must. Go.`)).toEqual([`Why?${DASH}Because we must.`, 'Go.'])
  })

  it('ends a sentence at each table row and leaves cell separators between sentences', () => {
    const table = [
      'I’m resentful at: | The Cause | Affects my:',
      'Mr. Brown | His attention to my wife. | Sex relations. Self-esteem (fear)',
      '| Told my wife of my mistress. | Sex relations. Self-esteem (fear)',
    ].join('\n')
    expect(split(table)).toEqual([
      'I’m resentful at: | The Cause | Affects my:', 'Mr. Brown | His attention to my wife.', 'Sex relations.', 'Self-esteem (fear)',
      'Told my wife of my mistress.', 'Sex relations.', 'Self-esteem (fear)',
    ])
    expectCoverage(table)
  })

  it('splits a long sentence after the last pause before the limit', () => {
    expect(split('one two, three four; five six seven', 20)).toEqual(['one two, three four;', 'five six seven'])
    expect(split(`alpha beta${DASH}gamma delta epsilon`, 16)).toEqual([`alpha beta${DASH}`, 'gamma delta', 'epsilon'])
    expect(split('aaaa bbbb cccc dddd', 10)).toEqual(['aaaa bbbb', 'cccc dddd'])
    expect(split('x'.repeat(30), 10)).toEqual(['x'.repeat(30)])
    expect(split('Short one. aaaa bbbb cccc dddd', 10)).toEqual(['Short one.', 'aaaa bbbb', 'cccc dddd'])
    expectCoverage('one two, three four; five six seven', 20)

    const actor = section.blocks.find((block) => block.text.includes('He is like the retired business man'))!.text
    const pieces = split(actor).filter((piece) => /retired business man|politicians and reformers/.test(piece))
    expect(pieces).toHaveLength(2)
    expect(pieces[0]).toMatch(/twentieth century;$/)
    expect(pieces[1]).toMatch(/^politicians and reformers/)
  })

  it('covers every passage of the book with sentences short enough to speak', () => {
    const texts = [
      ...blocks.map((block) => block.text),
      ...pages.flatMap((page) => slicesForPage(page).map((slice) => slice.block.text.slice(slice.start, slice.end))),
    ]
    for (const text of texts) {
      expectCoverage(text)
      for (const piece of split(text)) {
        expect(piece.length).toBeLessThanOrEqual(220)
        expect(piece).not.toMatch(/^[\s|]|[\s|]$|\b(?:Mr|Mrs|Dr)\.$/)
      }
    }
    for (const block of blocks.filter((b) => b.label)) expect(split(block.text)[0].startsWith(`${block.label} `)).toBe(true)
  })
})

describe('the sentence at an offset', () => {
  it('finds the trimmed sentence around an offset, counting the space after a sentence as its own', () => {
    const text = 'Half measures availed us nothing. We stood at the turning point.'
    expect(sentenceAt(text, 0)).toEqual({ start: 0, end: 33 })
    expect(sentenceAt(text, 33)).toEqual({ start: 0, end: 33 })
    expect(sentenceAt(text, 34)).toEqual({ start: 34, end: text.length })
    expect(sentenceAt(text, 50)).toEqual({ start: 34, end: text.length })
  })

  it('finishes the sentences that a printed page break cuts, and leaves breaks between sentences alone', () => {
    const cut = Array.from({ length: section.lastPage - section.firstPage + 1 }, (_, i) => slicesOf(section, section.firstPage + i)).flat().filter((slice) => !slice.endsParagraph)
    const finished = cut.map((slice) => {
      const end = sentenceAt(slice.block.text, slice.end - 1).end
      return end > slice.end ? `${slice.block.id}: ${slice.block.text.slice(slice.end, end)}` : `${slice.block.id}: at a sentence end`
    })
    expect(finished).toEqual([
      '58.4: powerful!',
      '60.8: his arrangements would only stay put, if only people would do as he wished, the show would be great.',
      '61.2: if the rest of the world would only behave; the outlaw safe cracker who thinks society has wronged him; and the alcoholic who has lost all and is locked up.',
      '63.4: which many of us had never attempted.',
      '64.3: (including sex) were hurt or threatened.',
      '65.4: was that this world and its people were often quite wrong.',
      '66.4: at a sentence end',
      '67.3: we think fear ought to be classed with stealing.',
      '68.4: at a sentence end',
      '69.4: persons is often desirable, but we let God be the final judge.',
      '70.4: for us what we could not do for ourselves.',
    ])
  })
})

describe('speech text', () => {
  it('reads table separators as pauses without moving any character', () => {
    const table = section.blocks.find((block) => block.kind === 'table')!.text
    const spoken = speechText(table)
    expect(spoken).toHaveLength(table.length)
    expect(spoken).not.toMatch(/[|\n]/)
    for (let i = 0; i < table.length; i++) {
      expect(spoken[i]).toBe(table[i] === '|' ? ',' : table[i] === '\n' ? ' ' : table[i])
    }
    expect(speechText('Mr. Brown | His attention to my wife.\n| Told')).toBe('Mr. Brown , His attention to my wife. , Told')
  })

  it('leaves book punctuation alone', () => {
    const text = `to get it${DASH}then “quoted” can’t (fear)`
    expect(speechText(text)).toBe(text)
  })
})

describe('skipSentence', () => {
  const text = 'One here. Two here. Three here.'
  it('goes to the next sentence, and to none past the last', () => {
    expect(skipSentence(text, 0, 1)).toBe(10)
    expect(skipSentence(text, 12, 1)).toBe(20)
    expect(skipSentence(text, 22, 1)).toBeNull()
  })
  it('goes back to the start of this sentence first, then to the one before', () => {
    expect(skipSentence(text, 14, -1)).toBe(10)
    expect(skipSentence(text, 10, -1)).toBe(0)
    expect(skipSentence(text, 0, -1)).toBeNull()
  })
  it('gives null for a place outside the text', () => {
    expect(skipSentence(text, 99, 1)).toBeNull()
  })
})
