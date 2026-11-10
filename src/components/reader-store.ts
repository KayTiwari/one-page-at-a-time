'use client'

import { useSyncExternalStore } from 'react'
import { pageFromLabel, pages, slicesForPage } from '@/core/content/pages'
import { rankVoices, WebSpeechNarrator } from '@/core/narration/web-speech'
import { decodeState, encodeState, initialState, STORAGE_KEY, type ReaderState } from '@/core/storage'

/**
 * Saved reading state lives outside React so narration callbacks always read the latest value, and so the
 * server and hydration render the default page before the browser-only state takes over.
 *
 * Several tabs can be open at once. Each keeps its own reading position and shares everything else: before
 * every write a tab takes in what another tab saved (notes, answers, settings), and it follows their writes
 * as they happen, so a stale tab never writes over newer notes.
 */
type Snapshot = { state: ReaderState; saving: 'saved' | 'session' }
export type Place = { page: number; blockId: string; offset: number }

const SERVER: Snapshot = { state: initialState, saving: 'saved' }
const listeners = new Set<() => void>()
let snapshot: Snapshot | null = null
let persist = true
/** The saved text as this tab last read or wrote it. Anything else in storage came from another tab. */
let lastSaved: string | null = null
/** The saved place that a ?page link replaced on load. */
let replaced: Place | null = null

const read = () => window.localStorage.getItem(STORAGE_KEY)
const notify = () => listeners.forEach((listener) => listener())

function load(): Snapshot {
  let state: ReaderState
  try {
    lastSaved = read()
    state = decodeState(lastSaved)
  } catch {
    // Blocked storage or data this build cannot read: leave it untouched and keep this session in memory.
    persist = false
    state = structuredClone(initialState)
  }
  // A ?page=N link opens that page in place of the saved one. The reader removes it from the address bar once
  // applied, so a later bookmark opens the saved place.
  const linked = pageFromLabel(new URLSearchParams(window.location.search).get('page') ?? '')
  if (linked !== undefined && pages.includes(linked) && linked !== state.page) {
    const moved = state.page !== initialState.page || state.blockId !== initialState.blockId || state.offset !== initialState.offset
    if (persist && lastSaved && moved) replaced = { page: state.page, blockId: state.blockId, offset: state.offset }
    const first = slicesForPage(linked)[0]
    state = { ...state, page: linked, blockId: first.block.id, offset: first.start }
  }
  return { state, saving: persist ? 'saved' : 'session' }
}

const current = () => (snapshot ??= load())

/** Takes in what another tab saved since this tab last read or wrote storage. True when the snapshot changed. */
function sync() {
  if (!persist || !snapshot) return false
  let raw: string | null
  try { raw = read() } catch { return false }
  if (raw === lastSaved) return false
  const mine = snapshot.state
  try {
    snapshot = { ...snapshot, state: { ...decodeState(raw), page: mine.page, blockId: mine.blockId, offset: mine.offset } }
    lastSaved = raw
  } catch {
    // Another tab saved data this build cannot read. Stop saving so it stays as it is.
    persist = false
    snapshot = { ...snapshot, saving: 'session' }
  }
  return true
}

function onStorage(event: StorageEvent) {
  if ((event.key === STORAGE_KEY || event.key === null) && sync()) notify()
}

export const readerStore = {
  get: () => current().state,
  update(change: (state: ReaderState) => ReaderState) {
    current()
    const synced = sync()
    const { state, saving } = snapshot!
    const next = change(state)
    if (next === state) {
      if (synced) notify()
      return
    }
    let status = saving
    if (persist) {
      const text = encodeState(next)
      try {
        window.localStorage.setItem(STORAGE_KEY, text)
        lastSaved = text
        status = 'saved'
      } catch { status = 'session' }
    }
    snapshot = { state: next, saving: status }
    notify()
  },
  /** The saved place that a ?page link replaced when this page loaded, if any. */
  replacedPlace: () => {
    current()
    return replaced
  },
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) window.removeEventListener('storage', onStorage)
  }
}

export const useReaderSnapshot = () => useSyncExternalStore(subscribe, current, () => SERVER)

const never = () => () => {}
/** False on the server and during hydration, true once the browser state is in use. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false)
export const useSpeechSupported = () => useSyncExternalStore(never, WebSpeechNarrator.supported, () => false)

type Voice = SpeechSynthesisVoice
const NO_VOICES: Voice[] = []
let voices = { key: '', list: NO_VOICES }

function readVoices() {
  const all = window.speechSynthesis?.getVoices?.() ?? NO_VOICES
  const key = all.map((voice) => voice.voiceURI).join('\n')
  if (key !== voices.key) voices = { key, list: rankVoices(all) }
  return voices.list
}

function subscribeVoices(listener: () => void) {
  const synth = window.speechSynthesis
  synth?.addEventListener?.('voiceschanged', listener)
  return () => synth?.removeEventListener?.('voiceschanged', listener)
}

/** Installed English voices, best first. */
export const useVoices = () => useSyncExternalStore(subscribeVoices, readVoices, () => NO_VOICES)
