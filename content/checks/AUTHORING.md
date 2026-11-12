# Writing comprehension checks

Checks keep a reader engaged and confirm they followed the main idea of what they just read or heard. Many readers are early in recovery and some find the text hard to stay with. A check tests reading comprehension only. It never tests faith, sobriety, or someone's recovery.

## How to write a chapter's checks

1. Run `npm run content:worksheets` and open `content/raw/worksheets/NN-slug.md`. It lists every passage with its `covers` list and text, then the text of each printed page.
2. Write `content/checks/drafts/<section id>.json`. Passages are fixed: copy each `covers` list from the worksheet, in order.
3. Run `npm run checks:drafts` until it passes. It checks ids, passage order, quotes, lengths, the copy rules, and how the right answers are spread. It cannot tell whether an answer is right.
4. A second reader, who has not seen the draft, takes the blind read. `npm run checks:quiz -- quiz <section id>` writes every passage and page with its question and options, and no answer key, to `content/raw/review/`, with an answer sheet beside it. The reader answers each question from the text and notes any second option a careful reader could defend. `npm run checks:quiz -- compare <section id>` then lists where the reader and the key differ. Each difference means the key is wrong or two options are too close, and the draft is fixed either way.
5. The second reader also goes through every check for the rest: the explanation says only what the text says, the quote is the line that settles the question, and the wording follows the rules below.
6. `npm run checks:quiz -- quiz <section id> 2` asks only the checks that changed in review. A fresh reader answers those, and `compare <section id> 2` should come back clean.
7. When the draft passes, move it to `content/checks/<section id>.json`, run `npm run content:build`, then `npm test`.

A draft is never loaded by the app. A file in `content/checks/` is, and one that breaks a rule stops the build.

## File format

```json
{
  "section": "how-it-works",
  "paragraphs": [
    {
      "covers": ["58.1"],
      "prompt": "According to this paragraph, what do those who do not recover usually lack?",
      "options": [
        "Freedom from grave emotional and mental disorders",
        "The capacity to be honest with themselves",
        "The intelligence to grasp a simple program"
      ],
      "answer": 1,
      "explanation": "The paragraph says those who do not recover are usually incapable of being honest with themselves, through no fault of their own. It adds that many with grave disorders recover if they can be honest.",
      "quote": "There are those, too, who suffer from grave emotional and mental disorders, but many of them do recover if they have the capacity to be honest."
    }
  ],
  "pages": [
    { "page": 58, "prompt": "...", "options": ["...", "...", "..."], "answer": 2, "explanation": "...", "quote": "..." }
  ]
}
```

- `covers`: the block ids of one passage, in order. The check appears after the last one.
- `answer`: zero-based index into `options`.
- `quote`: an exact substring of one covered block's text. Copy it character for character, including the book's curly quotes (’ “ ”) and long dashes. At most 30 words. After the reader answers, the app underlines this line in the text, so pick the line that settles the question. A quote from the inventory table on page 65 must sit inside one cell.
- Page checks use `page` in place of `covers`. A page check's `quote` is optional, and when present it must come from text printed on that page.

## Passages

A passage is one or more blocks that share a check. The worksheet applies these rules, and `npm run checks:drafts` holds a draft to them:

- A list, a table, or lines of verse join the sentence that introduces them.
- A passage under 40 words joins the passage after it, so no check follows a single short line. Short lines at the end of a chapter join the passage before.
- How It Works was grouped by hand before these rules existed and keeps its grouping.

## Paragraph checks

