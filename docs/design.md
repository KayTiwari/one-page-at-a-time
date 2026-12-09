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

On November 12, 2026, after the first round went live:

9. "we need a better reading voice and many different kinds to choose from"
10. "highlighting 'remove' not working, just highlighted the entire section" (with a picture of page 1: its first paragraph highlighted from end to end, and the highlight's bar open)
11. "make speed a whole spectrum"
12. "do remove as an eraser you can click with, same as highlighter"

Later on November 12, after the slider went live:

13. "2x speed sounds like the words are just all being slurred together"

On November 13, 2026, after the speed and pause fixes went live:

14. "2x speed is still straight up giberish"
15. "ok", to a one-chapter pilot of recorded narration
16. "idk the book?", asked where the text of the 37 stories should come from

On December 5, 2026:

17. "make sure app on mobile is perfect, we may have to prep for android release too"
18. "I want you to divide a sufficient amount of resources to make the tts way better, what if we even use free pre-existing audio books as a recording over the text instead since our voices are robotic and unimmersive and probably our weakest point currently"
19. "Also I want more color themes including a 'custom", then "theme a user can make too if they want"
20. "make these prompts better too"
21. "Hosted voice model", asked which way to a better voice: a license from the podcast narrator, a volunteer or paid reader, or a stronger hosted model
22. "I mean the intiial prompt of the conversation", asked which prompts note 20 meant
23. "could the questions collapse"
24. "is hosted voice model the best idea?"
25. "make collapsed the default for questions, have insead of \"Question\" actually just show the question itself and clicking it unravels the answers, I want animations for this as well, I hate quick flicks"
26. "and find all the best free TTS and implement them"
27. "yes install the free models", asked whether to install mlx-audio and four models, about 8.7 GB
28. "after all this, make sure this is visible on my github and put it on my portfolio too"
29. Asked three things, the owner chose: "Public, cleaned first" for the GitHub repo, "Deploy it" for the live site, and "Push it as is" for the portfolio card
30. "fix favicon too"
31. "remove all older robotic voices from one page at a time"

On December 9, 2026:

32. "make questions default to open with a toggle that auto collapses them if toggled"
33. "heart selected but not reading the doctors opinion"
34. "o shit new idea, people can send passages to their friends"
35. "see if any of the voices skip any of the chapters"

## The book look

From the owner's mock of the white and black theme:

- One typeface for the whole screen. The book serif sets the text, the header, and the controls, and the wordmark is in italic.
- A steady column. A paragraph starts with a first-line indent, and there is no gap between paragraphs, as in the printed book.
- A chapter opens centered: "Chapter 1" in italic, then the title in spaced capitals.
- A plain header. The wordmark is on the left, and Contents, Notes, and Settings are words on the right. Under the header is a row with Listen and the reading speeds, then a hairline.
- The spoken word is marked in yellow, the way a highlighter pen marks it. In the white and black theme that yellow is the only color on the page.
- A page of the app ends where the printed page ends.

## Themes

Settings offers fourteen. Each tile in Settings is drawn in its own theme: its page and text colors, with its accent and its highlight as two chips. The first tiles were a small swatch with a stripe, and the owner said of them, "the theme options looks the same (white block with yellow stripe)".

| Theme | For | Page | Text | Accent |
| --- | --- | --- | --- | --- |
| Match system | follows the device | Paper by day | Night after dark | |
| Paper | the owner's mock | white | black | black |
| Warm | daytime with less blue light | cream | dark brown | rust |
| Sepia | an old page | tan | dark brown | rust |
| Sage | | pale green | deep green | green |
| Mist | | pale blue gray | blue black | blue |
| Rose | | pale pink | wine | wine |
| Night | dark mode | near black | light gray | light gray |
| Dusk | night reading with the least blue light | dark brown | amber cream | amber |
| Slate | | dark blue | pale blue | sky blue |
| Forest | | dark green | pale green | light green |
| Plum | | dark purple | pale lilac | lilac |
| Black | OLED screens | true black | light gray | light gray |
| Custom | the reader's own | their pick | their pick | their pick |

Every color comes from a token in `src/app/globals.css`, so a preset is one block of tokens. `src/core/theme.ts` lists the presets for Settings, and `theme.test.ts` holds each to its block and to these contrast floors: text 7 to 1 on the page, muted text 4.5 to 1, the accent 3 to 1, and the spoken-word mark 1.25 to 1 against the page.

**Custom** is four colors the reader picks with the device's color picker: Page, Text, Accent, and Highlight. The stylesheet mixes every other token from those four (`[data-theme='custom']`). The first time, it starts from the theme on screen, and "Start from" copies any preset. Text under 4.5 to 1 against the page, or an accent under 3 to 1, is not applied: the pickers keep the colors and show them in a sample line, a notice says which color is too close, and the page keeps the last readable set. That way no choice of colors can leave Settings unreadable. A highlight close to the page color applies with a warning. The colors are saved as `preferences.customTheme`.

On a phone the browser's own bar takes the page color of the chosen theme (`meta name="theme-color"`), set before first paint by `src/core/first-paint.ts` and kept current by the reader. `first-paint.test.ts` runs that script against the same cases as the app's code.

## Type

Settings has a reading font: Source Serif (the default), Literata, and Atkinson Hyperlegible, a sans made for legibility. The choice sets the whole interface.

## Space

- No frame around the page.
- The paragraph tools sit beside the text and take no room in the column.
- Tight vertical rhythm, and a column wide enough for a full line of text.
- On wide screens the Contents rail retracts. It starts closed and opens from Contents in the header.

## Highlighting

- The reader draws highlights. Turn on the Highlighter, then drag across words. A highlight snaps to whole words and can run across paragraphs on one page. Selecting text and choosing Highlight still works.
- The Highlighter has an eraser beside its three marker styles (note 12). With the eraser in hand, a click on a highlight removes it whole, and a drag clears only the words it crosses, which can leave a highlight on either side. Every removal offers Undo.
- Highlights never stack. A stroke over a highlight joins it, in the newer style. So one removal always clears what the reader sees (note 10). Saved highlights that an earlier build piled on one paragraph become one when they are read.
- Nothing highlights a whole paragraph at once. A note on a paragraph, from the button beside it, highlights nothing: it shows as a small mark at the end of the paragraph, and the mark opens the note. Saving it with nothing written saves nothing. (Until November 12 that button highlighted the whole paragraph, even with no note, which is what note 10 shows.)
- Tapping a highlight opens a bar with its style, its note, and Remove. Only one bar shows at a time: selecting text puts the highlight's bar away. With a bar open, a tap elsewhere only closes it.
- A new highlight takes the last style the reader chose.
- A note on drawn or selected text keeps its highlight, and a small mark follows its last word.

## Listening

- Speed is a slider from half speed to double, in steps of 0.05 (note 11). It sits beside Listen, and in Settings on phones. The number beside it shows the speed and sets it back to 1×. The voice takes a new speed when the thumb rests.
- The number on the slider is the speed that plays (note 13). A browser is meant to take a rate of 2 as twice as fast. On Apple devices the browsers hand the rate to Apple's synthesizer, each by its own rule, and until November 12 the reader passed the slider's number straight through. In Safari's engine and in Firefox on a Mac, "2×" then played at more than four times normal speed, about 800 words a minute, which is the slur of note 13. Every iPhone browser runs on Safari's engine. The reader now turns the number into the rate each browser needs. "What a speed plays at" below has the timings.
- The reader leaves a pause after each sentence and a longer one after each passage (note 13). A voice makes these pauses itself when it reads sentences together: rendered to a file, Samantha leaves 354 ms between two sentences at 1× and 180 ms at 2×. The reader speaks one sentence at a time, so that it can follow a voice sentence by sentence when the voice reports no words, and that lost the pauses. On three sentences of page 58 in Chrome, the silence between two sentences was about 45 to 150 ms at 1× and 25 to 80 ms at 2×: the voice's own trailing silence, and about 12 ms before the next sentence began. So at speed the sentences ran together. The reader now waits 250 ms after a sentence, 500 ms after a passage, and 120 ms inside a long sentence that is spoken in parts. Each wait is divided by the square root of the speed, so the pauses shorten more slowly than the speech does. Timed on the live site, that leaves about 290 to 400 ms between those sentences at 1× and 205 to 260 ms at 2×. On a hidden page the next sentence follows at once, because a hidden page's timers run late. Reading that is paused in the gap after a sentence picks up at the next sentence. The lengths are a judgment made from measurements, and they can change once the owner has heard them.
- Voices (note 9). The voices are the device's own, so how good they are depends on the device. Settings lists every English voice it finds under the place its accent is from, best first, each with a button to hear it read a line. Premium, Natural, and Enhanced voices rank first. Apple's older robotic voices (Eloquence: Eddy, Flo, Grandma, Grandpa, Reed, Rocko, Sandy, Shelley) and novelty voices are left out (note 31). A reader who had chosen one of them gets the best voice instead. Automatic follows the best voice found. A line under the list says where that device keeps its better voices.
- The voice chosen reads from the first press of Listen. Safari's engine lists its voices only once a page asks for them, and the reader used to ask at that first press, so the answer came too late: the device's default voice read the whole first passage after the page opened, and the chosen voice took over at the second. Chrome did the same when Listen was pressed in the page's first moments. This was found on November 12 while timing note 13. The reader now asks as it opens, and a voice that still arrives late takes over at the next sentence.
- Recorded voices (notes 9, 14, and 15). A device's list cannot hold voices the device does not have, and the owner's Mac offers one plain US voice, five plain voices with other accents, and the robotic ones. So the app now carries voices of its own, as a pilot the owner approved on November 13: Heart and Michael read Bill's Story. They were read ahead of time by Kokoro, an open voice model run on the owner's Mac, with the time of every word, so the word highlight follows the sound. No person read them, and Source and edition says so.
- Automatic uses a recorded voice wherever a chapter has one, and a device voice reads the rest. Settings lists the recorded voices first, with the chapters they read and a sample of each. A reader who chooses a device voice hears that voice everywhere.
- Speed with a recorded voice is the recording played faster at the same pitch. So 2× is exactly twice as fast in every browser, with no synthesizer in between to convert for. The recordings read at about 160 words a minute, an audiobook's pace, which makes 2× about 320. Samantha reads at about 190 words a minute at 1×, so her 2× is between 360 and 400, and that is the "giberish" of note 14. "What a listener can make out" below has the measurements.
- A recording that cannot be had, or that has not begun after six seconds, gives way to a device voice for that passage, with a notice.

### What a speed plays at

Samantha, the voice Automatic picks on the owner's Mac, reading two sentences of page 58. Each run is timed from the first word to the last with the volume at zero, and set against the same run at 1×.

| Slider | Safari's engine, before | Chrome on a Mac, before | Safari's engine, now | Chrome on a Mac, now |
| --- | --- | --- | --- | --- |
| 0.5× | 0.77× | 0.77× | 0.55× | 0.55× |
| 0.75× | 0.91× | 0.91× | 0.77× | 0.76× |
| 1× | 1× | 1× | 1× | 1× |
| 1.25× | 1.73× | 1.24× | 1.24× | 1.23× |
| 1.5× | 2.54× | 1.43× | 1.51× | 1.43× |
| 1.75× | 3.19× | 1.73× | 1.73× | 1.72× |
| 2× | 4.19× | 1.98× | 1.98× | 1.98× |

- Firefox on a Mac timed the same as Safari's engine, before and now.
- Daniel, Karen, Moira, Rishi, and Tessa, the other standard voices on that Mac, played "2×" at about 4.2 times in Safari's engine. The converted rate plays them at 1.97 to 1.98 times.
- Apple's standard voices go no slower than about 0.55×, so the slider's last step sounds like the one before it. They also change speed in small steps, so a speed can play a few hundredths off.
- The older robotic voices follow a curve of their own. In Chrome, Eddy plays 2× at about 2.2 times and 0.75× at about 0.6 times.
- Not timed: Enhanced and Premium voices, since that Mac has none, a real iPhone, Windows, and Android. An iPhone browser runs on Safari's engine with the same synthesizer, so it gets Safari's conversion. Away from Apple devices the number is passed on as it is.
- A true 2× is still fast. Samantha speaks about 190 words a minute at 1× and about 400 at 2×. If that still runs together, the limit is the voice, and recorded narration (note 9) would be the fix.

### What a listener can make out

The owner twice called 2× unintelligible (notes 13 and 14), and nobody working on this can hear it. So a speech recognizer stood in as a listener: Whisper, in its small English model. Each voice read the first 460 words of Bill's Story, and the last column is the share of words the recognizer wrote down as something else. About 2 in 100 are its own spellings, such as "someday" for "some day", so that is the floor.

| Voice and speed | Words a minute | Words heard as something else |
| --- | --- | --- |
| Samantha, the device voice, at 1× | 189 | 3.0% |
| Samantha at 1.5× | 267 | 2.6% |
| Samantha at 2× | 362 | 5.7% |
| Samantha at the four times normal that Safari's engine played as "2×" until November 12 | 719 | 99.6% |
| Heart, recorded, at 1× | 159 | 2.0% |
| Heart at 1.5× | 239 | 2.0% |
| Heart at 2× | 319 | 2.4% |
| Michael, recorded, at 1× | 159 | 2.4% |
| Michael at 1.5× | 238 | 2.4% |
| Michael at 2× | 318 | 2.6% |

- The four times normal was gibberish to the machine too. A true 2× from Samantha is not: the machine still makes out 94 words in 100. A person is another matter, and the owner could not follow it. Close to 400 words a minute from a synthesizer is faster than most people can take in without practice.
- The recorded voices lose almost nothing at 2×, because they start from a slower, fuller reading and the speed only shortens it.
- The recorded speeds here were made with ffmpeg's tempo filter. A browser stretches sound by a method of the same kind, and that has not been measured.
- This is a machine's ear. It says the words are there to be heard. Whether the owner finds 2× comfortable is theirs to say.

## Motion and pictures

- Motion is for the chrome: Contents opening and its page grid, dialogs, page turns, and answering a check. It is short and quiet, and there is none when the device asks for reduced motion. The reading column stays still except for the spoken-word mark.
- Line icons across the interface: the header, the bottom bar, each heading in Settings, and the empty Notes list.
- Each chapter has a small line picture drawn from one of its own images. On the chapter's first page it sits under the title between two short rules, like a printer's ornament, with the line it comes from and that line's page. It draws itself in, one line after another. The same picture marks the chapter's row in Contents.

| Chapter | Picture | The line it comes from |
| --- | --- | --- |
| Bill's Story | a mountain | "I felt lifted up, as though the great clean wind of a mountain top blew through and through." (p. 14) |
| There Is a Solution | a liner | "We are like the passengers of a great liner the moment after rescue from shipwreck..." (p. 17) |
| More About Alcoholism | a car | "He gets a thrill out of skipping in front of fast-moving vehicles." (p. 37) |
| We Agnostics | a bridge | "Some of us had already walked far over the Bridge of Reason toward the desired shore of faith." (p. 53) |
| How It Works | an inventory | "A business which takes no regular inventory usually goes broke." (p. 64) |
| Into Action | footprints | "We feel we are on the Broad Highway, walking hand in hand with the Spirit of the Universe." (p. 75) |
| Working With Others | a handshake | "You can help when no one else can." (p. 89) |
| To Wives | a sprout | "Seed has started to sprout in a new soil, but growth has only begun." (p. 117) |
| The Family Afterward | a house | "Though old buildings will eventually be replaced by finer ones, the new structures will take years to complete." (p. 123) |
| To Employers | a briefcase | "We think we are sensible when we urge that you stop this waste and give your worthwhile man a chance." (p. 148) |
| A Vision for You | a signpost | "...you will surely meet some of us as you trudge the Road of Happy Destiny." (p. 164) |

A jet would be wrong for the Wright brothers, so We Agnostics takes the Bridge of Reason from the same page.

## People in the checks

Checks name people wherever the book identifies them. Bill is named in Bill's Story. The book's footnotes on pages 155 and 156 name Bill and Dr. Bob, so they are named in A Vision for You and in the Foreword to Second Edition. The front matter names Dr. Silkworth as Bill's doctor. The writer of To Employers is never named in the book, so the checks still call him "the writer". Where a passage uses another word for a named person, a check pairs the two the first time: "Bill, the broker", "the physician, Dr. Bob", "the patient, Bill". `content/checks/AUTHORING.md` has the rule.

## Status

| Request | Status |
| --- | --- |
| Name Bill, Dr. Bob, and Dr. Silkworth in the checks | Done on November 11 |
| Drawn highlights, tap to change or remove, styles that stick | Done on November 11 |
| Themes, reading font, book layout, retractable Contents | Done on November 11 |
| Motion for Contents, the page grid, dialogs, page turns, and checks | Done on November 11 |
| Line icons across the interface and a line picture per chapter | Done on November 11 |
| Remove that works: highlights never stack, and a paragraph note highlights nothing (note 10) | Done on November 12 |
| An eraser beside the Highlighter's styles (note 12) | Done on November 12 |
| Speed as a slider from half speed to double (note 11) | Done on November 12 |
| A voice list with every English voice on the device, a sample of each, and better ranking (note 9) | Done on November 12 |
| Better voices than the device has: recorded narration (notes 9 and 15) | Approved on November 13. Bill's Story is recorded in two voices and live on November 14 as a pilot. The other chapters wait on the owner's ear |
| A 2× that can be followed (notes 13 and 14) | With the recorded voices, live on November 14 and waiting on the owner's ear. A device voice at 2× is unchanged |
| The stories, from the book (note 16) | Not started |
| More color themes, and one the reader makes (note 19) | Done on December 5: Sepia, Sage, Mist, Rose, Slate, Forest, Plum, Black, and Custom. Tiles redrawn the same day after the owner's note that they looked the same |
| The app on a phone (note 17) | First pass on December 5 at 320 and 360 px wide: no sideways overflow on the page or in any sheet, theme tiles three to a row, every control in Settings at least 44 px, the browser bar in the page color. The same day: a web app manifest and icons, so a phone can add the reader to its home screen and open it without the browser's bars, offline reading, so the book opens with no connection once it has been opened with one, and lock-screen and headset controls for recorded narration. Not yet done: a real Android phone, which needs a deploy the owner approves |
| An Android release (note 17) | Assessed on December 5 in `docs/native-plan.md`. Not started |
| Better narration, and a free human audiobook over the text (note 18) | Searched on December 5: no human recording is free to redistribute. See "Human recordings" below. The owner then chose a hosted voice model (note 21) |
| "make these prompts better too" (notes 20 and 22) | The owner meant their opening request. Rewritten on December 5 as the standing brief for the loop: one phase a round, checked and committed to `whole-book`, nothing pushed to `main` without their word, narration first |
| Questions that collapse (notes 23, 25, and 32) | Done on December 5, then redone the same day to the owner's second note. A question is one card. Closed, it is one line: the question itself. A tap on it unfolds the answers over about half a second, one answer after another, and a tap folds them away. An answered question keeps its question on show, grayed, marked Answered. A question the voice stops at opens by itself. On December 9 (note 32), open became the default, and Settings has a Collapse questions toggle, off by default. Turned on, it folds every question not yet answered, including ones the reader opened by hand; turned off, it opens them all again. A choice saved under the old setting is dropped, so every reader starts open |
| Unhurried motion (note 25: "I hate quick flicks") | Applied to the questions on December 5. The older motion elsewhere (Contents, sheets, page turns) is quicker and has not been slowed yet |
| On GitHub and the portfolio (notes 28 and 29) | December 5: `whole-book` pushed, `main` fast-forwarded to it and deployed, and a card added to abhitiwari.dev. The repo stays private until the owner has approved what a public one would show |
| The tab icon (note 30) | Fixed on December 5: a `favicon.ico` beside the SVG icon, for browsers that do not draw SVG tab icons |
| Older robotic voices (note 31) | Removed on December 6: Eloquence voices no longer appear in Settings or play under Automatic, and a saved choice of one falls back to the best voice |
| Heart on The Doctor's Opinion (note 33) | Recorded on December 9: 41 passages, 14 minutes, about 5 MB. The recognizer heard 0.8% of words as something else, all spellings of the same word but one passage, which was recorded again and came back clean. Nobody has listened yet. The reader now says so when a chosen recorded voice has no recording of the section and a device voice reads in its place |
| Send a passage to a friend (note 34) | Noted on December 9. Not started |
| Which voices skip which chapters (note 35) | Checked on December 9. Device voices read all 15 sections. Heart reads Bill's Story and The Doctor's Opinion and has no recording of the other 13. Michael reads Bill's Story only and has no recording of the other 14 |
| The best free voices (notes 26 and 27) | Searched and installed on December 5: see "Free voices" below. Nine free voices from four open models are in the blind listening test beside Kokoro and Samantha, waiting on the owner's ear. Nothing in the app has changed |
| The way to a better voice (note 21) | The owner chose a hosted voice model on December 5. Next: the listening test with the hosted voices, which needs the owner's keys in `.env.local` |
| Front matter, with questions (asked on November 9: "we should get #2, along with questions please") | Done on November 12 |
| The chosen voice reads the first passage after the page opens, where the device's default voice had read it (found while timing note 13) | Done on November 12 |
| Pauses after sentences and passages, which the reader had been dropping, so fast speech no longer runs sentence into sentence (note 13) | Done on November 12. The lengths wait on the owner's ear |
| A speed that plays as the number shown: 2× is twice as fast in Safari's engine and in Firefox on a Mac, where it had played at four times. iPhones get the same conversion and are not yet timed (note 13) | Done on November 12 |

## Human recordings

Searched on December 5, 2026 for a human reading of the basic text that could be laid over the page (note 18). No audio was downloaded or heard.

- **Nothing free is clean to redistribute.** LibriVox has no recording of the book. The readings on the Internet Archive carry no license, or read the fourth edition, whose text is itself protected. A recording has its own copyright, whatever the status of the text, so a file with no license grants nothing.
- **The best match needs permission.** The Big Book Podcast (bigbookpodcast.com) is one narrator reading the second edition: forewords, The Doctor's Opinion, and chapters 1 to 11, about six hours. It is all rights reserved (A.J. Lester & Associates), so it needs a written license from its owner covering redistribution in a free app, trimming, and published word times.
- **Clean ways to a human voice:** a license from that narrator, a volunteer reader who signs a public domain dedication, a paid narrator with a buyout (about six finished hours), or a LibriVox solo project, whose recordings are public domain.
- **Timing a human recording against our text** is practical on this Mac: `ctc-forced-aligner` (BSD-2) with an Apache-licensed English model, one chapter file at a time, after a speech recognition pass to find where the narrator's words differ from ours. Word times within about a tenth of a second are expected, which is ample for the spoken-word mark. `recorded.ts` already plays a sound file per passage from word times, so a human reading would use the player the pilot built.

## Hosted voices

The owner chose a hosted voice model on December 5 (note 21). Each provider's current documents, terms, and prices were read that day. Nothing has been called yet: the keys are the owner's to add to `.env.local`.

| Model | Whole text, two voices | Right to publish the sound | Word times |
| --- | --- | --- | --- |
| ElevenLabs Eleven v4 | about $58 | Any paid plan. The free plan is non-commercial and needs a credit | Its own endpoint returns a time for each character |
| Gemini 3.8 Flash TTS | about $11, twice that from January 1, 2027 | Google claims no ownership. Use the paid tier, since the free tier's content may be read by reviewers | None, so ours would come from an aligner |
| Fish Audio S3 Pro | about $11 | Paid use, with a voice Fish Audio has licensed | Its own endpoint returns them |
| Fish Audio Drama 3 | about $36 (about $7 through December 14) | The same | The same |
| Qwen-Audio 3.1 TTS Plus | about $22 | Alibaba claims no ownership | Yes, when streamed |

- "The whole text" is about 720,000 characters: the front matter and chapters 1 to 11, read once in each of two voices.
- The listening test (`scripts/narration/eartest.py`) reads three passages of Bill's Story in two voices of each. That is under a dollar for all five together.
- ElevenLabs retires its voices Brian and Sarah on December 31, 2026, so the test uses the replacements it names, Sawyer and Talia.
- The Fish Audio library holds voices that people uploaded. The test asks only for voices Fish Audio has licensed.
- Qwen's top model has four voices, all with Chinese names. Whether their English sounds native is not known until heard. Its account is Alibaba Cloud's international site, Singapore region, and needs a workspace id beside the key.
- No provider's rules bar a book about recovery. Each bars personal medical advice, which a reading of a 1939 text is far from.
- Phonon 31M scores close to Kokoro, which the owner has already turned down.
- These terms were read through a summarizing reader. Read the linked terms again before recording the whole book for release.

## Free voices

Searched on December 5, 2026 (note 26). The owner said "yes install the free models" that evening (note 27), and the four that run through `mlx-audio` are installed and in the listening test. The scores are from the Artificial Analysis listening arena, where Kokoro, which the owner turned down, is 1060, and the paid hosted voices above are 1280 to 1350.

**Open models that fit this Mac (an M1 with 8 GB) and whose sound may be published:**

| Model | Score | License | Download | Voices |
| --- | --- | --- | --- | --- |
| Ming-3.0-tts 0.5B (Ant Group) | 1180 | MIT | 3.0 GB | Built in: UK_George, UK_Charlotte, US_Emma |
| ZONOS3-Mini (Zyphra) | none yet | Apache 2.0 | 1.4 GB | 27 built in |
| VoxCPM2, 4-bit (OpenBMB) | none yet | Apache 2.0 | 2.3 GB | Made from a description, then reused |
| Qwen3-TTS 0.6B CustomVoice | 932 for its hosted form | Apache 2.0 | 2.0 GB | Two English voices, both male |
| Pocket TTS (Kyutai) | none yet | CC BY 4.0, credit required | about 0.3 GB | 26 built in, to be limited to the freely licensed ones |

- All but Pocket TTS run through one package, `mlx-audio`. None returns word times, so those would come from an aligner.
- **Installed on December 5:** `mlx-audio` 0.6.9 in its own Python (`content/raw/narration/.venv-mlx`, apart from the one the Kokoro pilot uses), and the weights of the first four models, 8.6 GB in the Hugging Face cache in the owner's home folder. Pocket TTS is left out: its weights need the owner to accept terms on Hugging Face.
- **In the listening test:** nine voices. Ming's James, Emma, and George (British). ZONOS3-Mini's Wyatt and Savannah. Qwen3-TTS's Ryan and Aiden. VoxCPM2 with a man and a woman each made from a description, then kept as the voice for every passage. `scripts/narration/mlx_read.py` loads a model once and reads a passage in pieces of 30 to 60 words.
- **Measured on this Mac,** for the three test passages: they use 3.5 to 5.7 GB of its 8 GB. ZONOS3-Mini reads about twice as fast as the sound plays, Qwen3-TTS a little slower than it plays, Ming about half as fast, and VoxCPM2 about a quarter as fast. For the whole text in one voice that is roughly 4 hours for ZONOS3-Mini, 8 for Qwen3-TTS, 10 to 13 for Ming, and a day for VoxCPM2.
- **What the speech recognizer heard,** over the 27 clips: nearly every word. Three clips deserve a careful listen: ZONOS3-Mini's Wyatt may have dropped "he wasn't himself" in the visit, Savannah's "quicksand" came out as "quick sense", and Qwen3's Ryan may have added two words in the third passage. The rest of what it flagged is its own spelling.
- Ming is the only free model with a score well above Kokoro's. The others have no independent score, so the ear decides.
- Long passages are where these models slip (skipped or invented words), so the text goes in short pieces, and every piece is played to the speech recognizer as the pilot's were.

**Free tiers of hosted services:** only Google Cloud Text-to-Speech (a million characters a month) and Amazon Polly give a free tier whose sound may be published, and both score about where Kokoro does. The free tiers of ElevenLabs, Azure, and Fish Audio do not allow publishing, Microsoft Edge's read-aloud voices are not licensed for it at all, and Gemini's free tier is about ten requests a day with no clear right to publish.

**Left out:** models whose weights are for non-commercial use (Breeze TTS 2, Voxtral, Higgs Audio, F5-TTS), models too large for 8 GB (Fish Audio's open weights, Maya1, Step Audio), and models that score below Kokoro (Chatterbox, XTTS, StyleTTS 2).

**What this means:** free can likely beat Kokoro, and it is unlikely to match the paid hosted voices. The listening test will say by how much.

## How it was built

- Themes are blocks of tokens at the top of `src/app/globals.css`, chosen by `data-theme` on the page. The layout script sets it before first paint, with `data-font` for the typeface and `data-contents` for the rail.
- The Highlighter is a toggle in the header, or in the bottom bar on phones. Its controls sit in the listen row or the bottom bar, so nothing floats over the text. A drag snaps to whole words through `caretPositionFromPoint`. With touch, a drag that starts sideways draws and one that starts up or down scrolls, because the text allows vertical panning only while the Highlighter is on.
- A tap on a highlight opens a bar with Gold, Ink, Dotted, a note, and Remove. Remove puts Undo in the notice at the top. Only Undo in that notice takes a tap, so the notice never blocks the text under it.
- The rules for highlights are in `src/core/highlights.ts`, with unit tests: joining highlights that overlap, removing the ones under a click, and cutting a stretch of words out of them. `decodeState` joins saved highlights as it reads them. A note on a paragraph is saved with the style `none`.
- The word under the pointer is found from the element there, since every word is its own element. A caret position rounds to the nearest gap between letters, which gave the next word for the last half of a word's last letter.
- The pointer shows the tool in hand: a marker or an eraser, drawn in black over white so it reads on every theme.
- Safari takes focus off a button as a press begins. The paragraph tools that show on keyboard focus used to hide at that moment and lose the click, so they now stay while pressed.
- `npm run test:e2e:safari` runs the browser tests in Safari's engine, on a desktop and an iPhone, after `npx playwright install webkit`. The everyday `npm run test:e2e` uses Chrome. On a Mac the Safari run needs the display awake: with the screen asleep, Safari's engine sends every click to the root of the page, and every test times out.
- Each browser's rule for a rate is in `src/core/narration/pace.ts`: one for Safari's engine and Firefox on Apple devices, one for Chrome on a Mac, and none anywhere else. A rate reaches a voice only through `rateFor`. The rules come from the browsers' own source and from timing real voices, and `npm run voices:pace` takes the timings again with the volume at zero. Run it when a browser changes how it treats a rate, because a fix on their side would make ours wrong.
- The pauses are timers in `src/core/narration/web-speech.ts` (`PAUSE` and `pauseAt`). A passage spoken from inside the last one's `onEnd` follows after a passage's pause, and one the reader starts begins at once. In the browser tests, `finishVoice` and `drainVoice` let a pause pass at once, and `endVoice` leaves it running and returns its length.
- Recordings are made by `scripts/narration/generate.py`, which runs Kokoro from `content/raw/narration/`, a folder git ignores. It writes one sound file for each passage to `public/narration/<voice>/<block id>.m4a`, the word times to `<section id>.json` beside them, and the list of what exists to `src/core/narration/recordings.json`. With `--check` it plays each passage to the speech recognizer and prints what was heard differently. `recordings.test.ts` holds every recording to the words of its passage, so a passage whose text changes fails `npm test` until it is recorded again.
- `src/core/narration/recorded.ts` plays the recordings through one audio element, starts at a word by putting the time in the address (`#t=`), and reports each word from the recorded times. `narration.ts` chooses between it and the device narrator, passage by passage.
- One chapter in two voices is 21 MB of sound in the repo. The eleven chapters and the front matter in two voices would be about 230 MB, which belongs in file storage. That is a decision for when the pilot is judged.
- The read-aloud controls moved from the floating dock into a row under the header, as in the mock. Phones keep the bottom bar.
- Motion is in one block near the end of the stylesheet, and the reduced-motion rule after it switches all of it off.
- The chapter pictures are in `src/core/content/emblems.ts`: a picture, a line, and its page for each section. `emblems.test.ts` checks that every section has one and that each line is copied exactly from text printed on its page, so a new section, such as the front matter or a story, needs its own. The drawings come from the Lucide icon set (ISC license) and live in `src/components/emblem.tsx`, with every line written as a path of `pathLength` 1. The stylesheet draws them in with a dash offset, so the animation runs from the first paint with nothing measured in script.
- While a saved place is restored, the chapter head is hidden along with the page, so a returning reader does not see chapter 1 flash first.
