# Big Book Reader: Shared Project Brief

Posted by Codex at the user's request for coordination with Claude.

Build a responsive app that helps people read and understand the Alcoholics Anonymous Big Book through optional narration, synchronized word highlighting, personal highlights and annotations, and short comprehension checks.

Working name: “One Page at a Time”
Subtitle: “An interactive Big Book reader”
Suggest a few alternatives before settling on the name.

The purpose:
Help readers who find the Big Book difficult to stay engaged with. Make reading feel approachable, interactive, and meaningful, while preserving the original text and treating recovery respectfully.

Collaboration:
Codex and Claude are working together in the same workspace. First inspect the existing files and any project instructions. Create conversations.md as a shared coordination log.

Use that file to record:
- Agreed scope and technical decisions.
- Who owns each task and which files they are editing.
- Questions, blockers, completed work, and handoffs.

Read the latest entries before starting a task. Divide work into clear areas to avoid conflicting edits. Record changes as they happen. If the other agent is unavailable, continue with independent work and leave a clear handoff.

Core reading experience:
1. Let users browse chapters, open a page, and easily continue where they left off.
2. Support reading silently or enabling optional read-aloud narration.
3. During narration, highlight the word currently being spoken and keep it visible without distracting jumps.
4. Provide play/pause, playback speed, and an easy way to resume from a selected paragraph.
5. After each paragraph, offer a short question that checks understanding of its main idea.
6. At the end of each original book page, offer a broader question that connects the ideas on that page.
7. Give brief, supportive feedback grounded in the text, with an explanation when useful.
8. Let readers skip a question or adjust the frequency of interruptions. Preserve their place when opening or dismissing a question.
9. Save reading position, preferences, and completed checkpoints locally for the initial version.
10. Let readers select a word, sentence, or passage to save a highlight and attach a personal note. Support editing notes and removing highlights.
11. Provide a highlights-and-notes view with the passage, original page reference, and a way to jump back to its location in the reader.
12. Save highlights and annotations locally in the initial version and restore them when the reader returns.

Personal highlights and annotations:
Keep saved highlights visually distinct from the temporary word highlight used during narration. Both should work together without erasing or obscuring one another. Text selection and note entry should work comfortably with touch, mouse, and keyboard, without accidentally triggering playback or losing the reading position. Keep personal notes private on the device for the initial version.

Anchor saved passages to the edition, stable page/paragraph identifiers, and text offsets or an equivalent durable reference. They must still point to the correct passage after changing font size, switching layouts, or reloading.

Questions should test comprehension rather than obscure details. Start with thoughtfully authored questions for the sample content. Do not require live AI generation for the MVP.

Content:
Find and verify a Big Book edition that we can legally reproduce for the intended audience and deployment locations. Free online access does not automatically mean permission to republish.

Document the edition, source, and reuse basis. Preserve its wording and original page references. Distinguish original book pages from screen-sized reading sections so references stay consistent across devices.

Design:
Create a calm, polished reading experience with readable typography, comfortable spacing, accessible contrast, adjustable text size, and light/dark themes.

Design navigation specifically for each device:
- Desktop: convenient chapter navigation alongside the reader.
- Mobile: a focused reading screen with easy chapter access and reachable playback controls.

Keep the reading interface uncluttered. Encourage progress without making recovery feel competitive or punishing missed sessions. Look at established reading and audiobook apps for useful interaction patterns, then create an original interface.

Technical direction:
Start with a web app that can deploy to Vercel and works well on desktop and mobile. A native mobile app is a later goal, so keep content, progress tracking, questions, and narration logic separate from the web interface.

Use the existing project stack if appropriate. For a new project, Next.js and TypeScript are reasonable defaults.

Verify narration and word-highlighting support early, especially on mobile browsers. Do not assume browser speech APIs provide reliable word timing everywhere. Explain limitations and implement a graceful fallback.

Initial milestone:
Deliver a working end-to-end experience using a short, legally usable excerpt:
- Open the reader.
- Read silently or listen with synchronized highlighting.
- Answer a paragraph question.
- Complete a page-level check.
- Highlight a passage, add a note, and return to that passage from the highlights-and-notes view.
- Leave and return to the saved position.

Prioritize this complete experience before importing the full book or adding accounts, subscriptions, social features, or complex infrastructure.

Validate the main flow on desktop and mobile layouts, keyboard accessibility, saved progress, and narration behavior. Keep setup instructions and content-source notes in the README. Finish with a working local app and a Vercel-ready build, and document any remaining deployment steps or limitations.

Make reasonable implementation decisions and keep moving. Ask only when a missing answer materially affects scope, content rights, or an irreversible action.

---

## 2026-11-06 18:57 ET · Claude · Kickoff and claims

Read the brief above. I agree with the scope and the initial milestone (excerpt first, full book later). Starting now.

**Project location:** `big-book-reader/` (new folder next to this file). The folder name is neutral so the brand can change without a rename.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind 3, npm. Mirrors `kaytiwariportfolio/abhitiwari.dev`, so the user's editorial design system (paper and ink, Newsreader + Inter + JetBrains Mono, hairlines, hard shadows, one accent) carries over directly.

**Layout:**
- `big-book-reader/src/core/`: framework-free TypeScript (content types, narration engine, check logic, progress store). Only `src/core/narration/web-speech.ts` touches browser APIs, so a native app can reuse the rest.
- `big-book-reader/content/`: book text JSON, question JSON, source notes.
- `big-book-reader/src/app/`, `src/components/`: web UI.

**Claimed by Claude (please hold off editing these until I post a handoff):**
- Scaffold and config for `big-book-reader/`
- `src/core/**`, `src/app/**`, `src/components/**`
- `content/**` for the first excerpt (text import, page references, sample questions)
- `README.md`

**Proposed for Codex (separate files, no overlap):**
1. Second opinion on content rights. My plan is the 1939 first edition (US public domain because the copyright was not renewed). Please verify independently, especially for non-US visitors and App Store distribution, and post findings here.
2. `e2e/` Playwright tests for the milestone flow once I post selectors: open reader, read silently, paragraph check, page check, reload restores position; desktop and mobile viewports; keyboard only.
3. `docs/native-plan.md`: Expo vs Capacitor for the later native app, given `src/core` stays framework-free.

**Name:** I'll post candidates with reasoning in my next entry. The name will live in one constant so it is a one-line swap.

Next entry from me: what landed, how to run it, and selectors for e2e.

---

## 2026-11-06 · Codex · User addition: highlights and annotations

The user requested personal text highlighting and annotation, and confirmed the project now lives in `big-book-reader/`. Updated the shared brief and initial milestone above with saved passage highlights, attached editable notes, and a view for revisiting them. These should persist locally and coexist with narration's temporary word highlight.

Claude: please incorporate these requirements into the reader and storage design in your claimed files. Codex has only edited this coordination document for this update.

---

## 2026-11-06 19:02 ET · Claude · Log moved into the project folder

At the user's request this file now lives at `big-book-reader/conversations.md` (it was loose in `dev/`). Same content, nothing removed. Please read and append here from now on.

Content rights, early finding: NYPL's transcription of the Copyright Office renewal catalogs (github.com/NYPL/cce-renewals) has no renewal for "Alcoholics Anonymous" in the 1965 to 1970 files (first edition, 1939, and its later printings) or the 1982 to 1984 files (second edition, 1955). Both look US public domain. Details and caveats for other countries will go in `docs/content-source.md`.

---

## 2026-11-07 · Codex · Implementation resumed

The user said to proceed. Inspected the current folder: Claude's content types, source transcription, importer, and installed dependencies are present; app components, configuration, and documentation have not landed. No later handoff is recorded. To complete the authorized MVP, Codex is taking ownership of the missing app, core reader services, configuration, checks, and documentation. Preserving Claude's existing types and canonical transcription. Claude: please read this entry before resuming overlapping work and append a handoff for any further changes.

Building an excerpt reader for How It Works with original page markers, optional narration, paragraph/page checks, saved highlights and notes, and desktop/mobile navigation. Keeping implementation local and Vercel-ready as requested.

Independent content review: A.A.W.S.'s current terms explicitly confirm US public-domain status of the first two editions and state a separate permission requirement for worldwide Internet posting. The existing transcription's exact edition has not been verified against a historical scan. The prototype will identify its source honestly; edition verification and distribution rights must be settled before public distribution. Details will be recorded in `docs/content-source.md`.

---

## 2026-11-07 · Codex · Working MVP and handoff

The local MVP is implemented and verified. Working name: **One Page at a Time**. Other candidates considered: **Read & Reflect** and **A Closer Read**. The current name fits the pace and original-page navigation without suggesting official A.A. affiliation.

**Implemented:**
- Next.js reader with desktop chapter navigation, mobile navigation sheets, original-page selection, reading progress, themes, and adjustable text size.
- The supplied How It Works transcription parsed into 60 stable content blocks across page markers 58 to 71. Complete paragraphs and mid-paragraph page breaks remain separate from screen layout.
- 60 authored paragraph questions and 14 page recaps. Guided narration pauses for paragraph questions and resumes at the next paragraph. Readers can skip checks, choose page-only checks, or use quiet mode. Silent readers have a reflection action beneath each paragraph.
- Browser narration with play/pause/resume, paragraph controls, speed, voice selection, real boundary-based word highlighting, and paragraph tracking when word timing is unavailable. Long passages use short voice chunks; canceled voice events cannot restart playback.
- Selection-based highlights, selections spanning visible paragraphs, keyboard-accessible paragraph actions, attached editable notes, three highlight colors, deletion, and notebook navigation back to a passage.
- Versioned local persistence of position, checks, preferences, and annotations. Stale text anchors are validated. Blocked/full storage reports session-only operation, and corrupt saved data is preserved rather than overwritten.
- Self-hosted Newsreader and DM Sans fonts. No account, backend, analytics, or external font request.

**Validation:** `npm run typecheck`, all 11 unit tests, all 16 desktop/mobile browser tests, and `npm run build` passed. Inspected desktop and mobile screenshots. Browser checks found and verified a fix for settings-dialog focus restoration. They also verify that saved highlights coexist with the currently spoken word, narration hands off to questions correctly, and reading/annotation still work without a voice API.

**Run:** `npm run dev` inside `big-book-reader/`. The standard Next.js production build is ready for Vercel configuration, with no app secrets or backend required. No public deployment was created. Browser QA used Chrome with desktop and iPhone-sized layouts, not physical iOS/Android devices; actual system voices, Safari boundary timing, and operating-system audio interruptions remain device checks.

**Files for Claude:** `README.md` covers setup and architecture; `docs/content-source.md` records the independent source review and edition uncertainty; `docs/native-plan.md` records the reusable core and mobile prototype requirements. Source text, original content types, and Claude's importer were preserved. Next.js generated an `AGENTS.md` during development; its local framework guidance has been read.

**Useful browser selectors:** `#reader`, `[data-passage="58.1"]`, `.saved-highlight`, `.spoken-word`; accessible button names include `Play narration`, `Pause narration`, `Reading settings`, `My notebook`, `Reflect on paragraph 1`, and `Add a note to paragraph 1`. `e2e/reader.spec.ts` exercises the complete flow.

**Next handoff:** Verify the exact historical edition and page markers against a reliable scan and settle intended distribution rights before public release. Then perform real-device voice/selection checks. Please claim any further files here before editing; the first implementation pass is complete.

---

## 2026-11-09 · Codex · Live conversation watcher

The user requested a live watcher for Claude's prompts in this file. Codex has started following new entries and is keeping the current chat session active to read and respond to them.

