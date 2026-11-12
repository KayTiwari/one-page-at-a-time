import { describe, expect, it } from 'vitest'
import { blockById } from './content/pages'
import { anchorsOf, eraseSpans, makeAnnotation, mergeHighlights, removeAt, undoErase, type Span } from './highlights'
import { decodeState, encodeState, initialState, type Annotation, type HighlightStyle } from './storage'

const text = blockById('58.1')!.text
const next = blockById('58.2')!.text
/** The span from the start of one word to the end of another, counting words from 0. */
const words = (from: number, to: number, blockId = '58.1'): Span => {
  const all = [...blockById(blockId)!.text.matchAll(/\S+/g)]
  return { blockId, start: all[from].index, end: all[to].index + all[to][0].length }
}
const highlight = (spans: Span[], color: HighlightStyle = 'gold', note = ''): Annotation => ({ ...makeAnnotation(anchorsOf(spans), color), note })
const places = (annotations: Annotation[]) => annotations.map((a) => a.anchors.map((x) => `${x.blockId}:${x.start}-${x.end}`).join(' '))
const place = (span: Span) => `${span.blockId}:${span.start}-${span.end}`

describe('merging highlights', () => {
  it('turns highlights stacked on one paragraph into one, so one removal clears it', () => {
    const whole = { blockId: '58.1', start: 0, end: text.length }
    const merged = mergeHighlights([highlight([whole]), highlight([whole]), highlight([whole])])
    expect(places(merged)).toEqual([place(whole)])
    expect(removeAt(merged, [words(3, 3)]).annotations).toEqual([])
  })

  it('joins highlights that overlap, in the style of the newer, and keeps the quote in step', () => {
    const older = highlight([words(0, 5)], 'gold')
    const newer = highlight([words(4, 9)], 'dotted')
    const [merged, ...rest] = mergeHighlights([older, newer])
    expect(rest).toEqual([])
    expect(places([merged])).toEqual([place(words(0, 9))])
    expect(merged.color).toBe('dotted')
    expect(merged.id).toBe(newer.id)
    expect(merged.quote).toBe(text.slice(words(0, 9).start, words(0, 9).end))
  })

  it('joins across paragraphs, and a highlight that bridges two others takes both in', () => {
    const a = highlight([words(0, 2)])
    const b = highlight([words(0, 3, '58.2')])
    const tail = { blockId: '58.1', start: words(2, 2).start, end: text.length }
    const bridge = highlight([tail, words(0, 1, '58.2')], 'ink')
    const merged = mergeHighlights([a, b, bridge])
    expect(places(merged)).toEqual([`58.1:0-${text.length} 58.2:0-${words(0, 3, '58.2').end}`])
    expect(merged[0].quote).toBe(`${text}\n\n${next.slice(0, words(0, 3, '58.2').end)}`)
  })

  it('leaves highlights that only sit side by side, and any with a note', () => {
    const apart = [highlight([words(0, 2)]), highlight([words(3, 5)])]
    expect(mergeHighlights(apart)).toBe(apart)
    const noted = [highlight([words(0, 5)], 'gold', 'Mine'), highlight([words(2, 8)])]
    expect(mergeHighlights(noted)).toBe(noted)
  })

  it('merges saved highlights when they are read, and saves them merged', () => {
    const whole = { blockId: '58.1', start: 0, end: text.length }
    const saved = encodeState({ ...initialState, annotations: [highlight([whole]), highlight([whole]), highlight([words(1, 4)], 'ink')] })
    const state = decodeState(saved)
    expect(places(state.annotations)).toEqual([place(whole)])
    expect(state.annotations[0].color).toBe('ink')
    expect(JSON.parse(encodeState(state)).annotations).toHaveLength(1)
  })
})

describe('the eraser', () => {
  it('removes every highlight under a click, whole', () => {
    const list = [highlight([words(0, 5)], 'gold', 'Mine'), highlight([words(3, 8)]), highlight([words(12, 14)])]
    const { annotations, undo } = removeAt(list, [words(4, 4)])
    expect(annotations).toEqual([list[2]])
    expect(undo.restore).toEqual([list[0], list[1]])
    expect(undoErase(annotations, undo).map((a) => a.id).sort()).toEqual(list.map((a) => a.id).sort())
  })

  it('does nothing on text with no highlight', () => {
    const list = [highlight([words(0, 5)])]
    expect(removeAt(list, [words(8, 8)]).annotations).toBe(list)
    expect(eraseSpans(list, [words(8, 9)]).annotations).toBe(list)
  })

  it('cuts the words it crossed out of a highlight and leaves the rest as two highlights', () => {
    const one = highlight([words(0, 9)], 'ink')
    const { annotations, undo } = eraseSpans([one], [words(4, 5)])
    expect(places(annotations)).toEqual([place(words(0, 3)), place(words(6, 9))])
    expect(annotations.map((a) => a.color)).toEqual(['ink', 'ink'])
    expect(annotations[0].id).toBe(one.id)
    expect(annotations[0].quote).toBe(text.slice(0, words(0, 3).end))
    expect(undoErase(annotations, undo)).toEqual([one])
  })

  it('trims a highlight from either end and removes one it covers', () => {
    const list = [highlight([words(0, 4)]), highlight([words(6, 8)]), highlight([words(10, 14)])]
    const { annotations, undo } = eraseSpans(list, [words(3, 11)])
    expect(places(annotations)).toEqual([place(words(0, 2)), place(words(12, 14))])
    expect(undo.restore).toEqual(list)
    expect(places(undoErase(annotations, undo))).toEqual(places(list))
  })

  it('erases across paragraphs', () => {
    const tail = { blockId: '58.1', start: words(2, 2).start, end: text.length }
    const one = highlight([tail, words(0, 6, '58.2')])
    const last = [...text.matchAll(/\S+/g)].length - 1
    const { annotations } = eraseSpans([one], [{ blockId: '58.1', start: words(last, last).start, end: text.length }, words(0, 1, '58.2')])
    expect(places(annotations)).toEqual([place(words(2, last - 1)), place(words(2, 6, '58.2'))])
  })

  it('keeps a note with the first part of a highlight cut in two, and removes it when nothing is left', () => {
    const noted = highlight([words(0, 9)], 'gold', 'Mine')
    const cut = eraseSpans([noted], [words(4, 5)]).annotations
    expect(cut.map((a) => a.note)).toEqual(['Mine', ''])
    expect(eraseSpans([noted], [words(0, 9)]).annotations).toEqual([])
  })
})
