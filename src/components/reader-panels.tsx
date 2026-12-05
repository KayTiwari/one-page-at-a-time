'use client'

import { Fragment, useEffect, useId, useRef, useState } from 'react'
import { ALargeSmall, ArrowRight, Asterisk, AudioLines, Gauge, Highlighter, Keyboard, MessageCircleQuestionMark, Play, Square, SunMoon, Type } from 'lucide-react'
import { EMBLEMS } from '@/core/content/emblems'
import { blockIndex, book, lastPage, pageAt, pageLabel, pages, pagesOf, readableQuote } from '@/core/content/pages'
import { recordedVoices, soundUrl, type RecordedVoice } from '@/core/narration/recorded'
import { describeVoice, rateFor } from '@/core/narration/web-speech'
import { FONT_SIZES, type Annotation, type CheckMode, type Preferences, type ReadingFont } from '@/core/storage'
import { colorProblem, contrast, inkOn, MARK_CONTRAST, PRESETS, PRESET_THEMES, type PresetTheme, type Theme, type ThemeColors } from '@/core/theme'
import { EmblemArt } from './emblem'
import { RateSlider } from './reader-parts'
import { useVoices } from './reader-store'

/** The book's sections under the part each belongs to, with the page grid of the one being read. */
export function Contents({ page, done, onPage, onSource, heading = true }: {
  page: number; done: Set<number>; onPage: (page: number) => void; onSource: () => void; heading?: boolean
}) {
  const doneNote = useId()
  // Progress counts the numbered pages, as its words do. The front matter comes before page 1, so there it is empty.
  const numbered = pages.filter((p) => p > 0)
  const share = page > 0 ? (numbered.indexOf(page) + 1) / numbered.length : 0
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
      <div className="progress-bar" aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></div>
    </div>
    <button className="btn-text" onClick={onSource}>Source and edition</button>
    <span id={doneNote} hidden>Page question done</span>
  </nav>
}

/** The four colors of a Custom theme, as Settings names them. */
const COLOR_FIELDS: [keyof ThemeColors, string][] = [['paper', 'Page'], ['ink', 'Text'], ['accent', 'Accent'], ['mark', 'Highlight']]
const COLOR_PROBLEMS = {
  text: 'The text is too close to the page color to read. The page keeps the last colors that could be read.',
  accent: 'The accent is too close to the page color to see. The page keeps the last colors that could be read.',
}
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

/** One theme in Settings, the whole tile drawn in its own colors. With no colors it is drawn in the colors of the theme on screen. */
function ThemeOption({ theme, label, hint, colors, chosen, onChoose }: {
  theme: Theme; label: string; hint: string; colors?: ThemeColors; chosen: boolean; onChoose: () => void
}) {
  const tile = colors && { '--t-paper': colors.paper, '--t-ink': colors.ink, '--t-accent': colors.accent, '--t-mark': colors.mark } as React.CSSProperties
  return <button className="theme-option" aria-label={label} aria-pressed={chosen} aria-describedby={`theme-${theme}-hint`} style={tile} onClick={onChoose}>
    <span className="theme-sample" aria-hidden="true">
      <span className="theme-aa">Aa</span>
      {theme === 'system' ? <span className="theme-night">Aa</span> : <span className="theme-chips"><i className="chip-accent" /><i className="chip-mark" /></span>}
    </span>
    <span className="theme-name">{label}</span>
    <span className="hint" id={`theme-${theme}-hint`}>{hint}</span>
  </button>
}

/**
 * The reader's own theme: a color picker for each of its four colors, and a list of themes to copy as a start.
 * Colors too close to read stay in the pickers with a notice, and the page keeps the last set it could be read in.
 */
