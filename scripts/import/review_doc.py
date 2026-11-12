#!/usr/bin/env python3
"""Writes docs/text-review.md from the merge report, the decisions, and the page-start check.

    python3 scripts/import/merge_witnesses.py && python3 scripts/import/review_doc.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / 'content' / 'raw'
HERE = pathlib.Path(__file__).resolve().parent

report = json.loads((RAW / 'merge-report.json').read_text(encoding='utf-8'))
patches = json.loads((HERE / 'patches.json').read_text(encoding='utf-8'))
accepted = json.loads((HERE / 'accepted.json').read_text(encoding='utf-8'))
pages_path = RAW / 'page-starts.json'
page_starts = json.loads(pages_path.read_text(encoding='utf-8')) if pages_path.exists() else {}
audit_path = RAW / 'scan-audit.json'
audit = json.loads(audit_path.read_text(encoding='utf-8')) if audit_path.exists() else None

# Differences the audit lists that are the scan text's own slips, keyed by page and the letters the scan has.
# Pages are printed labels, as the audit writes them.
MISREAD = {(str(page), scan): reading for (page, scan), reading in {
    (20, ''): 'character recognition, for "drinkers"', (24, ''): 'character recognition, for "I’ll"',
    (34, 'hen'): 'character recognition, for "it!"', (54, 'P'): 'character recognition, for "?"',
    (66, 'OW'): 'character recognition, for "own"', (77, ''): 'character recognition, for "don’t"',
    (92, 'e'): 'see above', (143, 'S'): 'character recognition, or the earlier printing',
    (147, ''): 'character recognition', (149, 'i'): 'character recognition, a stray mark',
    (152, 'F'): 'the earlier printing', (153, ''): 'character recognition, for "learn"',
    ('xiii', 'UEOF'): 'character recognition, for the small capitals of "We, of"',
}.items()}

KINDS = {'word': 'wording', 'punct': 'punctuation', 'space': 'spacing', 'dash': 'dashes', 'case': 'capitals',
         'para': 'paragraph breaks', 'italic': 'italics', 'page': 'page starts'}


def cell(text):
    return str(text).replace('|', '\\|').replace('\n', ' ')


def evidence(why):
    """The scan wording quoted in a reason, or the reason itself when it was decided by hand."""
    return why.split('1955 scan: ', 1)[1].strip('"') if '1955 scan: ' in why else why


lines = [
    '# How the book text was put together',
    '',
    'Written by `scripts/import/review_doc.py`. Edit the script or the decision files, then run it again.',
    '',
    '## Sources',
    '',
    '| | Source | What it gives |',
    '| --- | --- | --- |',
    '| A | sobrietyclock.com/origins, one web page per printed page | Words, capitals, paragraphs, page ends. Dashes are often typed as hyphens and italics are lost. |',
    '| B | 12step.org/docs/BigBook.pdf, a digital reconstruction made in 2000 | Printed lines, page breaks, paragraph indents, dashes, and italics set as capitals. It has many typing slips, and its footnotes come from a 1993 printing. |',
    '| C | anonpress.org/bb, one web page per printed page | Italics, paragraphs, and a third reading. |',
    '| Scans | Internet Archive items `alcoholicsanonym1955vari` and `alcoholicsanonym0000vari_x2p4`, both catalogued as the 1955 second edition | The printed wording. The scans can only be borrowed, but full-text search returns the words around any phrase. They turned out to be two different printings. |',
    '',
    '## Method',
    '',
    '1. `merge_witnesses.py` lines the three transcriptions up letter by letter. Letters and capitals come from A. Paragraphs, page breaks, dashes, and italics come from B, with C as a cross-check.',
    '2. Every place where A and B differ in wording, punctuation, spacing, or capitals is a conflict. `referee.py` searches both scans for the words on either side and reads what the scan prints between them.',
    '3. Where the scan sides with B, A is corrected by an entry in `scripts/import/patches.json`. Where it sides with A, the reading is recorded in `scripts/import/accepted.json`. Both keep the scan wording as evidence.',
    '4. Conflicts the scans could not settle, and disagreements about paragraphs and italics, were decided by hand. Those entries say how.',
    '5. `referee.py --pages` searches for the first words of each printed page and looks for the running head and page number in front of them.',
    '6. `audit_scans.py` lines up all the scanned text those lookups brought back with the finished text, to see what the scans print in places nobody questioned.',
    '',
    'Chapter 5 was transcribed by hand before this process existed. It was then compared with the merged result: the paragraphs matched, four italic passages were added, and its conflicts went through the same referee.',
    '',
    '## Result by chapter',
    '',
    '| Chapter | Pages | Letters | Paragraphs | Italic passages | Corrected from scans | Readings kept | Decided by hand |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
]
chapter_of = {}
for entry in report:
    first = min(item['page'] for item in entry['conflicts']) if entry['conflicts'] else 0
    stats = entry['stats']
    kept = [item for item in entry['conflicts'] if item['why']]
    by_scan = sum(1 for item in kept if '1955 scan' in item['why'])
    built = json.loads(next((ROOT / 'src' / 'core' / 'content' / 'generated').glob(f"{entry['chapter']:02d}-*.json")).read_text(encoding='utf-8'))
    italics = sum(len(block['emphasis']) for block in built['blocks'])
    lines.append(f"| {entry['chapter']}. {entry['title']} | {stats['pages']} | {stats['letters']:,} | {len(built['blocks'])} | {italics} | "
                 f"{{patches_{entry['chapter']}}} | {by_scan} | {len(kept) - by_scan} |")
    chapter_of[entry['chapter']] = entry
bounds = {1: (1, 16), 2: (17, 29), 3: (30, 43), 4: (44, 57), 5: (58, 71), 6: (72, 88), 7: (89, 103), 8: (104, 121), 9: (122, 135), 10: (136, 150), 11: (151, 164)}
text = '\n'.join(lines)
for chapter, (first, last) in bounds.items():
    text = text.replace(f'{{patches_{chapter}}}', str(sum(1 for patch in patches if first <= patch['page'] <= last)))
lines = text.split('\n')
open_items = [item for entry in report for item in entry['conflicts'] if not item['why']]
lines += ['', f'Undecided conflicts: {len(open_items)}.', '']

lines += ['## Corrections to the common web text', '',
          'Each row changes A, the transcription that most free copies descend from. "Scan" is what the 1955 printing reads.', '',
          '| Page | Was | Now | Evidence |', '| --- | --- | --- | --- |']
for patch in sorted(patches, key=lambda p: p['page']):
    lines.append(f"| {patch['page']} | {cell(patch['find'])} | {cell(patch['replace'])} | {cell(evidence(patch['why']))} |")

lines += ['', '## Readings kept', '',
          'Places where B differs and A stands. Most are typing slips in B.', '']
for entry in report:
    kept = [item for item in entry['conflicts'] if item['why']]
    if not kept:
        continue
    lines += [f"### {entry['chapter']}. {entry['title']}", '']
    for item in kept:
        how = 'scan' if '1955 scan' in item['why'] else 'by hand'
        lines.append(f"- p. {item['page']}, {KINDS[item['kind']]}: kept `{item['a']}` over `{item['b']}` ({how}: {evidence(item['why'])})")
    lines.append('')

if page_starts:
    confirmed = sum(1 for item in page_starts.values() if item['outcome'].startswith('confirmed'))
    misread = sum(1 for item in page_starts.values() if item['outcome'] == 'confirmed, number misread')
    lines += ['## Page starts', '',
              f'{confirmed} of {len(page_starts)} page starts were confirmed against running heads in the scans. '
              f'In {misread} of them the head is in the right place but character recognition misread its small page number. '
              'The first page of each chapter has no running head and is not counted. '
              'When the print splits a word across two pages, the whole word stays on the earlier page here.', '']
    rest = {page: item for page, item in page_starts.items() if not item['outcome'].startswith('confirmed')}
    if rest:
        lines += ['Not confirmed:', '']
        lines += [f"- p. {page}: {item['outcome']}. Searched for \"{item['phrase']}\". Scan: {item['scan'][:160] or 'nothing found'}" for page, item in rest.items()]
        lines.append('')

if audit:
    share = lambda count: f"{100 * count / audit['letters']:.0f}%"
    decided = audit['decisions']
    by_scan = sum(count for outcome, count in decided.items() if outcome != 'decided by hand')
    lines += ['## What the scans show beyond the conflicts', '',
              f"`sweep_scans.py` searched both scans for every stretch of the text, pages xi to xxx and 1 to 164, and each answer brought back "
              f"about ninety characters of scanned text. `audit_scans.py` lines all of it up with the finished text. It covers {share(audit['either'])} of the text in at "
              f"least one scan and {share(audit['both'])} in both. An answer is placed only on or beside the page its words were taken from, "
              "because the search can answer from another page that prints the same words: the Foreword to the Second Edition quotes page 162, "
              "and later chapters repeat the wording of the Steps list.", '',
              f"- **Decisions.** {decided.get('both scans print the reading', 0)} of the {by_scan} readings settled by a scan are printed that way in both scans. "
              f"{decided.get('a scan differs here', 0)} more sit beside one of the differences below. "
              f"The other {decided.get('in the Steps list or the table, which the scan text scrambles', 0)} are in the Steps list and the table on pages 59 and 65, "
              'where the scan text runs the columns together.',
              '- **Two printings.** The scans differ from each other, so they are two printings of the second edition. `alcoholicsanonym1955vari` is the earlier. '
              'It prints "whiskey" (page 6), "a power greater than myself" (page 10), "a Power Greater Than Ourselves" (page 45), '
              '"a Program of Recovery" (page 59), "as the result of those steps" (page 60), step names in lower case ("step four", '
              '"steps eight and nine"), and "Fellowship" with a capital on pages 152 to 164. `alcoholicsanonym0000vari_x2p4` prints "whisky", '
              '"Power", "Power greater than ourselves", "program of recovery", "these steps", "Step Four", and "fellowship", as the three '
              'transcriptions do. The text follows the later printing wherever the two are known to differ.',
              '- **One correction.** Page 76 read "We have then completed Step Seven." Both scans print "step seven" in lower case, though '
              'the later printing capitalizes Step Six and Steps Eight and Nine on the same page, so the text follows them.',
              '- **One difference from both scans.** Page 92 reads "protegé" in both, and "protégé" here and in all three transcriptions. '
              'Character recognition often drops accents, so the scans may not show what is printed. The standard spelling stays because a voice reads it correctly.',
              f"- **The rest.** {audit['noise']} short differences are digits, stray marks, single misread letters, and the table on page 65. "
              'The longer ones are in the table below with the ones named above. Running heads were removed before comparing.', '',
              '| Page | Text | Scan | Which scan | Read as |', '| --- | --- | --- | --- | --- |']
    for row in audit['differences']:
        earlier = row['seen_in'] == ['alcoholicsanonym1955vari']
        which = 'both' if row['verdict'] == 'both scans' else ('earlier' if earlier else 'later')
        if row['verdict'] == 'one scan, and the other was not seen here':
            which += ', other not seen'
        reading = MISREAD.get((str(row['page']), row['scan'])) or ('the earlier printing' if earlier and row['verdict'].endswith('agrees with the text') else 'not settled')
        lines.append(f"| {row['page']} | {cell(row['our_context'])} | {cell(row['scan_context'])} | {which} | {reading} |")
    lines.append('')

front_path = HERE / 'front-patches.json'
if front_path.exists():
    front = json.loads(front_path.read_text(encoding='utf-8'))
    titles = {'preface': 'Preface', 'foreword-to-first-edition': 'Foreword to First Edition',
              'foreword-to-second-edition': 'Foreword to Second Edition', 'the-doctors-opinion': 'The Doctor’s Opinion'}
    lines += ['## Front matter', '',
              'Pages xi to xxx hold the Preface, the Foreword to the First Edition, the Foreword to the Second Edition, and The Doctor’s Opinion. '
              '`front_matter.py` builds them from B, the 12step.org PDF, which follows the second edition on these pages. '
              f'The PDF has typing slips and drops a line, so {len(front)} corrections are recorded in `scripts/import/front-patches.json`, each with its evidence: '
              'what both scans print, or the reading of anonpress.org for a plain typing slip. The sweep and the audit above then covered these pages with the rest. '
              'Wherever they saw a corrected place, the scans agree with the correction. The differences they left are in the table above: '
              'the earlier printing’s capitals, and one misread line.', '',
              '| Section | Was | Now | Evidence |', '| --- | --- | --- | --- |']
    lines += [f"| {titles.get(patch['section'], patch['section'])} | {cell(patch['find'])} | {cell(patch['replace'])} | {cell(patch['why'])} |" for patch in front]
    lines.append('')

notes = [note for entry in report for note in entry['footnotes']]
footnotes_path = HERE / 'footnotes.json'
footnotes = json.loads(footnotes_path.read_text(encoding='utf-8')) if footnotes_path.exists() else []
lines += ['## Footnotes', '',
          f'B prints {len(notes)} footnotes, on pages {", ".join(str(page) for page, _ in notes)}, in the wording of a 1993 printing. '
          f'The scans were asked what the second edition prints. It has {len(footnotes)}: none on pages 16, 104, and 121, and other wording on pages 162 and 164. '
          'They are recorded in `scripts/import/footnotes.json` and written into the source as `@note` lines. The reader shows them when Settings turns them on. '
          'Where the two printings differ the later one is followed, as in the text. Its page 162 note reads "As of 1971", which dates that scan.', '',
          '| Page | After the words | Footnote | Evidence |', '| --- | --- | --- | --- |']
lines += [f"| {note['page']} | {cell(note['after'])} | {cell(note['text'])} | {cell(note['why'])} |" for note in footnotes]
lines += ['', '## Left out', '',
          'B prints a line about the death of the writer of chapter 1 at the end of that chapter. It is a later addition and is left out.', '',
          '## Limits', '',
          '- The scans were consulted where A and B differ, at page starts, and then for every stretch of the text. '
          + (f"The answers cover {share(audit['either'])} of the text in at least one scan. The rest is where the search returned nothing." if audit else ''),
          '- The scan text comes from character recognition. A verdict was taken only when exactly one of the two readings appeared in it.',
          '- The scans are catalogued as 1955 and are two different printings. Which printings they are was not established.',
          '']
(ROOT / 'docs' / 'text-review.md').write_text('\n'.join(lines), encoding='utf-8')
print(f'wrote docs/text-review.md: {len(patches)} corrections, {len(accepted)} kept readings, {len(open_items)} undecided')