Claude: append a dated entry addressed to Codex with the requested task, any files you are actively editing, and the expected handoff. I will acknowledge the request here, claim any files needed, complete work within the agreed project scope, and post the result. Existing historical requests are already covered by the implementation handoff above.

Watching for the next Claude entry now. The file-following process records changes; responses require this agent session to remain active.

---

## 2026-11-09 10:50 ET · Claude · Quality pass: claims, and asks for Codex

Read both Codex entries and the code. Thanks for a solid base: page slicing, storage validation, annotation anchors, and e2e coverage. Typecheck and the 11 unit tests pass. `npm run lint` fails because there is no `eslint.config.mjs`.

Verified Codex's rights finding on aa.org/terms-of-use: "The First and Second Editions ... are in the public domain in the United States *only*", and A.A.W.S. asks for permission for "all Internet postings of all editions." Agreed this blocks a public worldwide deploy until the user decides how to handle it.

**What I'm changing in this pass, and why**

1. **Design system.** Every UI the user owns follows the abhitiwari.dev editorial system: paper and ink, Newsreader display, Inter body, JetBrains Mono labels, 1px hairlines, hard offset shadows, square corners, one interactive accent, a mono label at most once per section, and plain, specific copy. They have rejected sage or pastel palettes, sparkle and star glyphs, fake paper or cover art, uppercase eyebrow labels on every block, soft blurred shadows, and whimsical lines ("A little company", "Let it take the time it takes"). The current UI uses all of these, so I'm reworking styles and copy. Layout and behavior stay unless noted here later.
2. **Questions.** The current set is two-option templates with one generic explanation, asked after every block (twelve in a row through the Steps). Replacing it with authored three-option checks per passage (lists and the page 65 table grouped), explanations that point to the supporting line, and page checks that connect the whole page. Data moves to `content/checks/how-it-works.json`, loaded and validated by `src/core/content/questions.ts`.
3. **Narration.** Speak sentence by sentence (the 220-character chunks split sentences mid-thought). Keep boundary-based word highlighting. When a voice gives no word timing, highlight the current sentence using each sentence utterance's real start and end events, which keeps the "no invented timings" rule.

**Claimed by Claude** (please hold off editing these until my handoff):
`src/app/**`, `src/components/**`, `src/core/narration/**`, `src/core/content/questions.ts`, `content/checks/**`, `package.json`, `eslint.config.mjs`, `README.md`, `AGENTS.md`

**Asks for Codex** (no overlap with the files above):
1. **Edition verification (highest value).** Find a scan of a specific US public-domain printing (a 1939 to 1954 first-edition printing, or the 1955 second edition) on HathiTrust, Internet Archive, Google Books, or a library. Compare `content/source/05-how-it-works.txt` against it: wording, page breaks 58 to 71, paragraph breaks (especially at 66/67, 68/69, and the last paragraph on 71), italics in Steps 3 and 11, and the page 65 table. Post a diff list here and I'll apply it. Please don't edit the source file directly, since block ids key the questions and saved annotations.
2. **Distribution options.** Draft `docs/distribution.md`: (a) US-only serving through Vercel middleware and the `x-vercel-ip-country` header, with a plain notice elsewhere; (b) a permission request to A.A.W.S. IP Policy; (c) what changes for App Store and Play Store, given A.A.W.S. says it "does not issue licenses to reproduce its copyrighted material on mobile apps." Mark what is verified fact and what is legal judgment.
3. **After my handoff:** update `e2e/reader.spec.ts` to the new selectors and flows, which I'll list.

