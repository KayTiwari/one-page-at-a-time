'use client'

import { Fragment, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Highlighter, List, NotebookPen, PanelLeftClose, Pause, Play, Settings, SkipBack, SkipForward, Trash2, X } from 'lucide-react'
import { APP_NAME } from '@/core/brand'
import { blockById, blockIndex, blocks, EDITION_ID, firstPage, lastPage, nextPage, pageAt, pageFromLabel, pageLabel, pages, prevPage, readableQuote, sectionOf, slicesForPage, type PageSlice } from '@/core/content/pages'
import { pageQuestion, paragraphQuestions, sectionsWithChecks, type Question } from '@/core/content/questions'
import { sentenceAt, trimRange, WebSpeechNarrator, type Tracking } from '@/core/narration/web-speech'
import { HIGHLIGHT_STYLES, RATES, type Anchor, type Annotation, type CheckMode, type HighlightStyle, type Preferences } from '@/core/storage'
import { ChapterEmblem } from './emblem'
import { checkDomId, CheckCard, DRAWING, Modal, NoteEditor, notesIn, PassageText, type CheckView, type Spoken } from './reader-parts'
import { Contents, NotesList, SettingsPanel, ShortcutsPanel, SourcePanel, type Deleted } from './reader-panels'
import { readerStore, useHydrated, useReaderSnapshot, useSpeechSupported, type Place } from './reader-store'

type Panel = 'contents' | 'notes' | 'settings' | 'source' | 'shortcuts'
/** Where narration picks up again: slice `index` of `page`, from `offset` when the voice already read the start of it. */
type Resume = { page: number; index: number; offset?: number }
type Pending = { checkId: string; then: Resume }
/** A passage on the page to show, and whether keyboard focus moves there too. */
type Target = { blockId?: string; offset?: number; focus?: boolean }

const PANEL_TITLES: Record<Panel, string> = { contents: 'Contents', notes: 'Notes', settings: 'Settings', source: 'Source and edition', shortcuts: 'Keyboard shortcuts' }

// 'auto' is an instant jump here, since no scroll-behavior is set in CSS.
const motion = (): ScrollBehavior => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
/** Check ids name pages as printed, so `page:58` and `page:xxiii`. */
const pageCheckId = (page: number) => `page:${pageLabel(page)}`
const pageOfCheck = (id: string) => pageFromLabel(id.slice(5))
const questionFor = (id: string) => id.startsWith('page:') ? pageQuestion(pageOfCheck(id)) : paragraphQuestions[id.slice('paragraph:'.length)]
/** Passage checks show only after each paragraph. Page checks show unless questions are off. */
const shownIn = (mode: CheckMode, id: string) => id.startsWith('page:') ? mode !== 'quiet' : mode === 'guided'
const blockText = (id: string) => blockById(id)!.text
const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
const makeAnnotation = (anchors: Anchor[], color: HighlightStyle): Annotation => ({
  id: newId(), editionId: EDITION_ID, anchors, quote: anchors.map((a) => a.quote).join('\n\n'),
  note: '', color, createdAt: new Date().toISOString(),
})
const STYLE_NAMES: Record<HighlightStyle, string> = { gold: 'Gold', ink: 'Ink', dotted: 'Dotted' }

/** A place in the text: a block and an offset into its text. */
type Point = { blockId: string; offset: number }
/** A highlight being drawn with the Highlighter: where it started and where the pointer is now. */
type Stroke = { pointerId: number; from: Point; to: Point; x: number; y: number; moved: boolean }

/** The text position under a point on screen, or null off the text. */
function pointAt(x: number, y: number, root: HTMLElement | null): Point | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
    caretRangeFromPoint?: (x: number, y: number) => Range | null
  }
  let node: Node | undefined
  let offset = 0
  if (d.caretPositionFromPoint) {
    const position = d.caretPositionFromPoint(x, y)
    if (position) ({ offsetNode: node, offset } = position)
  } else if (d.caretRangeFromPoint) {
    const range = d.caretRangeFromPoint(x, y)
    if (range) { node = range.startContainer; offset = range.startOffset }
  }
  if (!node) return null
  const element = (node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement)?.closest<HTMLElement>('[data-passage]')
  if (!element || !root?.contains(element)) return null
  const prefix = document.createRange()
  prefix.selectNodeContents(element)
  try { prefix.setEnd(node, offset) } catch { return null }
  return { blockId: element.dataset.passage!, offset: Number(element.dataset.start) + prefix.toString().length }
}

/** The word around an offset, or the nearest one when the offset falls between words. */
function wordAt(text: string, at: number) {
  const words = [...text.matchAll(/\S+/g)]
  const word = words.find((match) => match.index + match[0].length > at) ?? words.at(-1)
  return word ? { start: word.index, end: word.index + word[0].length } : null
}

// Scrolls the app starts. The scroll listener leaves them out when it looks for the reader scrolling away from the voice.
let autoScrollUntil = 0
const autoScroll = () => { autoScrollUntil = performance.now() + 1500 }
const autoScrollEnded = () => { autoScrollUntil = 0 }
const autoScrolling = () => performance.now() < autoScrollUntil

/** The part of the window between the header and the bottom controls. */
function readingBand() {
  const top = document.querySelector('.app-header')?.getBoundingClientRect().bottom ?? 0
  const bars = [...document.querySelectorAll('.dock, .bottom-bar')].map((el) => el.getBoundingClientRect()).filter((r) => r.height > 0)
  return { top: top + 16, bottom: Math.min(window.innerHeight, ...bars.map((r) => r.top)) - 16 }
}
const onScreen = (el: Element) => {
  const band = readingBand()
  const rect = el.getBoundingClientRect()
  return rect.bottom > band.top && rect.top < band.bottom
}
const inBand = (el: Element) => {
  const band = readingBand()
  const rect = el.getBoundingClientRect()
  return rect.top >= band.top && rect.bottom <= band.bottom
}
/** Scrolls only when the element leaves the reading band, then places it a third of the way down. */
function keepInView(el: Element) {
  if (inBand(el)) return
  const band = readingBand()
  autoScroll()
  window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - band.top - (band.bottom - band.top) / 3, behavior: motion() })
}
/**
 * Scrolls the element into the reading band and focuses it. An element that starts above the band, or is taller
 * than it, gets its top aligned under the header, since 'nearest' would align its bottom edge or leave it in place.
 */
function focusElement(el: HTMLElement | null) {
  if (!el) return
  const band = readingBand()
  const rect = el.getBoundingClientRect()
  if (!inBand(el)) autoScroll()
  el.scrollIntoView({ block: rect.top < band.top || rect.height > band.bottom - band.top ? 'start' : 'nearest', behavior: motion() })
  el.focus({ preventScroll: true })
}

