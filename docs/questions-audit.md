# Question consistency and engagement audit

Reviewed on November 9, 2026. Scope: the eleven published chapters, printed pages 1 to 164.

The questions are consistent in structure, voice, attribution, and reading level. Engagement is less consistent. Many checks ask about a decision, a cause, or a change in understanding; a smaller set asks readers to retrieve a detail, identify how a passage begins, or choose the sole sympathetic option.

This review identifies **20 revision candidates: six wording or evidence problems and fourteen engagement improvements**. The other 652 questions have no specific revision recommended in this pass. That is an editorial judgment, and it does not establish how real readers will respond.

The published questions and canonical text were left unchanged. Proposed wording below is review material.

## Coverage and method

I read every prompt, every option, every explanation, and every supporting quote in the eleven published JSON files. I compared page questions with the passage questions on their pages, inspected how the reader displays answer feedback, and reread the full canonical passages or exact printed-page slices for the findings below. Generated text was checked against the canonical transcription by the existing content tests.

This was an editorial pass with the answer keys visible. It was not another blind answer-key exercise. No incorrect answer index was established in this pass, but a valid index and a verbatim quote do not establish that a summary preserves every qualification or that the quote supports the answer.

| Chapter | Passage checks | Page checks | Reviewed | Revision candidates | Assessment |
| --- | ---: | ---: | ---: | ---: | --- |
| 1. Bill’s Story | 52 | 16 | 68 | 2 | The narrative arc is clear. Two checks could move from scene details to their meaning. |
| 2. There Is a Solution | 43 | 13 | 56 | 2 | Generally coherent. Two page checks could make readers connect ideas more closely. |
| 3. More About Alcoholism | 39 | 14 | 53 | 1 | The Jim and Fred examples usually test the thinking behind events well. Page 35 asks about the book’s organization. |
| 4. We Agnostics | 41 | 14 | 55 | 1 | Spiritual claims are attributed consistently. Page 56 should ask about the man’s change in certainty. |
| 5. How It Works | 44 | 14 | 58 | 4 | The inventory questions are useful. The large steps passage and the three-idea list receive much shallower checks. |
| 6. Into Action | 48 | 17 | 65 | 1 | Strong attention to motives, boundaries, and consequences. One check only labels the kind of trouble described. |
| 7. Working With Others | 45 | 15 | 60 | 4 | The chapter’s approach is clear, but some choices can be solved from social cues. Two feedback details need more precision. |
| 8. To Wives | 56 | 18 | 74 | 2 | The historical speakers remain identifiable. Page 108 loses an important exception in its keyed answer. |
| 9. The Family Afterward | 43 | 14 | 57 | 0 | A strong set: distinctions between helping and hurting, giving and demanding, and spiritual and practical life are well represented. |
| 10. To Employers | 48 | 15 | 63 | 2 | The employer’s changing understanding is clear overall. One opening check retrieves chronology and one page quote fails to support its answer. |
| 11. A Vision for You | 49 | 14 | 63 | 1 | The connection between personal change and fellowship growth is usually clear. One hospital-arrangement detail could become a check about willingness to help. |
| **Total** | **508** | **164** | **672** | **20** | |

### Structural results

`npm run content:check` passed: 30 tests in three files. The checks cover every authored passage and every printed page. All have three distinct options, a valid answer index, an explanation, and a quote found verbatim in the permitted passage or page slice. Although page quotes are optional in the format, all 164 currently have one.

The authoring linter reports no violations of the length limits, copy rules, passage grouping, answer-position thresholds, or quote-overlap rule. The measured maxima are 20 words per prompt, 16 per option, 35 per explanation, and 28 per quote.

| Measure | Result | Interpretation |
| --- | --- | --- |
| Correct answer in position 1 | 226 of 672 | 33.6% |
| Correct answer in position 2 | 225 of 672 | 33.5% |
| Correct answer in position 3 | 221 of 672 | 32.9% |
| Correct answer is strictly the longest option, by characters | 176 of 672 | 26.2%; no general longest-answer shortcut |
| Missing page questions | 0 | Pages 1 to 164 are covered |
| Exact quote overlap between a page check and a passage check on that page | 0 | This verifies different underlines, while semantic repetition still needs editorial review |

The reader displays options in their authored order. Answer balance therefore matters and is good here. These measurements describe the whole set; they do not prove that any individual pair of wrong options is plausible.

