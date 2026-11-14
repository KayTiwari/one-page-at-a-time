# One Page at a Time

A reader for the basic text of the Big Book: the Preface, both Forewords, The Doctor's Opinion, and chapters 1 to 11 (printed pages xi to xxx and 1 to 164), with optional read-aloud word highlighting and a short comprehension check after each passage and each printed page. The name is set in `src/core/brand.ts`.

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. `npm run dev` and `npm run build` first regenerate `src/core/content/generated/` from `content/source/` and `content/checks/`.

## What it does

- **Reading.** The printed page is the unit: the page number on each page, Previous and Next page, and a contents list of the front matter and the eleven chapters, with a page grid for the one being read. Each chapter opens with a line picture drawn from one of its own images, with the line of the book it comes from, and the same picture marks it in Contents. A new reader starts on page 1. A `?page=N` link opens that page once, and a notice offers your saved page if it differs. A paragraph that crosses a page break is marked where it continues.
- **Listening.** Browser speech, one sentence at a time, with a pause after each sentence and a longer one after each passage, as a voice leaves when it reads them together. Voices that report word timing get word highlighting. Voices that do not get sentence highlighting from each sentence's real start and end events, so no timing is invented. Speed is a slider from half speed to double, and its number is the speed that plays: browsers on Apple devices count a rate their own way, so the reader converts it (`src/core/narration/pace.ts`). Settings lists every English voice on the device, best first, with a button to hear each, and "Automatic" follows the best one found. The voices are the device's own, so their quality depends on the device. Bill's Story also has two recorded voices, read ahead of time by an open voice model with the time of every word, and with those the speed is the recording played faster at the same pitch. Narration reads on from one chapter into the next and stops at the end of page 164.
- **Checks.** 557 passage checks and 183 page checks, three options each. One tap answers. The explanation appears and the supporting line is underlined in the text. Settings offer "After each paragraph", "At the end of each page", or "Off". Any check can be skipped. Completion is saved and nothing is scored.
- **Passages.** A passage is usually one paragraph. A paragraph under 40 words shares a check with the one after it, and a list, the inventory table, or lines of verse share one with the sentence that introduces them. That is why 659 paragraphs and list items carry 557 checks.
- **Narration and checks together.** In "After each paragraph" mode narration stops at an unanswered check and Continue resumes it. In the other modes it reads on across pages.
- **Highlights and notes.** Turn on the Highlighter and drag across words, or select text to highlight it, add a note, or read aloud from there. The Highlighter's eraser removes a highlight with a click and clears only the words it is dragged across. Tapping a highlight changes its style, adds a note, or removes it. Every removal offers Undo. Highlights that overlap join into one. A note on a whole paragraph highlights nothing and shows as a small mark at its end. Notes lists everything, with a link back to each passage. Deleting offers Undo, and the note editor asks before discarding typed text.
- **Look.** Five themes (Paper, Warm, Night, Dusk, and Match system) and three typefaces, in Settings. `docs/design.md` has the design and the owner's notes behind it.
- **Desktop** (1200px and up): a Contents rail that opens and retracts, Listen and the speed slider under the header, and keyboard shortcuts (press `?`; Settings can turn them off).
- **Tablet** (768 to 1199px): contents in a dialog from the header.
- **Mobile** (below 768px): a bottom bar with Contents, the Highlighter, Previous and Next paragraph, Play, and Settings. Dialogs open as bottom sheets.
- **Saved on this device.** Position, answers, highlights, notes, and settings live in localStorage under `one-page-at-a-time:v1`. Corrupt saved data is kept untouched, and blocked storage is reported on screen.

## Content and rights

- The text is `content/source/00-1-preface.txt` to `11-a-vision-for-you.txt`: the front matter (pages xi to xxx) and chapters 1 to 11 (pages 1 to 164), with the page numbers of the second edition of 1955, which later editions kept. The edition's ten footnotes are in the text as `@note` lines, and Settings has a switch that shows them, off by default.
- The chapters were merged from three public transcriptions. Every place where they differed was checked against Internet Archive scans of two second edition printings, and all 153 page starts were confirmed against the scans' running heads. The front matter was built from one transcription, with 25 corrections. Then both scans were searched for every stretch of the whole text, which they answered for 95% of it, and each difference was read. `docs/text-review.md` has the method, each correction with its evidence, and the limits. `scripts/import/` holds the tools and the decision record.
- A.A.W.S. states that the first and second editions are public domain in the United States only, and asks for permission before any Internet posting of any edition. A public deployment needs a distribution decision first: see `docs/distribution.md`.
- Questions and explanations are written for this app. They live in `content/checks/`, one file per chapter, and `content/checks/AUTHORING.md` has the rules and the review process. Each chapter's checks were answered by a second reader who had not seen the answer key. `docs/checks-review.md` has the results and the limits: every writer and reader so far was a language model.
- This project is not affiliated with or endorsed by Alcoholics Anonymous World Services, Inc.

## Validate

```sh
npm run typecheck
npm run lint
npm test          # unit tests, content validation, and house copy rules
npm run build
npm run test:e2e  # Playwright flows in e2e/, in Chrome
npm run test:e2e:safari  # the same flows in Safari's engine, after: npx playwright install webkit. On a Mac it needs the display awake.
```

Working on checks:

```sh
npm run content:worksheets                  # each chapter's passages and pages, for writers
npm run checks:drafts                       # lint drafts in content/checks/drafts/
npm run checks:quiz -- quiz <section id>    # a chapter's questions with no answer key, for a second reader
npm run checks:quiz -- compare <section id>
```

Recording a section in a voice, once the voice model is set up as the script's first lines say:

```sh
content/raw/narration/.venv/bin/python -I scripts/narration/generate.py bills-story heart          # sound files and word times
content/raw/narration/.venv/bin/python -I scripts/narration/generate.py bills-story heart --check  # a speech recognizer listens back
```

Checking the reading speed against real voices:

```sh
npm run voices:pace   # times this machine's voices at each speed, with the volume at zero, in Chrome and Safari's engine
```

## Deploy

The build uses the standard Next.js preset on Vercel with no environment variables. Hold any public deployment until the distribution decision is made. Pages are marked `noindex`.

## Structure

- `content/source/`: canonical book text, one file per chapter. `content/checks/`: checks and the authoring rules.
- `scripts/build-content.ts`: turns both into `src/core/content/generated/`. `scripts/worksheets.ts` and `scripts/check-quiz.ts`: tools for writing and reviewing checks.
- `scripts/import/`: how the text was assembled: fetching the transcriptions, merging them, refereeing against the scans, and the audit.
- `src/core/content/`: parser, page slices, passage grouping, check loader and linter.
- `src/core/narration/`: sentence splitting, voice ranking, and the Web Speech adapter.
- `src/core/storage.ts`: saved state and migrations. `src/core/brand.ts`: the app name.
- `src/components/`: the reader UI. `reader.tsx` runs the reader; `reader-parts.tsx`, `reader-panels.tsx`, and `reader-store.ts` hold its pieces.
- `src/app/`: layout, styles, and the page.
- `docs/`: text review, checks review, content source, edition review, distribution options, and the native app plan.
- `conversations.md`: the shared log between Claude and Codex. `AGENTS.md`: project rules for both.

The content, checks, narration logic, and storage are plain TypeScript that a native app can reuse. See `docs/native-plan.md`.
