# How the book text was put together

Written by `scripts/import/review_doc.py`. Edit the script or the decision files, then run it again.

## Sources

| | Source | What it gives |
| --- | --- | --- |
| A | sobrietyclock.com/origins, one web page per printed page | Words, capitals, paragraphs, page ends. Dashes are often typed as hyphens and italics are lost. |
| B | 12step.org/docs/BigBook.pdf, a digital reconstruction made in 2000 | Printed lines, page breaks, paragraph indents, dashes, and italics set as capitals. It has many typing slips, and its footnotes come from a 1993 printing. |
| C | anonpress.org/bb, one web page per printed page | Italics, paragraphs, and a third reading. |
| Scans | Internet Archive items `alcoholicsanonym1955vari` and `alcoholicsanonym0000vari_x2p4`, both catalogued as the 1955 second edition | The printed wording. The scans can only be borrowed, but full-text search returns the words around any phrase. They turned out to be two different printings. |

## Method

1. `merge_witnesses.py` lines the three transcriptions up letter by letter. Letters and capitals come from A. Paragraphs, page breaks, dashes, and italics come from B, with C as a cross-check.
2. Every place where A and B differ in wording, punctuation, spacing, or capitals is a conflict. `referee.py` searches both scans for the words on either side and reads what the scan prints between them.
3. Where the scan sides with B, A is corrected by an entry in `scripts/import/patches.json`. Where it sides with A, the reading is recorded in `scripts/import/accepted.json`. Both keep the scan wording as evidence.
4. Conflicts the scans could not settle, and disagreements about paragraphs and italics, were decided by hand. Those entries say how.
5. `referee.py --pages` searches for the first words of each printed page and looks for the running head and page number in front of them.
6. `audit_scans.py` lines up all the scanned text those lookups brought back with the finished text, to see what the scans print in places nobody questioned.

Chapter 5 was transcribed by hand before this process existed. It was then compared with the merged result: the paragraphs matched, four italic passages were added, and its conflicts went through the same referee.

## Result by chapter

| Chapter | Pages | Letters | Paragraphs | Italic passages | Corrected from scans | Readings kept | Decided by hand |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1. Bill’s Story | 16 | 19,521 | 69 | 3 | 4 | 18 | 0 |
| 2. There Is a Solution | 13 | 16,141 | 51 | 3 | 6 | 9 | 0 |
| 3. More About Alcoholism | 14 | 17,822 | 41 | 6 | 2 | 24 | 0 |
| 4. We Agnostics | 14 | 17,172 | 49 | 2 | 5 | 24 | 0 |
| 5. How It Works | 14 | 15,998 | 60 | 6 | 7 | 25 | 12 |
| 6. Into Action | 17 | 21,050 | 52 | 12 | 3 | 11 | 0 |
| 7. Working With Others | 15 | 18,823 | 48 | 6 | 6 | 19 | 0 |
| 8. To Wives | 18 | 22,040 | 63 | 6 | 6 | 19 | 0 |
| 9. The Family Afterward | 14 | 17,907 | 45 | 1 | 1 | 16 | 2 |
| 10. To Employers | 15 | 17,928 | 51 | 0 | 2 | 15 | 0 |
| 11. A Vision for You | 14 | 16,947 | 56 | 0 | 3 | 11 | 0 |

Undecided conflicts: 0.

## Corrections to the common web text

Each row changes A, the transcription that most free copies descend from. "Scan" is what the 1955 printing reads.

| Page | Was | Now | Evidence |
| --- | --- | --- | --- |
| 7 | hope. For three for four months | hope. For three or four months | explained. Understand- ing myself now, I fared forth in high hope. For three or four months the goose hung |
| 9 | Come, what's this all about?" I queried | Come, what's all this about?" I queried | himself. "Come, what's all-this about?" I queried. He looked straight at me. Simply, but smilingly, he said |
| 11 | me at the minute; and this | me at that minute; and this | not. There had been no more power in him than there was in me at that minute; and this was none at all. |
| 16 | is, however a vast | is, however, a vast | He could not, or would not, see our way of life. There is, however, a vast amount of fun about it all |
| 17 | We, of ALCOHOLICS ANONYMOUS, know | We, of Alcoholics Anonymous, know | By hand. The print opens each chapter in small capitals, and A kept two of the words that way. The other chapters open in ordinary type here. |
| 20 | be asking -"What do | be asking—"What do | you are an alcoholic who wants to get over it, you may already be asking—"What do I have to do?" It is |
| 28 | for living "that really | for living" that really | new life has been given us or, if you prefer, "a design for living" that really works. The distinguished |
| 28 | his book" Varieties of | his book "Varieties of | works. The distinguished American psychologist, William James, in his book "Varieties of Religious Experience |
| 28 | Religious Experience, "indicates a | Religious Experience," indicates a | psychologist, William James, in his book "Varieties of Religious Experience," indicates a multitude of ways |
| 29 | are followed by forty-three personal experiences. Each | are followed by three dozen personal experiences. Each | clear-cut directions are given showing how we recovered. These are followed by three dozen personal experiences |
| 31 | right- about-face | right-about-face | By hand. A keeps a line-end hyphen and space from its source. The scan breaks the line at the same hyphen: "can do the right- about-face". |
| 41 | New York and of | New York, and of | shadowy recollection of being in an airplane bound for New York, and of finding a friendly taxicab driver |
| 51 | at Kitty Hawk. Had not | at Kitty hawk. Had not | first successful flight at Kittyhawk. Had not all efforts at flight failed before? Did not Professor Langley's |
| 51 | Kitty hawk | Kittyhawk | print an account of the Wright brothers' first successful flight at Kittyhawk. Had not all efforts at flight |
| 52 | will say "I bet | will say, "I bet | proposal to explore the moon by means of a rocket and he will say, "I bet they do it—maybe not so long either |
| 52 | us that"God-sufficiency | us that "God-sufficiency | self-sufficiency would solve our problems. When others showed us that "God-suf- WE AGNOSTICS 5.3 ficiency' |
| 52 | main- spring | mainspring | By hand. A keeps a line-end hyphen and space from its source. The scan breaks the line there too: "was the main- spring of their accomplishment". |
| 63 | best friend or spiritual | best friend, or spiritual | step with an understanding person, such as our wife, best friend, or spiritual adviser. But it is better |
| 64 | our personal relationships | our personal relationships, | our pocketbooks, our ambitions, our personal relationships, HOW IT WORKS 65 (including sex) were hurt or threatened |
| 65 | fire me for my drinking and padding | fire me for drinking and padding | Self-esteem (fear)—Overbearing—Security. Threatens to fire me for drinking and padding my ex- pense account |
| 65 | Sex relations wife. Self | Sex relations. wife. Self | at: The Cause Affects my: Mr. Brown His attention to my Sex relations. wife. Self-esteem (fear) Told my |
| 65 | Sex relations mistress. Self | Sex relations. mistress. Self | relations. wife. Self-esteem (fear) Told my wife of my Sex relations. mistress. Self-esteem (fear) Brown may |
| 65 | my friend She's | my friend. She's | band for drinking. He's my friend. She's a gossip. My employer Unreasonable—Unjust Self-esteem (fear)— |
| 66 | prepared to look at it from an | prepared to look for it from an | to the list, for it held the key to the future. We were prepared to look for it from an en- tirely different |
| 73 | him. As fast as he can | him. As far as he can | might have observed him. As far as he can, he pushes these memories far inside himself. He hopes they |
| 76 | We have then completed Step Seven. | We have then completed step seven. | Both scans: "We have then completed step seven. Now we need more action,, without which we find that “Faith". The later printing capitalizes Step Six and Steps Eight and Nine on this page and keeps step seven in lower case. Found by audit_scans.py. |
| 80 | conclusion that is was better to | conclusion that it was better to | consulting with his wife and partner he came to the conclusion that it was better to take those risks than |
| 92 | his attention focused mainly on | his attention focussed mainly on | the conditions of body and mind which accompany it. Keep his attention focussed mainly on your personal |
| 95 | at once. And you | at once, And you | direction he likes. Sometimes a new man is anxious to proceed at once, and you may be tempted to let him do |
| 95 | at once, And you may | at once, and you may | direction he likes. Sometimes a new man is anxious to proceed at once, and you may be tempted to let him do |
| 99 | the best interest of all concerned | the best interests of all concerned | new attitude and spirit all around. Sometimes it is to the best interests of all concerned that a couple |
| 102 | severe hangover Some of | severe hangover. Some of | recruits through a severe hang- over. Some of us still serve it to our friends provided they are not alcoholic |
| 103 | witch burners | witch-burners | By hand. The scan and B both break the word at a line end ("witch- burners"), which fits one hyphenated word and rules out two words. Later editions print "witch-burners". |
| 106 | wet blanket"- that's | wet blanket"—that's | Joykiller, nag, wet blanket'"—that's what they said. Next day they would be themselves again |
| 109 | to stop. " Three: This | to stop." Three: This | everything. As we say among ourselves, "He wants to want to stop." Three: This husband has gone much further |
| 111 | a nag or killjoy, your chance | a nag or a killjoy, your chance | do about his drinking. If he gets the idea that you are a nag or a killjoy, your chance of accomplishing |
| 113 | after he had been drinking, for | after he has been drinking, for | mind him of this after he has been drinking, for he may be angry. Sooner or later, you are likely to |
| 115 | to know were he is | to know where he is | should not cause you to lie to people when they have a right to know where he is and what he is doing. Dis- |
| 121 | we ourselves don't | we ourselves, don't | have seemed to lecture. If that is so we are sorry, for we ourselves, don't always care for people who lecture |
| 122 | to us," Years of | to us, "Years of | away from a highly strained, abnormal condition. A doctor said to us, "Years of living with an alcoholic |
| 138 | three-months leave of | three-months' leave of | I'm sure this man is done drinking. He has just returned from a three- months' leave of absence, has |
| 142 | a gravely ill person | a gravely-ill person | explain alcoholism, the illness. Say that you believe he is a gravely-ill per- son, with this qualification—being |
| 155 | usual situation: home in | usual situation; home in | then nearing the nadir of alcoholic despair. It was the usual situation; home in jeopardy, wife ill, children |
| 157 | friends said," Put him | friends said, "Put him | not so well understood as it is now. But one of the friends said, "Put him in a private room. Well be |
| 159 | his first acquaintance, the lawyer and | his first acquaintances, the lawyer and | was there three months. He now returned home, leaving behind his first ac- quaintances, the lawyer and |

