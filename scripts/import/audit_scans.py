#!/usr/bin/env python3
"""Compares every scan fragment the referee has fetched with the final text. No network.

The referee asks the scans only about places where the transcriptions disagree, and about page
starts. Each answer carries about ninety characters of scanned text, and most of those words were
never in question. This script lines all of that text up with content/source/ and lists where a scan
prints something else, so the text the transcriptions agree on gets a spot check from answers
already on disk. It also reports, for every decision in patches.json and accepted.json, whether both
scans were seen to print the reading the text ended up with.

    python3 scripts/import/audit_scans.py          # summary, then the differences worth reading
    python3 scripts/import/audit_scans.py --all    # also list what was put down to character recognition
    python3 scripts/import/audit_scans.py --marks --coverage   # punctuation and spacing too, and each page's share seen
    python3 scripts/import/audit_scans.py --source content/raw/front   # text that is not in content/source/ yet

Run merge_witnesses.py first. Writes content/raw/scan-audit.json, which review_doc.py reads.
"""
import collections
import difflib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / 'content' / 'raw'
HERE = pathlib.Path(__file__).resolve().parent
EVERYTHING = '--all' in sys.argv
ELSEWHERE = sys.argv[sys.argv.index('--source') + 1] if '--source' in sys.argv else None  # a folder of text still being settled
SOURCE_DIR = ROOT / (ELSEWHERE or 'content/source')

# The final text as one string. \x00N\x00 marks the start of printed page N, \x01 and \x02 the ends of a table.
titles, parts = [], []
for path in sorted(SOURCE_DIR.glob('*.txt')):
    for line in path.read_text(encoding='utf-8').split('\n'):
        if line.startswith('# '):
            titles.append(line.split('|', 1)[1].strip())
        elif line.startswith('@page'):
            parts.append(f' \x00{line.split()[1]}\x00 ')
        elif line.startswith('@table'):
            parts.append('\x01')
        elif line.startswith('@end'):
            parts.append('\x02')
        elif not line.startswith('@'):
            parts.append(line.replace('_', '') + ' ')
full = ''.join(parts)

letters, where, pages, tabled = [], [], [], set()
page, i, in_table = 0, 0, False
while i < len(full):
    ch = full[i]
    if ch == '\x00':
        end = full.index('\x00', i + 1)
        page = full[i + 1:end]  # as printed: "58", or "xxiii" in the front matter
        i = end + 1
        continue
    if ch in '\x01\x02':
        in_table = ch == '\x01'
    elif ch.isalnum():
        if in_table:
            tabled.add(len(letters))
        letters.append(ch)
        where.append(i)
        pages.append(page)
    i += 1
TEXT = ''.join(letters)
LOWER = TEXT.lower()
VOCABULARY = set(re.findall(r'[a-z]+', re.sub(r'\x00[^\x00]*\x00', ' ', full).lower()))

# A running head: the book title or a chapter title in capitals, with the page number beside it.
# Character recognition misreads the small numbers, so letters that pass for digits count too.
NUMBER = r'(?:[\dIOoQlSZ£.;,]{1,5}|[ivxlIVXL]{1,7})'
names = [re.sub(r'[^A-Z ]', '', title.upper().replace('’', '')) for title in titles]
names += ['FOREWORD TO THE FIRST EDITION', 'FOREWORD']  # the forewords' running heads are shorter than their titles
names.sort(key=len, reverse=True)
HEAD = re.compile(rf'(?:(?<=\s){NUMBER}\s+)?ALCOHOLICS\s+ANONYMOUS|(?:' + '|'.join(r'\s+'.join(name.split()) for name in names)
                  + rf')(?:\s+{NUMBER}(?=\s|$))?')


def tidy(fragment):
    text = fragment.replace('{{{', '').replace('}}}', '').replace('\n', ' ')
    text = re.sub(r'¬\s*', '', text)  # a line-end hyphen in the scan text
    return HEAD.sub(' ', text.replace("BILL'S", 'BILLS').replace('BILL’S', 'BILLS'))


def stream(text):
    kept = [(ch, k) for k, ch in enumerate(text) if ch.isalnum()]
    return ''.join(ch for ch, _ in kept), [k for _, k in kept]


def marks(gap):
    """What stands between two letters, with quotes, dashes, and spaces written one way so two readings can be compared."""
    gap = re.sub(r'\x00[^\x00]*\x00|[\x01\x02_|]', ' ', gap)
    gap = gap.replace('“', '"').replace('”', '"').replace('‘', "'").replace('’', "'").replace('`', "'").replace("''", '"')
    gap = re.sub(r'\s*(?:—|–|--|- -)\s*', '—', gap)
    return re.sub(r'\s+', ' ', gap)


