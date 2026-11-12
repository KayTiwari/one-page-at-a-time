# How the checks were written and checked

Written by Claude on November 9, 2026. The rules are in `content/checks/AUTHORING.md`. This is the record of what was done for the 672 checks on chapters 1 to 11. The 68 checks on the front matter were written later and have a section of their own below.

## Process

1. **Worksheet.** `npm run content:worksheets` lists each chapter's passages and pages. The passage grouping is fixed by `src/core/content/passages.ts`, so no writer chose where a check falls. Chapter 5 keeps the grouping it was given by hand in the first build.
2. **Draft.** One writer per chapter wrote a check for every passage and every page, then ran the linter until it passed: `npm run checks:drafts`.
3. **Blind read.** A second reader who had not seen the draft answered every question from the text alone, with no answer key, and noted any second option a careful reader could defend: `npm run checks:quiz -- quiz <section id>`, then `compare`.
4. **Repair.** The same reader then went through every check for the rest: the explanation says only what the text says, the supporting line settles the question, a page check can be answered from its own page, and beliefs are reported as the writers' own.
5. **Second blind read.** Every check whose prompt or options changed in repair was answered again by a fresh reader with no key: `quiz <section id> 2`.
6. **Spot read.** Claude read every check in chapters 1, 2, and 4, and the changed checks and a sample in every other chapter, before publishing each file.

All writers and readers were Claude agents, each started fresh so that a reader never saw what a writer intended.

## Result

| Chapter | Checks | Blind read agrees with the key | A second option could be defended | Changed in review | Reworded checks read blind again |
| --- | --- | --- | --- | --- | --- |
| 1. Bill's Story | 68 | 68 | 0 | 9 | 7 of 7 agree |
| 2. There Is a Solution | 56 | 56 | 0 | 17 | 12 of 12 agree |
| 3. More About Alcoholism | 53 | 53 | 0 | 5 | 3 of 3 agree |
| 4. We Agnostics | 55 | 55 | 1 | 9 | 5 of 5 agree |
| 5. How It Works | 58 | 58 | 0 | 7 | 6 of 6 agree |
| 6. Into Action | 65 | 65 | 0 | 6 | 4 of 4 agree |
| 7. Working With Others | 60 | 60 | 0 | 7 | 4 of 4 agree |
| 8. To Wives | 74 | 74 | 0 | 12 | 5 of 5 agree |
| 9. The Family Afterward | 57 | 57 | 0 | 8 | 5 of 5 agree |
| 10. To Employers | 63 | 63 | 0 | 4 | 2 of 2 agree |
| 11. A Vision for You | 63 | 63 | 0 | 7 | 1 of 1 agree |
| All | 672 | 672 | 1 | 91 | 54 of 54 agree |

No answer key was wrong. One check, on page 53, had a second option a careful reader could defend, and its options were rewritten around the text's own image. Two prompts, on pages 19 and 59, were reworded once more after the last read, in the way that reader suggested.

## What the review changed

Most of the 91 changes were one of these:

- **A wrong option that was wrong by one word.** "They always go to a clergyman" beside a text that says they may do well to. Each was replaced with an option the passage contradicts outright.
- **A supporting line that did not settle the question.** The line underlined after an answer is now the one that rules the wrong options out. The reader also names the page when a line starts on an earlier one.
- **A page check that leaned on another page.** Several prompts took a premise from the page before. Each now stands on its own page's text.
- **A page check that repeated a passage check.** Three in chapter 2 were rewritten to ask what connects the page.
- **An explanation in the app's own voice.** Sentences that gave the book's advice or beliefs as plain statements now say who says so.
- **An answer given away by its form.** Keys much longer or shorter than the other options, a key in quotation marks, and prompts that repeated the key's wording.
- **Hard passages.** Chapter 10 opens with three deaths by suicide, and chapter 1 tells of the writer's fear for his own life. The checks say that a man died or that the writer feared for his sanity, and leave the method out.

Three rules came out of this and are now in the authoring guide and, where a machine can check them, in the linter: a page check has a supporting line of its own, our copy spells "will power" as the book does, and a check leaves the method out where a passage tells of self-harm.

## Front matter

Written and read on November 11 and 12, 2026: the Preface, the Foreword to First Edition, the Foreword to Second Edition, and The Doctor’s Opinion. One writer wrote the four files. Three readers shared the blind read, and every later read went to a reader started fresh.

| Section | Checks | Blind read agrees with the key | A second option could be defended | Changed in review | Reworded checks read blind again |
| --- | --- | --- | --- | --- | --- |
| Preface | 5 | 5 | 0 | 0 | none |
| Foreword to First Edition | 7 | 7 | 0 | 2 | 2 of 2 agree |
| Foreword to Second Edition | 24 | 24 | 0 | 7 | 7 of 7 agree |
| The Doctor’s Opinion | 32 | 32 | 0 | 8 | 8 of 8 agree |
| All | 68 | 68 | 0 | 17 | 17 of 17 agree |

No answer key was wrong, and no check had a second option a careful reader could defend. The readers’ notes were about wording and tone, and the 17 changes were of these kinds:

- **A name the passage does not print.** The owner asked for people to be named, and these passages say “the broker”, “this physician”, and “a patient”. A check now pairs the name with the passage’s word the first time it uses it: “Bill, the broker”, “the physician, Dr. Bob”, “the patient, Bill”, “the letter’s writer, Dr. Silkworth”. No check leans on the wording of another.
- **A wrong option that could discourage a newcomer.** “Few of those who wrote in for help went on to recover”, “Most relapsed and left”, “Those who tried the book’s program and found that it failed them”, and one that made a daily fight with the desire to drink the wrong answer. Each became a neutral misreading.
- **A wrong option the passage also states.** The Foreword to First Edition gives a main purpose and a further hope, and the further hope was a wrong answer. It was replaced.
- **A grim key.** One check had the reader pick “That most of them are doomed”, the general opinion among physicians. It now asks how Dr. Silkworth goes on to answer “What is the solution?”
- **A page check that leaned on a contrast the page only implies, or dwelt on despair.** The checks for pages xxv and xxix were rewritten around a line each page states.

The second read of the 17 agreed with every key and left four small notes. Three were taken: a prompt that said the group may mark a new epoch where the text says these facts may, options whose “He” pointed at the doctor, and the check for page xxvi, whose answer sat in half a sentence carried over from page xxv. A third reader agreed with all three keys and raised page xxvi again, so that check was replaced with one that stands on its own page, and a fourth reader agreed with its key and had no note. The fourth small note was left: one key rests on the word “hopeless”, as the doctor’s earlier view, and the next passage tells of the recovery.

Three rules came out of this and are in the authoring guide: pair a name with the passage’s own word, never make a stated point of the passage a wrong answer, and write every option for a reader who may be early in recovery.

## Limits

- No person has reviewed these checks yet. Every writer and reader was a language model. Someone from the people this app is for should read at least one chapter's checks before a release.
- The blind read tests whether the keyed answer is the best one according to the text. It does not test whether a check is interesting, or whether it is pitched right for someone new to the book.
- A few page checks share their main idea with a passage check on the same page (pages 11, 15, 23, and 143 are the closest). They were left because each joins two things the passage check does not.
- The answer sheets and quiz files from the blind reads are in `content/raw/review/`, which is not committed.
