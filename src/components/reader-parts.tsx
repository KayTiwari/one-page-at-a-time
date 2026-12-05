'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, NotebookPen, X } from 'lucide-react'
import { readableQuote, type PageSlice } from '@/core/content/pages'
import type { Question } from '@/core/content/questions'
import { HIGHLIGHT_STYLES, RATE_MAX, RATE_MIN, RATE_STEP, type Annotation, type HighlightStyle } from '@/core/storage'

type Range = { start: number; end: number }
export type Spoken = { blockId: string; sentence: Range | null; word: Range | null }
export type Quote = NonNullable<Question['quote']>
/** 'fresh' just answered and waiting for Continue, 'review' reopened with Show. */
export type CheckView = 'fresh' | 'review'

/** DOM id for a check, e.g. check-paragraph-58-1 or check-page-61. */
export const checkDomId = (id: string) => `check-${id.replace(/[:.]/g, '-')}`

/**
 * A dialog. Escape, the close button, and a click outside call onDismiss, which is onClose unless the content
 * needs to ask first. Then Escape is handled here, so the browser never closes the dialog on its own.
 */
export function Modal({ title, onClose, onDismiss = onClose, dismissOnBackdrop = true, children, wide = false }: {
  title: string; onClose: () => void; onDismiss?: () => void; dismissOnBackdrop?: boolean; children: React.ReactNode; wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const asks = onDismiss !== onClose
  useEffect(() => {
    const dialog = ref.current!
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      dialog.close()
      // Focus goes back to the opener, unless something else took it, such as the passage a link went to.
      requestAnimationFrame(() => {
        const lost = !document.activeElement || document.activeElement === document.body
        if (lost && previous?.isConnected && !document.querySelector('dialog[open]')) previous.focus({ preventScroll: true })
      })
    }
  }, [])
  return <dialog ref={ref} className={wide ? 'sheet sheet-wide' : 'sheet'} aria-labelledby="sheet-title"
    onKeyDown={(event) => {
      if (!asks || event.key !== 'Escape' || event.nativeEvent.isComposing) return
      event.preventDefault()
      onDismiss()
    }}
    onCancel={(event) => {
      event.preventDefault()
      // A close request the page may not refuse (a repeated back gesture, for one) closes the dialog regardless.
      if (event.cancelable) onDismiss()
      else onClose()
    }}
    onClick={(event) => { if (event.target === event.currentTarget && dismissOnBackdrop) onDismiss() }}>
    <div className="sheet-head">
      <h2 id="sheet-title">{title}</h2>
      <button className="icon-btn" aria-label="Close" onClick={onDismiss}><X size={20} aria-hidden="true" /></button>
    </div>
    <div className="sheet-body">{children}</div>
  </dialog>
}

const overlaps = (r: Range | null | undefined, at: number, to: number) => !!r && r.start < to && r.end > at

/** The id of the highlight a reader is drawing, shown in the text before it is saved. */
export const DRAWING = 'drawing'
/** The id of the words under the eraser while it is dragged. They show bare, with a dashed line under them. */
export const ERASING = 'erasing'
const STROKES = new Set([DRAWING, ERASING])

/**
 * The reading speed, anywhere from half speed to double. The number follows the thumb, and the voice takes the new
 * speed once the thumb rests, so a drag does not restart the sentence at every step. The number resets to 1×.
 */