page_first = {}  # printed page -> its first position in the letter stream
for spot, number in enumerate(pages):
    page_first.setdefault(number, spot)
page_order = list(page_first)


def near(number):
    """The letter positions of a printed page with the pages either side of it."""
    k = page_order.index(number)
    return page_first[page_order[max(0, k - 1)]], page_first[page_order[k + 2]] if k + 2 < len(page_order) else len(pages)


between = collections.defaultdict(lambda: collections.defaultdict(set))  # letter position -> scan -> what follows that letter
cache = json.loads((RAW / 'ia-cache.json').read_text(encoding='utf-8'))
# The sweep records the printed page each phrase was taken from. An answer is placed on or beside that page, because
# the book prints a few lines twice: the Foreword to the Second Edition quotes page 162, for one.
expected = {}
for sweep in sorted((RAW / 'ia-sweep').glob('*.jsonl')):  # written by sweep_scans.py
    for line in sweep.read_text(encoding='utf-8').split('\n'):
        if line.strip():
            row = json.loads(line)
            cache.setdefault(row['key'], row['fragments'])
            if row.get('page') is not None:
                expected.setdefault(row['key'], str(row['page']))
covered = collections.defaultdict(set)  # scan -> positions in the text's letter stream it was seen to print
found = collections.defaultdict(list)   # (position, ours, theirs) -> [(scan, scan context, our context)]
fragments = unplaced = elsewhere = 0
for key, answers in cache.items():
    scan = key.split('|', 1)[0]
    want = expected.get(key)
    if want is not None and want not in page_first:
        fragments += len(answers)
        elsewhere += len(answers)  # asked about a part of the book this text does not hold
        continue
    placed = []  # the fragments of this answer that line up with the text
    for fragment in answers:
        fragments += 1
        text = tidy(fragment)
        theirs, at = stream(text)
        if len(theirs) < 30:
            continue
        # Place the fragment: every 14-letter piece votes for the offset it was found at.
        votes = collections.Counter()
        for start in range(0, len(theirs) - 14, 5):
            piece = theirs[start:start + 14].lower()
            hit = LOWER.find(piece)
            while hit >= 0:
                votes[hit - start] += 1
                hit = LOWER.find(piece, hit + 1)
        if want is not None and votes:
            # Search can answer from another page that prints the same words. Then the fragment matches there better.
            low_spot, high_spot = near(want)
            inside = collections.Counter({o: n for o, n in votes.items() if low_spot - len(theirs) <= o <= high_spot})
            if not inside or max(inside.values()) < max(votes.values()):
                elsewhere += 1
                continue
            votes = inside
        if not votes:
            unplaced += 1
            continue
        offset = votes.most_common(1)[0][0]
        low, high = max(0, offset - 30), min(len(TEXT), offset + len(theirs) + 30)
        region = TEXT[low:high]
        blocks = [b for b in difflib.SequenceMatcher(None, theirs.lower(), region.lower(), autojunk=False).get_matching_blocks() if b.size >= 8]
        if not blocks:
            unplaced += 1
            continue
        # Compare only between the first and last solid match. Fragments begin and end mid-sentence.
        a0, a1 = blocks[0].a, blocks[-1].a + blocks[-1].size
        b0, b1 = blocks[0].b, blocks[-1].b + blocks[-1].size
        same = sum(b.size for b in blocks)
        if same < 0.9 * (a1 - a0) or a1 - a0 < 0.7 * len(theirs):
            unplaced += 1  # the phrase also occurs outside these chapters, and this is that other place
            continue
        placed.append(dict(text=text, theirs=theirs, at=at, low=low, region=region, a0=a0, a1=a1, b0=b0, b1=b1,
                           exact=same / (a1 - a0), start=low + b0, end=low + b1))
    # One search can answer from two places that print nearly the same words: the Foreword to the Second Edition
    # quotes page 162, with one word changed. When two fragments of an answer land on the same stretch of the text,
    # the one that reads closer to the text is the one printed there, and the other belongs to the other place.
    kept = []
    for candidate in sorted(placed, key=lambda c: -c['exact']):
        if any(min(candidate['end'], k['end']) - max(candidate['start'], k['start']) > 0.5 * (candidate['end'] - candidate['start']) for k in kept):
            elsewhere += 1
            continue
        kept.append(candidate)
    for c in kept:
        text, theirs, at, low, region, a0, a1, b0, b1 = (c[name] for name in ('text', 'theirs', 'at', 'low', 'region', 'a0', 'a1', 'b0', 'b1'))
        covered[scan].update(range(low + b0, low + b1))
        for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, theirs[a0:a1], region[b0:b1], autojunk=False).get_opcodes():
            if tag == 'equal':
                # Between two letters that match, the scan and the text each have some marks and spaces. Keep the scan's.
                for k in range(i2 - i1 - 1):
                    between[low + b0 + j1 + k][scan].add(marks(text[at[a0 + i1 + k] + 1:at[a0 + i1 + k + 1]]))
                continue
            spot = low + b0 + j1
            shown = text[max(0, at[a0 + i1] - 32):at[min(len(at) - 1, a0 + i2)] + 32]
            ours = full[max(0, where[max(0, spot - 1)] - 32):where[min(len(where) - 1, low + b0 + j2)] + 32]
            whole = lambda cut: re.sub(r'^\S*\s+|\s+\S*$', '', re.sub(r'\s+', ' ', cut))  # drop the words cut in half at either end
            middle = at[min(len(at) - 1, a0 + i1 if i2 > i1 else max(0, a0 + i1 - 1))]
            word = re.sub(r'[^a-z]', '', (re.search(r'\S*$', text[:middle]).group() + re.match(r'\S*', text[middle:]).group()).lower())
            found[(spot, region[b0 + j1:b0 + j2], theirs[a0 + i1:a0 + i2])].append(
                (scan, whole(shown), whole(re.sub(r'\x00[^\x00]*\x00|[\x01\x02]', ' ', ours)), word))

