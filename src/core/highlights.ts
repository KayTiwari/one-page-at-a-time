import { blockById, blockIndex, EDITION_ID } from './content/pages'
import { trimRange } from './narration/sentences'
import type { Anchor, Annotation, AnnotationStyle } from './storage'

/** A stretch of one block's text. */
export type Span = { blockId: string; start: number; end: number }
/** What a removal took away, so it can be put back: the highlights as they were, and the ids it left in their place. */
export type Undo = { restore: Annotation[]; drop: string[] }

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
const quoteOf = (anchors: Anchor[]) => anchors.map((a) => a.quote).join('\n\n')

export const makeAnnotation = (anchors: Anchor[], color: AnnotationStyle): Annotation => ({
  id: newId(), editionId: EDITION_ID, anchors, quote: quoteOf(anchors), note: '', color, createdAt: new Date().toISOString(),
})

const overlap = (a: Span, b: Span) => a.blockId === b.blockId && a.start < b.end && b.start < a.end
const touches = (annotation: Annotation, spans: Span[]) => annotation.anchors.some((anchor) => spans.some((span) => overlap(anchor, span)))
/** A highlight the page shows on these spans. A paragraph note has no highlight, so the eraser passes over it. */
const shownOn = (annotation: Annotation, spans: Span[]) => annotation.color !== 'none' && touches(annotation, spans)
const byPlace = (a: Span, b: Span) => blockIndex(a.blockId) - blockIndex(b.blockId) || a.start - b.start

/** Anchors for the text the spans cover, in reading order. Spans that overlap or meet become one. */
export function anchorsOf(spans: Span[]): Anchor[] {
  const joined: Span[] = []
  for (const span of [...spans].sort(byPlace)) {
    const last = joined.at(-1)
    if (last && last.blockId === span.blockId && span.start <= last.end) last.end = Math.max(last.end, span.end)
    else joined.push({ blockId: span.blockId, start: span.start, end: span.end })
  }
  return joined.map((span) => ({ ...span, quote: blockById(span.blockId)!.text.slice(span.start, span.end) }))
}

/**
 * Highlights never stack. Where two with no note overlap they become one, in the style of the newer, so removing a
 * highlight clears what the reader sees. A highlight with a note keeps its own place. Returns the same list when
 * nothing overlaps.
 */
export function mergeHighlights(annotations: Annotation[]): Annotation[] {
  let out: Annotation[] = []
  let merged = false
  for (const next of annotations) {
    const under = next.note ? [] : out.filter((a) => !a.note && touches(a, next.anchors))
    if (!under.length) { out.push(next); continue }
    merged = true
    const anchors = anchorsOf([...under, next].flatMap((a) => a.anchors))
    out = out.filter((a) => !under.includes(a))
    out.push({ ...next, anchors, quote: quoteOf(anchors) })
  }
  return merged ? out : annotations
}

/** Removes every highlight on any of the spans, whole. */
export function removeAt(annotations: Annotation[], spans: Span[]): { annotations: Annotation[]; undo: Undo } {
  const restore = annotations.filter((a) => shownOn(a, spans))
  return { annotations: restore.length ? annotations.filter((a) => !restore.includes(a)) : annotations, undo: { restore, drop: [] } }
}

/**
 * Takes the text of `spans`, one stretch of a page in reading order, out of every highlight it crosses. What is left
 * loses the spaces at its cut ends. A highlight cut in two becomes two, and its note stays with the first. One with
 * nothing left is removed, note and all.
 */
export function eraseSpans(annotations: Annotation[], spans: Span[]): { annotations: Annotation[]; undo: Undo } {
  const undo: Undo = { restore: [], drop: [] }
  if (!spans.length) return { annotations, undo }
  const first = [...spans].sort(byPlace)[0]
  const before = (span: Span) => blockIndex(span.blockId) < blockIndex(first.blockId) || (span.blockId === first.blockId && span.end <= first.start)
  const next = annotations.flatMap((annotation) => {
    if (!shownOn(annotation, spans)) return [annotation]
    undo.restore.push(annotation)
    const left = annotation.anchors.flatMap((anchor) => {
      let pieces: Span[] = [anchor]
      for (const span of spans) {
        pieces = pieces.flatMap((piece) => !overlap(piece, span) ? [piece] : [
          ...(span.start > piece.start ? [{ ...piece, end: span.start }] : []),
          ...(span.end < piece.end ? [{ ...piece, start: span.end }] : []),
        ])
      }
      const text = blockById(anchor.blockId)!.text
      return pieces.map((piece) => ({ blockId: piece.blockId, ...trimRange(text, piece) })).filter((piece) => piece.end > piece.start)
    })
    const head = anchorsOf(left.filter(before))
    const tail = anchorsOf(left.filter((piece) => !before(piece)))
    if (!head.length && !tail.length) return []
    if (!head.length || !tail.length) {
      const anchors = head.length ? head : tail
      return [{ ...annotation, anchors, quote: quoteOf(anchors) }]
    }
    const rest = { ...makeAnnotation(tail, annotation.color), createdAt: annotation.createdAt }
    undo.drop.push(rest.id)
    return [{ ...annotation, anchors: head, quote: quoteOf(head) }, rest]
  })
  return { annotations: undo.restore.length ? next : annotations, undo }
}

/** Puts back what a removal took away. */
export function undoErase(annotations: Annotation[], undo: Undo): Annotation[] {
  const gone = new Set([...undo.drop, ...undo.restore.map((a) => a.id)])
  return mergeHighlights([...annotations.filter((a) => !gone.has(a.id)), ...undo.restore])
}