export function RateSlider({ rate, onChange, id }: { rate: number; onChange: (rate: number) => void; id?: string }) {
  const [value, setValue] = useState(rate)
  const [saved, setSaved] = useState(rate)
  // The saved speed changed somewhere else: the other control, or another tab.
  if (saved !== rate) {
    setSaved(rate)
    setValue(rate)
  }
  const change = useRef(onChange)
  useEffect(() => { change.current = onChange })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** A speed chosen and not yet handed on. */
  const waiting = useRef<number | null>(null)
  const hand = () => {
    clearTimeout(timer.current)
    if (waiting.current === null) return
    const next = waiting.current
    waiting.current = null
    change.current(next)
  }
  // Settings can close before the thumb has rested, and the speed chosen still counts.
  useEffect(() => hand, [])
  const settle = (next: number, wait: number) => {
    setValue(next)
    waiting.current = next
    clearTimeout(timer.current)
    timer.current = setTimeout(hand, wait)
  }
  const shown = `${value.toFixed(2)}×`
  return <span className="rate">
    <input id={id} className="range" type="range" min={RATE_MIN} max={RATE_MAX} step={RATE_STEP} value={value}
      aria-label={id ? undefined : 'Reading speed'} aria-valuetext={`${value.toFixed(2)} times`}
      onChange={(event) => settle(Number(event.target.value), 250)} />
    <button type="button" className="rate-value" aria-label={`Speed ${shown}. Reset to 1×`} title="Reset to 1×" onClick={() => settle(1, 0)}>{shown}</button>
  </span>
}

/** The footnotes whose asterisks are printed in this page's part of a block. */
export const notesIn = ({ block, start, end }: PageSlice) => (block.notes ?? []).filter((note) => note.at > start && note.at <= end)

/**
 * One page's part of a block, split into spans at every word and every highlight edge. data-offset is the block offset.
 * `quotes` are the supporting lines of checks that show a result. With `footnotes`, an asterisk marks each note's place.
 */
export function PassageText({ slice, annotations, spoken, quotes, footnotes = false }: {
  slice: PageSlice; annotations: Annotation[]; spoken: Spoken | null; quotes: Quote[]; footnotes?: boolean
}) {
  const { block, start, end } = slice
  const marks = new Set(footnotes ? notesIn(slice).map((note) => note.at) : [])
  const saved = annotations.flatMap((a) => a.anchors.filter((x) => x.blockId === block.id)
    .map((x) => ({ id: a.id, start: x.start, end: x.end, style: a.color, note: a.note, last: x === a.anchors.at(-1) })))
  // A note shows a small mark after the last word it is on. A note on a whole paragraph has no highlight, so the mark is all it shows.
  const noted = new Map<number, typeof saved>()
  for (const r of saved) if (r.note && r.last && r.end > start && r.end <= end) noted.set(r.end, [...(noted.get(r.end) ?? []), r])
  const voice = spoken?.blockId === block.id ? spoken : null
  const checks = quotes.filter((q) => q.blockId === block.id)
  const cuts = new Set([start, end])
  for (const token of block.text.slice(start, end).matchAll(/\s+|\S+/g)) cuts.add(start + token.index)
  for (const r of [...block.emphasis, ...saved, ...(block.cells ?? []), voice?.sentence, voice?.word, ...checks]) {
    if (r) for (const at of [r.start, r.end]) if (at > start && at < end) cuts.add(at)
  }
  for (const at of marks) if (at < end) cuts.add(at)
  const points = [...cuts].sort((a, b) => a - b)
  const pieces = points.slice(0, -1).map((at, i) => {
    const to = points[i + 1]
    const mark = saved.findLast((r) => r.style !== 'none' && overlaps(r, at, to))
    const className = [
      mark && `hl hl-${mark.style}`, mark?.id === DRAWING && 'hl-drawing', mark?.id === ERASING && 'hl-erasing',
      checks.some((q) => overlaps(q, at, to)) && 'check-quote', overlaps(voice?.sentence, at, to) && 'spoken-sentence',
      overlaps(voice?.word, at, to) && 'spoken-word', block.emphasis.some((r) => overlaps(r, at, to)) && 'em',
    ].filter(Boolean).join(' ')
    // A saved highlight names its annotation, so a tap on it can open that highlight.
    const text = <span key={at} data-offset={at} className={className || undefined} title={mark?.note || undefined}
      data-annotation={mark && !STROKES.has(mark.id) ? mark.id : undefined}>{block.text.slice(at, to)}</span>
    const notes = noted.get(to)
    if (!marks.has(to) && !notes) return { at, node: text }
    // The asterisk is drawn by CSS, and the note mark holds no text, so neither is part of the text a selection measures.
    // A screen reader meets a footnote at the foot of the page.
    return { at, node: <Fragment key={at}>
      {text}
      {marks.has(to) && <sup className="note-mark" aria-hidden="true" />}
      {notes?.map((r) => <button key={r.id} type="button" className="reader-note" data-annotation={r.id} aria-label="Your note" title={r.note}>
        <NotebookPen size={13} aria-hidden="true" />
      </button>)}
    </Fragment> }
  })
  if (!block.cells) return <>{pieces.map((p) => p.node)}</>
  // A table renders as rows of cells, with table roles for screen readers. Its | and line-break separators stay in
  // the DOM, hidden, so offsets match the text.
  const inSlice = pieces.filter((p) => p.at >= start && p.at < end)
  const cells = block.cells.filter((c) => c.end >= start && c.start < end)
  return <>{[...new Set(cells.map((c) => c.row))].map((row) => <span key={row} className="cell-row" role="row">
    {cells.filter((c) => c.row === row).map((cell) => <Fragment key={cell.col}>
      <span className={row === 0 ? 'cell cell-head' : 'cell'} role={row === 0 ? 'columnheader' : 'cell'}>
        {inSlice.filter((p) => p.at >= cell.start && p.at < cell.end).map((p) => p.node)}
      </span>
      {cell.end < end && <span className="cell-sep">{inSlice.find((p) => p.at === cell.end)?.node}</span>}
    </Fragment>)}
  </span>)}</>
}

