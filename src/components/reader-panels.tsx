'use client'

import { useId } from 'react'
import { ALargeSmall, ArrowRight, Asterisk, AudioLines, Gauge, Highlighter, Keyboard, MessageCircleQuestionMark, SunMoon, Type } from 'lucide-react'
import { EMBLEMS } from '@/core/content/emblems'
import { blockIndex, book, lastPage, pageAt, pageLabel, pages, pagesOf, readableQuote } from '@/core/content/pages'
import { FONT_SIZES, RATES, type Annotation, type CheckMode, type Preferences, type ReadingFont, type Theme } from '@/core/storage'
import { EmblemArt } from './emblem'
import { useVoices } from './reader-store'

/** The book's sections under the part each belongs to, with the page grid of the one being read. */
export function Contents({ page, done, onPage, onSource, heading = true }: {
  page: number; done: Set<number>; onPage: (page: number) => void; onSource: () => void; heading?: boolean
}) {
  const doneNote = useId()
  const at = pages.indexOf(page) + 1
  const groups = [...new Set(book.map((section) => section.group))]
  return <nav className="contents" aria-label="Contents">
    {heading && <p className="label">Contents</p>}
    {groups.map((group) => <div key={group} className="toc-group">
      {groups.length > 1 && <p className="label toc-group-name">{group}</p>}
      <ol className="toc">
        {book.filter((section) => section.group === group).map((section, i) => {
          const current = page >= section.firstPage && page <= section.lastPage
          const printed = pagesOf(section)
          const emblem = EMBLEMS[section.id]
          // --i staggers the rows as Contents opens, --n the page cells (see the motion styles).
          return <li key={section.id} className={current ? 'toc-current' : undefined} style={{ '--i': i } as React.CSSProperties}>
            <button className="toc-row" aria-current={current ? 'true' : undefined} onClick={() => onPage(section.firstPage)}>
              <span className="toc-art">{emblem && <EmblemArt picture={emblem.picture} size={18} />}</span>
              {/* The number a chapter or story is printed with. The front matter has none. */}
              <span className="toc-num">{section.label.match(/\d+$/)?.[0]}</span><span className="toc-title">{section.title}</span><span className="toc-page">{pageLabel(section.firstPage)}</span>
            </button>
            {current && <div className="page-grid" role="group" aria-label={`Pages ${pageLabel(section.firstPage)} to ${pageLabel(section.lastPage)}`}>
              {printed.map((p, n) => <button key={p} className="page-cell" aria-label={`Page ${pageLabel(p)}`} style={{ '--n': n } as React.CSSProperties}
                aria-current={p === page ? 'page' : undefined} aria-describedby={done.has(p) ? doneNote : undefined} onClick={() => onPage(p)}>
                {pageLabel(p)}{done.has(p) && <span className="page-done" aria-hidden="true" />}
              </button>)}
            </div>}
          </li>
        })}
      </ol>
    </div>)}
    <div className="progress">
      <p>{page > 0 ? `Page ${pageLabel(page)} of ${pageLabel(lastPage)}` : `Page ${pageLabel(page)}, before page 1`}</p>
      <div className="progress-bar" aria-hidden="true"><span style={{ width: `${(at / pages.length) * 100}%` }} /></div>
    </div>
    <button className="btn-text" onClick={onSource}>Source and edition</button>
    <span id={doneNote} hidden>Page question done</span>
  </nav>
}

