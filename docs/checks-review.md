# How the checks were written and checked

Written by Claude on November 9, 2026. The rules are in `content/checks/AUTHORING.md`. This is the record of what was done for the 672 checks in `content/checks/`.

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

## Limits

- No person has reviewed these checks yet. Every writer and reader was a language model. Someone from the people this app is for should read at least one chapter's checks before a release.
- The blind read tests whether the keyed answer is the best one according to the text. It does not test whether a check is interesting, or whether it is pitched right for someone new to the book.
- A few page checks share their main idea with a passage check on the same page (pages 11, 15, 23, and 143 are the closest). They were left because each joins two things the passage check does not.
- The answer sheets and quiz files from the blind reads are in `content/raw/review/`, which is not committed.
