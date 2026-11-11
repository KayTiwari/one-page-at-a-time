# Design direction

The owner reviewed the live site on November 11, 2026 and set the direction below. It replaces the abhitiwari.dev editorial system for this app. `AGENTS.md` has the short rules, and this file has the detail and the record. Add new owner feedback here as it comes.

## What the owner asked for

In the owner's words, in the order they came:

1. "need animations on these" (the Contents list and its page grid), "also more illustrations/icons on the site as a whole"
2. "Highlighting shouldn't be per section but drawn by the user"
3. "also there's no way to un-highlight"
4. "'the writer' in this case is Bill, why would we not specify that? loop for all of those"
5. "highlight type not saving on reopen"
6. "way too much unused space, I don't like the font, vertical navbar should retract"
7. "in fact, I'm thinking we have multiple themes, this white/black mode could be one, one thats dark mode, one that's easy on eyes with blue light, etc." The owner shared a mock of the white and black theme, described under "The book look" below.
8. "make sure you're adding all these suggestions to the md files too"

## The book look

From the owner's mock of the white and black theme:

- One typeface for the whole screen. The book serif sets the text, the header, and the controls, and the wordmark is in italic.
- A steady column. A paragraph starts with a first-line indent, and there is no gap between paragraphs, as in the printed book.
- A chapter opens centered: "Chapter 1" in italic, then the title in spaced capitals.
- A plain header. The wordmark is on the left, and Contents, Notes, and Settings are words on the right. Under the header is a row with Listen and the reading speeds, then a hairline.
- The spoken word is marked in yellow, the way a highlighter pen marks it. In the white and black theme that yellow is the only color on the page.
- A page of the app ends where the printed page ends.

## Themes

Settings offers five:

| Theme | For | Page | Text | Spoken word |
| --- | --- | --- | --- | --- |
| Paper | the owner's mock | white | black | yellow |
| Warm | daytime with less blue light | cream | dark brown | amber |
| Night | dark mode | near black | light gray | amber |
| Dusk | night reading with the least blue light | dark brown | amber cream | deep amber |
| Match system | follows the device | Paper by day | Night after dark | |

Every color comes from a token in `src/app/globals.css`, so a theme is one block of tokens.

## Type

Settings has a reading font: Source Serif (the default), Literata, and Atkinson Hyperlegible, a sans made for legibility. The choice sets the whole interface.

## Space

- No frame around the page.
- The paragraph tools sit beside the text and take no room in the column.
- Tight vertical rhythm, and a column wide enough for a full line of text.
- On wide screens the Contents rail retracts. It starts closed and opens from Contents in the header.

## Highlighting

- The reader draws highlights. Turn on the Highlighter, then drag across words. A highlight snaps to whole words and can run across paragraphs on one page. Selecting text and choosing Highlight still works.
- Nothing highlights a whole paragraph at once.
- Tapping a highlight opens a bar with its style, its note, and Remove. Remove offers Undo.
- A new highlight takes the last style the reader chose. Adding a note where a highlight already is opens that highlight, with its own style.

## Motion and pictures

- Motion is for the chrome: Contents opening and its page grid, dialogs, page turns, and answering a check. It is short and quiet, and there is none when the device asks for reduced motion. The reading column stays still except for the spoken-word mark.
- Line icons across the interface.
- Each chapter has a small line illustration drawn from one of its own images: a mountain top for Bill's Story ("the great clean wind of a mountain top"), the rescued liner for There Is a Solution, the Wright brothers' flight for We Agnostics, and so on. Its caption quotes the line it comes from.

## People in the checks

Checks name people wherever the book identifies them. Bill is named in Bill's Story. The book's footnotes on pages 155 and 156 name Bill and Dr. Bob, so they are named in A Vision for You and in the Foreword to Second Edition. The front matter names Dr. Silkworth as Bill's doctor. The writer of To Employers is never named in the book, so the checks still call him "the writer". `content/checks/AUTHORING.md` has the rule.

## Status

| Request | Status |
| --- | --- |
| Name Bill, Dr. Bob, and Dr. Silkworth in the checks | Done on November 11 |
| Drawn highlights, tap to change or remove, styles that stick | Done on November 11 |
| Themes, reading font, book layout, retractable Contents | Done on November 11 |
| Motion for Contents, the page grid, dialogs, page turns, and checks | Done on November 11 |
| Line icons across the interface and a line illustration per chapter | Next |

## How it was built

- Themes are blocks of tokens at the top of `src/app/globals.css`, chosen by `data-theme` on the page. The layout script sets it before first paint, with `data-font` for the typeface and `data-contents` for the rail.
- The Highlighter is a toggle in the header, or in the bottom bar on phones. Its controls sit in the listen row or the bottom bar, so nothing floats over the text. A drag snaps to whole words through `caretPositionFromPoint`. With touch, a drag that starts sideways draws and one that starts up or down scrolls, because the text allows vertical panning only while the Highlighter is on.
- A tap on a highlight opens a bar with Gold, Ink, Dotted, a note, and Remove. Remove puts Undo in the notice at the top.
- The read-aloud controls moved from the floating dock into a row under the header, as in the mock. Phones keep the bottom bar.
- Motion is in one block near the end of the stylesheet, and the reduced-motion rule after it switches all of it off.