scans = sorted(covered)
either = set().union(*covered.values())
both = set.intersection(*covered.values()) if len(scans) > 1 else set()
rows = []
for (spot, ours, theirs), hits in sorted(found.items()):
    seen_in = sorted({hit[0] for hit in hits})
    others = [scan for scan in scans if scan not in seen_in]
    if not others:
        verdict = 'both scans'
    elif all(spot in covered[scan] for scan in others):
        verdict = 'one scan, and the other agrees with the text'
    else:
        verdict = 'one scan, and the other was not seen here'
    capital = ours.lower() == theirs.lower()
    # Noise: digits and stray marks, the table on page 65, which the scan text reads across the columns, and a
    # letter or two that character recognition got wrong in one scan. A slip that leaves a word the book
    # uses elsewhere ("those" for "these") is kept, because a printing could differ that way too.
    real_word = hits[0][3] in VOCABULARY
    page_top = any(pages[k] != pages[k - 1] for k in range(max(1, spot - 1), min(len(pages), spot + 2)))  # what is left of a misread page number
    noise = (not re.search(r'[A-Za-z]', ours + theirs) or (not ours and (page_top or re.search(r'\d', theirs))) or spot in tabled or spot - 1 in tabled
             or (not capital and len(ours) <= 2 and len(theirs) <= 2 and verdict != 'both scans' and not real_word))
    rows.append(dict(page=pages[min(spot, len(pages) - 1)], spot=spot, verdict=verdict, capital=capital, ours=ours, scan=theirs, seen_in=seen_in,
                     scan_context=hits[0][1], our_context=hits[0][2], noise=noise))
# One row per place: letter-level differences a few letters apart belong to the same words.
differences = []
for row in rows:
    if row['noise']:
        continue
    last = differences[-1] if differences else None
    if last and row['spot'] - last['spot'] <= 25 and row['seen_in'] == last['seen_in']:
        last['ours'] += ' ' + row['ours']
        last['scan'] += ' ' + row['scan']
        last['capital'] = last['capital'] and row['capital']
        if len(row['scan_context']) > len(last['scan_context']):
            last['scan_context'], last['our_context'] = row['scan_context'], row['our_context']
        last['spot'] = row['spot']
    else:
        differences.append(dict(row))

# Every decision the import recorded: do both scans print what the text ended up with?
def locate(reading, number):
    wanted = ''.join(ch for ch in re.sub(r'</?i>', '', reading) if ch.isalnum()).lower()
    start = page_first.get(str(number), 0)
    hit = LOWER.find(wanted, max(0, start - 400)) if wanted else -1
    return (hit, hit + len(wanted)) if 0 <= hit <= start + 6000 else None


decisions = []
if not ELSEWHERE:  # the recorded decisions are about the chapters in content/source/
    decisions = [(patch['page'], patch['replace'], patch['why']) for patch in json.loads((HERE / 'patches.json').read_text(encoding='utf-8'))]
    for entry in json.loads((RAW / 'merge-report.json').read_text(encoding='utf-8')):
        decisions += [(item['page'], item.get('cand_a') or item['a'], item['why']) for item in entry['conflicts'] if item['why']]