## Six wording or evidence problems

The references identify prompts in the published files. Passage IDs below use the final block in a grouped passage. The saved question ID adds the prefix `paragraph:`, for example `paragraph:59.13`.

| ID | Question | Finding | Recommended change |
| --- | --- | --- | --- |
| C1 | [Page 108](../content/checks/to-wives.json#L847) | The keyed summary says the alcoholic is sick and “only seems unloving.” The same page explicitly makes an exception for men with harmful intentions and allows that a wife may feel she should leave. The explanation includes the exception, but the answer itself omits it. | Preserve the qualification in the question and keyed answer. This is the first revision to make. A draft appears below. |
| C2 | [Page 136](../content/checks/to-employers.json#L683) | The answer concerns an employee who was dismissed and then died. The underlined quote only says that the employer had issued warnings. It does not establish the death or the sequence in the answer. This matters because wrong-answer feedback sends the reader to that underline. | Omit this optional page quote unless the question is revised around a suitable supporting excerpt. Keep the account’s method details out of feedback. The existing explanation can remain. |
| C3 | [Page 56](../content/checks/we-agnostics.json#L734) | The keyed answer repeats the quoted question as “the man’s own right to say there is no God.” This adds little comprehension and frames the issue as permission to hold a belief. The account describes a change in his certainty. | Ask what changes in his thinking, with attribution to the account. Preserve the difference between describing his experience and asking the reader to share his belief. |
| C4 | [Passage 58.1](../content/checks/how-it-works.json#L8) | “Usually decides whether a person recovers” turns the opening paragraph’s emphasis on capacity for honesty into a broad causal formulation. The explanation is narrower and also mentions people with grave disorders who recover. | Ask which capacity the writers emphasize in following their program. Keep the emphasis on what this paragraph claims. Suggested options: “Being free from all serious emotional or mental disorders”; key, “Being capable of honesty about themselves and their lives”; “Being personally at fault for the condition they have.” |
| C5 | [Page 89 explanation](../content/checks/working-with-others.json#L641) | The explanation says this work “insures immunity from drinking.” The source compares intensive work with other activities: nothing does as much. The passage check preserves that comparison; the page explanation compresses it into a stronger standalone claim. | Suggested explanation: “The page says intensive work with other alcoholics offers the strongest protection against drinking, gives life new meaning, and helps reach others.” |
| C6 | [Passage 100.4 quote](../content/checks/working-with-others.json#L500) | The answer correctly distinguishes being spiritually fit from merely having stopped drinking. The quote, “Our experience shows that this is not necessarily so,” omits the condition that separates those options. | Use the exact opening sentence instead: “Assuming we are spiritually fit, we can do all sorts of things alcoholics are not supposed to do.” This is in the covered block and does not overlap the current page-check quote. |

## Fourteen engagement improvements

These are revision candidates, with lower urgency than C1 to C6. Their current keys fit their passages. Keep the checks short and accessible while giving the reader a reason to understand the passage.

| ID | Question | Why it underuses the material | Suggested direction |
| --- | --- | --- | --- |
| E1 | [Passage 1.3, covering 1.2 and 1.3](../content/checks/bills-story.json#L23) | Asks how the soldier died. It checks the literal event in the verse, while the important point is its warning about drink. | Ask what warning the verse gives. A suitable key is “Drinking can be dangerous even for a good soldier.” The quote can include both verse lines: “Who caught his death” and “Drinking cold small beer.” |
| E2 | [Passage 8.3](../content/checks/bills-story.json#L348) | Retrieves what the writer was thinking about hiding. His dependence is the important subject of the scene. | Ask what his planning around the hidden gin shows. A suitable key is “He was arranging his night and morning around needing alcohol.” |
| E3 | [Page 17](../content/checks/there-is-a-solution.json#L524) | Tests the opening statement about thousands of recovered people, leaving the varied group, shipwreck comparison, and common solution largely unused. | Ask what unites people from different backgrounds beyond their shared danger. Keep the answer grounded in the page’s common solution and united action. |
| E4 | [Page 23](../content/checks/there-is-a-solution.json#L596) | Repeats the mind/first-drink explanation already covered by passages 23.1 and 23.2. It adds little new reasoning. | Ask how outwardly plausible excuses differ from the drinker’s private lack of an explanation. Stay within page 23: the stronger discussion of desire and lost choice continues onto page 24. |
| E5 | [Page 35](../content/checks/more-about-alcoholism.json#L616) | The key is “By starting the story of Jim as a first example.” This identifies how the page is organized. | Ask why Jim is a useful example: he understands the danger, cares about his family, and nevertheless returns to drinking. Those facts are all on page 35. |
| E6 | [Passage 59.13, covering 59.2 to 59.13](../content/checks/how-it-works.json#L89) | A passage containing Steps One through Eleven receives a question solely about the introductory sentence. A reader can miss all eleven steps and still answer it. | Keep the existing grouping and saved ID, and ask about a substantive connection in the list, such as responsibility in inventory and amends. A draft appears below. |
| E7 | [Passage 60.6, covering 60.3 to 60.6](../content/checks/how-it-works.json#L134) | Asks which option repeats two of the three listed ideas. It rewards matching wording, and the supporting quote covers one of those two ideas. | Ask how the three ideas explain the writers’ turn toward spiritual help. Preserve the qualification about human power and attribute the spiritual claim. |
| E8 | [Page 60](../content/checks/how-it-works.json#L664) | “Being convinced of the three ideas listed” is a thin response to a page that also discusses imperfect progress and a decision about self-will. | Ask how willingness to grow connects with the Step Three decision. Keep its role distinct from the list question at E7. |
| E9 | [Passage 78.3](../content/checks/into-action.json#L274) | Asks which category of trouble is being described. The threat of jail or losing a job matters because it makes facing the past difficult. | Ask what makes these wrongs hard to face. A suitable key is “Admitting them could have serious personal consequences.” The paragraph itself establishes that risk. |
| E10 | [Passage 90.2](../content/checks/working-with-others.json#L64) | The empathetic key sits beside deciding who “deserves” help and gathering facts to confront him. Readers can choose the kindest option without following the paragraph’s reasoning. | Keep the empathy point. Use plausible alternatives about finding a ready-made plan, explaining the helper’s own method, or understanding how this particular man would want to be approached. |
| E11 | [Passage 95.1](../content/checks/working-with-others.json#L246) | The key is the only option that avoids talking down or hurrying someone. This repeats an easy tone cue. | Ask why eagerness does not mean the helper should hurry the man. The paragraph gives a specific reason: later trouble may be blamed on being rushed. |
| E12 | [Page 112](../content/checks/to-wives.json#L895) | “The same principles apply, plus one direct question” describes the form of the advice without testing the purpose of that question. | Ask what the direct question is meant to establish: whether the husband himself wants to stop for good. Connect that to the page’s continuing patience. |
| E13 | [Passage 136.5](../content/checks/to-employers.json#L51) | Retrieves the fact of an earlier dismissal from a paragraph about the loss of a valued employee. | Ask what contrast the employer draws: one of his best salesmen was also gravely harmed by drinking. Keep the method and timing details out of the check. |
| E14 | [Passage 156.5](../content/checks/a-vision-for-you.json#L290) | The key includes arranging a private room. Both wrong options amount to declining this unpromising case. | Ask what the response shows: the friends agree to try helping despite the doubtful description. Use two different misreadings, such as requiring proof of sobriety first or giving the nurse advice without visiting. |

## Draft replacements for the most useful changes

These are proposed authored fields. Preserve each check’s existing `page` or `covers`, its saved ID, and the displayed option order shown here. The keyed indices remain the same as in the published versions.

### C1: Page 108

**Prompt:** How do the wives qualify their advice to treat a drinking husband as ill?

1. They treat every harmful action as proof of illness alone
2. **They allow for leaving a man whose harmful intentions make patience ineffective**
3. They say incompatibility explains drinking in nearly every marriage

**Explanation:** The wives describe alcoholism as illness, then make an exception for men with harmful intentions and say a wife may feel she should leave.

**Quote:** `no amount of patience will make any difference.`

This quote comes from 108.3 and ends before the existing passage check’s quoted sentence about leaving. The two highlights remain distinct.

### C3: Page 56

**Prompt:** According to the account, what changes in the man’s thinking before his spiritual experience?

1. **He begins to question his certainty that God does not exist**
2. He decides the visitor’s spiritual experience must be mistaken
3. He decides his religious upbringing has already settled the question

**Explanation:** The man moves from a bitter response to questioning whether all religious people could be wrong and whether his own certainty is justified.

**Quote:** `Who are you to say there is no God?`

### E3: Page 17

**Prompt:** What do the writers say keeps this varied group united beyond their shared danger?

1. Similar backgrounds that make them natural companions
2. **A common solution they agree on and put into action**
3. Relief at surviving, without needing any shared way forward

**Explanation:** The writers describe people from varied backgrounds. Shared danger helps bind them, and their common solution gives them a basis for united action.

**Quote:** `We have a way out on which we can absolutely agree, and upon which we can join in brotherly and harmonious action.`

This quote follows the existing passage 17.3 quote and does not overlap it.

### E5: Page 35

**Prompt:** Why is Jim’s story a useful example for the problem this page describes?

1. He had no clear reasons to want to stop drinking
2. **He understood the danger to his family yet returned to drinking**
3. He had never heard the writers’ explanation or tried their approach

**Explanation:** Jim had heard the writers’ explanation and knew he might lose his family, yet became drunk repeatedly. His story makes the question about thinking before relapse concrete.

**Quote:** `Moreover, he would lose his family for whom he had a deep affection.`

### E6: Passage 59.13

**Prompt:** What do the inventory and amends steps ask the writers to take responsibility for?

1. Other people’s faults and reasons those people ought to apologize
2. Their standing at work before any personal wrongs are considered
3. **Their own wrongs and the harm they have done to others**

**Explanation:** The writers examine their own wrongs, list the people they harmed, and become willing to make amends.

**Quote:** `Made a list of all persons we had harmed, and became willing to make amends to them all.`

This quote is in block 59.10, already covered by the grouped passage. No source or grouping change is needed.

### E7: Passage 60.6

**Prompt:** How do these three ideas explain the writers’ turn toward spiritual help?

1. **Their lives were unmanageable, human power seemed insufficient, and they believed God could help**
2. Their lives were manageable, but they hoped faith would make daily living easier
3. They believed medical treatment would restore their control once they understood the illness

**Explanation:** The writers connect their inability to manage life and the limits of human help with their belief that God could relieve their alcoholism.

**Quote:** `That God could and would if He were sought.`

## What to keep

Simple questions have a useful role for the audience described in the authoring guide. Easy recognition of the main point can help a reader stay with difficult text. Difficulty alone is a poor revision goal.

Keep the attributed voice, short explanations, optional checks, absence of scoring, and freedom to skip. The historical claims and family advice should continue to be described as the speakers’ positions. The current questions generally maintain that boundary.

Useful models for future revisions include:

- **Page 64:** connects the decision, the business inventory analogy, and the resentment list through honest self-examination.
- **Page 85:** asks readers to reconcile a removed drink problem with the statement that the writers are not cured. It tests an important condition.
- **Page 124:** distinguishes using the past to help people from bringing it up to wound them.
- **Passage 127.2:** distinguishes attention at home from other worthwhile activities, making the reader attend to this paragraph’s priority.
- **Passage 159.2:** identifies the shift from helping others to stay sober toward the happiness of giving.

Page checks may share a subject with passage checks when they add a relationship, an example, a qualification, or a consequence. Page 15 does this by connecting the claim about work for others with the writer’s experience. A different quote alone does not create that additional value.

After the six wording and evidence revisions, prioritize the steps passage, the three-idea list, pages 17 and 35, and the two socially cued questions in Working With Others. A short observation session with intended readers should then test whether explanations clarify mistakes, whether page checks feel useful after passage checks, and where readers start skipping. Engagement has not yet been measured with people.

## Verification and snapshot

`npm run content:check`, `npm run typecheck`, `npm run lint`, `npm test` (96 tests), and `npm run build` passed during this audit. The six complete draft replacements above were also checked for word limits, unchanged keyed indices, exact quotes inside their covered text, and distinct page-check underlines. All twenty finding links were checked against the published prompts. Browser flows were not changed by this report. Concurrent implementation work in the shared workspace is recorded separately in `conversations.md`.

The published question set reviewed here has aggregate SHA-256 `6a8186f4a73f04725e1bc48b85ecaf5b3cc4601fff027102ba2509d960430a07`. To reproduce it, sort the paths matching `content/checks/*.json`; hash each relative path as UTF-8, a NUL byte, the file’s bytes, and another NUL byte, in that order.

New front matter and personal-story questions being prepared separately are outside this snapshot. The report’s totals refer to the eleven published chapters reviewed here.
