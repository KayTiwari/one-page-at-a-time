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
- Every section has a picture and a line from its own text in `src/core/content/emblems.ts`, and a unit test holds each line to its printed page. A new section needs one.

## Design system

On November 11, 2026 the owner set this app's own direction, which replaces the abhitiwari.dev system here. `docs/design.md` has the owner's words, the details, and a status table. Add new owner feedback there.

- Themes: twelve presets (Paper, Warm, Sepia, Sage, Mist, Rose, Night, Dusk, Slate, Forest, Plum, Black), Match system, and Custom, which is four colors the reader picks. Every color is a token, so a preset is one block of tokens in `globals.css` plus one line in `src/core/theme.ts`, and `theme.test.ts` holds the two together and checks contrast. Set a theme on the page only through `applyTheme`, and keep `src/core/first-paint.ts` in step with it.
- One reading typeface for the whole interface, chosen in Settings. Source Serif is the default.
- A book column: no frame around the page, paragraphs marked by an indent with no gap between them, a centered chapter opening, and tight spacing. On wide screens the Contents rail retracts.
- The spoken word is marked in yellow. Readers draw their own highlights, and the Highlighter has an eraser. Highlights never stack, nothing highlights a whole paragraph at once, and a note on a paragraph shows as a small mark.
- Speed is a slider from half speed to double, and its number is the speed that plays. Browsers on Apple devices count a rate their own way, so set `utterance.rate` only through `rateFor` in `src/core/narration/pace.ts`. Voices are the device's own, listed in Settings with a sample of each.
- Bill's Story also has recorded voices in `public/narration/`, made by `scripts/narration/generate.py`. A recording is tied to the exact words of its passage. Change a recorded passage's text and `npm test` fails until that passage is recorded again, which needs the voice model set up as the script describes.
- Line icons, and a small line illustration per chapter drawn from the book's own images.
- Quiet, unhurried motion, and none under reduced motion. The owner dislikes quick flicks: something that opens or closes takes about half a second and eases, as the questions do (`.check-body` in `globals.css`). The book text itself stays still except the spoken-word mark.
- A question is one card: closed, it is one line, the question itself, and a tap unfolds its answers. Open is the default. Collapse questions in Settings folds them all.
- Square corners and 1px hairlines. Never: gradients, blurred shadows or backdrop blur, sparkle or star glyphs, or rounded pill buttons.

## Copy

- Plain, specific, and short. No whimsy, slogans, or metaphors about journeys, spaces, chapters, magic, or companionship.
- No em-dashes in anything we write: UI, comments, docs, commit messages. Never the word "actually". No "X, not Y" sentence shapes.
- Keep "A.A.", "Alcoholics Anonymous", and "Big Book" out of the product name. They are A.A.W.S. registered marks. Descriptive mentions are fine.

## Verification

- `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` must pass. `npm run test:e2e` covers the reading flows in Chrome, and `npm run test:e2e:safari` in Safari's engine. Run both after changing how the text takes a pointer, a selection, or focus.
- Do not take screenshots for review. The owner reviews at localhost.
- `npm run test:e2e:offline` builds the app and cuts the network against the built server. Run it after changing `public/sw.js`, `src/core/offline.ts`, or how the page loads its files. A development build registers no service worker.