function CustomTheme({ colors, onChange }: { colors: ThemeColors; onChange: (colors: ThemeColors) => void }) {
  const [draft, setDraft] = useState(colors)
  const problem = colorProblem(draft)
  const faint = !problem && contrast(draft.mark, draft.paper) < MARK_CONTRAST
  const use = (next: ThemeColors) => {
    setDraft(next)
    if (!colorProblem(next)) onChange(next)
  }
  return <div className="custom-theme" role="group" aria-label="Custom theme colors">
    <p className="custom-preview" aria-hidden="true" style={{ background: draft.paper, color: draft.ink, borderBottomColor: draft.accent }}>
      Rarely have we seen <span style={{ background: draft.mark, color: inkOn(draft.mark) }}>a person</span> fail
    </p>
    <div className="custom-colors">
      {COLOR_FIELDS.map(([key, name]) => <label key={key} className="custom-color">
        <input type="color" aria-label={name} value={draft[key]} onChange={(event) => use({ ...draft, [key]: event.target.value.toLowerCase() })} />
        <span><span className="custom-color-name">{name}</span><span className="custom-color-value">{draft[key]}</span></span>
      </label>)}
    </div>
    <label className="field-label" htmlFor="custom-start">Start from</label>
    <select id="custom-start" className="select" value="" onChange={(event) => { const preset = PRESETS[event.target.value as PresetTheme]; if (preset) use(preset.colors) }}>
      <option value="">Copy the colors of a theme</option>
      {PRESET_THEMES.map((theme) => <option key={theme} value={theme}>{PRESETS[theme].name}</option>)}
    </select>
    <p className="hint">Page and Text set the reading colors. Accent marks what is selected, and Highlight marks the spoken word and your highlights.</p>
    {problem && <p className="notice" role="status">{COLOR_PROBLEMS[problem]}</p>}
    {faint && <p className="notice" role="status">The highlight is close to the page color, so the spoken word may be hard to find.</p>}
  </div>
}

/** The line a voice reads when the reader asks to hear it: the first sentence of How It Works. */
const SAMPLE = 'Rarely have we seen a person fail who has thoroughly followed our path.'

function regionName(code: string) {
  if (!code) return 'English'
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code } catch { return code }
}

/** Where this device keeps its better voices. Voices come from the device and the browser, so the way to more of them differs. */
function moreVoices() {
  const agent = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) {
    return 'For more natural voices, open the Settings app, then Accessibility, Spoken Content, Voices, English. Download an Enhanced or Premium voice, then open this page again.'
  }
  if (/Macintosh/.test(agent)) {
    return 'For more natural voices, open System Settings, then Accessibility, Spoken Content, System voice, Manage Voices. Download an Enhanced or Premium English voice, then restart the browser.'
  }
  if (/Edg\//.test(agent)) return ''
  if (/Windows/.test(agent)) return 'Microsoft Edge has many more natural voices than other browsers on Windows.'
  if (/Android/.test(agent)) return 'For more voices, open Settings, then Accessibility, Text-to-speech output, and install English voice data.'
  return ''
}

/** The sections a recorded voice reads, by title. */
const covers = (voice: RecordedVoice) => book.filter((section) => voice.sections.includes(section.id)).map((section) => section.title).join(', ')

/**
 * The recorded voices, then every English voice on the device, best first under the place its accent is from, each
 * with a button to hear it. Automatic follows a recorded voice where a chapter has one, and the best device voice elsewhere.
 */
