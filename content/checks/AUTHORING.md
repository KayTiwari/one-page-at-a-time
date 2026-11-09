# Writing comprehension checks

Checks keep a reader engaged and confirm they followed the main idea of what they just read or heard. Many readers are early in recovery and some find the text hard to stay with. A check tests reading comprehension only. It never tests faith, sobriety, or someone's recovery.

## Files

One JSON file per section, e.g. `how-it-works.json`:

```json
{
  "section": "how-it-works",
  "paragraphs": [
    {
      "covers": ["58.1"],
      "prompt": "According to the paragraph, who are the people who do not recover?",
      "options": [
        "People who cannot or will not give themselves completely to the program",
        "People who have tried to stop drinking several times before",
        "People who are unsure what they believe about God"
      ],
      "answer": 0,
      "explanation": "The paragraph says those who do not recover cannot or will not completely give themselves to this simple program, usually because they cannot be honest with themselves.",
      "quote": "cannot or will not completely give themselves to this simple program"
    }
  ],
  "pages": [
    { "page": 58, "prompt": "...", "options": ["...", "...", "..."], "answer": 2, "explanation": "...", "quote": "..." }
  ]
}
```

- `covers`: the block ids of one passage, in order. The check appears after the last one. Lists and tables are grouped with the lead-in sentence that introduces them, so a passage can cover several blocks.
- `answer`: zero-based index into `options`.
- `quote`: an exact substring of one covered block's text. Copy it character for character, including curly quotes (’ “ ”) and em-dashes (—) from the book. At most 30 words. After the reader answers, the app highlights this line in the text.
- Page checks use `page` in place of `covers`. A page check's `quote` is optional, and when present it must come from text printed on that page.

`npm run content:check` validates every file: block ids, passage order, quotes, answer ranges, and coverage.

## Paragraph checks

- One check per passage. Ask about the passage's main point, or the key reason or claim it gives, in plain words.
- Three options. Exactly one is best according to the text. The other two are plausible misreadings a skimming reader might choose: the point reversed, the point overstated, a detail from somewhere else, or an assumption the text does not make. No joke options and no absurd options.
- Keep options parallel in grammar and close in length. The right answer should not stand out as the longest or the most qualified.
- When the content is a belief or a spiritual claim, attribute it: "According to the text", "the writers say", "the paragraph describes". Never ask the reader to affirm a belief.
- No trivia. No counting, exact-word recall, or names and numbers unless they carry the point. Step numbers are fine when the text names them.
- Prompt: at most 20 words. Each option: at most 16 words.
- Explanation: one or two sentences, at most 35 words, saying why the answer fits and pointing at what the text says ("The paragraph says..."). It is shown after any answer, so it must not say "Correct" or "Wrong".
- Spread the correct position across the set, roughly a third each at 0, 1, and 2.

## Page checks

- One per printed page. Ask what connects the ideas on that page, or how an idea on the page builds on an earlier one. The page's text is what counts, including the parts of paragraphs that start or finish on it.
- Same option and explanation rules as paragraph checks.

## Copy rules

These apply to `prompt`, `options`, and `explanation`. The `quote` is book text and is exempt.

- No em-dashes. Use commas, periods, or colons.
- Never use the word "actually".
- No "X, not Y" contrasts in prompts or explanations ("It's about honesty, not perfection", "willingness rather than certainty"). State the positive point directly. Distractor options can still be wrong in any way.
- No exclamation marks, emoji, or cute phrasing. No metaphors about journeys, chapters, magic, or universes.
- Refer to the book as "the text", "the writers", or "the paragraph". Do not write "A.A. says" or name individuals. Do not call the reader an alcoholic or tell them what they should do.
- When the book uses "he" for the actor or the business owner, write "the actor" or "the owner".
