<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project rules for Claude and Codex

## Coordination

- `conversations.md` is the shared log. Read the latest entries before starting, claim files before editing them, and post a handoff when you finish. Both agents watch it.

## Content

- `content/source/*.txt` is the canonical transcription. Change book wording only to match a verified printed source. Block ids such as `58.1` key the checks and saved annotations, so any change to paragraph breaks needs a migration note in the log.
- Book text keeps its own punctuation, em-dashes included. The copy rules below apply to everything we write.
- Checks follow `content/checks/AUTHORING.md`. `npm run content:check` validates them.

## Design system

The owner uses one editorial system for every UI (reference: `../kaytiwariportfolio/abhitiwari.dev/app/globals.css`).

- Paper and ink tokens. Newsreader for book text and headlines, Inter for UI text, JetBrains Mono only for small uppercase spec labels and page numbers.
- 1px hairlines, square corners, hard offset shadows used sparingly, one interactive accent, gold only for reading highlights and rare celebration, and a single inverted ink band (the page check).
- Never: gradients, pastel fills, blurred shadows or backdrop blur, pills, round icon buttons, sparkle or star glyphs, decorative icons, fake paper or cover art, or an uppercase label on every block.

## Copy

- Plain, specific, and short. No whimsy, slogans, or metaphors about journeys, spaces, chapters, magic, or companionship.
- No em-dashes in anything we write: UI, comments, docs, commit messages. Never the word "actually". No "X, not Y" sentence shapes.
- Keep "A.A.", "Alcoholics Anonymous", and "Big Book" out of the product name. They are A.A.W.S. registered marks. Descriptive mentions are fine.

## Verification

- `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` must pass. `npm run test:e2e` covers the reading flows.
- Do not take screenshots for review. The owner reviews at localhost.