function VoicePicker({ value, rate, onChange, onPreview }: { value: string; rate: number; onChange: (voiceURI: string) => void; onPreview: () => void }) {
  const voices = useVoices()
  const chosen = voices.some((v) => v.voiceURI === value) || recordedVoices.some((v) => v.uri === value) ? value : ''
  const [hearing, setHearing] = useState('')
  const sounding = useRef(false)
  /** Plays the sample of a recorded voice. */
  const clip = useRef<HTMLAudioElement | null>(null)
  // A sample still sounding stops when Settings closes.
  useEffect(() => {
    const sample = clip
    return () => {
      if (sounding.current) window.speechSynthesis?.cancel()
      sample.current?.pause()
    }
  }, [])
  const hearRecorded = (voice: RecordedVoice) => {
    const again = hearing === voice.uri
    onPreview()
    window.speechSynthesis?.cancel()
    clip.current?.pause()
    sounding.current = false
    setHearing(again ? '' : voice.uri)
    if (again) return
    const audio = (clip.current ??= new Audio())
    audio.src = soundUrl(voice.id, 'sample')
    // A new recording starts at the default rate, so both are set.
    audio.defaultPlaybackRate = rate
    audio.playbackRate = rate
    const done = () => setHearing((uri) => uri === voice.uri ? '' : uri)
    audio.onended = done
    audio.onerror = done
    audio.play().catch(done)
  }
  const hear = (voice: SpeechSynthesisVoice) => {
    const synth = window.speechSynthesis
    if (!synth) return
    const again = hearing === voice.voiceURI
    onPreview()
    synth.cancel()
    clip.current?.pause()
    sounding.current = !again
    setHearing(again ? '' : voice.voiceURI)
    if (again) return
    const sample = new SpeechSynthesisUtterance(SAMPLE)
    sample.voice = voice
    sample.lang = voice.lang
    sample.rate = rateFor(rate, voice)
    const done = () => { sounding.current = false; setHearing((uri) => uri === voice.voiceURI ? '' : uri) }
    sample.onend = done
    sample.onerror = done
    synth.speak(sample)
  }
  // Voices under the place each accent is from, best first. The older robotic ones go in a group of their own at the end.
  const described = voices.map((voice) => ({ voice, ...describeVoice(voice) }))
  const groups = [
    ...[...new Set(described.filter((v) => !v.robotic).map((v) => v.region))]
      .map((region) => ({ title: regionName(region), rows: described.filter((v) => !v.robotic && v.region === region), place: false })),
    { title: 'Older, robotic voices', rows: described.filter((v) => v.robotic), place: true },
  ].filter((group) => group.rows.length)
  const best = described[0]?.name
  const hint = moreVoices()
  return <>
    <div className="voice-list" role="radiogroup" aria-labelledby="voice-label">
      <label className="voice-row voice-auto">
        <input type="radio" name="reading-voice" checked={chosen === ''} onChange={() => onChange('')} aria-label="Automatic" aria-describedby="voice-auto-hint" />
        <span className="voice-name">Automatic</span>
        <span className="hint" id="voice-auto-hint">{recordedVoices.length > 0 && `A recorded voice where a chapter has one: ${recordedVoices[0].name}. Elsewhere: `}{best ? `The best voice found on this device: ${best}` : 'No English voice was found on this device.'}</span>
      </label>
      {recordedVoices.length > 0 && <>
        <p className="label voice-region">Recorded</p>
        {recordedVoices.map((voice) => <div key={voice.uri} className="voice-row">
          <label>
            <input type="radio" name="reading-voice" checked={chosen === voice.uri} onChange={() => onChange(voice.uri)} />
            <span className="voice-name">{voice.name}</span>
            <span className="voice-tags">{covers(voice)}</span>
          </label>
          <button type="button" className="icon-btn" aria-label={hearing === voice.uri ? `Stop ${voice.name}` : `Hear ${voice.name}`} onClick={() => hearRecorded(voice)}>
            {hearing === voice.uri ? <Square size={14} fill="currentColor" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
        </div>)}
        <p className="hint voice-note">Recorded voices are read ahead of time by a voice model, so they sound the same on every device. A device voice reads the chapters they have not reached.</p>
      </>}
      {groups.map((group) => <Fragment key={group.title}>
        <p className="label voice-region">{group.title}</p>
        {group.rows.map(({ voice, name, quality, region }) => {
          const tags = [quality, group.place && regionName(region), !voice.localService && 'Needs a connection'].filter(Boolean).join(', ')
          return <div key={voice.voiceURI} className="voice-row">
            <label>
              <input type="radio" name="reading-voice" checked={chosen === voice.voiceURI} onChange={() => onChange(voice.voiceURI)} />
              <span className="voice-name">{name}</span>
              {tags && <span className="voice-tags">{tags}</span>}
            </label>
            <button type="button" className="icon-btn" aria-label={hearing === voice.voiceURI ? `Stop ${name}` : `Hear ${name}`} onClick={() => hear(voice)}>
              {hearing === voice.voiceURI ? <Square size={14} fill="currentColor" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            </button>
          </div>
        })}
      </Fragment>)}
    </div>
    <p className="hint">{voices.length === 1 ? 'One English voice' : `${voices.length} English voices`} on this device. {hint}</p>
  </>
}

/** The preset on screen now, which is Paper or Night under Match system. */
function shownPreset(): PresetTheme {
  const shown = document.documentElement.dataset.theme as PresetTheme
  return PRESETS[shown] ? shown : 'paper'
}

export function SettingsPanel({ prefs, onChange, onPreview }: {
  prefs: Preferences; onChange: (patch: Partial<Preferences>) => void
  /** A voice sample is about to play, so narration should stop. */
  onPreview: () => void
}) {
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
        <ThemeOption theme="system" label="Match system" hint="Paper by day, Night after dark" colors={PRESETS.paper.colors} chosen={prefs.theme === 'system'} onChoose={() => onChange({ theme: 'system' })} />
        {PRESET_THEMES.map((theme) => <ThemeOption key={theme} theme={theme} label={PRESETS[theme].name} hint={PRESETS[theme].hint} colors={PRESETS[theme].colors}
          chosen={prefs.theme === theme} onChoose={() => onChange({ theme })} />)}
        {/* The first time, a Custom theme starts from the colors of the theme on screen. */}
        <ThemeOption theme="custom" label="Custom" hint="Your own colors" colors={prefs.customTheme ?? undefined} chosen={prefs.theme === 'custom'}
          onChoose={() => onChange({ theme: 'custom', customTheme: prefs.customTheme ?? PRESETS[shownPreset()].colors })} />
      </div>
      {prefs.theme === 'custom' && prefs.customTheme && <CustomTheme colors={prefs.customTheme} onChange={(customTheme) => onChange({ customTheme })} />}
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
      <p className="field-label field-sub" id="fold-label">Before you answer</p>
      <div className="segmented" role="group" aria-labelledby="fold-label">
        <button aria-pressed={!prefs.checksOpen} onClick={() => onChange({ checksOpen: false })}>Collapsed</button>
        <button aria-pressed={prefs.checksOpen} onClick={() => onChange({ checksOpen: true })}>Open</button>
      </div>
      <p className="hint">Collapsed, a question shows as one line, and a tap unfolds its answers. A question the voice stops at opens by itself.</p>
    </fieldset>
    <div className="field">
      <p className="field-label" id="voice-label"><AudioLines size={18} aria-hidden="true" />Voice</p>
      <VoicePicker value={prefs.voiceURI} rate={prefs.rate} onChange={(voiceURI) => onChange({ voiceURI })} onPreview={onPreview} />
      <p className="hint">Words are highlighted when the voice reports them. With voices that do not, the current sentence is highlighted.</p>
    </div>
    <div className="field">
      <label className="field-label" htmlFor="reading-speed"><Gauge size={18} aria-hidden="true" />Speed</label>
      <RateSlider id="reading-speed" rate={prefs.rate} onChange={(rate) => onChange({ rate })} />
      <p className="hint">From half speed to double. The number sets it back to 1×.</p>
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

export function SourcePanel({ offlineReady }: { offlineReady: boolean }) {
  return <div className="source">
    <p>The text is the Preface, both Forewords, The Doctor’s Opinion, and chapters 1 to 11 of <cite>Alcoholics Anonymous</cite>: pages xi to xxx and pages 1 to 164, with the page numbers of the second edition of 1955, which later editions kept.</p>
    <p>It was put together from public transcriptions, then compared with scans of two second edition printings held by the Internet Archive. The edition’s footnotes can be turned on in Settings.</p>
    <p>Alcoholics Anonymous World Services, Inc. (A.A.W.S.) states that the first and second editions of the book are in the public domain in the United States only.</p>
    <p>The questions and explanations are written for this app.</p>
    <p>The recorded voices were made with Kokoro, an open voice model. No person read them.</p>
    <p>This app is not affiliated with or endorsed by Alcoholics Anonymous World Services, Inc.</p>
    <ul className="links">
      <li><a href="https://www.aa.org/the-big-book" target="_blank" rel="noreferrer">The Big Book on aa.org<span className="sr-only"> (opens in a new tab)</span> <ArrowRight size={16} aria-hidden="true" /></a></li>
      <li><a href="https://www.aa.org/terms-of-use" target="_blank" rel="noreferrer">A.A.W.S. terms of use<span className="sr-only"> (opens in a new tab)</span> <ArrowRight size={16} aria-hidden="true" /></a></li>
    </ul>
    <p className="hint">Progress, highlights, and notes stay in this browser. There is no account, server storage, or analytics. Some device voices use a network connection.</p>
    {offlineReady && <p className="hint" role="status">The book is saved on this device and opens with no connection. Recorded voices need one.</p>}
  </div>
}