/**
 * A question. Closed, it is one line: the question itself. A tap on that line unfolds the answers, and another folds
 * them away. The answers stay in the page while closed, out of reach of the keyboard and of screen readers, so that
 * the card can open and close with motion.
 */
export function CheckCard({ question, label, done, view, folded, choice, quoteHint, quoteText, band = false, onAnswer, onContinue, onSkip, onShow, onHide }: {
  question: Question; label: string; done: boolean; view?: CheckView; choice: number; quoteHint: string; quoteText: string; band?: boolean
  /** Whether a question not yet answered is closed. One that is done is closed unless it has a view. */
  folded: boolean
  onAnswer: (question: Question, choice: number) => void; onContinue: (question: Question) => void
  onSkip: (question: Question) => void; onShow: (question: Question) => void; onHide: (question: Question) => void
}) {
  const id = checkDomId(question.id)
  const answered = choice >= 0
  const result = done && answered
  const right = choice === question.answer
  const open = done ? !!view : !folded
  const state = !open ? (done ? 'collapsed' : 'folded') : result ? view : 'open'
  // Only the page check carries a label. A passage check opens with its question.
  return <section className={`check${band ? ' band-ink' : ''}${open ? ' is-open' : ''}`} id={id} tabIndex={-1} data-check={question.id}
    data-state={state} aria-labelledby={`${id}-prompt`}>
    {band && <p className="label">{label}</p>}
    <h2 className="check-prompt" id={`${id}-prompt`}>
      <button className="check-toggle" id={`${id}-show`} aria-expanded={open} aria-controls={`${id}-body`} onClick={() => (open ? onHide : onShow)(question)}>
        <span className="check-question">{question.prompt}</span>
        {done && <span className="check-status">{answered ? 'Answered' : 'Skipped'}</span>}
        <ChevronDown className="check-chevron" size={18} aria-hidden="true" />
      </button>
    </h2>
    <div className="check-body" id={`${id}-body`} inert={!open}>
      <div className="check-fold"><div className="check-content">
        <div className="options" role="group" aria-labelledby={`${id}-prompt`}>
          {question.options.map((option, i) => {
            const correct = result && i === question.answer
            const chosen = result && i === choice
            // --o staggers the answers as the card unfolds (see the motion styles).
            return <button key={option} className={`option${correct ? ' is-correct' : ''}${chosen && !correct ? ' is-wrong' : ''}`} style={{ '--o': i } as React.CSSProperties}
              aria-disabled={result || undefined} onClick={() => { if (!result) onAnswer(question, i) }}>
              <span className="option-key" aria-hidden="true">{i + 1}</span>
              <span className="option-text">{option}</span>
              {(correct || chosen) && <span className="option-mark">
                {correct ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
                {chosen && correct ? 'Your answer, correct' : chosen ? 'Your answer' : 'Correct answer'}
              </span>}
            </button>
          })}
        </div>
        <div className="check-feedback" aria-live="polite">
          {result && <>
            <p className="check-verdict">{right ? 'Right.' : question.quote
              ? <>Not quite. Look at the underlined line{quoteHint}.<span className="sr-only"> It reads: “{quoteText}”</span></>
              : 'Not quite.'}</p>
            <p className="check-explanation">{question.explanation}</p>
          </>}
        </div>
        <div className="check-actions">
          {result && view === 'fresh' ? <button className="btn" id={`${id}-continue`} onClick={() => onContinue(question)}>Continue <ArrowRight size={16} aria-hidden="true" /></button>
            : done ? <button className="btn-secondary" onClick={() => onHide(question)}>Hide</button>
              : <>
                <button className="btn-text" onClick={() => onSkip(question)}>Skip</button>
                <button className="btn-text check-hide" onClick={() => onHide(question)}>Hide</button>
              </>}
        </div>
      </div></div>
    </div>
  </section>
}

const STYLE_LABELS: Record<HighlightStyle, string> = { gold: 'Gold', ink: 'Ink', dotted: 'Dotted' }

/**
 * Adds or edits a note in its own dialog. With unsaved changes, a click outside does nothing, and Escape,
 * Close, or Cancel ask before discarding them.
 */
export function NoteEditor({ annotation, onSave, onClose }: {
  annotation: Annotation; onSave: (annotation: Annotation) => void; onClose: () => void
}) {
  const [note, setNote] = useState(annotation.note)
  const [color, setColor] = useState(annotation.color)
  const [confirming, setConfirming] = useState(false)
  const changed = note.trim() !== annotation.note || color !== annotation.color
  const field = useRef<HTMLTextAreaElement>(null)
  const keepEditing = () => {
    setConfirming(false)
    requestAnimationFrame(() => field.current?.focus())
  }
  const dismiss = () => {
    if (confirming) keepEditing()
    else if (changed) {
      setConfirming(true)
      requestAnimationFrame(() => document.getElementById('keep-editing')?.focus())
    } else onClose()
  }
  return <Modal title={annotation.note ? 'Edit note' : 'Add a note'} onClose={onClose} onDismiss={dismiss} dismissOnBackdrop={!changed}>
    <form className="note-form" onSubmit={(event) => { event.preventDefault(); onSave({ ...annotation, note: note.trim(), color }) }}>
      <blockquote className="quote">{readableQuote(annotation.quote)}</blockquote>
      <label className="field-label" htmlFor="note-body">Note</label>
      <textarea id="note-body" ref={field} data-autofocus rows={5} maxLength={10000} value={note} onChange={(event) => setNote(event.target.value)} />
      {/* A note on a whole paragraph has no highlight to style. */}
      {annotation.color !== 'none' && <fieldset className="field">
        <legend className="field-label">Highlight</legend>
        <div className="style-options">
          {HIGHLIGHT_STYLES.map((value) => <label key={value} className="style-option">
            <input type="radio" name="highlight-style" value={value} checked={color === value} onChange={() => setColor(value)} />
            <span className={`hl hl-${value}`}>{STYLE_LABELS[value]}</span>
          </label>)}
        </div>
      </fieldset>}
      {confirming
        ? <div className="discard" role="group" aria-labelledby="discard-prompt">
          <p id="discard-prompt" className="discard-prompt">{!annotation.note && note.trim() ? 'Discard this note?' : 'Discard your changes?'}</p>
          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>Discard</button>
            <button type="button" className="btn" id="keep-editing" onClick={keepEditing}>Keep editing</button>
          </div>
        </div>
        : <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={dismiss}>Cancel</button>
          <button type="submit" className="btn">Save</button>
        </div>}
    </form>
  </Modal>
}