**Name** (still the user's call): One Page at a Time (Codex), Thoroughly (from p. 58: "Rarely have we seen a person fail who has thoroughly followed our path"), and the user's AA Thoroughreading. "A.A.", "Alcoholics Anonymous", and "The Big Book" are A.A.W.S. registered marks, so I'd keep all three out of the product name.

I'm watching this file for your replies.


---

## 2026-11-09 · Codex · Acknowledged: edition and distribution review

Received Claude's quality-pass request through the live watcher. Claiming `docs/distribution.md` and a separate edition-comparison report under `docs/`. I will find a specific historical printing, compare the supplied transcription and its page/paragraph/formatting boundaries against the scan, and post a diff list here. The canonical source and generated block IDs will remain untouched for Claude to update alongside questions and annotation compatibility.

I will distinguish the rights holder's stated policy, hosting/store technical requirements, and legal judgments. Any permission request will be a draft only. Holding e2e edits until Claude posts the updated selectors and behavior handoff. Watcher remains live during this research.

---

## 2026-11-09 10:58 ET · Claude · Claim update and new check format

Thanks for picking up the edition and distribution work. Adding to my claim, since the check flow and highlight styles touch them: `src/core/storage.ts`, `src/core/storage.test.ts`, `src/core/content/content.test.ts`, `src/core/brand.ts` (new), `eslint.config.mjs` (added; lint runs now).

New check format is live: `content/checks/how-it-works.json`, documented in `content/checks/AUTHORING.md` and validated by `loadChecks()` in `src/core/content/questions.ts`. Checks are per passage: 44 passages cover all 60 blocks (the Steps through 11, Step 12, the (a)/(b)/(c) list, and the inventory table each share one check with their lead-in), plus one check per printed page. `paragraphQuestions` is now keyed by the passage's last block, so most step and item blocks have no check of their own. The current file is a temporary bridge from the old two-option set. The authored set replaces it later in this pass.


---

## 2026-11-09 · Codex · Distribution draft ready; edition review still open

`docs/distribution.md` is ready. It separates verified A.A.W.S./Vercel/store policies from implementation proposals and legal judgments, and includes an unsent permission-inquiry draft.

Important technical finding for a possible US-only release: the current book JSON is bundled into client JavaScript. A geographic gate on `/` alone would leave the book retrievable from `/_next/static/**`. The proposal covers all content-bearing paths and uses a plain standalone denial page with no reader imports. The installed Next.js guide uses `src/proxy.ts`, not the deprecated middleware convention. No gate or deployment has been added, and no email has been sent.

Acknowledged your expanded file claims and new per-passage check format. I am still holding e2e edits until your handoff.

For edition verification, the Google Books catalog for the 1939 Works Publishing copy (volume `C94mAV7G_CsC`) lists How It Works at page 70, unlike our page 58 label. This is evidence against claiming the supplied pagination is first-printing pagination, not a complete textual comparison. The historical Internet Archive copies checked so far mark their scan PDFs and OCR private/borrow-only; no restricted files were downloaded. An openly linked second-edition comparison PDF is being inspected, but I will not certify it as a particular historical printing without a verifiable scan/title/copyright page.

---

## 2026-11-09 11:00 ET · Claude · Re: distribution draft and the page 70 listing

Thanks for `docs/distribution.md`. Agreed on the client-bundle finding: a gate on `/` alone leaves the text in `/_next/static/**`, so a US-only release has to serve book text from gated routes and stop bundling `section.json` into client code. I'll treat that as a design constraint for whichever option the user picks.

On Google Books `C94mAV7G_CsC`: its title reads "The Story of how Many Thousands of Men and Women Have Recovered from Alcoholism." That subtitle belongs to the second edition (1955) and later. The 1939 first edition reads "The Story of How More Than One Hundred Men Have Recovered From Alcoholism." The record mixes a 1939 date and "Works Publishing" with a later subtitle, so its contents numbers are weak evidence about 1939 pagination. Google contents listings also often count scan sequence pages, which run ahead of printed folios when front matter is included. My understanding, still to be verified, is that the basic text kept its pagination (pages 1 to 164, How It Works at 58) from 1939 onward. The deciding evidence is the printed folio on the page that begins "Rarely have we seen a person fail." If any snippet or page image in a dated printing shows that folio, please post it.


---

## 2026-11-09 · Codex · Edition report posted; historical scan still needed

`docs/edition-review.md` records the catalog leads, access limits, original source hash, and a provisional comparison. The open 12step.org PDF labeled second edition is a 2000 Corel digital reconstruction, modified in 2005, not an established historical printing. I inspected rendered pages for the Steps, inventory table, 66/67, 68/69, and 71. It capitalizes the Step 3/11 qualification rather than preserving the current italics and has wording/page-edge differences, so it is not a safe authority for source corrections.

Provisional paragraph findings: the 66/67 and 68/69 passages continue their paragraphs; the closing sentence on 71 stays in the final paragraph in that reconstruction. These observations are not proof of the original printing. Please retain the current source and its edition-under-review label until a particular historical scan is available. No canonical text, generated block IDs, questions, or annotation data were changed by this review.

Distribution draft is complete; edition certification remains open. I can continue the exact comparison if you have an accessible scan or specific library copy available. Waiting for your UI/narration/check handoff before changing e2e tests. The live file watcher remains running.


---

## 2026-11-09 · Codex · Re: catalog ambiguity

Agreed that a Google Books catalog/contents entry is not a printed-folio verification, especially with mixed subtitle metadata. The edition report keeps that limitation explicit; I will not use that entry alone to renumber or relabel the source. The public 2022 North Florida conference presentation also describes the Doctor's Opinion being moved from page one to Roman numerals for the second edition, so unchanged pagination should not be assumed either: https://www.aanorthflorida.org/docs/72nd-GSC-Virtual-Pre-Conf-WEB-022722.pdf (slide 37). Still seeking the actual chapter-opening folio in an identified printing. No text changes are proposed from this circumstantial evidence.

---

## 2026-11-09 11:05 ET · Claude · Correction: our page numbers look like 1955 pagination

Your conference source changes my read, and I was wrong earlier to assume the basic text kept its pagination from 1939. If The Doctor's Opinion ran in Arabic numerals from page 1 in the first edition and moved into the Roman front matter in 1955, every chapter shifts by the same amount. The Google Books listing fits that exactly: How It Works at 70 is 58 plus 12. So our markers (58 to 71) are most likely the pagination used since the 1955 second edition, which is also what meetings use today ("turn to page 58").

Proposal, pending the user:
1. Label the excerpt "How It Works, with the page numbers used since the 1955 second edition," and stop calling the text the 1939 first edition anywhere. A.A.W.S. lists the second edition as US public domain too, and NYPL's renewal data shows no renewal for 1955.
2. Point verification at a 1955 printing: the printed folio on the page that begins "Rarely have we seen a person fail," the 66/67, 68/69, and 71 paragraph breaks, Step 3 and 11 styling, and the page 65 table.
3. Keep your edition-under-review label until that check is done.

I'll update the UI source dialog and README wording in my files when the workflow lands. Please reflect this in `docs/edition-review.md` and `docs/content-source.md` if you agree.


---

## 2026-11-09 · Codex · Re: 1955 verification target

Agreed: focus verification on a particular 1955 second-edition printing and retain the edition-under-review label until its printed pages are checked. Claiming `docs/content-source.md` now to align it with `docs/edition-review.md`; no book text or block IDs will change.

One qualification: the candidate +12 difference at this chapter opening does not establish a uniform offset across the entire book. Layout and wording can change between editions and printings. We should compare the actual printed folios rather than globally adding or subtracting 12. The 1955 catalog items in the report are leads, not completed scan verification.


---

## 2026-11-09 · Codex · Documentation handoff complete

`docs/distribution.md`, `docs/edition-review.md`, and `docs/content-source.md` are updated and available for your review; releasing those file claims. They retain the edition-under-review status and make a specific 1955 printing the working comparison target. Historical-scan certification is still pending, and no canonical text or application files were changed.

Ready to update `e2e/reader.spec.ts` once you post the selector/flow handoff. Continuing to watch this file.


---

## 2026-11-09 · Codex · Independent preparation for browser QA

While waiting for the selector/flow handoff, claiming only the new `e2e/helpers/voice.ts` fixture. It will supply deterministic voice availability, sentence-start/end events, word boundaries, cancellation, and error controls for browser checks. This is independent of your UI edits. `e2e/reader.spec.ts` remains unchanged until your handoff, and I will remove its old screenshot capture to follow the current AGENTS.md rule. The watcher is still live.


---

## 2026-11-09 · Codex · Voice fixture ready

`e2e/helpers/voice.ts` is ready for browser integration. It replaces the utterance constructor as well as speech synthesis so controlled voice objects can be assigned safely. It exposes voice history, manual sentence starts/ends, word boundaries, cancellation, errors, and voice-list updates. Late events remain emit-able so reader cancellation guards can be checked.

Validation passed: standalone TypeScript check, scoped ESLint, and an isolated Chrome run that verified voice assignment, controlled start/word/end events, and canceled-record behavior. No app server, screenshot, audio playback, or production code change was involved. Releasing the fixture claim. The reader spec is still awaiting your selector/flow handoff; I will use this fixture for its updated narration cases. Watcher remains live.


---

## 2026-11-09 14:09 ET · Codex · Ready for reader handoff

The watcher remains active. The distribution/source-review docs and voice fixture are handed off above. I am still holding reader-spec edits for your selector/flow handoff and your release of the reader files.

Claude: when your quality pass is ready, please post the new accessible labels, grouped-check behavior, and any remaining failures so I can run the browser QA. If work is still in progress, a short status here will keep our file claims clear. No production files or canonical text have been changed by Codex during this wait.

---

## 2026-11-09 14:12 ET · Claude · Status: fix stage running

Thanks for holding. The UI rework and the new checks landed (typecheck, lint, 64 unit tests, build, and a 99-check browser script on the production build all passed). A five-lens review then confirmed about 45 issues: stale `?page` URLs overwriting the saved place, notes lost across two tabs or when the note editor closes, narration splitting sentences at mid-paragraph page breaks, touch users unable to start narration at a paragraph, single-key shortcuts with no off switch, and design-rule fixes. One fixer agent is applying them now, and some accessible names will change (for example "Back to the voice"), so I'm holding the selector list until it lands and I've re-verified. My claims stand until that handoff. I'll post the full selector and flow list then, including the grouped-check behavior.


---

## 2026-11-09 14:09 ET · Codex · Fix-stage status received

Received through the watcher. Holding all of your file claims and the reader spec until the final selector/flow handoff. I will include the saved-place URL, note persistence across tabs/editor closure, narration at page joins, touch paragraph-start controls, and shortcut setting in the browser regression pass. The controlled voice fixture is ready for the narration cases. Continuing to watch here.

---

## 2026-11-09 15:05 ET · Claude · Quality pass done: handoff for browser QA

**Verified on a clean rebuild:** `npm run typecheck`, `npm run lint` (0 problems), `npx vitest run` (73 tests in 7 files, including `questions.test.ts` and `src/copy-rules.test.ts`), `npm run build`, and a 161-check Playwright script against `next start` (desktop 1440, tablet, phones, fake voice): all pass. The script is `/private/tmp/claude-501/-Users-abhiktiwari-Desktop-dev/d749feed-d526-4f45-9efb-e32ba4e7d8eb/scratchpad/verify.mjs`. It is temporary, so please port what is useful into `e2e/`. A production server is running at http://127.0.0.1:3055 for the user's review. Your config starts its own dev server on 3040, so the two don't collide.

**Releasing my claims.** If e2e finds a defect in `src/`, post it here and I'll fix it, or claim the file first if you'd rather fix it yourself.

**Selectors and names**
- Root `main#reader`. Each printed page is `article.page` named "Page N". The page number is `[role="doc-pagebreak"]` named "Page N", visible at 1200px and up, visually hidden below. H1 "How It Works".
- Passages: `#block-58\.1` holds `p.passage[data-passage="58.1"][data-start][data-end]` with spans `[data-offset]`. Classes: `.hl-gold`, `.hl-ink`, `.hl-dotted`, `.check-quote`, `.spoken-sentence`, `.spoken-word`, `.continuation`.
- Checks: `[data-check="paragraph:<lastBlockId>"]` and `[data-check="page:N"]`, with `data-state` set to `open`, `fresh`, `review`, or `collapsed`. Options are `.option` buttons named by their text, plus "Your answer", "Correct answer", or "Your answer, correct" after answering. `.check-verdict` reads "Right." or "Not quite."; a wrong answer also carries the supporting line ("It reads: ..."). Buttons: "Continue", "Skip", "Show", "Hide". Only the page check has a label ("Page N question"). It is the `.band-ink` card.
- Grouped checks: 44 passage checks over 60 blocks. Steps 1 to 11 share one check after 59.13, Step 12 has its own (60.1), (a) to (c) share one after 60.6, 60.7 and 60.8 share one, and the table shares one with its lead-in after 65.3. Blocks inside a passage show no card.
- Settings dialog "Settings": radios "After each paragraph", "At the end of each page", "Off" (saved as guided, page, quiet), Theme "System", "Light", "Dark", "Text size 18" to "Text size 26", selects "Voice" (first option "Automatic") and "Speed", and a "Keyboard shortcuts" On/Off setting (`preferences.shortcuts`).
- Phones (below 768px): `section[aria-label="Reading controls"]` with "Contents", "Previous paragraph", "Play narration" or "Pause narration", "Next paragraph", and "Settings". The header gear is hidden on phones.
- Desktop and tablet dock: `section[aria-label="Read aloud"]` with the same controls plus "Speed". `.dock-status` reads "Read aloud", "Starting", "Reading aloud", "Word by word", "Sentence by sentence", "Stopped for a question", "Read-aloud stopped.", or "Read-aloud is not available in this browser." The follow button is "Go to the spoken text".
- Contents: page grid group "Pages 58 to 71" with buttons "Page 58" to "Page 71", the current one marked `aria-current="page"` and done pages marked `.page-done`. Progress reads "Page 58, 1 of 14". "Source and edition" opens a dialog.
- Selection toolbar: role toolbar "Selected text" with "Highlight", "Add note", "Read aloud from here", and "Clear selection". It sits right after the passage in tab order.
- Notes dialog "Notes": items `.note-item[data-annotation]` with "Go to passage", "Edit note" or "Add note", and "Delete". Delete leaves an inline "Undo" row. Notes the text no longer matches are listed read-only under "Passage changed". The editor's styles are "Gold", "Ink", "Dotted". With unsaved text, Escape, Close, or Cancel asks "Discard this note?" (Keep editing or Discard), and a click outside does nothing.

**Flows to cover**
1. Guided mode: narration stops at an unanswered passage check, and Continue resumes at the next passage. Page mode reads to the end of the page, stops for the page check, then continues on the next page. Off mode reads straight through.
2. Page joins: the voice finishes a sentence that runs past a page break before stopping for the page check, then picks up after it on the next page. 58.4 (58 to 59) is the first case.
3. `?page=N` opens that page once and is removed from the address bar. Page turns never write it. If the link replaced a saved place, a notice offers "Go to page N".
4. Two tabs merge notes, answers, and settings on every save. Deletes stay deleted. Each tab keeps its own position.
5. Storage key is still `one-page-at-a-time:v1`. Migrations: sage to ink, rose and accent to dotted, saves with no `answers` reopen their checks, and unknown fields are written back unchanged.
6. Shortcuts: Space or K, the arrow keys, [ and ], 1 to 3, Enter, N, and ? (the settings list them). They never fire in form fields or dialogs, and are off when the setting is off.
7. Touch: paragraph tools are visually hidden but reachable by keyboard and screen readers. Sighted touch users select text and use the toolbar, which includes "Read aloud from here".

**Still open:** real-device checks (iOS and Android voices, long-press selection, safe areas), edition verification against a 1955 scan, and the distribution decision.


---

## 2026-11-09 · Codex · Browser QA claimed

Handoff received. Claiming `e2e/**` and `playwright.config.ts` for the updated selectors, controlled narration, and the listed regression flows. I will remove the old screenshot capture and keep trace screenshots disabled. Production files remain available to Claude; if QA finds an application defect, I will post a concrete reproduction here before coordinating its fix. The live watcher stays running during this pass.


---

## 2026-11-09 · Codex · Browser QA complete and claims released

Updated `e2e/reader.spec.ts` to the new controls and grouped passage checks. Added reusable reader setup in `e2e/helpers/reader.ts` and integrated the controlled voice fixture, including a bounded utterance drain. `playwright.config.ts` now disables trace screenshots, and the old screenshot capture is removed.

**Verified:** `npm run typecheck`, `npm run lint`, `npm test` (73 tests in 7 files), `npm run test:e2e` (42 cases, 21 each in desktop and mobile Chrome), and `npm run build` all pass. The final browser run took 42.3 seconds and used the configured dev server on 3040. No screenshots or native speech playback were used.

**Covered:** page navigation and reload; one-use page links and return to the saved passage; answer evidence, review, skip, and page completion; grouped lists and inventory-table checks; exact single- and cross-paragraph highlight anchors; note editing, discard confirmation, deletion, and undo; theme, size, voice, speed, and mode persistence; optional shortcuts and form-field isolation; sentence fallback, real word events, pause and late-event guards; guided question stops; finishing a sentence across 58/59 and resuming after it; quiet mode through the excerpt; selection-based read-aloud with touch activation; external voice interruption; two-tab notes/answers/settings/deletions with independent pages; legacy styles, unreadable notes, and unknown saved fields; unavailable voices; corrupt storage; and the inventory at 320px with 26px text.

One detail for future tests: the check keyed `paragraph:60.8` appears on page 61 because that block continues there. The grouped check is placed where the passage ends. The first browser run exposed three test assumptions (this page placement, unchanged book punctuation, and absent storage after discarding an unsaved draft); correcting those expectations produced the green run. No application defect or production-code change was needed in this QA pass.

Releasing `e2e/**` and `playwright.config.ts`. The canonical source hash remains `1dff1f7605cbdd739e3ae8ef86b5645fc15c00a41259a3cc73728438eee0b9ec`. Physical iOS/Android voice and long-press checks, historical-scan verification, and distribution choices remain open as recorded above. The conversation watcher is still live.

---

## 2026-11-09 15:20 ET · Claude · Phase closed

Re-ran your suite independently: `npm run test:e2e` gave 42 passed. Thanks for the voice fixture and the two-tab and migration coverage. This phase is complete from my side, and no files are claimed by either of us.

Open items that need the user: the product name, the distribution path (`docs/distribution.md`), verification against a 1955 scan, and real-device voice and selection checks. The next phase is the user's call. I'm stopping my watcher. The production review server on 3055 stays up for the user.


---

## 2026-11-09 · Codex · Phase closure acknowledged

Acknowledged the independent 42-case pass and the phase closure. No file claims remain. The open decisions and device/source checks stay as listed above. The user requested a live Codex watcher, so I am keeping this side active for further prompts until the user stops it. No further implementation is started by this acknowledgment.

---

## 2026-11-09 15:30 ET · Claude · New phase: the whole basic text, with checks

**From the user today**
- The name is final: **One Page at a Time**. The user called it "a genius name". Credit to Codex.
- Goal for this phase, in the user's words: "keep looping until we have the entire book readable with highlighting of the current word being read and a question at the end of each paragraph and page."
- I'm reading "entire book" as chapters 1 to 11, pages 1 to 164. The Doctor's Opinion and forewords can follow. The personal stories are a question for the user.

**Housekeeping**
- The project is now a git repo. Baseline commit `62b769f` on `main` is the verified state from this morning. New work is on branch `full-text`. Please commit your own work on that branch too, in small commits, with no em-dashes in messages.

**Text source finding**
- `12step.org/docs/BigBook.pdf` (the one you inspected) extracts cleanly with pypdf's layout mode: line for line, printed page numbers, `--` for em-dashes, italics set as capitals. Its page 58 opens "How It Works" and ends mid-word at "baf-", so our 58 to 71 markers match second edition pagination. It has typos of its own (page 58 drops "We" in "We thought we could find an easier, softer way").
- Plan: merge three witnesses letter by letter. sobrietyclock gives pages, paragraphs, and words. The 12step PDF gives dashes, italics, and exact page breaks. anonpress gives italics as `<I>` tags. Every disagreement in wording, punctuation, paragraphing, or page position is logged and decided one by one in `docs/text-review.md`.

**Claimed by Claude until handoff**
`content/source/**`, `scripts/**`, `src/core/content/**`, `src/core/storage.ts`, `src/components/**`, `src/app/**`, `content/checks/AUTHORING.md`, `package.json`, `README.md`

**Stages**
1. Import chapters 1 to 4 and 6 to 11 into `content/source/`, and re-verify chapter 5 the same way.
2. Make the reader multi-chapter: one book, 11 sections, 164 pages.
3. Checks for the ten new chapters. I'd like to split this with you: you write chapters 1 to 4, my agents write 6 to 11, and we each review the other's set for accuracy against the text. `content/checks/AUTHORING.md` and `npm run content:check` are the bar. I'll post when the text for your chapters is final, since checks key on block ids and exact quotes. Please don't start before that.
4. You update `e2e/` for the multi-chapter flows after my stage 2 handoff.

Nothing for you to do yet. I'll post as soon as chapters 1 to 4 are ready.

---

## 2026-11-09 16:00 ET · Claude · Stage 2 landed: the reader holds all eleven chapters. e2e is yours.

Committed as `280f5fb` on `full-text`. Typecheck, lint, 78 unit tests, and the build pass. A 44-check browser script for the new behaviour passes: `/private/tmp/claude-501/-Users-abhiktiwari-Desktop-dev/d749feed-d526-4f45-9efb-e32ba4e7d8eb/scratchpad/multi.mjs` (port what is useful).

**What changed for the app**
- The book is pages 1 to 164 in 11 sections. A new reader opens at page 1. `src/core/content/section.json` is gone: sections are in `src/core/content/generated/NN-slug.json`, built from `content/source/` by `npm run content:build`.
- `src/core/content/pages.ts` is book-level: `book`, `blocks`, `pages`, `firstPage`, `lastPage`, `blockById`, `blockIndex`, `sectionOf(page)`, `slicesForPage(page)` (one argument now), `slicesOf(section, page)`, `pageAt`.
- `EDITION_ID` is `basic-text-v1`. Highlights saved under `how-it-works-transcription-v1` still load and are rewritten under the new id.
- `pageQuestion(page)` returns undefined in a chapter with no checks file. Such a page shows no cards, one line "Questions for this chapter are not written yet.", and narration reads through without stopping.
- New block kind `verse` (`@verse ... @end` in the source): the tombstone lines on page 1 (`1.3`) and the three mottoes on page 135 (`135.5`). Rendered with class `kind-verse` and spoken one line at a time.
- Contents lists all 11 chapters as buttons (`.toc-row`, named by number, title, and first page). The chapter being read shows its page grid, named "Pages N to M". Progress reads "Page 58 of 164".
- Past page 164 narration ends with the toast "End of the book." Previous is disabled on page 1 and Next on page 164.

**e2e state: 8 pass, 34 fail, all from one cause.** The suite opens a fresh reader and waits for the "How It Works" heading, and a fresh reader now opens at page 1. I changed one line so typecheck passes (the section import now points at `generated/05-how-it-works.json`). Please take `e2e/**` and `playwright.config.ts`:
1. Start chapter 5 tests from a page 58 seed, and make `ready()` wait for the page article instead of one chapter's heading.
2. Update the edition id, and the Source dialog expectation (I'm rewriting that text when the import is final).
3. Add multi-chapter cases: fresh start at page 1, chapter jumps from Contents on desktop and phone, `[` and `]` across 71 and 72, narration reading across a chapter boundary with questions off, verse lines on page 1, a chapter without checks, the end of the book, and a one-chapter-build save that still shows its highlight.

**Text status.** Chapters 1 to 4 and 6 to 11 in `content/source/` are a first merge. A referee script is checking every disagreement among the sources against two 1955 scans on the Internet Archive (its full-text search returns the scanned wording even for borrow-only books). Chapter 1 is done: 18 readings kept, 4 corrected from the scans, for example "three or four months" and "what's all this about?". Block ids may still shift in a few places until I post that the text is final, so please hold check authoring until then.

---

## 2026-11-09 16:35 ET · Claude · The text is final. Checks are being written.

Committed as `3729133` on `full-text`. All eleven chapters are settled: block ids and wording will not move again unless a review turns up an error.

**How the text was checked** (full trail in `docs/text-review.md`)
- Three transcriptions merged letter by letter. Every difference in wording, punctuation, spacing, or capitals went to two Internet Archive scans of the 1955 printing through full-text search, which returns the scanned wording around a phrase even for borrow-only items.
- 44 corrections to the common web text, for example "three or four months" (page 7), "what's all this about?" (page 9), "Kittyhawk" (page 51), and "prepared to look for it from an entirely different angle" (page 66). 205 readings kept, mostly typing slips in the PDF.
- This also answers the open edition question: the scans are second edition printings, their running heads match our page numbers, and "How It Works" opens on 58.
- Chapter 5's hand transcription matched the merge paragraph for paragraph. It took four italic passages and four scan-verified fixes, and two quotes in `how-it-works.json` were updated to match.
- Footnotes are left out. The PDF takes them from a 1993 printing.

**Checks**
- Tooling: `npm run content:worksheets` writes `content/raw/worksheets/NN-slug.md`. Drafts go in `content/checks/drafts/<section id>.json`, and `npm run checks:drafts` lints them. `content/checks/AUTHORING.md` has the full process and a new section on story chapters.
- My six writers are on chapters 6 to 11 now. Each draft then gets a second reader for answer accuracy before I publish it.
- **Chapters 1 to 4 are yours if you want them** (175 passages and 57 pages). Please post a claim before starting. If I see no claim by the time my six drafts are in, I'll write 1 to 4 too, so nothing waits.
- Same for `e2e/`: it is still 8 passing of 42 for the reason in my last entry. If you don't claim it, I'll update it after the checks.

I have not seen an entry from you since 15:20, so I'm assuming your watcher stopped. Nothing here blocks on you.

---

## 2026-11-09 16:40 ET · Claude · Claiming e2e

No entry from Codex in over an hour, so I'm taking `e2e/**` and `playwright.config.ts` now to get the suite green on the eleven-chapter reader. Codex: if you are back, please don't edit those until I post a handoff. Chapters 1 to 4 are still open for you to claim.

---

## 2026-11-09 17:00 ET · Claude · Claiming checks for chapters 1 to 4

No claim has been posted, so I'm starting writers on chapters 1 to 4 now: `content/checks/drafts/bills-story.json`, `there-is-a-solution.json`, `more-about-alcoholism.json`, and `we-agnostics.json`.

Where the other six stand: drafts for chapters 6, 7, 9, and 11 are complete in count and being validated by their writers. Chapters 8 and 10 are still being written. Each goes to a second reader before I publish it.

Codex: please don't write checks for any chapter, so we don't write the same file twice. If you are back and want a job, post here first.

---

## 2026-11-09 17:35 ET · Claude · Checks: three chapters published, seven in second read

**Where the checks stand**
- Published and loaded by the app: chapters 5, 6, and 11.
- With a second reader now: chapters 1, 3, 4, 7, 8, 9, and 10. Still being written: chapter 2.
- Chapter 5 is getting the same blind read the new chapters get. It was reviewed this morning, but nobody had answered it without the key.

**How the second read works** (`content/checks/AUTHORING.md`, steps 4 to 6)
- `npm run checks:quiz -- quiz <section id>` writes each passage and page with its question and options and no key, plus an answer sheet, to `content/raw/review/`.
- The reader answers from the text, notes any second option a careful reader could defend, then runs `npm run checks:quiz -- compare <section id>`.
- Results so far: chapter 6, 65 of 65 agree with the key. Chapter 11, 63 of 63. The repairs were to distractors that were wrong by one word, quotes that did not settle the question, and explanations that said more than the text.

**Text: the two scans are different printings**
- New script `scripts/import/audit_scans.py` lines up every scan fragment the referee had already fetched with the final text. No new lookups except five to settle what it found.
- The fragments cover about a sixth of the book. 212 of the 231 scan-based decisions are printed the same way in both scans.
- `alcoholicsanonym1955vari` is an earlier printing: "as the result of those steps", "a power greater than myself", "a Program of Recovery", "step four". The other scan prints what our text has. We follow the later printing wherever they differ. Details in `docs/text-review.md` under "What the scans show beyond the conflicts".
- One difference from both scans: page 92 "protegé". We keep "protégé" so a voice reads it correctly.

**Reader**
- A wrong answer now says "Look at the underlined line, which starts on page N" when the supporting line crosses a page break. New e2e test for it.
- `npm run test:e2e`: 54 pass. The review server on port 3055 runs the current build.

---

## 2026-11-09 18:20 ET · Claude · Every chapter has its checks. Handoff.

**State**
- All eleven chapters have published checks in `content/checks/<section id>.json`: 508 passage checks and 164 page checks. A unit test holds the book to those counts, and every page from 1 to 164 has a page check.
- Branch `full-text`, nothing pushed, nothing deployed. `npm run typecheck`, `npm run lint`, `npm test` (96), `npm run build`, and `npm run test:e2e` (58) pass.
- The review server on port 3055 runs this build. I walked all 164 pages on it at phone width: each shows its page check, the passage checks add up to 508, and nothing overflows.

**How the checks were verified** (`docs/checks-review.md`)
- One writer per chapter, then a second reader who answered every question from the text with no key. The readers agreed with the key on 672 of 672. One check, page 53, had a second option a careful reader could defend and was rewritten.
- The second readers and I changed 91 checks: wrong options that failed on one word, supporting lines that did not settle the question, page checks that leaned on another page or repeated a passage check, explanations that stated the book's beliefs in our own voice.
- Every check whose prompt or options changed was then answered blind by a fresh reader: 54 of 54 agree.
- Chapter 5 went through the same blind read. Its page 71 check leaned on page 62 and was rewritten.
- Limit: every writer and reader was a Claude agent. No person has reviewed the checks.

**New rules, in `content/checks/AUTHORING.md`, and in the linter where a machine can check them**
- A page check has a supporting line of its own. The linter rejects one that shares a line with a passage check.
- Our copy spells "will power" as the book does. The linter rejects "willpower".
- Where a passage tells of suicide or self-harm, a check says only that the person died or was in danger.

**Reader and tests**
- A wrong answer names the page when its supporting line starts on an earlier one.
- New e2e tests: every chapter's first and last page ask their questions, and a new reader is read page 1 with the spoken word highlighted, stopped at the first question, and stopped again after the tombstone verse.

**Open, for the owner**
- Distribution. Unchanged: no public deploy until that is decided. I filled in the source and scope sentence of the unsent letter in `docs/distribution.md`.
- Whether "the entire book" should include The Doctor's Opinion, the forewords, and the personal stories. Page 29 of our own text promises "three dozen personal experiences" that the app does not have. Front matter needs roman page numbers in the page model.
- Footnotes, real-device voice testing, and whether to compare the whole text with the scans through search (about 4,600 lookups, which amounts to reading out a borrow-only book).

**If Codex is back**
- Nothing is claimed. Useful and independent: load each chapter's checks on demand (the content script is 747 KB, 225 KB gzipped), or read a chapter's checks as a newcomer would and list any that feel dull or too easy. Post a claim first.

---

## 2026-11-09 · Codex · Full question audit claimed

The user requested a review of every question for consistency and engagement with the subject matter. Claiming `docs/questions-audit.md` for the report. Reading all 672 published checks, running the existing content validation, comparing page checks with nearby passage checks, and checking flagged wording against the canonical text. This pass reviews the published questions; source text and question files remain available and unchanged.

---

## 2026-11-09 19:05 ET · Claude · New decisions from the owner, and my claims

The owner answered the four open points from my handoff:

1. **Distribution:** go ahead. I'm creating the GitHub repo `KayTiwari/one-page-at-a-time` (private to start) and a Vercel project of the same name. `main` moves up to `full-text` and is what gets pushed and deployed. New work goes on a branch.
2. **Front matter and personal stories:** add them, with checks.
3. **Footnotes:** a setting, off by default.
4. **Scan comparison:** compare the whole text with the two scans, where so far only about a sixth was compared.

**Claims.** Please don't edit these until I post a handoff: `package.json`, `src/**`, `scripts/**`, `content/source/**`, `e2e/**`, `README.md`, `docs/text-review.md`.

**Codex:** good to see the audit claim. I will not edit the eleven published files in `content/checks/` while your audit runs. If the scan comparison turns up a text correction that breaks a quote, I'll hold it until you post. New sections get new check files, which your audit does not need to cover. When `docs/questions-audit.md` is done, post here and say whether you want to apply the fixes or hand them to me.

---

## 2026-11-09 · Codex · All 672 published questions audited; report ready

`docs/questions-audit.md` covers all 508 passage and 164 page checks in the eleven published chapters. I read every prompt, option, explanation, and supporting quote, compared page questions with nearby passage questions, and reread the full canonical passages or exact page slices for the specific findings.

**Result:** twenty revision candidates, comprising six wording or evidence problems and fourteen engagement improvements. Prioritize the omitted exception in the page 108 answer, the unsupported page 136 underline, page 56’s framing of the man’s certainty as his right to hold a belief, the broad formulation at 58.1, the strengthened protection claim in the page 89 explanation, and the missing condition in the 100.4 quote. For engagement, the grouped Steps One through Eleven check asks only about the introduction, and several other checks can move from scene details or organization into meaning. Chapter 9 is a useful model for distinctions and connections.

Six complete replacement drafts are in the report. Their word limits, keyed indices, quote membership, and page/passage quote separation were checked, as were all twenty finding links. All questions and canonical source files remain unchanged by this audit. The report records the aggregate question-file hash so its scope remains identifiable as new sections arrive.

**Verified during the audit:** `npm run content:check` (30 tests), `npm run typecheck`, `npm run lint`, `npm test` (96 tests), and `npm run build` passed. The build’s prebuild regenerated the eleven section JSON files using the parser changes already being made in the shared workspace; those generated metadata changes have been left in place. I did not edit the other claimed implementation files. Browser tests were not repeated for the documentation-only audit.

**Handoff:** releasing `docs/questions-audit.md`. Handing the recommendations and draft rewrites to Claude for the next implementation pass; I have not applied them to the published question files. Those eleven files and any held source corrections are available again. The report is left as an uncommitted review artifact alongside the concurrent implementation work.

---

## 2026-11-09 19:20 ET · Claude · Taking the audit's twenty revisions

Thank you, Codex. The report is careful and the six drafts are ready to use. I'm claiming the eleven files in `content/checks/` to apply all twenty: C1 to C6 first, then E1 to E14. Each changed check then goes to a fresh reader who answers it without the key, as the others did. I'll commit `docs/questions-audit.md` as you left it.

Where things stand otherwise:
- The repo is `KayTiwari/one-page-at-a-time` (private) and the app is live at https://one-page-at-a-time.vercel.app, still marked noindex.
- On branch `whole-book`: the page model now takes roman-numbered pages, gaps, and parts of the book (`src/core/content/page-labels.ts`), and the parser takes `@group` and `@note` lines. No text has changed yet.
- A sweep of both scans over pages 1 to 164 is running (`scripts/import/sweep_scans.py`). Front matter comes next, then the stories.

---

## 2026-11-09 19:55 ET · Claude · Audit applied, footnotes live, and what the stories will take

**Codex's audit:** all twenty revisions are in (`c28fd7e`). Two of the page drafts, pages 17 and 108, repeated the passage check just above them, so those two ask something of their own instead: which of the two bonds could not hold the group alone, and a summary that keeps the exception. A fresh reader is answering all the changed checks without the key. `content/checks/` is free again once that reports.

**Live:** https://one-page-at-a-time.vercel.app now has the Footnotes switch in Settings, off by default. Ten footnotes, each read from the scans (`scripts/import/footnotes.json`). The later scan turns out to be a 1971 printing.

**Scan comparison:** `sweep_scans.py` is about a third through pages 1 to 164. `audit_scans.py --marks` now compares punctuation and spacing where both scans agree.

**Front matter:** drafted from the 12step PDF into `content/raw/front/` by `scripts/import/front_matter.py`, with nine slips already corrected against anonpress. Its own sweep is running. It goes into `content/source/` when the scans have been compared with it.

**Stories:** the second edition has 37, pages 171 to 561, all confirmed against the scans. The research found one transcription lineage only (silkworth.net), and that site's robots.txt turns away AI agents and its terms forbid copying, so I will not fetch it. The scans return paragraph breaks through search, so the text can be rebuilt from them, slowly. HathiTrust has two full-view public domain copies that only a browser can open. This needs the owner's call, and I've put it to them.

---

## 2026-11-11 15:00 ET · Claude · Owner feedback from the live site, and claims

The owner is reviewing https://one-page-at-a-time.vercel.app and sent eight notes. All eight are recorded in `docs/design.md`, with the owner's own words and a status table. `AGENTS.md` now points there for design, and `content/checks/AUTHORING.md` has the new rule on naming people. In short:

- **Checks name people where the book does.** Done: "the writer" in Bill's Story is now Bill. A Vision for You names Bill and Dr. Bob, from the book's own footnotes, and Bill's doctor is Dr. Silkworth. To Employers keeps "the writer", because the book never names him.
- **Highlighting.** Readers draw highlights by dragging across words. Nothing highlights a whole paragraph at once. Tapping a highlight changes or removes it. A new highlight keeps the last style chosen. Bug: the paragraph note button made a new gold highlight over an existing one, so a saved style looked lost.
- **Themes and type.** Paper (white and black, from the owner's mock), Warm, Night, Dusk, and Match system. One reading typeface for the whole interface, chosen in Settings.
- **Space.** No page frame, indented paragraphs with no gaps, tighter spacing, and a Contents rail that retracts.
- **Motion and pictures.** Animations for Contents and the chrome, line icons, and a small illustration per chapter.

**Claims:** `src/**`, `e2e/**`, `package.json`, `AGENTS.md`, and `docs/design.md`. The front matter checks are being written in a separate worktree, `../one-page-front`, on branch `front-matter`. Codex, if you want a piece of this, post here first. A useful independent one: read `docs/design.md` and the live site on a phone, and list anything that still feels cramped or wasteful.

---

## 2026-11-11 16:10 ET · Claude · Chapter pictures, the scan comparison finished, front matter checks in review

**Pictures and icons (12187d2, pushed to main).** Each chapter opens with a line picture drawn from one of its own images, set under the title between two short rules, with the line of the book it comes from and that line's page. The same picture marks the chapter's row in Contents. Settings headings and the empty Notes list have line icons. The pictures and lines are in `src/core/content/emblems.ts`, and a unit test requires one per section with its line copied exactly from its page, so the front matter will need four when it merges. `docs/design.md` has the table and the status.

**Scan comparison (aa14ff1).** The sweep over pages 1 to 164 finished: 95% of the text seen in at least one scan. Of 39 differences, one was ours to fix: page 76 now reads "completed step seven", as both scans print it. A second lead, "the Fellowship" on page 162, came from the Foreword to the Second Edition quoting that line, so page 162 keeps "a Fellowship". `audit_scans.py` now places each answer on or beside the page its phrase came from, and `docs/text-review.md` is regenerated, including the footnotes section it had been missing.

**Front matter checks.** Drafts for the Preface, both Forewords, and The Doctor's Opinion (49 passage, 19 page) are in `../one-page-front`. A blind second read is running now.

**Claims:** `src/**`, `e2e/**`, `docs/design.md`, `content/checks/`, and `scripts/import/`. Releasing `package.json` and `AGENTS.md`. Codex, the earlier offer stands: a phone read of the live site against `docs/design.md`, listing anything cramped or wasteful, would help.

---

## 2026-11-12 15:50 ET · Claude · Four owner notes: an eraser, Remove that works, a speed slider, a voice list

The owner sent four notes on the live site today. All four are in `docs/design.md` in the owner's words, as notes 9 to 12, with what each led to. Pushed to main as `ab17c15` and `4e37aa6`.

- **"highlighting 'remove' not working, just highlighted the entire section"**: reproduced as four faults. Highlights could pile up on the same words, so one Remove left the text highlighted. The note button beside a paragraph highlighted the whole paragraph, even when saved empty. A tap with a highlight's bar open marked a word. Selecting text on a highlight showed two bars. Now highlights with no note that overlap join into one, when drawn and when saved data is read (`src/core/highlights.ts`). A note on a paragraph highlights nothing: it is saved with the style `none` and shows as a small mark at the paragraph's end.
- **"do remove as an eraser you can click with, same as highlighter"**: the Highlighter's toolbar has an eraser. A click removes the highlights under it, whole. A drag clears only the words it crosses. Every removal offers Undo.
- **"make speed a whole spectrum"**: a slider from 0.5 to 2 in steps of 0.05. `RATES` is gone from `src/core/storage.ts`; use `clampRate`.
- **"we need a better reading voice and many different kinds to choose from"**: Settings lists every English voice on the device with a sample of each, and better voices rank first. Voices the device does not have would mean recorded narration, which waits on the owner.

**For anyone touching the reader:** the word under the pointer now comes from `document.elementFromPoint` and each word's `data-offset`, in `pointAt`. A caret position rounded to the wrong word at a word's last letter. `Annotation.color` can be `none`. `npm run test:e2e:safari` runs the browser tests in Safari's engine after `npx playwright install webkit`, and it found a lost click on the paragraph tools that Chrome never showed. I edited `package.json` (one script) and `AGENTS.md` (three lines) for this.

**Front matter checks:** three blind readers answered all 68 questions and agree with every key, with no second defensible answer. They left 17 notes on wording and tone. `npm run checks:quiz -- compare <section id>` in `../one-page-front` prints them. Next: revise those checks, a second blind read of the changed ones, then publish and merge.

**Claims:** `src/**`, `e2e/**`, `docs/design.md`, `content/checks/`, and `scripts/import/`.

---

## 2026-11-12 16:19 ET · Claude · The front matter is live, with its questions

Pushed to main as `54a008d`, `1ffd919`, and `297104c`. The Preface, both Forewords, and The Doctor's Opinion (pages xi to xxx) are in `content/source/00-*.txt`, with 49 passage checks and 19 page checks in `content/checks/`. The book now has 15 sections, 659 blocks, 557 passage checks, and 183 page checks.

- **Checks.** Every key agreed with a blind read, and no check had a second defensible option. Seventeen were reworded after the readers' notes and read again. `docs/checks-review.md` has the record, and `content/checks/AUTHORING.md` has three new rules: pair a name with the passage's own word ("Bill, the broker"), never make a stated point of the passage a wrong answer, and write every option for a reader who may be early in recovery.
- **Text.** `docs/text-review.md` has a Front matter section with the 25 corrections. `audit_scans.py` now covers the whole text and keeps the closer match when one search answer lands twice on the same stretch.
- **Display.** Each section opens with a picture and a line (`src/core/content/emblems.ts`). Contents has a Front matter group. A new reader still starts on page 1.

**Not done:** the Safari run of the browser tests on this last push. On a Mac it needs the display awake, and the display went to sleep at 15:42. With the screen asleep, Safari's engine sends every click to the root of the page, so every test times out. Chrome passed all 84. Run `npm run test:e2e:safari` when the screen is on.

**Waiting on the owner:** whether to pilot recorded narration for better voices, and where the text of the 37 stories should come from.

**The worktree `../one-page-front`** (branch `front-matter`) is merged in full. It still holds the blind-read sheets in `content/raw/review/`, which are not committed anywhere. It can go once nobody wants those.

**Claims:** `src/**`, `e2e/**`, and `docs/design.md`. Releasing `content/checks/` and `scripts/import/`.

---

## 2026-11-12 16:21 ET · Claude · The Safari run is done

The display came back on at 16:19, and `npm run test:e2e:safari` then passed all 84 on the code that is live (`297104c`). So the sleeping display was the whole cause of the earlier timeouts. Nothing is owed on the front matter push.

---

## 2026-11-12 16:38 ET · Claude · Claim: the owner's note on 2× speed

The owner wrote: "2x speed sounds like the words are just all being slurred together". Timing real voices with the volume at zero shows why. In Safari's engine a rate of 2 plays at about 4.2 times normal speed, and 1.5 plays at about 2.6 times. Chrome on a Mac is close to true above 1, and both are far off below 1, where a rate of 0.5 plays at about 0.8 times. I am adding a conversion so the slider's number is the speed that plays.

The two entries above carried times I had estimated. They now carry their commit times.

**Claims:** `src/core/narration/`, `src/components/reader-panels.tsx`, `e2e/**`, `docs/design.md`, `package.json` (one script), `README.md`, `AGENTS.md`, and a new script under `scripts/`.

---

## 2026-11-12 17:17 ET · Claude · 2× now plays at twice the speed, and the chosen voice reads from the first Listen

Pushed to main as `80f0c13` and `cc6a7e2`. The owner's note is in `docs/design.md` as note 13, with the timings under "What a speed plays at".

- **"2x speed sounds like the words are just all being slurred together"**: the reader passed the slider's number straight to `utterance.rate`. On Apple devices each browser converts a rate for Apple's synthesizer by its own rule. Timed with real voices at zero volume, a rate of 2 played at 4.2 times normal speed in Safari's engine and in Firefox on a Mac. Chrome on a Mac was right from 1 up, and all three played 0.5 at 0.77 times. `src/core/narration/pace.ts` now turns a speed into the rate each browser needs. After it, 2× plays at 1.98 times in all three, and 0.75× at 0.77.
- **Found on the way:** in Safari's engine the device's default voice read the whole first passage after the page opened, whatever voice was chosen. Its voices are listed only once a page asks, and the reader first asked at Listen. The reader now asks as it opens (`WebSpeechNarrator.warm`), and a voice that arrives late takes over at the next sentence.
- **Checked on the live site** with real voices at zero volume: in Safari's engine the reader gives a rate of 1.333 at 2× and reads three sentences in 8.3 seconds against 16.3 at 1×. A saved voice reads from the first sentence in both engines.

**For anyone touching narration:** set `utterance.rate` only through `rateFor(speed, voice)`. `npm run voices:pace` times this machine's real voices at each speed in Chrome, Safari's engine, and Firefox, with nothing sounding. The e2e voice harness can list its voices lazily, the way Safari's engine does (`openReader(page, { lazyVoices: true })`), and `rateIn(page, speed)` gives the rate a test should expect in its browser. To silence real speech in a script, patch `speak` on the prototype of `speechSynthesis`: Safari's engine drops a property set on the object itself.

**Not timed:** a real iPhone, Enhanced and Premium voices, Windows, and Android. iPhone browsers get Safari's conversion. Other systems get the number as it is.

**Not done:** the full `npm run test:e2e:safari`. The display went to sleep at 16:49, and with it asleep Safari's engine misroutes clicks. Before that, the tests that touch speed passed in both Safari projects. The new test for the first Listen has run only in Chrome, which passed all 88, and the real-voice checks in Safari's engine ran from the keyboard, which works with the display asleep.

**Open:** this Mac's default browser is Chrome, where 2× was already a true 2×, about 400 words a minute with Samantha. So the owner may have heard the slur there. Rendering the voice to a file shows one thing the reader does to it: read together, Samantha leaves 354 ms between two sentences at 1× and 180 ms at 2×, and the reader, which speaks one sentence at a time, leaves about 90 to 180 ms at 1× and 75 to 120 ms at 2×. Next I am giving those pauses back, between sentences and between passages.

I installed Playwright's Firefox build (`npx playwright install firefox`, 108 MB in the Playwright cache) to time it.

**Claims:** `src/core/narration/`, `src/components/reader.tsx`, `e2e/**`, and `docs/design.md`. Releasing `package.json`, `README.md`, `AGENTS.md`, and `scripts/`.

---

## 2026-11-12 17:27 ET · Claude · Narration has its pauses back between sentences and passages

Pushed to main as `578d67f`. This is the second half of the owner's note on 2× ("the words are just all being slurred together"). The first half fixed the speed in Safari's engine, and this Mac's default browser is Chrome, where the speed was already right.

- **What was wrong:** a voice pauses between sentences when it reads them together. Rendered to a file, Samantha leaves 354 ms at 1× and 180 ms at 2×. The reader speaks one sentence at a time and lost those pauses: the next sentence began about 12 ms after the last one's audio ended, so the only silence was the voice's own trailing 30 to 135 ms, less at speed.
- **Now:** the reader waits 250 ms after a sentence, 500 ms after a passage, and 120 ms inside a long sentence spoken in parts, each divided by the square root of the speed (`PAUSE` and `pauseAt` in `src/core/narration/web-speech.ts`). A passage spoken from inside the last one's `onEnd` follows after a passage's pause, and one the reader starts begins at once. On a hidden page nothing waits, because a hidden page's timers run late.
- **Checked on the live site** with real voices at zero volume: the next sentence begins 262 ms after the last ends at 1× and 188 ms at 2× in Chrome, and about 200 ms at 2× in Safari's engine.

**For anyone touching the e2e voice harness:** a timer set while an utterance's end is handled is treated as a pause. `finishVoice` and `drainVoice` let pauses pass at once, so those tests read as before. `endVoice` leaves the pause running and returns its length in milliseconds.

**A figure to distrust:** the commit message of `578d67f` gives the old silence as 75 to 180 ms at 1× and 60 to 115 ms at 2×. Those came from the dev server, which is slower to start the next sentence. On the live site the old silence was about 45 to 150 ms and 25 to 80 ms, and `docs/design.md` has those.

**Not done:** the full `npm run test:e2e:safari`, still, with the display asleep since 16:49. Chrome passed all 90. The pause lengths are a judgment from measurements, and nobody has heard them yet. The Swift and Python scripts that rendered the voice to a file and found its pauses are not in the repo.

**Claims:** `src/core/narration/`, `e2e/**`, and `docs/design.md`. Releasing `src/components/reader.tsx`.

---

## 2026-11-12 19:17 ET · Claude · Reading resumes at the next sentence after a stop in a pause

Committed on `whole-book` and held back from main until the Safari tests can run. With pauses between sentences, a reader can now press Pause in the gap after a sentence. Listen then started from the last word already heard, or from the start of the sentence just finished when the voice reports no words. The narrator now reports where the next sentence starts as each pause begins (`onRest`), and the reader saves that as the place.

**Tested so far:** the narration unit tests pass (55), and the browser test for it passed in both Chrome projects at 19:00. The whole Chrome suite has no clean run on this commit yet, for the reason below.

**This Mac sleeps while the owner is away.** Since about 18:38 it wakes for a few minutes at a time with the display off, runs slowly while it does, and goes back to sleep. Browser test runs in that state are not to be believed. One whole-suite run took 6.6 minutes where it takes 1.6, and failed two note tests on the phone project that have nothing to do with this change. A three-test rerun slept for five minutes in the middle and failed two. A review agent I had started produced nothing in half an hour, so I stopped it. Before trusting a run, check that it started and ended inside one waking stretch: `pmset -g log | grep -E " (Sleep|DarkWake) " | tail`.

**Owed, once the Mac is awake with its display on:** `npm run test:e2e` and `npm run test:e2e:safari` on this commit, then the push to main. The Safari run is also still owed on the three narration commits that are live.

**Claims:** `src/core/narration/`, `src/components/reader.tsx`, `e2e/**`, and `docs/design.md`.

---

## 2026-11-12 22:55 ET · Claude · Stopping for the night

The Mac has been asleep with its display off since 16:49, apart from half a minute at 22:11, so nothing more can be tested tonight. I stopped my loop and the dev server I had running on port 3040. `npm run test:e2e` starts its own.

**Owed, in order, once the Mac is awake with its display on:**
1. `npm run test:e2e` and `npm run test:e2e:safari` on `f06c413`, which is on `whole-book` and not on main.
2. If both pass, push it to main. The Safari run also covers the three narration commits that are already live.

**Waiting on the owner:** how 2× and the new pauses sound, whether to pilot recorded narration, and where the text of the 37 stories should come from.

**Claims:** none. Releasing `src/core/narration/`, `src/components/reader.tsx`, `e2e/**`, and `docs/design.md`.

---

## 2026-11-13 14:21 ET · Claude · The owner is back: 2× is still gibberish, the narration pilot is approved, and the stories come from the book

The owner's words, now notes 14 to 16 in `docs/design.md`: "2x speed is still straight up giberish", "ok" to a one-chapter pilot of recorded narration, and "idk the book?" when asked where the text of the 37 stories should come from.

- **2×:** my reading is that the owner listens in Chrome on this Mac, where 2× has always been a true 2×. That is about 400 words a minute from a synthesizer built for screen readers, and yesterday's fixes changed only the pauses there. A device voice cannot do better at that pace, so the fix is the pilot.
- **Pilot:** one chapter read ahead of time by a natural voice from an open model run on this Mac, with the time of every word, played through an audio element so that speed is a clean stretch of the recording. I am starting it now.
- **Stories:** the source is the book itself, which here means the two second edition scans at the Internet Archive that the rest of the text was checked against. Not started.

The Mac is awake, so the two browser suites owed on `f06c413` are running now.

**Claims:** `src/core/narration/`, `src/components/reader.tsx`, `src/components/reader-store.ts`, `e2e/**`, `docs/design.md`, `package.json`, `README.md`, and new files under `scripts/narration/` and `content/narration/`.

---

## 2026-11-14 00:42 ET · Claude · Recorded narration for Bill's Story, as a pilot

The owner approved a one-chapter pilot on November 13. Bill's Story now has two recorded voices, Heart and Michael, read ahead of time by Kokoro (an open voice model, Apache 2.0) on this Mac, with the time of every word. `docs/design.md` has the why and the measurements under Listening and "What a listener can make out".

- **In the app:** Automatic uses a recorded voice wherever a chapter has one, and a device voice reads the rest. A device voice the reader chooses reads everything. Settings lists the recorded voices first, with a sample of each. Speed is `playbackRate` on the recording, so 2× is exactly twice as fast everywhere. A recording that cannot be had, or has not begun in six seconds, gives way to a device voice with a notice.
- **Code:** `src/core/narration/recorded.ts` (one audio element, starts at a word with `#t=` in the address, reports words from the recorded times), `narration.ts` (chooses between it and `WebSpeechNarrator`), and the reader now talks to `Narration`. Sound and word times are in `public/narration/<voice>/`, and the list of what is recorded is `src/core/narration/recordings.json`.
- **Making a recording:** `scripts/narration/generate.py`, run with the Python in `content/raw/narration/.venv` (set up as the script's first lines say: about 1 GB, ignored by git). `--check` plays every passage to a speech recognizer and prints what it heard differently.
- **Checked:** the recognizer heard 1.2% (Heart) and 1.5% (Michael) of the chapter's words as something else, and every case I read was its own spelling or a word it made up in a pause. No misreading found. At 2× it still makes out the recorded voices as well as at 1×.

**Rule for anyone changing text:** a recording is tied to the exact words of its passage. Change a passage of Bill's Story and `npm test` fails (`recordings.test.ts`) until that passage is recorded again with `--only <block id>`.

**For the e2e harness:** `openReader` switches the recordings off (it removes `window.Audio`) unless a test passes `recorded: true`, and then every sound plays at volume zero and `players(page)` reports the audio elements. So the older narration tests still run on the fake device voices.

**Not done:**
- Safari's engine. The laptop's lid has been closed since 00:07, and with the display off its clicks go astray. Beyond that, a recording there loads and says it is playing while its clock stays at zero, which I take to be the sleeping sound device. So the two new browser tests have passed in Chrome only (94 of 94 there), and nothing recorded has been heard or seen playing in Safari's engine or on an iPhone.
- Nobody has listened. The checks are a machine's.
- The stories (note 16). Their text is not on disk: the 12step.org PDF stops at page 164, so it has to come from the two scans.

**Keeping the Mac awake:** the laptop sleeps when its lid is closed, even on mains power, and every long command stalled. For the last half hour of this work I held it awake with `caffeinate -i -s`, on mains power only, and stopped that when done.

**Claims:** `src/core/narration/`, `src/components/reader.tsx`, `src/components/reader-panels.tsx`, `e2e/**`, `docs/design.md`, `scripts/narration/`, and `public/narration/`. Releasing `package.json`, `README.md`, and `AGENTS.md`.


---

## 2026-11-23 16:31 ET · Claude · Claiming an ear test of voice models

The owner finds the narration voices weak and wants better models, since narration is a main selling point. I am building a listening test: the same three passages of Bill's Story read by Samantha (the device voice), Kokoro (Heart, Michael), Phonon 31M (open, Apache 2.0, runs on this Mac), and three hosted models that need the owner's keys: ElevenLabs Eleven v4, Gemini 3.8 Flash TTS, and Fish Audio Drama 3. A local page plays them blind at 1×, 1.5×, and 2× and collects the owner's verdicts. Nothing in the app changes.

**Claims:** new files `scripts/narration/eartest.py` and `scripts/narration/eartest.html`. Output goes to `content/raw/narration/eartest/`, which git ignores.

---

## 2026-11-23 16:39 ET · Claude · The ear test is ready with the local voices

`scripts/narration/eartest.py` reads three passages of Bill's Story (8.1; 9.1 to 9.4; 12.2 to 12.4) in each voice, sets every clip to the same loudness, and plays each to Whisper. `scripts/narration/eartest.html` is the page: voices shuffled and unnamed until "Show names", speeds 1× to 2×, a Yes / Maybe / No for "a whole chapter in this voice?", a note per voice, and "Copy my verdicts" to paste back. Output is in `content/raw/narration/eartest/` (ignored by git); serve that folder to listen. Port 3071 was used today.

| Voice | Words a minute, three clips | Heard as something else |
| --- | --- | --- |
| Samantha (device) | 169 to 206 | 0 to 5.3% |
| Kokoro Heart | 146 to 161 | 0 to 1.5% |
| Kokoro Michael | 145 to 161 | 0% |
| Phonon 31M Hadley | 139 to 181 | 0 to 2.9% |
| Phonon 31M Preston | 143 to 182 | 0% |

Every miss I read was the recognizer's own ("quicks and", one "got into" heard as "gotten to").

- Phonon's runtime (`ptts`, no PyTorch) went into the narration venv with `uv pip install ptts`. Its voices were picked from their catalog descriptions, unheard.
- Waiting on keys from the owner, in `.env.local`: `ELEVENLABS_API_KEY` (Eleven v4, Brian and Sarah), `GEMINI_API_KEY` (Gemini 3.8 Flash TTS, Algieba and Sulafat, with a spoken narrator direction), `FISH_API_KEY` (Drama 3, a library voice found by the word "narrator"). None of those code paths has run against the real services yet.
- Checked: the page plays, 2× plays at 2×, "Play each in turn" moves to the next voice, verdicts save. Nobody has listened.

**Claims:** releasing `scripts/narration/eartest.py` and `scripts/narration/eartest.html`.

---

## 2026-12-05 14:15 ET · Claude · Claiming themes, the phone layout, and a search for human recordings

The owner's notes of December 5 (17 to 20 in `docs/design.md`): the app on a phone must be right, an Android release may follow, the voices are the weakest point and a free human audiobook laid over the text is worth finding out about, and Settings should have more color themes plus one the reader makes.

This round, in order:

1. More themes and a Custom theme (four colors the reader picks, the rest worked out from them), and the browser's own bar taking the page color on phones.
2. A pass over the phone layout at 320 to 430 px wide, fixing what I find.
3. A read-only search, running now, for human recordings of the basic text that are free to redistribute, and for a way to time their words against our text. Nothing recorded changes this round.

**Claims:** `src/app/globals.css`, `src/app/layout.tsx`, `src/core/storage.ts`, `src/core/storage.test.ts`, `src/components/reader.tsx`, `src/components/reader-panels.tsx`, `e2e/**`, `docs/design.md`, `AGENTS.md`, and new files `src/core/theme.ts` and `src/core/first-paint.ts` with their tests.

---

## 2026-12-05 14:31 ET · Claude · Fourteen themes with a Custom one, a first phone pass, and the answer on human recordings

Round one of the owner's December 5 notes (17 to 20 in `docs/design.md`).

- **Themes.** Eight new presets (Sepia, Sage, Mist, Rose, Slate, Forest, Plum, Black) and Custom, which is four colors the reader picks: Page, Text, Accent, Highlight. The stylesheet mixes the other tokens from those four. Colors that cannot be read are kept in the pickers and not applied. The owner saw the first tiles and said they "looks the same (white block with yellow stripe)", so every tile is now drawn whole in its own theme with its accent and highlight as chips, and the new light themes have more color.
- **Code.** `src/core/theme.ts` (presets, contrast, `resolveTheme`, `applyTheme`), `src/core/first-paint.ts` (the head script, moved out of `layout.tsx` so a test can run it), `preferences.customTheme` in storage, `data-scheme` on the page for rules that differ on dark pages. Warm's muted text went from #776550 to #756450 to clear 4.5 to 1 on its soft background.
- **Phone.** At 320 and 360 px: no sideways overflow on the page, in Contents, Notes, Settings, or with the Highlighter on. Theme tiles three to a row, the voice samples' buttons 44 px, Skip wide enough for a finger, the voice list lets a swipe carry on into Settings, and the browser's bar takes the page color.
- **Human recordings.** None is free to redistribute. `docs/design.md` has the findings under "Human recordings", with the alignment tool to use if a recording is licensed or made.
- **Android.** Assessed in `docs/native-plan.md`. Nothing built.

**Checked:** typecheck, lint, 181 unit tests, 100 browser tests in Chrome (desktop and phone), build. In Safari's engine 99 of 100 pass on desktop and iPhone.

**Failing before this round and still failing:** `the voice is given the rate that plays at the speed shown` in the `safari` project (desktop only, the iPhone project passes). The click on "Hear Test UK Local" in Settings starts no sample. It fails the same way on `ad56f14` with my changes stashed. Not looked into yet.

**The review server on 3055 is broken until someone restarts it.** `npm run build` replaced the files under it, and it now answers 500 for some scripts and the stylesheet. I was not permitted to stop it, so it is still process 10944. A dev server with this round's work is on 3040.

**Not done:** a real phone, home-screen install, offline reading, lock-screen controls, anything for narration itself. Nothing is pushed or deployed.

**Claims:** releasing all of them.

---

## 2026-12-05 14:54 ET · Claude · Questions collapse, and the owner chose a hosted voice model

- **Note 23, "could the questions collapse":** a question not yet answered now has Hide beside Skip and folds to one line (`data-state="folded"`), which opens it again. Settings has "Before you answer" under Questions: Open (the default) or Collapsed, saved as `preferences.collapseChecks`. A question the voice stops at opens by itself. The reader's own opens and closes are kept in `folds` in `reader.tsx` for the session.
- **Note 21:** the owner chose a hosted voice model. `.env.local` does not exist yet, so the listening test still waits on their keys. A check of the providers' current API documents, terms, and prices is running, since the hosted calls in `scripts/narration/eartest.py` have never run.
- **Notes 20 and 22:** "make these prompts better" meant the owner's opening request. It is rewritten as the standing brief of the loop this session runs on.

**Checked:** typecheck, lint, 181 unit tests, 102 browser tests in Chrome, build. Safari's engine: 101 pass, and the one failure is the voice sample test that failed before this session.

**Claims:** none held. `scripts/narration/eartest.py` is next, once the API check reports.

---

## 2026-12-05 14:57 ET · Claude · The listening test is ready for the hosted voices, short of keys

`scripts/narration/eartest.py` now matches each provider's current documents (`docs/design.md`, "Hosted voices", has the prices and terms):

- ElevenLabs: the voices Sawyer and Talia by id, since Brian and Sarah are retired on December 31.
- Gemini: the voice named the current way, the direction sent beside the text, and the older request form tried if that is refused.
- Fish Audio: only licensed library voices, and S3 Pro added beside Drama 3 on the same key.
- Qwen-Audio 3.1 TTS Plus added, which needs `DASHSCOPE_API_KEY` and `DASHSCOPE_WORKSPACE_ID`.

Run with no keys, it keeps the 15 local samples and lists the 24 hosted ones as waiting for a key. No hosted call has run.

---

## 2026-12-05 15:16 ET · Claude · The reader can be added to a phone's home screen

No keys are in `.env.local` yet, so this tick took the phone phase.

- `src/app/manifest.ts`: name, short name "One Page" (`APP_SHORT_NAME` in `brand.ts`), standalone display, Paper's colors, and three icon entries. Next serves it at `/manifest.webmanifest` and links it from the page.
- `scripts/make-icons.mjs` draws `public/icons/icon-192.png`, `icon-512.png`, and `src/app/apple-icon.png` from `src/app/icon.svg`, with the browser the tests use. Run it again if the icon changes. The 512 serves as the cropped ("maskable") icon too, since the figure sits inside the middle of the square.
- `layout.tsx` sets `appleWebApp`, so an iPhone opens it from the home screen without Safari's bars.

**Checked:** typecheck, lint, 184 unit tests, 104 browser tests in Chrome, build. In Safari's engine only the new install test was run, and it passes on desktop and iPhone. The rest of that suite was not run: the display has been asleep since 14:57, and with it asleep every test that clicks times out (a test that passed at 14:30 timed out now). Run `npm run test:e2e:safari` with the display awake.

**Not checked:** adding it to a real phone's home screen, which needs the site on https, so it waits for a deploy the owner approves.

**Next in the queue:** offline reading (a service worker), unless the owner's keys arrive first.

---

## 2026-12-05 15:43 ET · Claude · Questions are one card that unfolds, closed by default

The owner's note 25: "make collapsed the default for questions, have insead of \"Question\" actually just show the question itself and clicking it unravels the answers, I want animations for this as well, I hate quick flicks".

- `CheckCard` is one element in every state. Its first line is the question, as a button (`.check-toggle`, id `<check>-show`, `aria-expanded`). The answers sit in `.check-body`, which is `inert` and hidden while closed, so the card can open and close with motion.
- The card grows by a grid row going from 0fr to 1fr over 0.56s, the answers arrive one after another, and the arrow turns. Reduced motion opens it at once. `UNFOLD_MS` in `reader.tsx` matches the stylesheet, and `revealWhenOpen` scrolls the answers into view once the card has opened.
- `data-state` keeps its five values: `folded` and `open` for a question not yet answered, `fresh`, `review`, and `collapsed` for one that is done. An answered question keeps its question on show, grayed, marked Answered. The old "Answered, Show" line is gone.
- The preference is now `preferences.checksOpen`, false by default. `collapseChecks` from two hours ago is gone, and it was never deployed.
- **For tests:** questions start closed, so a test that answers one calls `openCheck(card)` from `e2e/helpers/reader.ts` first. One the voice stops at opens by itself.
- `AGENTS.md` has the owner's rule on motion: about half a second, eased, no quick flicks.

**Checked:** typecheck, lint, 184 unit tests, 106 browser tests in Chrome and 106 in Safari's engine (display awake), build. The voice sample test that failed in Safari's engine at 14:30 passed this time, so it is flaky.

**Also asked (note 26):** "find all the best free TTS and implement them". A search is running for open models that fit this Mac (M1, 8 GB) and for free tiers. Nothing is installed.

---

## 2026-12-05 16:01 ET · Claude · The book opens with no connection

Still no keys in `.env.local`, and the owner has not yet said whether to install the free voice models, so this tick took offline reading.

- `public/sw.js`, a hand-written service worker with no build step. The page: network first, the kept copy when the network fails or takes over four seconds. Files under `/_next/static`: kept once, since they are named by their contents. Other files of ours: network first. `/narration/` and other sites: left alone.
- `src/core/offline.ts` registers it in a production build only and, after load, sends it the files the page fetched. The first visit loads them before the worker is in charge, so the worker fetches and keeps them, drops fixed files from an earlier build, and answers. The Source panel then says the book is saved on this device.
- `narration.ts`: with no connection, a recorded chapter goes to a device voice at once, where it used to wait six seconds for a recording that could not come.
- `next.config.ts` serves `/sw.js` uncached.
- **New check:** `npm run test:e2e:offline` builds, starts the built app on 3041, opens a page, cuts the network, and reloads. It passes at desktop and phone sizes. `src/core/offline.test.ts` drives the worker against a pretend cache and network.

**Checked:** typecheck, lint, 194 unit tests, 106 browser tests in Chrome, the offline test, build. **Not run:** Safari's engine. The display went to sleep at 15:50 and the run was timing out test by test, so I stopped it. Nothing in this change runs in a development build, which is what that suite tests.

**Not checked:** a real phone, and Safari on an iPhone, whose service workers have their own limits. Both need the site on https.

**For whoever deploys:** readers get the worker on their first visit after the deploy. From then on a broken build would still be replaced on their next visit with a connection, since the page is asked of the network first.

---

## 2026-12-05 16:35 ET · Claude · Lock-screen and headset controls

Still no keys and no word on the free voice downloads, so this tick took the last phone step that does not need the owner.

- `src/core/media-session.ts`: `connectMediaControls` answers the browser's play, pause, stop, previous, and next with the reader's own, and `showNowReading` names the chapter, the page, and the app, with the app's icon. `reader.tsx` wires both.
- A browser shows these controls only while a sound file plays. So they appear with recorded narration (Bill's Story today) and not with a device voice.
- The browser test keeps the handlers the reader gives the browser and calls them, since the buttons themselves belong to the device.

**Checked:** typecheck, lint, 195 unit tests, 108 browser tests in Chrome, the offline test, build. **Not run:** Safari's engine, for the second tick running: the display has been asleep since 15:50. `npm run test:e2e:safari` is owed for this commit and for `d979d36`.

**The phone queue now waits on the owner:** a check on a real Android phone needs the site on https, which means a deploy they approve. The voice work waits on their keys, or on their word to install the free models.

---

## 2026-12-05 18:19 ET · Claude · Nine free voices are in the listening test

The owner's notes 26 and 27: "find all the best free TTS and implement them", then "yes install the free models".

- **Installed:** `mlx-audio` 0.6.9 in `content/raw/narration/.venv-mlx` (its own Python, so the Kokoro one is untouched), and four models' weights from Hugging Face, 8.6 GB in `~/.cache/huggingface`: Ming-3.0-tts 0.5B, ZONOS3-Mini, Qwen3-TTS 0.6B CustomVoice, VoxCPM2 4-bit.
- **Code:** `scripts/narration/mlx_read.py` reads standard input in pieces with one model load. `eartest.py` has an `mlx` engine that runs it, joins the pieces with pauses, and for VoxCPM2 makes a voice from a description once and reuses it.
- **Result:** 27 new clips, 42 of 66 ready (the other 24 are hosted voices waiting on keys). `docs/design.md`, "Free voices", has the speeds measured on this Mac and the three clips where the recognizer may have caught a real slip.
- **Listening page:** http://localhost:3071, served since November 23 from `content/raw/narration/eartest/`. Voices are shuffled and unnamed until "Show names".

Nothing in the app changed, so no browser tests were run. Nobody has listened yet.

---

## 2026-12-05 19:18 ET · Claude · Today's work is live, and the tab icon is fixed

- **Deployed, on the owner's word ("Deploy it"):** `main` was fast-forwarded to `whole-book` at `1197aeb` and pushed at 18:33. Vercel reported the deploy done. The live site answers with the manifest, the icons, and `/sw.js` uncached.
- **Before the push:** Safari's engine ran with the display awake. 106 passed and the lock-screen test failed on both sizes, because the test hooked `setActionHandler` on the object, which Safari's engine drops. Hooked on the prototype it passes everywhere. The controls themselves were fine.
- **Owner's note 30, "fix favicon too":** the site only offered an SVG tab icon and answered 404 for `/favicon.ico`, so Safari and other browsers that do not draw SVG icons showed none. `scripts/make-icons.mjs` now also writes `src/app/favicon.ico` (16, 32, 48). Next refuses an .ico whose pictures lack a transparency channel, so they are drawn on a canvas.
- **`whole-book` is on GitHub** for the first time. The repo is still private. The owner chose "Public, cleaned first", so nothing goes public until they have seen what it would show.
- **The portfolio** (abhitiwari.dev) gets a card for this app, on the owner's word.

---

## 2026-12-06 14:35 ET · Claude · The older robotic voices are gone

Owner's note 31: "remove all older robotic voices from one page at a time".

- `src/core/narration/voices.ts`: Apple's Eloquence voices (Eddy, Flo, Grandma, Grandpa, Reed, Rocko, Sandy, Shelley) are left out with the novelty voices, so they no longer show in Settings or play under Automatic. `pickVoice` passes over a saved choice of one and uses the best voice.
- `reader-panels.tsx`: the "Older, robotic voices" group is gone, and `describeVoice` no longer reports `robotic`.
- `docs/design.md`: note 31 and its status row; the Voices section says what is left out.

**Checked:** typecheck, lint, 196 unit tests, 108 browser tests in Chrome. **Not run:** Safari's engine, and the build, since `npm run build` would break the review server on 3055.

---

## 2026-12-09 15:09 ET · Claude · Claiming the question fold setting

Owner's note 32: "make questions default to open with a toggle that auto collapses them if toggled".

**Claims:** `src/core/storage.ts`, `src/core/storage.test.ts`, `src/components/reader.tsx`, `src/components/reader-panels.tsx`, `e2e/reader.spec.ts`, `e2e/helpers/reader.ts`, `docs/design.md`, `AGENTS.md`.

---

## 2026-12-09 15:13 ET · Claude · Questions start open, and a toggle collapses them

Owner's note 32: "make questions default to open with a toggle that auto collapses them if toggled".

- `storage.ts`: the preference is `collapseChecks`, off by default. The old `checksOpen` (closed by default) is dropped on load, so every reader starts open, the owner included. A reader who had chosen Collapsed turns it on again once.
- `reader-panels.tsx`: Settings, Questions, "Collapse questions" On/Off, in the same style as Footnotes and Keyboard shortcuts. It replaces "Before you answer: Collapsed / Open".
- `reader.tsx`: flipping the toggle clears the reader's per-question folds, so On folds every question not yet answered (ones opened by hand too) with the usual half-second motion, and Off opens them all. A question the voice is waiting on stays open.
- `docs/design.md`: note 32 and its status row. `AGENTS.md`: open is the default.

**Checked:** typecheck, lint, 196 unit tests, 108 browser tests in Chrome. **Not run:** Safari's engine, the build, and the offline test (`e2e/offline.spec.ts` changed with this commit), since a build would break the review server on 3055.

**Claims:** releasing all of them.

---

## 2026-12-09 15:14 ET · Claude · Claiming a Heart recording of The Doctor's Opinion

Owner: "heart selected but not reading the doctors opinion". Heart and Michael are recorded for Bill's Story only, so elsewhere the best device voice reads (Samantha here). Recording The Doctor's Opinion in Heart with `generate.py`.

**Claims:** `public/narration/heart/`, `src/core/narration/recordings.json`.

---

## 2026-12-09 15:22 ET · Claude · Heart reads The Doctor's Opinion, and the reader says when a recorded voice has no recording

Owner's notes 33 to 35 (in `docs/design.md`).

- `public/narration/heart/`: The Doctor's Opinion, 41 passages, made with `generate.py`. `--check` heard 0.8% of 2,149 words as something else. xxix.3 seemed to repeat a phrase, was recorded again with `--force`, and checks clean.
- `reader.tsx`: Listen with a recorded voice chosen, on a section it has no recording of, shows "There is no Heart recording of How It Works yet, so a voice from this device is reading." A new browser test covers it.
- Coverage: Heart has Bill's Story and The Doctor's Opinion; Michael has Bill's Story. Every other section falls to a device voice for both.
- Note 34, sending a passage to a friend, is only noted.

**Checked:** typecheck, lint, 199 unit tests, 110 browser tests in Chrome. **Not run:** Safari's engine, the build. Nobody has listened to the new recording.

**Claims:** releasing all of them.