tally, loose = collections.Counter(), []
for number, reading, why in decisions:
    if '1955 scan' not in why:
        tally['decided by hand'] += 1
        continue
    span = locate(reading, number)
    if not span or any(spot in tabled for spot in range(*span)):
        outcome = 'in the Steps list or the table, which the scan text scrambles'
    else:
        seen = [scan for scan in scans if sum(1 for spot in range(*span) if spot in covered[scan]) >= 0.9 * (span[1] - span[0])]
        differs = any(span[0] - 2 <= row['spot'] <= span[1] + 2 for row in differences)
        outcome = ('a scan differs here' if differs else 'both scans print the reading' if len(seen) == len(scans)
                   else 'one scan prints the reading, the other was not seen' if seen else 'not covered by a placed fragment')
    tally[outcome] += 1
    if outcome != 'both scans print the reading':
        loose.append((number, outcome, reading))

# Stretches a scan was not seen to print, with some text either side, for sweep_scans.py --gaps to ask about again.
gaps = []
for scan in scans:
    spot = 0
    while spot < len(TEXT):
        if spot in covered[scan] or spot in tabled:
            spot += 1
            continue
        end = spot
        while end < len(TEXT) and end not in covered[scan] and end not in tabled:
            end += 1
        if end - spot >= 12:
            around = full[where[max(0, spot - 30)]:where[min(len(where) - 1, end + 30)] + 1]
            gaps.append(dict(scan=scan, page=pages[spot], letters=end - spot, text=re.sub(r'\x00[^\x00]*\x00|[\x01\x02]', ' ', around)))
        spot = end

summary = dict(fragments=fragments, unplaced=unplaced, elsewhere=elsewhere, letters=len(TEXT), covered={scan: len(spots) for scan, spots in covered.items()},
               either=len(either), both=len(both), noise=len(rows) - len(differences), differences=differences, decisions=dict(tally), gaps=gaps)
(RAW / ('scan-audit.json' if not ELSEWHERE else f'scan-audit-{pathlib.Path(ELSEWHERE).name}.json')).write_text(
    json.dumps(summary, ensure_ascii=False, indent=1), encoding='utf-8')

print(f'{fragments} fragments: {unplaced} not placed, and {elsewhere} printed on another page or asked about one. '
      f'The text has {len(TEXT):,} letters and digits.')
for scan in scans:
    print(f'  {scan}: {len(covered[scan]):,} seen ({100 * len(covered[scan]) / len(TEXT):.1f}%)')
print(f'  either scan: {len(either):,} ({100 * len(either) / len(TEXT):.1f}%)   both: {len(both):,} ({100 * len(both) / len(TEXT):.1f}%)')
print(f'{len(differences)} differences to read, {len(rows) - len(differences)} put down to character recognition\n')
if '--coverage' in sys.argv:
    # How much of each printed page at least one scan was seen to print, and how much both were.
    by_page = collections.defaultdict(lambda: [0, 0, 0])
    for spot, number in enumerate(pages):
        by_page[number][0] += 1
        by_page[number][1] += spot in either
        by_page[number][2] += spot in both
    for number, (count, one, two) in sorted(by_page.items()):
        if one < count or two < count:
            print(f'  p{number}: {100 * one // count}% in a scan, {100 * two // count}% in both')
    print()
for row in (rows if EVERYTHING else differences):
    kind = 'capital, ' if row['capital'] else ''
    print(f"p{row['page']} [{kind}{row['verdict']}] text {row['ours']!r} / scan {row['scan']!r}  ({', '.join(row['seen_in'])})")
    print(f"     scan: {row['scan_context']!r}\n     text: {row['our_context']!r}")
if '--marks' in sys.argv:
    # Punctuation and spacing: listed only where both scans were seen, both print the same thing, and the text has another.
    # A hyphen at a line end in the scan could be either a split word or a real hyphen, so those places are left out.
    print('\nPunctuation and spacing where both scans agree against the text:')
    shown = 0
    for spot in sorted(between):
        seen = between[spot]
        if len(seen) < len(scans) or spot + 1 >= len(where) or pages[spot] != pages[spot + 1] or spot in tabled:
            continue
        ours = marks(full[where[spot] + 1:where[spot + 1]])
        readings = [reading for scan in scans for reading in seen[scan]]
        if len(set(readings)) != 1 or readings[0] == ours:
            continue
        theirs_marks = readings[0]
        if re.fullmatch(r'-\s*', theirs_marks) and ours in ('', '-') or re.search(r'[0-9A-Za-z]', theirs_marks):
            continue
        shown += 1
        print(f"p{pages[spot]} text {ours!r} / scans {theirs_marks!r}: ...{full[max(0, where[spot] - 40):where[spot + 1] + 30]!r}")
    print(f'{shown} places')

print('\nDecisions:')
for outcome, count in tally.most_common():
    print(f'  {count:4d}  {outcome}')
for number, outcome, reading in loose:
    if not outcome.startswith('in the Steps'):
        print(f'  p{number} {outcome}: {reading!r}')