const THEMES: [Theme, string, string][] = [
  ['system', 'Match system', 'Paper by day, Night after dark'],
  ['paper', 'Paper', 'White and black'],
  ['warm', 'Warm', 'Less blue light'],
  ['night', 'Night', 'Dark'],
  ['dusk', 'Dusk', 'Dark, with the least blue light'],
]
const FONTS: [ReadingFont, string, string][] = [
  ['source-serif', 'Source Serif', "'Source Serif 4 Variable', serif"],
  ['literata', 'Literata', "'Literata Variable', serif"],
  ['atkinson', 'Atkinson Hyperlegible', "'Atkinson Hyperlegible Next Variable', sans-serif"],
]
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
      <legend className="field-label"><ALargeSmall size={18} aria-hidden="true" />Text size</legend>
      <div className="segmented">
        {FONT_SIZES.map((size) => <button key={size} className="size-option" aria-label={`Text size ${size}`} aria-pressed={prefs.fontSize === size}
          style={{ fontSize: Math.round(size * 0.8) }} onClick={() => onChange({ fontSize: size })}>Aa</button>)}
      </div>
    </fieldset>
    <fieldset className="field">
      <legend className="field-label"><SunMoon size={18} aria-hidden="true" />Theme</legend>
      <div className="theme-options">
        {THEMES.map(([theme, label, hint]) => <button key={theme} className="theme-option" aria-label={label} aria-pressed={prefs.theme === theme}
          aria-describedby={`theme-${theme}-hint`} onClick={() => onChange({ theme })}>
          <span className={`theme-swatch swatch-${theme}`} aria-hidden="true"><span>Aa</span></span>
          <span className="theme-name">{label}</span>
          <span className="hint" id={`theme-${theme}-hint`}>{hint}</span>
        </button>)}
      </div>
    </fieldset>
    <fieldset className="field">
      <legend className="field-label"><Type size={18} aria-hidden="true" />Typeface</legend>
      <div className="segmented">
        {FONTS.map(([font, label, family]) => <button key={font} aria-pressed={prefs.font === font} style={{ fontFamily: family }} onClick={() => onChange({ font })}>{label}</button>)}
      </div>
      <p className="hint">Sets the book text and the rest of the screen.</p>
    </fieldset>
    <fieldset className="field">
      <legend className="field-label"><MessageCircleQuestionMark size={18} aria-hidden="true" />Questions</legend>
      {MODES.map(([mode, label, hint]) => <label key={mode} className="radio-row">
        <input type="radio" name="check-mode" checked={prefs.mode === mode} onChange={() => onChange({ mode })}
          aria-labelledby={`mode-${mode}`} aria-describedby={`mode-${mode}-hint`} />
        <span><span className="radio-label" id={`mode-${mode}`}>{label}</span><span className="hint" id={`mode-${mode}-hint`}>{hint}</span></span>
      </label>)}
    </fieldset>
    <div className="field">
      <label className="field-label" htmlFor="reading-voice"><AudioLines size={18} aria-hidden="true" />Voice</label>
      <select id="reading-voice" className="select" value={voice} onChange={(event) => onChange({ voiceURI: event.target.value })}>
        <option value="">Automatic</option>
        {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
      </select>
      <label className="field-label" htmlFor="reading-speed"><Gauge size={18} aria-hidden="true" />Speed</label>
      <select id="reading-speed" className="select" value={prefs.rate} onChange={(event) => onChange({ rate: Number(event.target.value) })}>
        {RATES.map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
      </select>
      <p className="hint">Words are highlighted when the voice reports them. With voices that do not, the current sentence is highlighted.</p>
    </div>
    <fieldset className="field">
      <legend className="field-label"><Asterisk size={18} aria-hidden="true" />Footnotes</legend>
      <div className="segmented">
        <button aria-pressed={prefs.footnotes} onClick={() => onChange({ footnotes: true })}>On</button>
        <button aria-pressed={!prefs.footnotes} onClick={() => onChange({ footnotes: false })}>Off</button>
      </div>
      <p className="hint">The notes the book prints at the foot of a few pages.</p>
    </fieldset>
    <fieldset className="field">
      <legend className="field-label"><Keyboard size={18} aria-hidden="true" />Keyboard shortcuts</legend>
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
  const removed = new Set(deleted.map((d) => d.annotation.id))
  // A deleted item keeps its place, with Undo, until Notes closes.
  const items = [...annotations, ...deleted.map((d) => d.annotation)]
    .sort((a, b) => blockIndex(a.anchors[0].blockId) - blockIndex(b.anchors[0].blockId) || a.anchors[0].start - b.anchors[0].start)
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
          <p className="label">Page {pageLabel(pageAt(a.anchors[0].blockId, a.anchors[0].start))}</p>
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
    </ol> : !changed.length && <div className="empty-state">
      <span className="ornament" aria-hidden="true"><Highlighter size={28} strokeWidth={1.5} /></span>
      <p className="empty">No highlights or notes yet.</p>
      <p className="hint">Turn on the Highlighter and drag across words, or select text and choose Highlight or Add note.</p>
    </div>}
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
    <p>The text is chapters 1 to 11 of <cite>Alcoholics Anonymous</cite>, pages 1 to 164, with the page numbers of the second edition of 1955, which later editions kept.</p>
    <p>It was put together from three public transcriptions. Every place where they differed was checked against scans of second edition printings held by the Internet Archive. The edition’s footnotes can be turned on in Settings.</p>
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
