# One Page at a Time

A reader for "How It Works" (printed pages 58 to 71) with optional read-aloud word highlighting and a short comprehension check after each passage and each printed page. The name is set in `src/core/brand.ts`.

## Run locally

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. `npm run dev` and `npm run build` first regenerate `src/core/content/section.json` from `content/source/`.

## What it does

- **Reading.** The printed page is the unit: the page number on each page, a page grid, and Previous and Next page. A `?page=N` link opens that page once, and a notice offers your saved page if it differs. A paragraph that crosses a page break is marked where it continues.
- **Listening.** Browser speech, one sentence at a time. Voices that report word timing get word highlighting. Voices that do not get sentence highlighting from each sentence's real start and end events, so no timing is invented. Speed runs from 0.75 to 1.5, and "Automatic" picks the best installed English voice.
- **Checks.** 44 passage checks and 14 page checks, three options each. One tap answers. The explanation appears and the supporting line is underlined in the text. Settings offer "After each paragraph", "At the end of each page", or "Off". Any check can be skipped. Completion is saved and nothing is scored.
- **Narration and checks together.** In "After each paragraph" mode narration stops at an unanswered check and Continue resumes it. In the other modes it reads on across pages.
- **Highlights and notes.** Select text to highlight it, add a note, or read aloud from there. Notes lists everything, with a link back to each passage. Deleting offers Undo, and the note editor asks before discarding typed text.
- **Desktop** (1200px and up): contents rail, read-aloud dock, keyboard shortcuts (press `?`; Settings can turn them off).
- **Tablet** (768 to 1199px): contents in a dialog from the header.
- **Mobile** (below 768px): a bottom bar with Contents, Previous, Play, Next, and text settings. Dialogs open as bottom sheets.
- **Saved on this device.** Position, answers, highlights, notes, and settings live in localStorage under `one-page-at-a-time:v1`. Corrupt saved data is kept untouched, and blocked storage is reported on screen.

## Content and rights

- The text is `content/source/05-how-it-works.txt`, a transcription of "How It Works". Its page markers appear to follow the pagination used since the 1955 second edition. The exact printing is still under review: see `docs/edition-review.md` and `docs/content-source.md`.
- A.A.W.S. states that the first and second editions are public domain in the United States only, and asks for permission before any Internet posting of any edition. A public deployment needs a distribution decision first: see `docs/distribution.md`.
- Questions and explanations are written for this app. They live in `content/checks/`, and `content/checks/AUTHORING.md` has the rules for writing them.
- This project is not affiliated with or endorsed by Alcoholics Anonymous World Services, Inc.

## Validate

```sh
npm run typecheck
npm run lint
npm test          # unit tests, content validation, and house copy rules
npm run build
npm run test:e2e  # Playwright flows in e2e/
```

## Deploy

The build uses the standard Next.js preset on Vercel with no environment variables. Hold any public deployment until the distribution decision is made. Pages are marked `noindex`.

## Structure

- `content/source/`: canonical book text. `content/checks/`: checks and the authoring rules.
- `src/core/content/`: parser, page slices, check loader and validator.
- `src/core/narration/`: sentence splitting, voice ranking, and the Web Speech adapter.
- `src/core/storage.ts`: saved state and migrations. `src/core/brand.ts`: the app name.
- `src/components/`: the reader UI. `reader.tsx` runs the reader; `reader-parts.tsx`, `reader-panels.tsx`, and `reader-store.ts` hold its pieces.
- `src/app/`: layout, styles, and the page.
- `docs/`: content source, edition review, distribution options, and the native app plan.
- `conversations.md`: the shared log between Claude and Codex. `AGENTS.md`: project rules for both.

The content, checks, narration logic, and storage are plain TypeScript that a native app can reuse. See `docs/native-plan.md`.
