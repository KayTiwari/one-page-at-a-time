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
    '| Scans | Internet Archive items `alcoholicsanonym1955vari` and `alcoholicsanonym0000vari_x2p4`, both catalogued as the 1955 second edition | The printed wording. The scans can only be borrowed, but full-text search returns the words around any phrase. |',
    '',
    '## Method',
    '',
    '1. `merge_witnesses.py` lines the three transcriptions up letter by letter. Letters and capitals come from A. Paragraphs, page breaks, dashes, and italics come from B, with C as a cross-check.',
    '2. Every place where A and B differ in wording, punctuation, spacing, or capitals is a conflict. `referee.py` searches both scans for the words on either side and reads what the scan prints between them.',
    '3. Where the scan sides with B, A is corrected by an entry in `scripts/import/patches.json`. Where it sides with A, the reading is recorded in `scripts/import/accepted.json`. Both keep the scan wording as evidence.',
    '4. Conflicts the scans could not settle, and disagreements about paragraphs and italics, were decided by hand. Those entries say how.',
    '5. `referee.py --pages` searches for the first words of each printed page and looks for the running head and page number in front of them.',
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

notes = [note for entry in report for note in entry['footnotes']]
lines += ['## Left out', '',
          f'B prints {len(notes)} footnotes, on pages {", ".join(str(page) for page, _ in notes)}. They are editorial notes that changed from printing to printing, '
          'and B takes them from a 1993 printing, so they are not in the reader. The asterisks that point to them are removed.', '',
          'B also prints a line about the death of the writer of chapter 1 at the end of that chapter. It is a later addition and is left out.', '',
          '## Limits', '',
          '- The scans were consulted only where A and B differ. Where both agree with each other, the text was not compared with the scans. '
          'One known case: page 10 reads "a Power greater than myself" in A and B, and the scan prints "power" in lower case.',
          '- The scan text comes from character recognition. A verdict was taken only when exactly one of the two readings appeared in it.',
          '- The scans are catalogued as 1955. Their exact printing within the second edition was not established.',
          '']
(ROOT / 'docs' / 'text-review.md').write_text('\n'.join(lines), encoding='utf-8')
print(f'wrote docs/text-review.md: {len(patches)} corrections, {len(accepted)} kept readings, {len(open_items)} undecided')