## Readings kept

Places where B differs and A stands. Most are typing slips in B.

### 1. Bill’s Story

- p. 2, wording: kept `constructions of philosophic` over `constructions philosophic` (scan: genius conceived their best projects when drunk; that the most majestic constructions of philosophic thought)
- p. 2, wording: kept `alloy` over `ally` (scan: grip. Business and financial lead- ers were my heroes. Out of this alloy of drink and speculation, I commenced)
- p. 3, wording: kept `out of those` over `out to those` (scan: for loyalty to my wife, helped at times by extreme drunkenness, kept me out of those scrapes. In 1929 I)
- p. 7, wording: kept `it often` over `if often` (scan: com- bating liquor, though it often remains strong in other respects. My incredible behavior in the face)
- p. 7, wording: kept `year. She` over `year. We` (scan: delirium tremens, or I would develop a wet brain, perhaps within a year. She would soon have to give me)
- p. 7, wording: kept `or the` over `of the` (scan: within a year. She would soon have to give me over to the undertaker or the asylum. They did not need to)
- p. 10, wording: kept `memories rose` over `memories fore` (scan: interested. I had to be, for I was hopeless. He talked for hours. Childhood memories rose be- fore me. I could)
- p. 10, wording: kept `folk and` over `fold and` (scan: I never signed; my grandfather's good natured contempt of some church folk and their doings; his insistence)
- p. 10, wording: kept `than myself` over `that myself` (scan: Cathedral came back again. I had always believed in a power greater than my- self. I had often pondered)
- p. 10, wording: kept `mighty purpose` over `might purpose` (scan: at work. Despite contrary indications, I had little doubt that a mighty purpose and rhythm underlay all)
- p. 12, wording: kept `on a different` over `on different` (scan: reorganized. He was on a different footing. His roots grasped a new soil. Despite the living example of)
- p. 13, wording: kept `then understood` over `then I understood` (scan: of delirium tremens. There I humbly offered myself to God, as I then understood Him, to do with me as)
- p. 14, wording: kept `known. There` over `know. There` (scan: of victory, followed by such a peace and serenity as I had never known. There was utter confidence. I)
- p. 6, spacing: kept `.␣` over `␣.␣` (scan: paper told me the market had gone to hell again. Well, so had I. The market would recover, but I wouldn't)
- p. 9, punctuation: kept `?"␣` over `?␣` (scan: the fellow. He wasn't himself. "Come, what's all-this about?" I queried. He looked straight at me. Simply)
- p. 12, spacing: kept `␣` over `(nothing)` (scan: ANONYMOUS reorganized. He was on a different footing. His roots grasped a new soil. Despite the living example)
- p. 16, punctuation: kept `,␣` over `␣` (scan: poor chap committed suicide in my home. He could not, or would not, see our way of life. There is, however)
- p. 7, capitals: kept `Next` over `next` (scan: BILLS STORY 7 a heavy sedative. Next day found me drinking both gin and sedative. This combination soon)

### 2. There Is a Solution

- p. 20, wording: kept `times people` over `time people` (scan: it may be well to summarize some points as we see them. How many times people have said to us: "I can take)
- p. 21, wording: kept `is the fellow` over `is a fellow` (scan: control of his liquor consumption, once he starts to drink. Here is the fellow who has been puzzling)
- p. 22, wording: kept `misplaced the` over `misplace the` (scan: 22 ALCOHOLICS ANONYMOUS morning he searches madly for the bottle he misplaced the night before. If he)
- p. 24, wording: kept `or go` over `or to` (scan: probably placed himself beyond human aid, and unless locked up, may die or go permanently insane. These stark)
- p. 25, wording: kept `our feet` over `out feet` (scan: left for us but to pick up the simple kit of spiritual tools laid at our feet. We have found much of heaven)
- p. 26, wording: kept `free men` over `from men` (scan: bodyguard nor is he confined. He can go anywhere on this earth where other free men may go THERE IS A SOLUTION)
- p. 27, wording: kept `of our` over `or our` (scan: certain simple attitude. Some of our alcoholic readers may think they can do without spiritual help. Let us)
- p. 28, wording: kept `of us join` over `of join` (scan: in the light of past associations, or his present choice. Not all of us join religious bodies, but most)
- p. 19, punctuation: kept `,␣` over `␣` (scan: psychiatric, social, and religious. We are aware that these matters are, from their very na- ture, controversial)

### 3. More About Alcoholism

- p. 31, wording: kept `as making` over `a making` (scan: Physicians who are familiar with alcoholism agree there is no such thing as making a normal drinker out of an)
- p. 32, wording: kept `a while` over `a little while` (scan: hospital, puzzled and humiliated. He tried to regulate his drinking for a while, making several trips to)
- p. 36, wording: kept `boss` over `brass` (scan: salesman for a concern I once owned. I had a few words with the boss, but nothing serious. Then I decided)
- p. 36, wording: kept `drive into` over `drive to` (scan: had a few words with the boss, but nothing serious. Then I decided to drive into the country and see one)
- p. 36, wording: kept `sensed I` over `SENSE I` (scan: stomach. I ordered a whiskey and poured it into the milk. I vaguely sensed I was not being any too smart)
- p. 36, wording: kept `but felt reassured` over `BUT I REASSURED` (scan: it into the milk. I vaguely sensed I was not being any too smart, but felt reassured as I was taking the)
- p. 37, wording: kept `of casually` over `or casually` (scan: happened. We now see that when we began to drink deliberately, instead of casually, there was little serious)
- p. 38, wording: kept `fit us exactly` over `fit exactly` (scan: substituted alcoholism for jay-walking, the illustration would fit us exactly. However intelli- gent we)
- p. 38, wording: kept `tell us is` over `tell is` (scan: language—but isn't it true? Some of you are thinking: "Yes, what you tell us is true, but it doesn't fully)
- p. 39, wording: kept `an exception` over `any exception` (scan: damaged as ours were. But the actual or potential alcoholic, with hardly an exception, will be absolutely)
- p. 39, wording: kept `is partner` over `is a partner` (scan: to us out of bitter experience. Let us take another illustration. Fred is partner in a well known accounting)
- p. 41, wording: kept `an airplane` over `a airplane` (scan: night and plenty next morning. I have a shadowy recollection of being in an airplane bound for New York, and)
- p. 41, wording: kept `me about for` over `me for` (scan: driver at the landing field instead of my wife. The driver escorted me about for several days. I know little)
- p. 41, wording: kept `with unbearable` over `with the unbearable` (scan: little of where I went or what I said and did. Then came the hospital with unbearable mental and _ physical)
- p. 41, wording: kept `though the` over `thought the` (scan: of the consequences at all. I had commenced to drink as carelessly as though the cocktails were ginger)
- p. 42, wording: kept `was a crushing` over `was the crushing` (scan: who said that a problem had them hopelessly defeated. I knew then. It was a crushing blow. "Two of the)
- p. 42, wording: kept `was a hopeless` over `was hopeless` (scan: that an alcoholic mentality, such as I had exhibited in Washington, was a hopeless condi- tion. They)
- p. 43, wording: kept `few rare cases` over `few cases` (scan: drink. Ex- cept in a few rare cases, neither he nor any other human being can provide such a defense. His)
- p. 31, punctuation: kept `.␣` over `,␣` (scan: any individual as alco- holic, but you can quickly diagnose yourself. Step over to the nearest barroom)
- p. 39, spacing: kept `,␣` over `␣,␣` (scan: and he was much ashamed of it. Far from admitting he was an alcoholic, he told himself he came to the hospital)
- p. 43, punctuation: kept `'` over `(nothing)` (scan: hopeless- ness of the average alcoholic's plight is, in my opinion, correct. As to two of you men, whose stories)
- p. 43, punctuation: kept `␣` over `'␣` (scan: hopeless- ness of the average alcoholic's plight is, in my opinion, correct. As to two of you men, whose stories)
- p. 33, capitals: kept `Most` over `most` (scan: and was dead within four years. This case contains a powerful lesson. Most of us have believed that if)
- p. 36, capitals: kept `We` over `we` (scan: deep affection 36 ALCOHOLICS ANONYMOUS ~ Yet he got drunk again. We asked him to tell us exactly how it happened)

### 4. We Agnostics

- p. 46, wording: kept `made` over `make` (scan: ourselves thinking, when enchanted by a starlit night, "Who, then, made all this?" There was a feeling)
- p. 48, wording: kept `made` over `make` (scan: of us have been so touchy that even casual reference to spiritual things made us bristle with antagonism)
- p. 48, wording: kept `will be prejudiced` over `will prejudiced` (scan: reasonableness. Sometimes this was a tedious process; we hope no one else will be preju- diced for as long as)
- p. 50, wording: kept `some of its` over `some its` (scan: the beauty of the forest because we were diverted by the ugliness of some of its trees. We never gave the)
- p. 50, wording: kept `believes in` over `believe in` (scan: are strikingly agreed. Every one of them has gained access to, and believes in, a Power greater than himself)
- p. 51, wording: kept `sorts of` over `sort of` (scan: tion, tradition, and all sorts of fixed ideas. Some of the contemporaries of Columbus thought a round earth)
- p. 52, wording: kept `liberation of our thinking` over `liberation in thinking` (scan: But in most fields our generation has witnessed com- plete liberation of our thinking. Show any longshore- man a Sunday supplement)
- p. 53, wording: kept `liked it` over `like it` (scan: had insisted the Wrights would never fly. Logic is great stuff. We liked it. We still like it. It is not)
- p. 53, wording: kept `senses, and` over `sense, and` (scan: we were given the power to reason, to examine the evidence of our senses, and to draw conclusions. That)
- p. 53, wording: kept `crisis` over `crises` (scan: doubt and said, "We don't know." When we became alcoholics, crushed by a self- imposed crisis we could not)
- p. 54, wording: kept `Of course` over `Or course` (scan: nothing, meaning nothing, whirling on to a destiny of nothingness? Of course we couldn't. The electrons)
- p. 55, wording: kept `though it` over `thought it` (scan: as most of us use it, entirely dependable, WE AGNOSTICS 55 though it emanate from our best minds)
- p. 56, wording: kept `point of self` over `point to self` (scan: to the point of self-destruc- tion. One night, when confined in a hospital, he was ap- proached by an)
- p. 57, wording: kept `temptation the thought of` over `temptatio the though of` (scan: it dis- WE AGNOSTICS 57 appeared. Save for a few brief moments of temptation the thought of drink has never)
- p. 46, punctuation: kept `.␣` over `,␣` (scan: calamity, with deep skepticism. We looked askance at many individuals who claimed to be godly. How could)
- p. 50, punctuation: kept `,␣` over `.␣` (scan: certain attitude toward that Power, and to do certain simple things, there has been a revolutionary change)
- p. 51, punctuation: kept `␣` over `,␣` (scan: in those days was equal to the best of today. Yet in ancient times material progress was painfully slow)
- p. 53, punctuation: kept `,␣` over `␣` (scan: that either God is everything or else He is nothing. God either is, or He isn't. What was our choice to)
- p. 44, capitals: kept `We` over `we` (scan: learned some- thing of alcoholism. We hope we have made clear the distinction between the alcoholic and)
- p. 45, capitals: kept `We` over `we` (scan: sufficient; they failed utterly. Lack of power, that was our dilemma. We had to find a power by which we)
- p. 50, capitals: kept `there` over `There` (scan: certain attitude toward that Power, and to do certain simple things, there has been a revolutionary change)
- p. 53, capitals: kept `Reason` over `reason` (scan: couldn't quite step ashore. Perhaps we had been leaning too heavily on Reason that last mile and we did not)
- p. 54, capitals: kept `Did` over `did` (scan: For did . 54 ALCOHOLICS ANONYMOUS we not believe in our own reasoning? Did we not have confidence in our)
- p. 55, capitals: kept `The` over `the` (scan: can join us on the Broad Highway. With this attitude you cannot fail. The consciousness of your belief)

### 5. How It Works

- p. 58, wording: kept `balked. We thought` over `balked. thought` (scan: it—-then you are ready to take certain steps. At some of these we balked. We thought we could find an easier)
- p. 59, wording: kept `recovery: We` over `recovery: ¶ 1. We` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 59, wording: kept `unmanageable. Came` over `unmanageable. ¶ 2. Came` (scan: admitted we were powerless over alcohol—that our lives had become unmanageable. Came to believe that a Power)
- p. 59, wording: kept `sanity. Made` over `sanity. ¶ 3. Made` (scan: selves could restore us to sanity. Made a decision to turn our will and our lives over to the care of God)
- p. 59, wording: kept `Him. Made` over `HIM. ¶ 4. Made` (scan: turn our will and our lives over to the care of God as we understood Him. . Made a searching and fearless)
- p. 59, wording: kept `ourselves. Admitted` over `ourselves. ¶ 5. Admitted` (scan: as we understood Him. . Made a searching and fearless moral inventory of ourselves. . Admitted to God,)
- p. 59, wording: kept `wrongs. Were` over `wrongs. ¶ 6. W ere` (scan: to ourselves, and to another human being the exact nature of our wrongs. . Were entirely ready to have)
- p. 59, wording: kept `character. Humbly` over `character. ¶ 7. Humbly` (scan: wrongs. . Were entirely ready to have God remove all these defects of character. . Humbly asked Him to remove)
- p. 59, wording: kept `shortcomings. Made` over `shortcomings. ¶ 8. Made` (scan: remove all these defects of character. . Humbly asked Him to remove our shortcomings. . Made a list of all)
- p. 59, wording: kept `all. Made` over `all. ¶ 9. Made` (scan: all persons we had harmed, and became willing to make amends to them all. . Made direct amends to such people)
- p. 59, wording: kept `others. Continued` over `others. ¶ 10. Continued` (scan: people wherever possible, except when to do so would injure them or others. Continued to take personal inventory)
- p. 59, wording: kept `it. Sought` over `it. ¶ 11. Sought` (scan: Continued to take personal inventory and when we were wrong promptly admitted it. Sought through prayer and meditation)
- p. 60, wording: kept `adventures before` over `adventure before` (scan: description of the alcoholic, the chapter to the agnostic, and our personal adventures before and after make clear)
- p. 62, wording: kept `kills us` over `kill us` (scan: everything, we alco- holics must be rid of this selfishness. We must, or it kills us! God makes that possible)
- p. 62, wording: kept `and why` over `and the why` (scan: on our own power. We had to have God's help. This is the how and why of it. First of all, we had to quit)
- p. 64, wording: kept `was a vital` over `was vital` (scan: ALCOHOLICS ANONYMOUS which many of us had never attempted. Though our decision was a vital and crucial step,)
- p. 64, wording: kept `Taking a commercial` over `Taking commercial` (scan: step four. A business which takes no regular inventory usually goes broke. Taking a commercial inventory)
- p. 64, wording: kept `principles with whom we` over `principle with who we` (scan: with resentments, we set them on paper. We listed people, institutions or principles with whom we were angry)
- p. 65, wording: kept `my job Security at the` over `my Security. / job at he` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 66, wording: kept `feelings we` over `feeling we` (scan: finitely grave. We found that it is fatal. For when harboring such feelings we shut ourselves off from)
- p. 68, wording: kept `of us needed` over `of needed` (scan: have us be. At once, we commence to outgrow fear. Now about sex. Many of us needed an overhauling there)
- p. 61, punctuation: kept `␣` over `␣'` (scan: he only manages well? Is it not evident to all the rest of the players that these are the things he wants)
- p. 65, punctuation: kept `)␣` over `).␣` (scan: wife. Self-esteem (fear) Told my wife of my Sex relations. mistress. Self-esteem (fear) Brown may get)
- p. 65, punctuation: kept `)` over `).␣` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 65, punctuation: kept `)␣` over `).␣` (scan: ship. Self-esteem committed her hus- (fear) band for drinking. He's my friend. She's a gossip. My employer)
- p. 65, spacing: kept `.` over `.␣` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 65, spacing: kept `.` over `.␣` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 59, capitals: kept `We` over `we` (scan: Half measures availed us nothing. We stood at the turning point. We asked His protection and care with)
- p. 62, capitals: kept `good` over `Good` (scan: we are His agents. He is the Father, and we are His children) Most good ideas are simple, and this concept)
- p. 65, capitals: kept `fear` over `Fear` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 69, capitals: kept `In` over `in` (scan: as we would any other prob- lem. In meditation, we ask God what we should do about each specific matter)
- p. 60, paragraph breaks: kept `break in B only` over `C has none` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 60, paragraph breaks: kept `break in B only` over `C has none` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 65, paragraph breaks: kept `break in B only` over `C has none` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 65, paragraph breaks: kept `break in B only` over `C has none` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 65, paragraph breaks: kept `break in B only` over `C has none` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)
- p. 65, paragraph breaks: kept `break in B only` over `C has none` (by hand: By hand. Chapter 5 is the hand transcription in content/source/05-how-it-works.txt, which numbers the Steps, letters the three ideas, and sets the inventory as a table.)

### 6. Into Action

- p. 72, wording: kept `weak items` over `weak times` (scan: in a rough way what the trouble is; we have put our finger on the weak items in our personal inventory)
- p. 73, wording: kept `senses, he` over `sense, he` (scan: is made worse by the things he does on his sprees. Coming to his senses, he is revolted at certain episodes)
- p. 74, wording: kept `connection` over `conception` (scan: thority whose duty it is to receive it. Though we have no religious connection, we may still do well to)
- p. 77, wording: kept `Simply we tell` over `Simply tell` (scan: our regret. Under no condition do we criticize such a person or argue. Simply we tell him that we will never)
- p. 79, wording: kept `if she` over `is she` (scan: to do in the future. He said he was perfectly willing to go to jail if she insisted. Of course she did)
- p. 81, wording: kept `gets worn` over `get worn` (scan: rela- tions in the home. After a few years with an alcoholic, a wife gets worn out, resentful and uncommunicative)
- p. 81, wording: kept `her? Not` over `here? Not` (scan: thing about it. If we are sure our wife does not know, should we tell her? Not always, we think. If she knows)
- p. 81, wording: kept `in detail` over `it detail` (scan: knows in a general way that we have been wild, should we tell her in detail? Undoubtedly we should admit)
- p. 82, wording: kept `kept the` over `kept he` (scan: dead. Affections have been uprooted. Selfish and inconsiderate habits have kept the home in turmoil. We)
- p. 83, wording: kept `send them` over `sent them` (scan: ourselves that we would right them if we could. Some people cannot be seen—we send them an honest letter)
- p. 86, capitals: kept `We` over `we` (scan: Here we ask God for inspiration, an intuitive thought or a decision. We relax and take it easy. We don't)

### 7. Working With Others

- p. 89, wording: kept `others fail` over `other fail` (scan: You can help when no one else can. You can secure their confidence when others fail. Remember they are very)
- p. 91, wording: kept `of your` over `or your` (scan: how you ought to proceed. If he is not communicative, give him a sketch of your drinking career up to the)
- p. 92, wording: kept `your mental` over `you mental` (scan: If he is alcoholic, he will understand you at once. He will match your mental inconsisten- cies with some)
- p. 92, wording: kept `your friend` over `you friend` (scan: hopelessness of, alcoholism because you offer a solution. You will soon have your friend admitting he has many,)
- p. 92, wording: kept `protégé may` over `protege may` (scan: Even though your protegé may not have en-" (the print carries an accent))
- p. 93, wording: kept `will` over `well` (scan: wonder how you can add anything to what he already knows. But he will be curious to learn why his own)
- p. 94, wording: kept `your own recovery` over `your recovery` (scan: that your attempt to pass this on to him plays a vital part in your own recovery. Actually, he may be)
- p. 95, wording: kept `likes. Sometimes` over `like. Sometimes` (scan: over. If you do stay, let him steer the conversation in any direction he likes. Sometimes a new man is anxious)
- p. 95, wording: kept `hurt some` over `hurts some` (scan: drop him until he changes his mind. This he may do after he gets hurt some more. If he is sincerely interested)
- p. 97, wording: kept `chance` over `change` (scan: they accept and practice spiritual principles, there is a much better chance that the head of the family)
- p. 98, wording: kept `the idea` over `this idea` (scan: place de- pendence upon other people ahead of dependence on God. Burn the idea into the consciousness of)
- p. 101, wording: kept `but he usually` over `but usually` (scan: the alcoholic tries to shield himself he may succeed for a time, but he usually winds up with a bigger)
- p. 101, wording: kept `an important` over `and important` (scan: like tempting Providence, but it isn't. You will note that we made an important qualifica- tion. Therefore)
- p. 102, wording: kept `sit` over `set` (scan: you are shaky, you had better work with another alcoholic instead! Why sit with a long face in places)
- p. 93, punctuation: kept `.␣` over `,␣` (scan: and knowledge, he could not have applied it or he would not drink. Perhaps your story will help him see)
- p. 95, spacing: kept `,␣` over `␣,␣` (scan: your welcome. Give him a chance to think it over. If you do stay, let him steer the conversation in any)
- p. 101, spacing: kept `␣` over `(nothing)` (scan: we must shun friends who drink; we must avoid moving pictures which show drinking scenes; we must not)
- p. 94, capitals: kept `He` over `he` (scan: hope- less he feels, the better. He will be more likely to follow your suggestions. Your candidate may)
- p. 102, capitals: kept `Do` over `do` (scan: ground before you start and that your motive in going is thoroughly good. Do not think of what you will get)

### 8. To Wives

- p. 104, wording: kept `traveled a rocky road, there` over `traveled rocky roads, there` (scan: too difficult and no unhappiness too great to be overcome. © We have traveled a rocky road, there is no)
- p. 107, wording: kept `made` over `make` (scan: and insanity. Death was often near. Under these conditions we naturally made mistakes. Some of them rose)
- p. 108, wording: kept `love you with` over `love with` (scan: everything is distorted and exaggerated. You can see that he really does love you with his better self. Of course)
- p. 108, wording: kept `leave. Is` over `leave him. Is` (scan: are positive he is one of this type you may feel you had better leave. Is it right to Jet him ruin your)
- p. 110, wording: kept `to husband number` over `to number` (scan: were just as far gone. Yet they got well. Let's now go back to husband number one. Oddly enough, he is often)
- p. 112, wording: kept `practiced. But` over `practice. But` (scan: two. The same principles which apply to husband number one should be practiced. But after his next binge)
- p. 114, wording: kept `have the reverse` over `have reverse` (scan: majority have never re- turned. The power of God goes deep! You may have the reverse situation on your hands)
- p. 114, wording: kept `thing is` over `thing to do is` (scan: danger- ous, we think the kind thing is to lock them up, but of course a good doctor should always be consulted)
- p. 114, wording: kept `horribly, but` over `horrible, but` (scan: should always be consulted. The wives and children of such men suffer horribly, but not more than the men)
- p. 115, wording: kept `tell the children` over `tell your children` (scan: WIVES 115 ing, even with your own parents. You do not know what to tell the children. When your husband is)
- p. 117, wording: kept `your husband` over `you husband` (scan: attitude toward him which God will show you how to have. Go along with your husband if you possibly can. If)
- p. 117, wording: kept `to be very` over `to very` (scan: solution for the pressing problem of drink you are, of course, going to be very happy. But all problems)
- p. 117, wording: kept `your husband` over `you husband` (scan: hazard to an alco- holic. We do not mean that you have to agree with your husband whenever there is an honest)
- p. 119, wording: kept `filled with` over `fill with` (scan: will be so interested that he becomes really neglectful. Your house is filled with strangers. You may)
- p. 120, wording: kept `by coming` over `be coming` (scan: the new basis, but just as things are going beautifully he dismays you by coming home drunk. If you are)
- p. 120, wording: kept `of recovery` over `or recovery` (scan: more helpful. The slightest sign of fear or intolerance may lessen your husband's chance of recovery. In)
- p. 120, wording: kept `appointments or` over `appointment or` (scan: temptation. The slightest disposition on your part to guide his appointments or his affairs so he will)
- p. 121, wording: kept `direction and advice` over `direct advice` (scan: hands. TO WIVES 270 We realize that we have been giving you much direction and advice. We may have seemed)
- p. 121, wording: kept `based upon` over `base upon` (scan: what we have re- lated is based upon experience, some of it painful. We had to learn these things the hard)

### 9. The Family Afterward

- p. 123, wording: kept `Though old` over `Though the old` (scan: now ruined or damaged. Ht will take time to clear away the wreck. Though old buildings will eventually)
- p. 124, wording: kept `in life` over `is life` (scan: remark to the effect that experience is the thing of supreme value in life. That is true only if one is)
- p. 125, wording: kept `criticize or laugh` over `criticize to laugh` (scan: it better, when possible, to stick to our own stories. A man may criticize or laugh at himself and it)
- p. 125, wording: kept `produces the` over `produce the` (scan: from an- other often produces the contrary effect. Members of a family should watch such matters carefully)
- p. 128, wording: kept `They may` over `The may` (scan: yet time. When father takes this tack, the family may react unfavorably. They may be jealous of a God who)
- p. 128, wording: kept `the last ounce` over `the ounce` (scan: belt drawn in over the last ounce of food, our pick struck gold. Joy at our release from a lifetime)
- p. 129, wording: kept `appreciate that` over `appreciated that` (scan: family obligations may not be so perfect after all. If the family will appreciate that dad's cur- rent behavior)
- p. 129, wording: kept `likes in` over `like in` (scan: irresponsibility towards the family, it is well to let him go as far as he likes in helping other alcoholics. Dur- ing)
- p. 131, wording: kept `consideration given` over `considerations given` (scan: acquaintances who know nothing of alcoholism might be made and thoughtful considera- tion given their needs)
- p. 132, wording: kept `knows that` over `know that` (scan: have recovered, and have been given the power to help others. Everybody knows that those in bad health, and)
- p. 133, wording: kept `that this` over `that his` (scan: us to be happy, joyous, and free. We cannot subscribe to the belief that this life is a vale of tears)
- p. 133, wording: kept `hesitate to` over `hesitated to` (scan: various kinds. Do not hesitate to take your health problems to such persons. Most of them give freely)
- p. 135, wording: kept `overdoing` over `overdosing` (scan: his wife commenced to admonish him about it. He admitted he was overdoing these things, but frankly)
- p. 133, punctuation: kept `,␣` over `␣` (scan: let THE FAMILY AFTERWARD 133 each family play together or separately, as much as their circumstances warrant)
- p. 124, capitals: kept `that` over `That` (scan: may be possessed by the idea 124 ALCOHOLICS ANONYMOUS that future happiness can be based only upon)
- p. 126, capitals: kept `himself` over `Himself` (scan: contrition for what they suffered. But dad doesn't give freely of himself. Resentment grows. He becomes still)
- p. 135, italics: kept `First Things First Live and Let Live Easy Does It` over `italic in B only` (by hand: By hand. B sets the three mottoes in capitals, as it does every italic passage. Kept as italics.)
- p. 135, paragraph breaks: kept `break in B only` over `C has none` (by hand: By hand. B displays the three mottoes on lines of their own, so they form a block of their own.)

### 10. To Employers

- p. 136, wording: kept `saying that Mr` over `saying Mr` (scan: department employing sixty-six hundred men. One day my secretary came in saying that Mr. B——insisted on speaking)
- p. 140, wording: kept `where the alcoholic` over `where alcoholic` (scan: If this presents difficulty, re-reading chapters two and three, where the alcoholic sickness is discussed)
- p. 141, wording: kept `people often may impose` over `people may often impose` (scan: upright when not drinking. Of course that isn't so, and such people often may impose on you. Seeing your)
- p. 141, wording: kept `possibly realize` over `possible realize` (scan: stopped me for, so long as I was able to hold my position, I could not possibly realize how serious my situation)
- p. 143, wording: kept `of treatment` over `of the treatment` (scan: to ad- vance the cost of treatment, but we believe it should _ be made plain that any expense will later)
- p. 144, wording: kept `of course` over `or course` (scan: by its suggestions. The man must decide for himself. You are betting, of course, that your changed atti-)
- p. 144, wording: kept `cases it` over `case it` (scan: tude plus the contents of this book will turn the trick. In some cases it will, and in others it may)
- p. 145, wording: kept `associates? With` over `associate? With` (scan: with you so long as he does not bear business tales or criticize his associates? With this kind of em-)
- p. 146, wording: kept `might jump` over `may jump` (scan: arouses suspicion. When his wife next calls saying he is sick, you might jump to the conclusion he is drunk)
- p. 146, wording: kept `appreciate knowing` over `appreciated knowing` (scan: For he knows he must be honest if he would live at all. He will appreciate knowing you are not bothering)
- p. 147, wording: kept `no doubt` over `not doubt` (scan: let him go. If you are sure he doesn't mean business, there is no doubt you should discharge him. If,)
- p. 147, wording: kept `with the alcoholics` over `with alcoholics` (scan: provided with this book. You might let them know you have no quarrel with the alcoholics of your organization)
- p. 148, wording: kept `m mighty glad` over `m glad` (scan: made to the vice- president of a large industrial concern. He remarked: "I'm mighty glad you fellows got)
- p. 149, wording: kept `might pay` over `may pay` (scan: problem is. Even if you feel your organization has no alcoholic problem, it might pay to take another look)
- p. 136, dashes: kept `(nothing)` over `-` (scan: He has hired and fired hun- dreds of men" (a break at a line end))

### 11. A Vision for You

- p. 153, wording: kept `is still` over `is till` (scan: of our experience, we are sure they will come. The age of miracles is still with us. Our own recovery)
- p. 153, wording: kept `of the` over `or the` (scan: treating you to a glimpse of your future will be to describe the growth of the Fellowship among us. Here is)
- p. 154, wording: kept `wound` over `would` (scan: financially which, at the time, seemed vitally important. But his venture wound up in a law suit and bogged)
- p. 154, wording: kept `At one` over `At the` (scan: he paced a hotel lobby won- dering how his bill was to be paid. At one end of the room stood a glass covered)
- p. 157, wording: kept `that's me` over `that' me` (scan: was much talk about the mental state preceding the first drink. "Yes, that's me," said the sick man,)
- p. 160, wording: kept `work. Many` over `word. Many` (scan: since be- come so fascinated that they have dedicated their home to the work. Many a distracted wife has visited)
- p. 161, wording: kept `They had` over `The had` (scan: host of new friends; it seemed they had known these strangers always. They had seen miracles, and one)
- p. 162, wording: kept `known hospital` over `know hospital` (scan: these there is a well-known hospital for the treatment of alcoholic and drug addiction. Six years ago one)
- p. 162, wording: kept `traveling` over `travelling` (scan: avoiding certain alluring dis- tractions of the road, about which any traveling man can inform you." Thus)
- p. 164, wording: kept `write` over `wrote` (scan: may say: "But I will not have the benefit of contact with you who write this book." We cannot be sure)
- p. 158, punctuation: kept `,␣` over `,,␣` (scan: had found God—and in finding God had found himself. That was in June, 1935. He never drank again. He too)

## Page starts

153 of 153 page starts were confirmed against running heads in the scans. In 18 of them the head is in the right place but character recognition misread its small page number. The first page of each chapter has no running head and is not counted. When the print splits a word across two pages, the whole word stays on the earlier page here.

## What the scans show beyond the conflicts

`sweep_scans.py` searched both scans for every stretch of the text, pages xi to xxx and 1 to 164, and each answer brought back about ninety characters of scanned text. `audit_scans.py` lines all of it up with the finished text. It covers 95% of the text in at least one scan and 94% in both. An answer is placed only on or beside the page its words were taken from, because the search can answer from another page that prints the same words: the Foreword to the Second Edition quotes page 162, and later chapters repeat the wording of the Steps list.

- **Decisions.** 212 of the 231 readings settled by a scan are printed that way in both scans. 3 more sit beside one of the differences below. The other 16 are in the Steps list and the table on pages 59 and 65, where the scan text runs the columns together.
- **Two printings.** The scans differ from each other, so they are two printings of the second edition. `alcoholicsanonym1955vari` is the earlier. It prints "whiskey" (page 6), "a power greater than myself" (page 10), "a Power Greater Than Ourselves" (page 45), "a Program of Recovery" (page 59), "as the result of those steps" (page 60), step names in lower case ("step four", "steps eight and nine"), and "Fellowship" with a capital on pages 152 to 164. `alcoholicsanonym0000vari_x2p4` prints "whisky", "Power", "Power greater than ourselves", "program of recovery", "these steps", "Step Four", and "fellowship", as the three transcriptions do. The text follows the later printing wherever the two are known to differ.
- **One correction.** Page 76 read "We have then completed Step Seven." Both scans print "step seven" in lower case, though the later printing capitalizes Step Six and Steps Eight and Nine on the same page, so the text follows them.
- **One difference from both scans.** Page 92 reads "protegé" in both, and "protégé" here and in all three transcriptions. Character recognition often drops accents, so the scans may not show what is printed. The standard spelling stays because a voice reads it correctly.
- **The rest.** 106 short differences are digits, stray marks, single misread letters, and the table on page 65. The longer ones are in the table below with the ones named above. Running heads were removed before comparing.

| Page | Text | Scan | Which scan | Read as |
| --- | --- | --- | --- | --- |
| xi | become the basic text for our Society and has helped such | our society and has helped such | earlier | the earlier printing |
| xii | Dr. William D. Silkworth, our Society’s great medical | Dr. William D. Silkworth, our society’s great medical | earlier | the earlier printing |
| xiii | of the first edition in 1939 We, of Alcoholics Anonymous, are more | of the first edition in 1939 WU E, OF Alcoholics | later, other not seen | character recognition, for the small capitals of "We, of" |
| xiii | designating himself instead as “a member of Alcoholics Anonymous.” | himself instead as “A Member | earlier | the earlier printing |
| xv | who journeys will find the Fellowship of Alcoholics | who journeys will find the fellowship of | earlier | the earlier printing |
| xv | the presentation in 1955 of our second edition. In that brief | presentation in 1955 of our Second Edition. In that brief | earlier | the earlier printing |
| xvi | story of the early days of our Society appears in the next | story of the early days of our society appears in the next | earlier | the earlier printing |
| xviii | a national institution. Our Society then entered a fearsome | a national institution. Our society then entered a fearsome | earlier | the earlier printing |
| xix | separately. We had to unify our Fellowship or pass off the | or pass off the | earlier | the earlier printing |
| xix | woman could be excluded from our Society; that our leaders might | could be excluded from our society; that our leaders might | earlier | the earlier printing |
| xix | of the greatest assets that our Society has. While the internal | the greatest assets that our society has. While the | earlier | the earlier printing |
| xxvii | to live for! I must stop, but I cannot! You must help | to live for! I must step, but I | earlier | the earlier printing |
| xxviii | have one symptom in common: they cannot start drinking | have one symptom in com- mon: They | earlier | the earlier printing |
| 6 | how it happened. As the whisky rose to my head I told myself | how it happened. As the whiskey rose to my head I told myself | earlier | the earlier printing |
| 10 | I had always believed in a Power greater than myself. I had | I had always believed in a power greater than my- self. I | earlier | the earlier printing |
| 12 | of being willing to believe in a Power greater than myself. | in a power greater than myself. | earlier | the earlier printing |
| 20 | very lives, as ex-problem drinkers, depend upon our constant | very lives, as ex-problem Bi rs, | later | character recognition, for "drinkers" |
| 24 | that thought supplanted by “Well, I’ll stop with the sixth drink.” | thought supplanted by “Well, [ll stop with the sixth drink.” | earlier | character recognition, for "I’ll" |
| 34 | But try and get them to see it! As we look back, we feel we had | But try and get them to see ithen As we look | earlier | character recognition, for "it!" |
| 45 | live, and it had to be a Power greater than ourselves. | live, and it had to be a Power Greater Than Ourselves. | earlier | the earlier printing |
| 54 | in our ability to think? What was that but a sort of | in our ability to thinkP What was that | both | character recognition, for "?" |
| 59 | took, which are suggested as a program of recovery: 1. We | took, which are suggested as a Program of Recovery: 1. 2. 8. | earlier | the earlier printing |
| 60 | awakening as the result of these steps, we tried to carry | awakening as the result of those steps, we | earlier | the earlier printing |
| 60 | Being convinced, we were at Step Three, which is that we decided | convinced, we were at step three, which is that we decided | earlier | the earlier printing |
| 63 | reborn. We were now at Step Three. Many of us said to our | reborn. We were now at step three. Many of us said to our | earlier | the earlier printing |
| 64 | inventory. This was Step Four. A business which takes no | four. A business which takes no | earlier | the earlier printing |
| 66 | we fought and tried to have our own way, the worse matters got. | to have our OWn way, the worse matters got. | earlier | character recognition, for "own" |
| 72 | us to the Fifth Step in the program of recovery mentioned in | us to the fifth step in the Program of Recovery mentioned in | earlier | the earlier printing |
| 76 | satisfaction, we then look at Step Six. We have emphasized | satisfaction, we then look at step | earlier | the earlier printing |
| 76 | Let’s look at Steps Eight and Nine. We have a list of all | at steps eight and nine. We have a list of all | earlier | the earlier printing |
| 77 | spiritual discoveries. We don’t use this as an excuse for | spiritual discoveries. We don‘ use this as an excuse for | earlier | character recognition, for "don’t" |
| 84 | This thought brings us to Step Ten, which suggests we continue | This thought brings us to step ten, which suggests we continue | earlier | the earlier printing |
| 85 | that means more action. Step Eleven suggests prayer and | that means more action. Step eleven suggests prayer and | earlier | the earlier printing |
| 88 | chapter is entirely devoted to Step Twelve. Practical | chapter is entirely devoted to step twelve. Chapter 7 | earlier | the earlier printing |
| 92 | better. Even though your protégé may not have entirely | better. Even though your protegé may not have en- WORKING | both | see above |
| 94 | first visit tell him about the Fellowship of Alcoholics | first visit tell him about the fellowship of Alcoholics | earlier | the earlier printing |
| 96 | to live and be happy. One of our Fellowship failed entirely with | live and be happy. One of our fellowship failed entirely with | earlier | the earlier printing |
| 96 | prepared to go through with the Twelve Steps of the program of | to go through with the twelve steps of the | earlier | the earlier printing |
| 143 | are just getting over a spree, a certain amount of | are just getting over a Spree, a certain amount of | earlier | character recognition, or the earlier printing |
| 147 | following the program of recovery he can go anywhere your | the Program of Re- covery he can go anywhere | earlier | the earlier printing |
| 147 | following the program of recovery he can go anywhere your | following the program of re- ety he can go anywhere your | later | character recognition |
| 147 | anywhere your business may call him. In case he does stumble, | your business may call im. In case he does stumble, | later | character recognition |
| 149 | some interesting discoveries. Of course, this chapter refers | interesting dis- coveries. i Of course, this chapter refers | later | character recognition, a stray mark |
| 152 | vastly more than that. It is a fellowship in Alcoholics | that. It is a Fellowship in Alcoholics | earlier, other not seen | the earlier printing |
| 152 | lie ahead. Thus we find the fellowship, and so will you. | lie ahead. Thus we find the Fellowship, | earlier | the earlier printing |
| 152 | rich and poor, these are future fellows of Alcoholics Anonymous. | and poor, these are future | earlier | the earlier printing |
| 153 | and rediscover life. You will learn the full meaning of “Love thy | rediscover life. You will oe the full meaning of “Love thy | later | character recognition, for "learn" |
| 153 | still other sick ones and fellowships of Alcoholics | still other sick ones and Fellowships of Alcoholics | earlier | the earlier printing |
| 153 | be to describe the growth of the fellowship among us. Here is a | to describe the growth of the Fellowship among us. Here | earlier | the earlier printing |
| 157 | down.” Two days later, a future fellow of Alcoholics Anonymous | Two days later, a future Fellow of Alcoholics Anonymous | earlier | the earlier printing |
| 161 | thirty miles away has fifteen fellows of Alcoholics Anonymous. | thirty miles away has fifteen Fellows of Alcoholics Anonymous. | earlier | the earlier printing |
| 164 | will show you how to create the fellowship you crave. Our book | create the Fellowship you crave. * Our book | earlier | the earlier printing |

## Front matter

Pages xi to xxx hold the Preface, the Foreword to the First Edition, the Foreword to the Second Edition, and The Doctor’s Opinion. `front_matter.py` builds them from B, the 12step.org PDF, which follows the second edition on these pages. The PDF has typing slips and drops a line, so 25 corrections are recorded in `scripts/import/front-patches.json`, each with its evidence: what both scans print, or the reading of anonpress.org for a plain typing slip. The sweep and the audit above then covered these pages with the rest. Wherever they saw a corrected place, the scans agree with the correction. The differences they left are in the table above: the earlier printing’s capitals, and one misread line.

| Section | Was | Now | Evidence |
| --- | --- | --- | --- |
| Foreword to First Edition | hundred men and woman who | hundred men and women who | anonpress.org/bb/foreword.htm reads "women". |
| Foreword to First Edition | particularly form those | particularly from those | anonpress.org/bb/foreword.htm reads "from". |
| Foreword to Second Edition | W ould there be | Would there be | A stray space in the PDF. The same site’s HTML page reads "Would". |
| The Doctor’s Opinion | treatment if alcoholism | treatment of alcoholism | anonpress.org/bb/docsopin.htm reads "of". |
| The Doctor’s Opinion | If any fell that | If any feel that | anonpress.org/bb/docsopin.htm reads "feel". |
| The Doctor’s Opinion | many years if experience | many years of experience | anonpress.org/bb/docsopin.htm reads "of". |
| The Doctor’s Opinion | rather then continue | rather than continue | anonpress.org/bb/docsopin.htm reads "than". |
| The Doctor’s Opinion | seemed to a case | seemed to be a case | anonpress.org/bb/docsopin.htm reads "to be a case". |
| The Doctor’s Opinion | He has lost everything | He had lost everything | anonpress.org/bb/docsopin.htm reads "had". |
| Preface | a second on describing | a second one describing | Both scans: "and is followed by a second one de- scribing". |
| Preface | in April 1939. | in April, 1939. | Both scans print a comma after "April". |
| Preface | Therefore, the first portion | Therefore the first portion | Both scans print no comma after "Therefore". |
| Foreword to Second Edition | the presentation of 1955 of | the presentation in 1955 of | Both scans: "book and the presentation in 1955 of our second edition". |
| Foreword to Second Edition | Akron, Ohio in June 1935 | Akron, Ohio, in June 1935 | Both scans print a comma after "Ohio". |
| Foreword to Second Edition | dependance upon God | dependence upon God | Both scans: "in and dependence upon God". |
| Foreword to Second Edition | was in full swing, A.A. had become | was in full swing. A.A. had become | Both scans: "The mushrooming process was in full swing. A.A. had become a national". |
| Foreword to Second Edition | serve but not govern | serve but never govern | Both scans: "serve but never govern; that each group was to". |
| Foreword to Second Edition | remained that way; 25% | remained that way: 25% | Both scans: "50% got sober at once and remained that way: 25% sobered up after some". |
| Foreword to Second Edition | cross section of America, and in distant lands, the same democratic evening-up process | cross section of America and, in distant lands, the same democratic evening up process | Both scans: "accurate cross section of America and, in distant lands, the same democratic evening up process is now". |
| Foreword to Second Edition | with a willingness he had never again up to the moment of his death in 1950. | with a willingness he had never before been able to muster. He sobered, never to drink again up to the moment of his death in 1950. | The PDF drops a line. Both scans: "remedy for his malady with a willingness he had never before been able to muster. He sobered, never to drink again up to the moment of his death in 1950. This seemed to prove that". |
| The Doctor’s Opinion | work out our solutions on the spiritual | work out our solution on the spiritual | Both scans: "work out our solution on the spiritual as well as an altruistic plane, we favor". anonpress.org reads "solution" too. |
| The Doctor’s Opinion | most interesting: in fact | most interesting; in fact | Both scans print a semicolon: "most interesting; in fact". |
| The Doctor’s Opinion | his own diagnosis and deciding | his own diagnosis, and deciding | Both scans print a comma after "diagnosis". |
| The Doctor’s Opinion | so complex and his depression | so complex, and his depression | Both scans print a comma after "complex". |
| The Doctor’s Opinion | called “moral psychology”, and | called “moral psychology,” and | Both scans set the comma inside the quotation marks. |

## Footnotes

B prints 13 footnotes, on pages 16, 25, 27, 34, 47, 104, 121, 150, 155, 156, 161, 162, 164, in the wording of a 1993 printing. The scans were asked what the second edition prints. It has 10: none on pages 16, 104, and 121, and other wording on pages 162 and 164. They are recorded in `scripts/import/footnotes.json` and written into the source as `@note` lines. The reader shows them when Settings turns them on. Where the two printings differ the later one is followed, as in the text. Its page 162 note reads "As of 1971", which dates that scan.

| Page | After the words | Footnote | Evidence |
| --- | --- | --- | --- |
| 25 | deep and effective spiritual experiences | Fully explained—Appendix II. | Both scans: "other, to accept spiritual help. This * Fully explained—Appendix II. 26 ALCOHOLICS ANONYMOUS", with the asterisk after "spiritual experiences". |
| 27 | an alcoholic of your description.” | For amplification—see Appendix II. | Both scans: "the necessary vital spiritual experience. * For amplification—see Appendix II. 28 ALCOHOLICS ANONYMOUS", with the asterisk after "of your description.”". |
| 34 | But try and get them to see it! | True when this book was first published. Today A.A. has many young members. | Both scans: "True when this book was first published. Today A.A. has many young members". The later scan has the asterisk after "see it!". |
| 47 | spiritual structure can be built. | Please be sure to read Appendix II on “Spiritual Experience.” | Both scans: "* Please be sure to read Appendix II on “Spiritual Experience.” 48 ALCOHOLICS", with the asterisk after "can be built.". |
| 150 | getting them straightened out. | See Appendix VI—We shall be happy to hear from you if we can be of help. | Both scans: "straightened out.* * See Appendix VI—We shall be happy to hear from you if we can be of help. Chapter 11". |
| 155 | what it meant to be alcoholic. | This refers to Bill’s first visit with Dr. Bob. These men later became co-founders of A.A. Bill’s story opens the text of this book; Dr. Bob’s heads the Story Section. | Both scans: "* This refers to Bill’s first visit with Dr. Bob. These men later be- came co-founders of A.A. Bill’s story opens the text of this book; Dr. Bob’s heads the Story Section. 156", with the asterisk after "to be alcoholic.". |
| 156 | strapped down tight.” | This refers to Bill’s and Dr. Bob’s first visit to A.A. Number Three. See the Pioneer Section. This resulted in A.A.’s first group at Akron, Ohio, in 1935. | Both scans: "* This refers to Bill’s and Dr. Bob’s first visit to A.A. Number Three. See the Pioneer Section. This resulted in A.A.’s first group at Akron, Ohio, in 1935. A VISION FOR YOU 157", with the asterisk after "strapped down tight.”". |
| 161 | will number many hundreds. | Written in 1939. | Both scans: "number many hundreds.*" and "* Written in 1939. 162 ALCOHOLICS ANONYMOUS". |
| 162 | any traveling man can inform you. | Written in 1939. As of 1971, there are more than 16,000 groups in over 90 countries with an estimated membership of more than 500,000. | Later scan: "* Written in 1939. As of 1971, there are more than 16,000 groups in over 90 countries with an estimated membership of more than 500,000." The earlier scan reads "As of 1955, travelers found nearly 6,000 A.A. Groups in 52 countries". The text follows the later printing. |
| 164 | how to create the fellowship you crave. | Alcoholics Anonymous will be glad to hear from you. Address P. O. Box 459, Grand Central Station, New York, N.Y. 10017 | Later scan: "Alcoholics Anonymous will be glad to hear from you. Address P. O. Box 459, Grand Central Station, New York, N.Y. 10017". The earlier scan reads "Grand Central Annex, New York 17" and has the asterisk after "you crave.". |

## Left out

B prints a line about the death of the writer of chapter 1 at the end of that chapter. It is a later addition and is left out.

## Limits

- The scans were consulted where A and B differ, at page starts, and then for every stretch of the text. The answers cover 95% of the text in at least one scan. The rest is where the search returned nothing.
- The scan text comes from character recognition. A verdict was taken only when exactly one of the two readings appeared in it.
- The scans are catalogued as 1955 and are two different printings. Which printings they are was not established.