- One check per passage. Ask about the passage's main point, or the key reason or claim it gives, in plain words.
- Three options. Exactly one is best according to the text. The other two are plausible misreadings a skimming reader might choose: the point reversed, the point overstated, a detail from somewhere else, or an assumption the text does not make. No joke options and no absurd options.
- Keep options parallel in grammar and close in length. The right answer should not stand out as the longest or the most qualified.
- A wrong option is never something the same passage states as true. When a passage gives a main purpose and a further hope, the further hope is a poor wrong answer, because only one word of the prompt rules it out.
- Every option is read by someone who may be early in recovery, the wrong ones too. No option says the program fails people, that most who try relapse, or that a daily struggle with the desire to drink is a mistake. Pick a neutral misreading: a wrong place, a wrong order, a wrong person.
- When a passage states something grim, such as an opinion that most alcoholics are doomed, ask where the passage goes next.
- When the content is a belief or a spiritual claim, attribute it: "According to the text", "the writers say", "the paragraph describes". Never ask the reader to affirm a belief.
- No trivia. No counting, exact-word recall, or names, dates, and numbers unless they carry the point. Step numbers are fine when the text names them.
- Prompt: at most 20 words. Each option: at most 16 words.
- Explanation: one or two sentences, at most 35 words, saying why the answer fits and pointing at what the text says ("The paragraph says..."). It is shown after any answer, so it must not open with "Correct", "Right", "Wrong", "Yes", or "No".
- Spread the correct position across the set, roughly a third each at 0, 1, and 2.
- Vary how prompts begin. No opening three words should start more than a quarter of the set.

## Story chapters

Bill's Story and long stretches of other chapters tell what happened to someone. For these passages:

- Ask what happened and why it mattered to the person telling it: what they decided, what changed, what they came to see. Skip the color: place names, sums of money, brands, dates.
- Name people wherever the book identifies them. Bill is named in Bill's Story, and Jim and Fred in chapter 3. The book's footnotes on pages 155 and 156 name Bill and Dr. Bob, so name them in A Vision for You and in the Foreword to Second Edition. The front matter names Dr. Silkworth as Bill's doctor. Where the book gives no name, describe the person as the text does: "his friend", "the man", "the wives", and "the writer" of To Employers. Never bring in a name from outside the book. (The owner asked for this on November 11, 2026.)
- Where the passage uses another word for a named person, pair the name with that word the first time a check uses it: “Bill, the broker”, “the physician, Dr. Bob”, “the patient, Bill”, “the letter’s writer, Dr. Silkworth”. Then a reader can tell which person in the passage is meant, and no check leans on the wording of another. The Doctor’s Opinion calls its first patient “one of the leading contributors to this book”, and the Foreword to Second Edition says Dr. Silkworth helped the broker, so that patient is Bill.
- A passage that only moves the story along still has a point a reader should catch, such as which way the person's drinking or thinking is heading. Ask about that.
- Dialogue: ask what the speaker meant or what the exchange showed, in your own words.

## Page checks

- One per printed page. Ask what connects the ideas on that page, or how an idea on the page builds on an earlier one. The page's text is what counts, including the parts of paragraphs that start or finish on it.
- Same option and explanation rules as paragraph checks.

## Copy rules

These apply to `prompt`, `options`, and `explanation`. The `quote` is book text and is exempt.

- No dashes. Use commas, periods, or colons.
- Never use the word "actually".
- No "X, not Y" contrasts in prompts or explanations ("It's about honesty, not perfection", "willingness rather than certainty"). State the positive point directly. Distractor options can still be wrong in any way.
- Curly quotes and apostrophes (“ ” ’), never straight ones.
- No exclamation marks, emoji, or cute phrasing. No metaphors about journeys, chapters, magic, or universes.
- Refer to the book as "the text", "the writers", "the writer", or "the paragraph". Do not write "A.A. says". Do not call the reader an alcoholic or tell them what they should do.
- When the book uses "he" for an unnamed example, write "the man", "the actor", or "the owner".
- Spell words the way the book prints them when our copy sits beside a quote: "will power" is two words.
- Where a passage tells of suicide or self-harm, the check says only that the person died or was in danger. The method stays out of prompts, options, and explanations, and no wrong option makes light of it. The same goes for other details a reader in a bad hour should not be handed, such as mixing drink with sedatives.
- A page check gets a supporting line of its own. It should not underline the same line as a passage check on that page.
