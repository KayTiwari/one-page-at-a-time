'use client'

import { useId } from 'react'
import { ArrowRight } from 'lucide-react'
import { pages, readableQuote, section } from '@/core/content/pages'
import { FONT_SIZES, RATES, type Annotation, type CheckMode, type Preferences, type Theme } from '@/core/storage'
import { useVoices } from './reader-store'

// The first 164 pages. Only chapter 5 is in this preview.
const CHAPTERS: [number, string, number][] = [
  [1, 'Bill’s Story', 1], [2, 'There Is a Solution', 17], [3, 'More About Alcoholism', 30], [4, 'We Agnostics', 44],
  [5, 'How It Works', 58], [6, 'Into Action', 72], [7, 'Working With Others', 89], [8, 'To Wives', 104],
  [9, 'The Family Afterward', 122], [10, 'To Employers', 136], [11, 'A Vision for You', 151],
]
const IN_PREVIEW = 5

/** The printed page an offset in a block falls on. */
export function pageAt(blockId: string, offset: number) {
  const block = section.blocks.find((b) => b.id === blockId)!
  return [...block.pageBreaks].reverse().find((b) => b.at <= offset)?.page ?? block.page
}

export function Contents({ page, done, onPage, onSource, heading = true }: {
  page: number; done: Set<number>; onPage: (page: number) => void; onSource: () => void; heading?: boolean
}) {
  const doneNote = useId()
  const share = ((page - section.firstPage + 1) / pages.length) * 100
  return <nav className="contents" aria-label="Contents">
    {heading && <p className="label">Contents</p>}
    <ol className="toc">
      {CHAPTERS.map(([n, title, start]) => n === IN_PREVIEW
        ? <li key={n} className="toc-current">
          <div className="toc-row" aria-current="true"><span className="toc-num">{n}</span><span className="toc-title">{title}</span><span className="toc-page">{start}</span></div>
          <div className="page-grid" role="group" aria-label={`Pages ${section.firstPage} to ${section.lastPage}`}>
            {pages.map((p) => <button key={p} className="page-cell" aria-label={`Page ${p}`} aria-current={p === page ? 'page' : undefined}
              aria-describedby={done.has(p) ? doneNote : undefined} onClick={() => onPage(p)}>
              {p}{done.has(p) && <span className="page-done" aria-hidden="true" />}
            </button>)}
          </div>
        </li>
        : <li key={n} className="toc-row is-off" title="Not in this preview">
          <span className="toc-num">{n}</span><span className="toc-title">{title}<span className="sr-only">, not in this preview</span></span><span className="toc-page">{start}</span>
        </li>)}
    </ol>
    <p className="toc-note">Other chapters are not in this preview.</p>
    <div className="progress">
      <p>Page {page}, {page - section.firstPage + 1} of {pages.length}</p>
      <div className="progress-bar" aria-hidden="true"><span style={{ width: `${share}%` }} /></div>
    </div>
    <button className="btn-text" onClick={onSource}>Source and edition</button>
    <span id={doneNote} hidden>Page question done</span>
  </nav>
}

const THEMES: [Theme, string][] = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]
const MODES: [CheckMode, string, string][] = [
  ['guided', 'After each paragraph', 'A question after each passage, and one at the end of each page.'],
  ['page', 'At the end of each page', 'One question at the end of each page.'],
  ['quiet', 'Off', 'No questions while you read.'],
]