export default function Reader() {
  const { state, saving } = useReaderSnapshot()
  const hydrated = useHydrated()
  const supported = useSpeechSupported()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [selection, setSelection] = useState<Anchor[]>([])
  const [selectionAtTop, setSelectionAtTop] = useState(false)
  const [editing, setEditing] = useState<Annotation | null>(null)
  const [deleted, setDeleted] = useState<Deleted[]>([])
  const [playing, setPlayingState] = useState(false)
  const [voiceStarted, setVoiceStarted] = useState(false)
  const [tracking, setTracking] = useState<Tracking | null>(null)
  const [spoken, setSpoken] = useState<Spoken | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [views, setViews] = useState<Record<string, CheckView>>({})
  const [detached, setDetached] = useState(false)
  const [moved, setMoved] = useState(false)
  const [toast, setToast] = useState('')
  /** The Highlighter: while it is on, a drag across words draws a highlight. */
  const [pen, setPen] = useState(false)
  const [drawing, setDrawing] = useState<Anchor[] | null>(null)
  /** The highlight whose bar is open, after a tap on it. */
  const [active, setActive] = useState<Annotation | null>(null)
  /** A highlight just removed from the text, which the toast offers to put back. */
  const [removed, setRemoved] = useState<{ annotation: Annotation; index: number } | null>(null)
  /** Which way the last page turn went, for its motion. */
  const [turn, setTurn] = useState<'next' | 'prev'>('next')
  const stroke = useRef<Stroke | null>(null)
  const frame = useRef(0)
  const narrator = useRef<WebSpeechNarrator | null>(null)
  const playingRef = useRef(false)
  /** Where the reader paused narration. Play picks up there while that passage is still on screen. */
  const pausedAt = useRef<Place | null>(null)
  const articleRef = useRef<HTMLElement>(null)

  const { page, preferences: prefs } = state
  const slices = useMemo(() => slicesForPage(page), [page])
  const chapter = sectionOf(page)!
  const completed = useMemo(() => new Set(state.completed), [state.completed])
  const pagesDone = useMemo(() => new Set(pages.filter((p) => completed.has(pageCheckId(p)))), [completed])
  // The supporting line of every check that shows a result stays underlined, on whichever page it is printed.
  const quotes = useMemo(() => Object.keys(views).filter((id) => state.answers[id] !== undefined && shownIn(prefs.mode, id))
    .flatMap((id) => questionFor(id)?.quote ?? []), [views, state.answers, prefs.mode])
  const canPlay = hydrated && supported
  const footnotes = useMemo(() => slices.flatMap(notesIn), [slices])
  const pageCheck = sectionsWithChecks.has(chapter.id) ? pageQuestion(page) : undefined
  // The saved place a ?page link replaced, offered until the reader moves to another page.
  const returnTo = hydrated && !moved ? readerStore.replacedPlace() : null

  // ---- Position and narration ------------------------------------------------------------------

  const setPlaying = (value: boolean) => { playingRef.current = value; setPlayingState(value) }
  const setPosition = (blockId: string, offset: number, toPage = readerStore.get().page) =>
    readerStore.update((s) => s.page === toPage && s.blockId === blockId && s.offset === offset ? s : { ...s, page: toPage, blockId, offset })
  const updatePrefs = (patch: Partial<Preferences>) => {
    // Word timing belongs to a voice, so a new voice starts without a known tracking mode.
    if (patch.voiceURI !== undefined && patch.voiceURI !== readerStore.get().preferences.voiceURI) setTracking(null)
    readerStore.update((s) => ({ ...s, preferences: { ...s.preferences, ...patch } }))
  }
  const indexOf = (onPage: number, blockId: string) => Math.max(0, slicesForPage(onPage).findIndex((slice) => slice.block.id === blockId))
  const currentIndex = () => indexOf(readerStore.get().page, readerStore.get().blockId)

  const stop = () => {
    narrator.current?.stop()
    setPlaying(false)
    setVoiceStarted(false)
    setSpoken(null)
  }

  /** Pausing keeps the spoken sentence marked, so the reader can see where the voice stopped. */
  const pause = () => {
    const s = readerStore.get()
    pausedAt.current = { page: s.page, blockId: s.blockId, offset: s.offset }
    narrator.current?.stop()
    setPlaying(false)
    setVoiceStarted(false)
    setSpoken((v) => v && { ...v, word: null })
  }

  /** Reads slice `index` of `toPage` aloud from `offset`. Past the last slice, hands over to the end of the page. */
  const play = (toPage: number, index: number, offset?: number) => {
    if (!pages.includes(toPage)) { stop(); setPending(null); setToast('End of the book.'); return }
    const list = slicesForPage(toPage)
    if (index >= list.length) { endOfPage(toPage); return }
    const slice = list[index]
    const { block } = slice
    if (toPage !== readerStore.get().page) {
      noteTurn(toPage)
      setSelection([])
      setMoved(true)
      setDetached(false)
      autoScroll()
      window.scrollTo({ top: 0, behavior: motion() })
    }
    narrator.current ??= new WebSpeechNarrator()
    setPlaying(true)
    setSpoken(null)
    setPending(null)
    // Positions are saved on this page, so words read past a page break count as its last character.
    const place = (at: number) => setPosition(block.id, Math.min(at, slice.end - 1), toPage)
    const from = Math.min(Math.max(offset ?? slice.start, slice.start), slice.end - 1)
    place(from)
    // The voice already read this part at the end of the previous page.
    if (offset !== undefined && offset >= slice.end) { finish(toPage, index, offset); return }
    // A printed page can end mid-sentence. The voice finishes the sentence, and reading picks up after it on the next page.
    const end = slice.endsParagraph ? slice.end : Math.max(slice.end, sentenceAt(block.text, slice.end - 1).end)
    const { rate, voiceURI } = readerStore.get().preferences
    narrator.current.speak(block.text.slice(from, end), rate, voiceURI, {
      onSentence: (start, to) => {
        setVoiceStarted(true)
        setSpoken({ blockId: block.id, sentence: { start: from + start, end: from + to }, word: null })
        place(from + start)
      },
      onWord: (start, to) => {
        setSpoken((s) => ({ blockId: block.id, sentence: s?.blockId === block.id ? s.sentence : null, word: { start: from + start, end: from + to } }))
        place(from + start)
      },
      onTracking: setTracking,
      onEnd: () => finish(toPage, index, end),
      onError: () => { stop(); setToast('Read-aloud stopped. Try another voice in Settings.') },
      // Another tab or the system took the voice. The position stays at the last word, and Play picks up there.
      onInterrupted: () => {
        setPlaying(false)
        setVoiceStarted(false)
        setSpoken(null)
        setToast('Read-aloud stopped.')
      },
    })
  }

  /**
   * After a slice: stop for an unanswered passage check in "After each paragraph" mode, otherwise read on.
   * `readTo` is the block offset the voice reached, which can be past a page break.
   */
  const finish = (fromPage: number, index: number, readTo: number) => {
    const s = readerStore.get()
    const slice = slicesForPage(fromPage)[index]
    const question = slice.endsParagraph ? paragraphQuestions[slice.block.id] : undefined
    if (s.preferences.mode === 'guided' && question && !s.completed.includes(question.id)) stopAt(question.id, { page: fromPage, index: index + 1 })
    // A passage that continues on the next page is the last one on this page.
    else if (!slice.endsParagraph) endOfPage(fromPage, readTo > slice.end ? readTo : undefined)
    else play(fromPage, index + 1)
  }

  /** At the end of a page: stop for its page check, if it has one and questions are on, otherwise read on from `carry` on the next page. */
  const endOfPage = (fromPage: number, carry?: number) => {
    const s = readerStore.get()
    const id = pageCheckId(fromPage)
    // Past the last page there is no next one, and play ends the reading there.
    const then = { page: nextPage(fromPage) ?? Number.POSITIVE_INFINITY, index: 0, offset: carry }
    if (s.preferences.mode !== 'quiet' && pageQuestion(fromPage) && !s.completed.includes(id)) stopAt(id, then)
    else play(then.page, then.index, then.offset)
  }

  const stopAt = (checkId: string, then: Resume) => {
    stop()
    setPending({ checkId, then })
    requestAnimationFrame(() => focusElement(document.getElementById(checkDomId(checkId))))
  }

  /** Remembers the direction of a page turn, and closes what belongs to the page being left. */
  const noteTurn = (toPage: number) => {
    const from = readerStore.get().page
    if (toPage === from) return
    setTurn(pages.indexOf(toPage) > pages.indexOf(from) ? 'next' : 'prev')
    setActive(null)
    setDrawing(null)
  }

  /** Starts narration from a control, so the view follows the voice again. */
  const listen = (toPage: number, index: number, offset?: number) => {
    pausedAt.current = null
    setDetached(false)
    play(toPage, index, offset)
  }

  const togglePlay = () => {
    if (playingRef.current) { pause(); return }
    if (pending) { listen(pending.then.page, pending.then.index, pending.then.offset); return }
    const s = readerStore.get()
    const paused = pausedAt.current
    const block = paused?.page === s.page ? document.getElementById(`block-${paused.blockId}`) : null
    // Glancing away and back keeps the paused word. Reading on to another passage moves the start there.
    const from = paused && block && onScreen(block) ? paused : s
    listen(from.page, indexOf(from.page, from.blockId), from.offset)
  }

  /** Previous or next paragraph, crossing pages at either end. Reads aloud from there if narration is on. */
  const stepParagraph = (delta: -1 | 1) => {
    const s = readerStore.get()
    const slice = slicesForPage(s.page)[currentIndex()]
    const at = blockIndex(slice.block.id)
    // Previous restarts the current paragraph first, like a track in an audio player. A paragraph that began on the
    // previous page restarts there.
    const restart = delta < 0 && (slice.continued || s.offset > slice.start + 30)
    const block = blocks[Math.max(0, restart ? at : at + delta)]
    if (!block) return
    const index = indexOf(block.page, block.id)
    pausedAt.current = null
    if (playingRef.current) { listen(block.page, index); return }
    if (block.page !== s.page) { goTo(block.page, { blockId: block.id }); return }
    setPending(null)
    setPosition(block.id, slicesForPage(block.page)[index].start)
    autoScroll()
    document.getElementById(`block-${block.id}`)?.scrollIntoView({ block: 'start', behavior: motion() })
  }

  const setRate = (rate: number) => {
    updatePrefs({ rate })
    if (playingRef.current) play(readerStore.get().page, currentIndex(), readerStore.get().offset)
  }

  /** Shows a printed page, at its top or at a passage. */
  const goTo = (toPage: number, { blockId, offset, focus = false }: Target = {}) => {
    if (!pages.includes(toPage)) return
    noteTurn(toPage)
    stop()
    pausedAt.current = null
    setPending(null)
    setSelection([])
    setMoved(true)
    changePanel(null)
    const list = slicesForPage(toPage)
    const slice = list.find((s) => s.block.id === blockId) ?? list[0]
    setPosition(slice.block.id, offset ?? slice.start, toPage)
    requestAnimationFrame(() => {
      const block = blockId ? document.getElementById(`block-${blockId}`) : null
      // The first text at or after the offset that is on screen, since table separators are hidden.
      const target = offset === undefined || !block ? block
        : [...block.querySelectorAll<HTMLElement>('[data-offset]')].find((el) => Number(el.dataset.offset) >= offset && el.getClientRects().length > 0) ?? block
      autoScroll()
      if (target) target.scrollIntoView({ block: offset === undefined ? 'start' : 'center', behavior: motion() })
      else window.scrollTo({ top: 0, behavior: motion() })
      if (focus) (block ?? document.getElementById(`block-${list[0].block.id}`))?.focus({ preventScroll: true })
    })
  }
  const turnPage = (delta: -1 | 1) => {
    const to = delta > 0 ? nextPage(page) : prevPage(page)
    if (to !== undefined) goTo(to, { focus: true })
  }

  // ---- Checks ----------------------------------------------------------------------------------

  const setView = (id: string, view?: CheckView) => setViews((v) => {
    const next = { ...v }
    if (view) next[id] = view
    else delete next[id]
    return next
  })
  const complete = (id: string, answer?: string) => readerStore.update((s) => ({
    ...s, completed: s.completed.includes(id) ? s.completed : [...s.completed, id],
    answers: answer === undefined ? s.answers : { ...s.answers, [id]: answer },
  }))

  const answer = (question: Question, choice: number) => {
    complete(question.id, question.options[choice])
    setView(question.id, 'fresh')
    requestAnimationFrame(() => focusElement(document.getElementById(`${checkDomId(question.id)}-continue`)))
  }

  /** Moves on from a check: resumes narration that stopped here, or moves focus to what follows. */
  const proceed = (question: Question) => {
    setView(question.id)
    if (pending?.checkId === question.id) { listen(pending.then.page, pending.then.index, pending.then.offset); return }
    if (question.id.startsWith('page:')) {
      // The voice is reading, or waiting at another check: the page and the reader's place stay as they are.
      if (playingRef.current || pending) {
        requestAnimationFrame(() => document.getElementById(`${checkDomId(question.id)}-show`)?.focus({ preventScroll: true }))
        return
      }
      const from = pageOfCheck(question.id)
      const next = from === undefined ? undefined : nextPage(from)
      if (next === undefined) { setToast('End of the book.'); return }
      goTo(next, { focus: true })
      return
    }
    const index = slices.findIndex((s) => s.block.id === question.id.slice('paragraph:'.length))
    const next = slices[index + 1]
    if (next) setPosition(next.block.id, next.start)
    requestAnimationFrame(() => {
      const pageCheck = document.getElementById(checkDomId(pageCheckId(page)))
      focusElement(next ? document.getElementById(`block-${next.block.id}`) : pageCheck?.dataset.state === 'open' ? pageCheck : document.getElementById('next-page'))
    })
  }

  const skip = (question: Question) => { complete(question.id); proceed(question) }
  const show = (question: Question) => {
    setView(question.id, 'review')
    requestAnimationFrame(() => document.getElementById(checkDomId(question.id))?.focus({ preventScroll: true }))
  }
  const hide = (question: Question) => {
    setView(question.id)
    requestAnimationFrame(() => document.getElementById(`${checkDomId(question.id)}-show`)?.focus({ preventScroll: true }))
  }
  const questionsOn = () => {
    updatePrefs({ mode: 'guided' })
    requestAnimationFrame(() => {
      const id = checkDomId(pageCheckId(page))
      const collapsed = document.getElementById(`${id}-show`)
      if (collapsed) collapsed.focus()
      else focusElement(document.getElementById(id))
    })
  }

  /** The check that 1, 2, 3 or Enter act on: the focused one, then the one narration stopped at, then the first on screen. */
  const activeCheck = (want: 'open' | 'fresh') => {
    const focused = document.activeElement?.closest<HTMLElement>('[data-check]') ?? null
    const stopped = pending ? document.getElementById(checkDomId(pending.checkId)) : null
    const visible = [...document.querySelectorAll<HTMLElement>('[data-check]')].filter(onScreen)
    const card = [focused, stopped, ...visible].find((el) => el?.dataset.state === want)
    return card ? questionFor(card.dataset.check!) : undefined
  }

  /** Everything a check card shows. Its handlers are passed separately and take the question. */
  const checkProps = (question: Question, band = false) => {
    const chosen = state.answers[question.id]
    const quote = question.quote
    // Name a page when the supporting line is printed on another one, or starts on an earlier one.
    const printed = quote ? slices.filter((s) => s.block.id === quote.blockId && s.start < quote.end && s.end > quote.start) : []
    const quoteHint = !quote || printed.some((s) => s.start <= quote.start) ? ''
      : `${printed.length ? ', which starts' : ''} on page ${pageLabel(pageAt(quote.blockId, quote.start))}`
    return {
      question, band, label: `Page ${pageLabel(page)} question`, done: completed.has(question.id), view: views[question.id],
      choice: chosen === undefined ? -1 : question.options.indexOf(chosen), quoteHint,
      quoteText: quote ? readableQuote(blockText(quote.blockId).slice(quote.start, quote.end)) : '',
    }
  }

  // ---- Highlights and notes --------------------------------------------------------------------

  const changePanel = (next: Panel | null) => {
    setPanel(next)
    if (next !== 'notes') setDeleted([])
  }
  const openPanel = (next: Panel) => {
    stop()
    setSelection([])
    changePanel(next)
  }

  const clearSelection = () => {
    setSelection([])
    window.getSelection()?.removeAllRanges()
  }

  /** Converts the browser selection into block offsets, one anchor per passage it touches. */
  const captureSelection = () => {
    if (panel || editing) return
    const selected = window.getSelection()
    if (!selected || selected.isCollapsed || !selected.rangeCount) { setSelection((s) => s.length ? [] : s); return }
    const range = selected.getRangeAt(0)
    const anchors: Anchor[] = []
    articleRef.current?.querySelectorAll<HTMLElement>('[data-passage]').forEach((element) => {
      if (!range.intersectsNode(element)) return
      const block = blockById(element.dataset.passage!)!
      const base = Number(element.dataset.start)
      const offsetOf = (node: Node, at: number) => {
        const prefix = document.createRange()
        prefix.selectNodeContents(element)
        prefix.setEnd(node, at)
        return base + prefix.toString().length
      }
      // Spaces and hidden table separators at either end are not part of what the reader selected.
      const { start, end } = trimRange(block.text, {
        start: element.contains(range.startContainer) ? offsetOf(range.startContainer, range.startOffset) : base,
        end: element.contains(range.endContainer) ? offsetOf(range.endContainer, range.endOffset) : Number(element.dataset.end),
      })
      if (end > start) anchors.push({ blockId: block.id, start, end, quote: block.text.slice(start, end) })
    })
    setSelection(anchors)
    // Near the bottom controls the toolbar would cover the selection, so it moves under the header.
    if (anchors.length) setSelectionAtTop(range.getBoundingClientRect().bottom > readingBand().bottom - 46)
    if (anchors.length && playingRef.current) stop()
  }

  /** Reads aloud from the start of the sentence where the selection begins. */
  const readFromSelection = () => {
    const { blockId, start } = selection[0]
    const index = indexOf(page, blockId)
    const slice = slices[index]
    clearSelection()
    listen(page, index, Math.max(slice.start, sentenceAt(slice.block.text, start).start))
  }

  /** Focus after saving or closing the editor: the item in Notes, which opens again, or the passage if focus was lost with the toolbar. */
  const refocus = (annotation: Annotation) => requestAnimationFrame(() => {
    if (panel === 'notes') document.querySelector<HTMLElement>(`[data-annotation="${annotation.id}"] .note-edit`)?.focus()
    else if (!document.activeElement || document.activeElement === document.body) document.getElementById(`block-${annotation.anchors[0].blockId}`)?.focus({ preventScroll: true })
  })

  const saveAnnotation = (annotation: Annotation) => {
    const existing = readerStore.get().annotations.some((a) => a.id === annotation.id)
    // The style chosen here becomes the style of the next new highlight.
    readerStore.update((s) => ({
      ...s, preferences: { ...s.preferences, highlightStyle: annotation.color },
      annotations: existing ? s.annotations.map((a) => a.id === annotation.id ? annotation : a) : [...s.annotations, annotation],
    }))
    setEditing(null)
    clearSelection()
    setToast(annotation.note ? 'Note saved.' : existing ? 'Saved.' : 'Highlighted.')
    refocus(annotation)
  }
  const closeEditor = (annotation: Annotation) => {
    setEditing(null)
    refocus(annotation)
  }

  /** Deletes at once and leaves Undo in its place in Notes until Notes closes. */
  const deleteAnnotation = (annotation: Annotation) => {
    const index = readerStore.get().annotations.findIndex((a) => a.id === annotation.id)
    readerStore.update((s) => ({ ...s, annotations: s.annotations.filter((a) => a.id !== annotation.id) }))
    setDeleted((d) => [...d, { annotation, index: Math.max(0, index) }])
    requestAnimationFrame(() => document.getElementById(`undo-${annotation.id}`)?.focus())
  }
  const undoDelete = (annotation: Annotation) => {
    const index = deleted.find((d) => d.annotation.id === annotation.id)?.index ?? 0
    readerStore.update((s) => s.annotations.some((a) => a.id === annotation.id) ? s
      : { ...s, annotations: [...s.annotations.slice(0, index), annotation, ...s.annotations.slice(index)] })
    setDeleted((d) => d.filter((x) => x.annotation.id !== annotation.id))
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-annotation="${annotation.id}"] button`)?.focus())
  }

  /** A note on a paragraph opens the highlight already there, with its own style, or starts one in the reader's last style. */
  const noteOnSlice = (slice: PageSlice) => {
    stop()
    const existing = readerStore.get().annotations.findLast((a) => a.anchors.some((x) => x.blockId === slice.block.id && x.start < slice.end && x.end > slice.start))
    setEditing(existing ?? makeAnnotation([{ blockId: slice.block.id, start: slice.start, end: slice.end, quote: slice.block.text.slice(slice.start, slice.end) }], prefs.highlightStyle))
  }

  // ---- Highlighter -----------------------------------------------------------------------------

  const togglePen = () => {
    setPen((on) => !on)
    setActive(null)
    clearSelection()
  }

  /** Whole words from one point to another on this page, in reading order, one anchor per block. */
  const strokeAnchors = (a: Point, b: Point): Anchor[] => {
    const ia = blockIndex(a.blockId)
    const ib = blockIndex(b.blockId)
    const [from, to] = ia < ib || (ia === ib && a.offset <= b.offset) ? [a, b] : [b, a]
    const first = wordAt(blockText(from.blockId), from.offset)
    const last = wordAt(blockText(to.blockId), to.offset)
    if (!first || !last) return []
    const lo = blockIndex(from.blockId)
    const hi = blockIndex(to.blockId)
    return slices.flatMap((slice) => {
      const i = blockIndex(slice.block.id)
      if (i < lo || i > hi) return []
      const { start, end } = trimRange(slice.block.text, {
        start: Math.max(slice.start, i === lo ? first.start : slice.start),
        end: Math.min(slice.end, i === hi ? last.end : slice.end),
      })
      return end > start ? [{ blockId: slice.block.id, start, end, quote: slice.block.text.slice(start, end) }] : []
    })
  }
  const annotationAt = (point: Point) => readerStore.get().annotations
    .findLast((a) => a.anchors.some((x) => x.blockId === point.blockId && x.start <= point.offset && point.offset < x.end))

  const openHighlight = (annotation: Annotation) => {
    clearSelection()
    setActive(annotation)
  }
  const addHighlight = (anchors: Anchor[]) => {
    const annotation = makeAnnotation(anchors, readerStore.get().preferences.highlightStyle)
    readerStore.update((s) => ({ ...s, annotations: [...s.annotations, annotation] }))
    setRemoved(null)
    setToast('Highlighted. Tap it to change or remove it.')
  }
  const restyle = (annotation: Annotation, color: HighlightStyle) => {
    const next = { ...annotation, color }
    readerStore.update((s) => ({
      ...s, preferences: { ...s.preferences, highlightStyle: color },
      annotations: s.annotations.map((a) => a.id === annotation.id ? next : a),
    }))
    setActive(next)
  }
  const removeHighlight = (annotation: Annotation) => {
    const index = readerStore.get().annotations.findIndex((a) => a.id === annotation.id)
    readerStore.update((s) => ({ ...s, annotations: s.annotations.filter((a) => a.id !== annotation.id) }))
    setActive(null)
    setRemoved({ annotation, index: Math.max(0, index) })
    setToast('Highlight removed.')
  }
  const undoRemove = () => {
    if (!removed) return
    const { annotation, index } = removed
    readerStore.update((s) => s.annotations.some((a) => a.id === annotation.id) ? s
      : { ...s, annotations: [...s.annotations.slice(0, index), annotation, ...s.annotations.slice(index)] })
    setRemoved(null)
    setToast('Highlight restored.')
  }

  // A drag across the text draws. With touch, a drag that starts sideways draws and one that starts up or down
  // scrolls, since the text allows vertical panning only (see the data-pen styles).
  const onPenDown = (event: React.PointerEvent<HTMLElement>) => {
    if (!pen || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    const target = event.target as Element
    if (!target.closest('.passage') || target.closest('button, a, input, select, textarea')) return
    const at = pointAt(event.clientX, event.clientY, articleRef.current)
    if (!at) return
    if (event.pointerType === 'mouse') event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    stroke.current = { pointerId: event.pointerId, from: at, to: at, x: event.clientX, y: event.clientY, moved: false }
    setActive(null)
  }
  const onPenMove = (event: React.PointerEvent<HTMLElement>) => {
    const current = stroke.current
    if (!current || current.pointerId !== event.pointerId) return
    if (!current.moved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 6) return
    current.moved = true
    const at = pointAt(event.clientX, event.clientY, articleRef.current)
    if (at) current.to = at
    frame.current ||= requestAnimationFrame(() => {
      frame.current = 0
      if (stroke.current) setDrawing(strokeAnchors(stroke.current.from, stroke.current.to))
    })
  }
  const onPenUp = (event: React.PointerEvent<HTMLElement>) => {
    const current = stroke.current
    if (!current || current.pointerId !== event.pointerId) return
    stroke.current = null
    setDrawing(null)
    // A tap on a highlight opens it. A tap anywhere else marks the word under it.
    const hit = !current.moved ? annotationAt(current.from) : undefined
    if (hit) { openHighlight(hit); return }
    const anchors = strokeAnchors(current.from, current.to)
    if (anchors.length) addHighlight(anchors)
  }
  const onPenCancel = () => {
    stroke.current = null
    setDrawing(null)
  }
  /** Without the Highlighter, a tap on a highlight opens its bar. */
  const onTextClick = (event: React.MouseEvent<HTMLElement>) => {
    if (pen || !window.getSelection()?.isCollapsed) return
    const id = (event.target as Element).closest<HTMLElement>('[data-annotation]')?.dataset.annotation
    const hit = id ? readerStore.get().annotations.find((a) => a.id === id) : undefined
    if (hit) openHighlight(hit)
  }

  // ---- Effects ---------------------------------------------------------------------------------

  // The inline script in layout.tsx sets the theme before paint. This keeps it current, and restores it after the dev-mode remount.
  useLayoutEffect(() => {
    if (!hydrated) return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => { document.documentElement.dataset.theme = prefs.theme === 'system' ? (media.matches ? 'night' : 'paper') : prefs.theme }
    apply()
    if (prefs.theme !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [hydrated, prefs.theme])

  // The layout script sets these before paint. These keep them current.
  useLayoutEffect(() => {
    if (!hydrated) return
    const root = document.documentElement
    root.dataset.font = prefs.font
    root.dataset.contents = prefs.contentsOpen ? 'open' : 'closed'
  }, [hydrated, prefs.font, prefs.contentsOpen])
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-pen', pen) }, [pen])

  // Returning readers land on their saved paragraph before the page shows. A ?page link has been applied by now,
  // so it leaves the address bar, and a bookmark made later opens the saved place.
  useLayoutEffect(() => {
    if (!hydrated) return
    window.history.scrollRestoration = 'manual'
    const url = new URL(window.location.href)
    if (url.searchParams.has('page')) {
      url.searchParams.delete('page')
      window.history.replaceState(null, '', url)
    }
    const { page: saved, blockId } = readerStore.get()
    if (blockId !== slicesForPage(saved)[0].block.id) document.getElementById(`block-${blockId}`)?.scrollIntoView({ block: 'start' })
    // Set by the inline script in layout.tsx, which hides the default page until this one is in place.
    document.documentElement.removeAttribute('data-restoring')
  }, [hydrated])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => { setToast(''); setRemoved(null) }, removed ? 7000 : 4000)
    return () => clearTimeout(timer)
  }, [toast, removed])

  // Escape puts the Highlighter down and closes a highlight's bar, whatever the shortcut setting.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return
      setActive(null)
      setPen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const voice = narrator
    return () => voice.current?.stop()
  }, [])

  // Keep the spoken word in view while the reader follows it. Once they have moved away, following waits until the
  // voice reaches what is on screen, or they choose to go back.
  const follow = useEffectEvent(() => {
    const el = document.querySelector('.spoken-word') ?? document.querySelector('.spoken-sentence')
    if (!el) return
    if (detached) {
      if (inBand(el)) requestAnimationFrame(() => setDetached(false))
      return
    }
    if (document.activeElement?.closest('[data-check], .selection-bar, dialog')) return
    keepInView(el)
  })
  useEffect(() => {
    if (spoken && playing) follow()
  }, [spoken, playing, detached])

  // A scroll the app did not start, or focus moving away from the voice, means the reader has moved away from it.
  useEffect(() => {
    const onScroll = () => { if (playingRef.current && !autoScrolling()) setDetached(true) }
    const onFocus = (event: FocusEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (!playingRef.current || !target || target.closest('.dock, .bottom-bar, .back-to-voice')) return
      if (target.closest(`[id="block-${readerStore.get().blockId}"]`)) return
      setDetached(true)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('scrollend', autoScrollEnded)
    document.addEventListener('focusin', onFocus)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('scrollend', autoScrollEnded)
      document.removeEventListener('focusin', onFocus)
    }
  }, [])

  // Silent readers: when the saved paragraph scrolls out of view, the first paragraph on screen becomes the position.
  const scrolled = useEffectEvent(() => {
    if (playingRef.current || selection.length || !hydrated) return
    const s = readerStore.get()
    const current = document.getElementById(`block-${s.blockId}`)
    if (current && onScreen(current)) return
    const first = [...(articleRef.current?.querySelectorAll<HTMLElement>('[data-passage]') ?? [])].find(onScreen)
    if (first?.dataset.passage) setPosition(first.dataset.passage, Number(first.dataset.start))
  })
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onScroll = () => { clearTimeout(timer); timer = setTimeout(() => scrolled(), 200) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(timer) }
  }, [])

  const selectionChanged = useEffectEvent(() => captureSelection())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onChange = () => { clearTimeout(timer); timer = setTimeout(() => selectionChanged(), 250) }
    document.addEventListener('selectionchange', onChange)
    return () => { document.removeEventListener('selectionchange', onChange); clearTimeout(timer) }
  }, [])

  // Single-key shortcuts. Settings can turn them off, for speech input and for anyone who presses keys by accident.
  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!prefs.shortcuts || event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey || panel || editing) return
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('input, textarea, select, [contenteditable="true"], dialog')) return
    const onControl = !!target?.closest('button, a[href], summary')
    const key = event.key
    if (key === ' ' || key === 'k' || key === 'K') {
      if (onControl || !canPlay) return
      event.preventDefault()
      togglePlay()
    } else if ((key === 'ArrowLeft' || key === 'ArrowRight') && playingRef.current) {
      event.preventDefault()
      stepParagraph(key === 'ArrowLeft' ? -1 : 1)
    } else if (key === '[' || key === ']') {
      turnPage(key === '[' ? -1 : 1)
    } else if (/^[1-9]$/.test(key)) {
      // On a control, a digit answers only inside a check, so a key pressed on a header or dock button changes nothing.
      if (onControl && !target?.closest('[data-check]')) return
      const question = activeCheck('open')
      if (!question || Number(key) > question.options.length) return
      event.preventDefault()
      answer(question, Number(key) - 1)
    } else if (key === 'Enter') {
      const question = onControl ? undefined : activeCheck('fresh')
      if (!question) return
      event.preventDefault()
      proceed(question)
    } else if (key === 'n' || key === 'N') {
      event.preventDefault()
      openPanel('notes')
    } else if (key === '?') {
      event.preventDefault()
      openPanel('shortcuts')
    }
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => shortcut(event)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // ---- View ------------------------------------------------------------------------------------

  const status = !hydrated ? '' : !supported ? 'Read-aloud is not available in this browser.'
    : playing ? (!voiceStarted ? 'Starting' : tracking === 'word' ? 'Word by word' : tracking === 'sentence' ? 'Sentence by sentence' : 'Reading aloud')
      : pending && shownIn(prefs.mode, pending.checkId) ? 'Stopped for a question' : 'Read aloud'
  const playLabel = playing ? 'Pause narration' : 'Play narration'
  const playIcon = playing ? <Pause size={20} fill="currentColor" aria-hidden="true" /> : <Play size={20} fill="currentColor" aria-hidden="true" />
  const selectionEnd = selection.length > 0 && !editing && !panel ? selection.at(-1)!.blockId : null
  // In page order right after the selected text, so it is the next Tab stop. It is drawn fixed above the controls.
  const selectionBar = <div className={selectionAtTop ? 'selection-bar is-top' : 'selection-bar'} role="toolbar" aria-label="Selected text" onMouseDown={(event) => event.preventDefault()}>
    <button className="selection-icon" aria-label="Read aloud from here" title="Read aloud from here" disabled={!canPlay} onClick={readFromSelection}><Play size={18} aria-hidden="true" /></button>
    <button onClick={() => saveAnnotation(makeAnnotation(selection, prefs.highlightStyle))}><Highlighter size={18} aria-hidden="true" />Highlight</button>
    <button onClick={() => { stop(); setEditing(makeAnnotation(selection, prefs.highlightStyle)) }}><NotebookPen size={18} aria-hidden="true" />Add note</button>
    <button className="selection-icon" aria-label="Clear selection" onClick={clearSelection}><X size={18} aria-hidden="true" /></button>
  </div>

  const activeEnd = active && !editing && !panel ? active.anchors.findLast((a) => slices.some((s) => s.block.id === a.blockId))?.blockId : null
  const highlightBar = active && <div className="selection-bar highlight-bar" role="toolbar" aria-label="Highlight" onMouseDown={(event) => event.preventDefault()}>
    {HIGHLIGHT_STYLES.map((style) => <button key={style} className="style-swatch" aria-label={STYLE_NAMES[style]} aria-pressed={active.color === style}
      onClick={() => restyle(active, style)}><span className={`hl hl-${style}`}>Aa</span></button>)}
    <button aria-label={active.note ? 'Edit note' : 'Add note'} onClick={() => { const annotation = active; setActive(null); stop(); setEditing(annotation) }}>
      <NotebookPen size={18} aria-hidden="true" /><span className="bar-text">{active.note ? 'Edit note' : 'Add note'}</span></button>
    <button aria-label="Remove highlight" onClick={() => removeHighlight(active)}><Trash2 size={18} aria-hidden="true" /><span className="bar-text">Remove</span></button>
    <button className="selection-icon" aria-label="Close" onClick={() => setActive(null)}><X size={18} aria-hidden="true" /></button>
  </div>
  const penTools = (where: string) => <div className={`pen-tools pen-tools-${where}`} role="toolbar" aria-label="Highlighter">
    <span className="pen-hint"><Highlighter size={17} aria-hidden="true" /><span>Drag across words</span></span>
    {HIGHLIGHT_STYLES.map((style) => <button key={style} className="style-swatch" aria-label={`New highlights in ${STYLE_NAMES[style]}`}
      aria-pressed={prefs.highlightStyle === style} onClick={() => updatePrefs({ highlightStyle: style })}><span className={`hl hl-${style}`}>Aa</span></button>)}
    <button className="pen-done" onClick={() => setPen(false)}>Done</button>
  </div>
  const toggleContents = () => {
    if (window.matchMedia('(min-width: 1200px)').matches) updatePrefs({ contentsOpen: !prefs.contentsOpen })
    else openPanel('contents')
  }
  // The text the voice and the page show, plus the highlight being drawn.
  const shownAnnotations = drawing?.length
    ? [...state.annotations, { ...makeAnnotation(drawing, prefs.highlightStyle), id: DRAWING }]
    : state.annotations

  return <div className="app">
    <a className="skip-link" href="#reader">Skip to the text</a>
    <header className="app-header">
      <div className="header-row">
        <span className="wordmark">{APP_NAME}</span>
        <span className="header-page">Page {pageLabel(page)}</span>
        <div className="header-actions">
          <button className="header-btn header-contents" aria-expanded={prefs.contentsOpen} onClick={toggleContents}><List size={18} aria-hidden="true" /><span className="header-btn-text">Contents</span></button>
          <button className="header-btn header-pen" aria-pressed={pen} onClick={togglePen}><Highlighter size={18} aria-hidden="true" /><span className="header-btn-text">Highlighter</span></button>
          <button className="header-btn" aria-label="Notes" onClick={() => openPanel('notes')}><NotebookPen size={18} aria-hidden="true" /><span className="header-btn-text">Notes</span></button>
          <button className="header-btn header-settings" aria-label="Settings" onClick={() => openPanel('settings')}><Settings size={18} aria-hidden="true" /><span className="header-btn-text">Settings</span></button>
          <button className="icon-btn header-keys" aria-label="Keyboard shortcuts" onClick={() => openPanel('shortcuts')}>?</button>
        </div>
      </div>
      <section className="listen-row" aria-label="Read aloud">
        <button className="listen-btn" aria-label={playLabel} aria-describedby="read-aloud-status" disabled={!canPlay} onClick={togglePlay}>
          {playing ? <Pause size={16} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" aria-hidden="true" />}
          <span>{playing ? 'Pause' : 'Listen'}</span>
        </button>
        <button className="icon-btn" aria-label="Previous paragraph" onClick={() => stepParagraph(-1)}><SkipBack size={17} aria-hidden="true" /></button>
        <button className="icon-btn" aria-label="Next paragraph" onClick={() => stepParagraph(1)}><SkipForward size={17} aria-hidden="true" /></button>
        <div className="speeds" role="group" aria-label="Reading speed">
          {RATES.map((rate) => <button key={rate} className="speed" aria-pressed={prefs.rate === rate} onClick={() => setRate(rate)}>{rate}×</button>)}
        </div>
        <p className="dock-status" id="read-aloud-status">{status}</p>
        {pen && penTools('row')}
      </section>
    </header>

    <div className="layout">
      <div className="rail">
        <div className="rail-inner">
          <button className="icon-btn rail-close" aria-label="Hide contents" onClick={() => updatePrefs({ contentsOpen: false })}><PanelLeftClose size={18} aria-hidden="true" /></button>
          <Contents page={page} done={pagesDone} onPage={(p) => goTo(p, { focus: true })} onSource={() => openPanel('source')} />
        </div>
      </div>

      <main id="reader" className="column" tabIndex={-1}>
        <header className="chapter-head">
          {chapter.label && <p className="label">{chapter.label}</p>}
          <h1 className="headline">{chapter.title}</h1>
          {page === chapter.firstPage && <ChapterEmblem key={chapter.id} sectionId={chapter.id} />}
        </header>
        {saving === 'session' && <p className="notice" role="status">This browser is not saving. Progress and notes will be lost when this page closes.</p>}
        {hydrated && !supported && <p className="notice voice-notice">Read-aloud is not available in this browser.</p>}
        {returnTo && returnTo.page !== page && <p className="notice return-notice">
          Your saved place is page {pageLabel(returnTo.page)}.
          <button className="btn-text" onClick={() => goTo(returnTo.page, { blockId: returnTo.blockId, offset: returnTo.offset, focus: true })}>Go to page {pageLabel(returnTo.page)}</button>
        </p>}

        <article ref={articleRef} className="page" aria-label={`Page ${pageLabel(page)}`}
          style={{ '--reading-size': `${prefs.fontSize}px` } as React.CSSProperties}
          onPointerDown={onPenDown} onPointerMove={onPenMove} onPointerCancel={onPenCancel} onClick={onTextClick}
          onPointerUp={(event) => { onPenUp(event); if (!pen) setTimeout(captureSelection, 0) }} onKeyUp={captureSelection}>
          <div className="turn" key={page} data-turn={turn}>
          {/* On phones the header shows the page, so there this is for screen readers only. */}
          <div className="running-head" role="doc-pagebreak" aria-label={`Page ${pageLabel(page)}`}><span className="folio">{pageLabel(page)}</span></div>

          {slices.map((slice, index) => {
            const question = prefs.mode === 'guided' && slice.endsParagraph ? paragraphQuestions[slice.block.id] : undefined
            const n = index + 1
            const table = slice.block.kind === 'table'
            // As in the printed book, a paragraph opens with an indent, except the first in a chapter and one that runs on from the page before.
            const indented = slice.block.kind === 'paragraph' && !slice.continued && slice.block.id !== chapter.blocks[0].id
            return <Fragment key={slice.block.id}>
              <div className="passage-block" id={`block-${slice.block.id}`} tabIndex={-1}>
                {slice.continued && <p className="continuation">Continued from page {pageLabel(prevPage(page)!)}</p>}
                <p className={`passage kind-${slice.block.kind}${indented ? ' is-indented' : ''}`} data-passage={slice.block.id} data-start={slice.start} data-end={slice.end}
                  role={table ? 'table' : undefined} aria-label={table ? 'Resentment inventory' : undefined}>
                  <PassageText slice={slice} annotations={shownAnnotations} spoken={spoken} quotes={quotes} footnotes={prefs.footnotes} />
                </p>
                {selectionEnd === slice.block.id && selectionBar}
                {activeEnd === slice.block.id && highlightBar}
                {!slice.endsParagraph && <p className="continuation">Continues on page {pageLabel(nextPage(page)!)}</p>}
                <div className="passage-tools">
                  <button className="icon-btn" aria-label={`Read aloud from paragraph ${n}`} title="Read aloud from here" disabled={!canPlay} onClick={() => listen(page, index)}><Play size={16} aria-hidden="true" /></button>
                  <button className="icon-btn" aria-label={`Add a note to paragraph ${n}`} title="Add a note" onClick={() => noteOnSlice(slice)}><NotebookPen size={16} aria-hidden="true" /></button>
                </div>
              </div>
              {question && <CheckCard {...checkProps(question)} onAnswer={answer} onContinue={proceed} onSkip={skip} onShow={show} onHide={hide} />}
            </Fragment>
          })}

          {prefs.footnotes && footnotes.length > 0 && <aside className="footnotes" aria-label="Footnotes">
            {footnotes.map((note) => <p key={note.at} className="footnote"><span aria-hidden="true">* </span>{note.text}</p>)}
          </aside>}

          {!pageCheck ? <p className="checks-off">Questions for this chapter are not written yet.</p>
            : prefs.mode === 'quiet'
              ? <p className="checks-off">Questions are off. <button className="btn-text" onClick={questionsOn}>Turn questions on</button></p>
              : <CheckCard {...checkProps(pageCheck, true)} onAnswer={answer} onContinue={proceed} onSkip={skip} onShow={show} onHide={hide} />}
          </div>

          <nav className="page-nav" aria-label="Page">
            <button className="btn-secondary" disabled={page === firstPage} onClick={() => turnPage(-1)}><ArrowLeft size={18} aria-hidden="true" />Previous page</button>
            <button className="btn" id="next-page" disabled={page === lastPage} onClick={() => turnPage(1)}>Next page<ArrowRight size={18} aria-hidden="true" /></button>
          </nav>
        </article>
      </main>
    </div>

    <section className={pen ? 'bottom-bar is-pen' : 'bottom-bar'} aria-label="Reading controls">
      {pen && penTools('bar')}
      <button className="icon-btn" aria-label="Contents" onClick={() => openPanel('contents')}><List size={22} aria-hidden="true" /></button>
      <button className="icon-btn" aria-label="Highlighter" aria-pressed={pen} onClick={togglePen}><Highlighter size={22} aria-hidden="true" /></button>
      <button className="icon-btn" aria-label="Previous paragraph" onClick={() => stepParagraph(-1)}><SkipBack size={22} aria-hidden="true" /></button>
      <button className="play" aria-label={playLabel} aria-describedby="read-aloud-status" disabled={!canPlay} onClick={togglePlay}>{playIcon}</button>
      <button className="icon-btn" aria-label="Next paragraph" onClick={() => stepParagraph(1)}><SkipForward size={22} aria-hidden="true" /></button>
      <button className="icon-btn text-settings" aria-label="Settings" onClick={() => openPanel('settings')}>Aa</button>
    </section>

    {playing && detached && <button className="btn-secondary back-to-voice" onClick={() => setDetached(false)}>Go to the spoken text</button>}

    {panel && !editing && <Modal key={panel} title={PANEL_TITLES[panel]} wide={panel === 'notes'} onClose={() => changePanel(null)}>
      {panel === 'contents' && <Contents page={page} done={pagesDone} onPage={(p) => goTo(p, { focus: true })} onSource={() => changePanel('source')} heading={false} />}
      {panel === 'settings' && <SettingsPanel prefs={prefs} onChange={(patch) => patch.rate ? setRate(patch.rate) : updatePrefs(patch)} />}
      {panel === 'notes' && <NotesList annotations={state.annotations} unreadable={state.unreadable} deleted={deleted}
        onEdit={setEditing} onDelete={deleteAnnotation} onUndo={undoDelete}
        onGo={(a) => goTo(pageAt(a.anchors[0].blockId, a.anchors[0].start), { blockId: a.anchors[0].blockId, offset: a.anchors[0].start, focus: true })} />}
      {panel === 'source' && <SourcePanel />}
      {panel === 'shortcuts' && <ShortcutsPanel enabled={prefs.shortcuts} />}
    </Modal>}
    {editing && <NoteEditor key={editing.id} annotation={editing} onSave={saveAnnotation} onClose={() => closeEditor(editing)} />}

    <div className={`toast${toast ? ' is-visible' : ''}${toast && removed ? ' has-action' : ''}`} role="status" aria-live="polite">
      {toast}{toast && removed && <button className="toast-action" onClick={undoRemove}>Undo</button>}
    </div>
  </div>
}