export function SettingsPanel({ prefs, onChange }: { prefs: Preferences; onChange: (patch: Partial<Preferences>) => void }) {
  const voices = useVoices()
  const voice = voices.some((v) => v.voiceURI === prefs.voiceURI) ? prefs.voiceURI : ''
  return <div className="settings">
    <fieldset className="field">
      <legend className="field-label">Text size</legend>
      <div className="segmented">
        {FONT_SIZES.map((size) => <button key={size} className="size-option" aria-label={`Text size ${size}`} aria-pressed={prefs.fontSize === size}
          style={{ fontSize: Math.round(size * 0.8) }} onClick={() => onChange({ fontSize: size })}>Aa</button>)}
      </div>
    </fieldset>
    <fieldset className="field">
      <legend className="field-label">Theme</legend>
      <div className="segmented">
        {THEMES.map(([theme, label]) => <button key={theme} aria-pressed={prefs.theme === theme} onClick={() => onChange({ theme })}>{label}</button>)}
      </div>
    </fieldset>
    <fieldset className="field">
      <legend className="field-label">Questions</legend>
      {MODES.map(([mode, label, hint]) => <label key={mode} className="radio-row">
        <input type="radio" name="check-mode" checked={prefs.mode === mode} onChange={() => onChange({ mode })}
          aria-labelledby={`mode-${mode}`} aria-describedby={`mode-${mode}-hint`} />
        <span><span className="radio-label" id={`mode-${mode}`}>{label}</span><span className="hint" id={`mode-${mode}-hint`}>{hint}</span></span>
      </label>)}
    </fieldset>
    <div className="field">
      <label className="field-label" htmlFor="reading-voice">Voice</label>
      <select id="reading-voice" className="select" value={voice} onChange={(event) => onChange({ voiceURI: event.target.value })}>
        <option value="">Automatic</option>
        {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
      </select>
      <label className="field-label" htmlFor="reading-speed">Speed</label>
      <select id="reading-speed" className="select" value={prefs.rate} onChange={(event) => onChange({ rate: Number(event.target.value) })}>
        {RATES.map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
      </select>
      <p className="hint">Words are highlighted when the voice reports them. With voices that do not, the current sentence is highlighted.</p>
    </div>
    <fieldset className="field">
      <legend className="field-label">Keyboard shortcuts</legend>
      <div className="segmented">
        <button aria-pressed={prefs.shortcuts} onClick={() => onChange({ shortcuts: true })}>On</button>
        <button aria-pressed={!prefs.shortcuts} onClick={() => onChange({ shortcuts: false })}>Off</button>
      </div>
      <p className="hint">Single keys such as Space, N, and 1 to 3 that work anywhere on the page.</p>
    </fieldset>
  </div>
}

export type Deleted = { annotation: Annotation; index: number }

/** Unreadable saved entries that still carry a quote or a note the reader wrote. */
function changedNotes(unreadable: unknown[]) {
  return unreadable.flatMap((entry) => {
    const { quote, note } = (entry ?? {}) as { quote?: unknown; note?: unknown }
    const item = { quote: typeof quote === 'string' ? quote : '', note: typeof note === 'string' ? note : '' }
    return item.quote || item.note ? [item] : []
  })
}

export function NotesList({ annotations, unreadable, deleted, onGo, onEdit, onDelete, onUndo }: {
  annotations: Annotation[]; unreadable: unknown[]; deleted: Deleted[]
  onGo: (annotation: Annotation) => void; onEdit: (annotation: Annotation) => void; onDelete: (annotation: Annotation) => void
  onUndo: (annotation: Annotation) => void
}) {
  const order = new Map(section.blocks.map((b, i) => [b.id, i]))
  const removed = new Set(deleted.map((d) => d.annotation.id))
  // A deleted item keeps its place, with Undo, until Notes closes.
  const items = [...annotations, ...deleted.map((d) => d.annotation)]
    .sort((a, b) => order.get(a.anchors[0].blockId)! - order.get(b.anchors[0].blockId)! || a.anchors[0].start - b.anchors[0].start)
  const kind = (a: Annotation) => a.note ? 'Note' : 'Highlight'
  const last = deleted.at(-1)?.annotation
  const changed = changedNotes(unreadable)
  return <>
    <p className="sr-only" role="status">{last ? `${kind(last)} deleted.` : ''}</p>
    {items.length ? <ol className="notes">
      {items.map((a) => removed.has(a.id)
        ? <li key={a.id} className="note-item note-deleted">
          <p>{kind(a)} deleted.</p>
          <button className="btn-text" id={`undo-${a.id}`} onClick={() => onUndo(a)}>Undo</button>
        </li>
        : <li key={a.id} className="note-item" data-annotation={a.id}>
          <p className="label">Page {pageAt(a.anchors[0].blockId, a.anchors[0].start)}</p>
          <blockquote className="quote">{readableQuote(a.quote)}</blockquote>
          {a.note && <p className="note-text">{a.note}</p>}
          <div className="note-actions">
            <button className="btn-text" onClick={() => onGo(a)}>Go to passage <ArrowRight size={16} aria-hidden="true" /></button>
            <span className="note-buttons">
              <button className="btn-secondary btn-small note-edit" onClick={() => onEdit(a)}>{a.note ? 'Edit note' : 'Add note'}</button>
              <button className="btn-secondary btn-small" onClick={() => onDelete(a)}>Delete</button>
            </span>
          </div>
        </li>)}
    </ol> : !changed.length && <p className="empty">No highlights or notes yet. Select text on a page to highlight it or add a note.</p>}
    {changed.length > 0 && <section className="notes-changed" aria-labelledby="notes-changed-title">
      <h3 className="field-label" id="notes-changed-title">Passage changed</h3>
      <p className="hint">The book text these notes were saved on has changed, so they have no place on a page. They are kept here.</p>
      <ol className="notes">
        {changed.map((item, i) => <li key={i} className="note-item">
          {item.quote && <blockquote className="quote">{readableQuote(item.quote)}</blockquote>}
          {item.note && <p className="note-text">{item.note}</p>}
        </li>)}
      </ol>
    </section>}
    {(items.length > 0 || changed.length > 0) && <p className="hint notes-hint">Saved in this browser only. Clearing browser data deletes them.</p>}
  </>
}

const SHORTCUTS: [string[], string][] = [
  [['Space', 'K'], 'Play or pause'],
  [['←', '→'], 'Previous or next paragraph while reading aloud'],
  [['[', ']'], 'Previous or next page'],
  [['1', '2', '3'], 'Answer the open question'],
  [['Enter'], 'Continue after a question'],
  [['N'], 'Open notes'],
  [['?'], 'Show these shortcuts'],
]

export function ShortcutsPanel({ enabled }: { enabled: boolean }) {
  return <>
    <table className="shortcuts">
      <tbody>
        {SHORTCUTS.map(([keys, action]) => <tr key={action}>
          <th scope="row">{keys.map((key) => <kbd key={key}>{key}</kbd>)}</th>
          <td>{action}</td>
        </tr>)}
      </tbody>
    </table>
    <p className="hint shortcuts-hint">{enabled ? 'Turn shortcuts off in Settings.' : 'Shortcuts are off. Turn them on in Settings.'}</p>
  </>
}

export function SourcePanel() {
  return <div className="source">
    <p>The text is How It Works, pages 58 to 71, from a transcription of <cite>Alcoholics Anonymous</cite>, first published in 1939. The page numbers appear to follow the second edition of 1955, which later editions kept. The exact printing is still being verified against a scan.</p>
    <p>Alcoholics Anonymous World Services, Inc. (A.A.W.S.) states that the first and second editions of the book are in the public domain in the United States only.</p>
    <p>The questions and explanations are written for this app.</p>
    <p>This app is not affiliated with or endorsed by Alcoholics Anonymous World Services, Inc.</p>
    <ul className="links">
      <li><a href="https://www.aa.org/the-big-book" target="_blank" rel="noreferrer">The Big Book on aa.org<span className="sr-only"> (opens in a new tab)</span> <ArrowRight size={16} aria-hidden="true" /></a></li>
      <li><a href="https://www.aa.org/terms-of-use" target="_blank" rel="noreferrer">A.A.W.S. terms of use<span className="sr-only"> (opens in a new tab)</span> <ArrowRight size={16} aria-hidden="true" /></a></li>
    </ul>
    <p className="hint">Progress, highlights, and notes stay in this browser. There is no account, server storage, or analytics. Some device voices use a network connection.</p>
  </div>
}
