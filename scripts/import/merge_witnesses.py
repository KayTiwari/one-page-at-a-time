#!/usr/bin/env python3
"""Merges the text witnesses into content/source/NN-slug.txt and reports every disagreement.

Witnesses (see fetch_witnesses.py and extract_pdf.py):
  A  sobrietyclock  page files: words, capitals, paragraphs, page ends
  B  12step PDF     printed lines: page breaks, paragraph indents, dashes, italics set as capitals
  C  anonpress      italics as <I> tags, paragraphs, and a third reading (used when downloaded)

The witnesses are aligned letter by letter. Letters and capitals come from A. Paragraphs, page
breaks, dashes, and italics come from B. Every disagreement in wording or punctuation is a
conflict. referee.py checks each one against scans of the 1955 printing, and the outcome is
recorded as a patch to A (patches.json) or as an accepted reading (accepted.json), each with
its evidence. The footnotes of the second edition are listed in footnotes.json, each with the
words its asterisk follows, and are written out as @note lines.

    python3 scripts/import/merge_witnesses.py            # all chapters
    python3 scripts/import/merge_witnesses.py 1 2        # chapters 1 and 2
    python3 scripts/import/merge_witnesses.py --strict   # exit 1 while any conflict is undecided

Chapter 5 was transcribed by hand first, so its candidate goes to content/raw/candidates/ for
comparison and the committed file is left alone.
"""
import bisect
import difflib
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / 'content' / 'raw'
SOURCE = ROOT / 'content' / 'source'
HERE = pathlib.Path(__file__).resolve().parent

CHAPTERS = [
    (1, 'bills-story', 'Bill’s Story', 1, 16),
    (2, 'there-is-a-solution', 'There Is a Solution', 17, 29),
    (3, 'more-about-alcoholism', 'More About Alcoholism', 30, 43),
    (4, 'we-agnostics', 'We Agnostics', 44, 57),
    (5, 'how-it-works', 'How It Works', 58, 71),
    (6, 'into-action', 'Into Action', 72, 88),
    (7, 'working-with-others', 'Working With Others', 89, 103),
    (8, 'to-wives', 'To Wives', 104, 121),
    (9, 'the-family-afterward', 'The Family Afterward', 122, 135),
    (10, 'to-employers', 'To Employers', 136, 150),
    (11, 'a-vision-for-you', 'A Vision for You', 151, 164),
]
HAND_EDITED = {5}
PDF_OFFSET = 20  # PDF page index minus printed page number

# Marker characters inside witness text. None of them occurs in the book.
PARA, PAGE, SOFT, DISPLAY, ION, IOFF = ' ', '\f', '­', '', '', ''
MARKS = PARA + PAGE + DISPLAY
MAYBE = '\x01'  # a space that may be a layout leftover in A
DASH = '—'
LIST_ITEM = re.compile(r'^\s*(\d{1,2}\.|\([a-z]\))\s')
# Lines the PDF adds that are not part of the 1955 text.
B_DROP = [re.compile(r'^Bill W\., co-founder of A\.A\.,$'), re.compile(r'^died January 24, 1971$')]
REFEREED = ('word', 'punct', 'space', 'dash', 'case')


def letters_only(text):
    return ''.join(ch for ch in text if ch.isalnum())


def flexible(find):
    """A pattern for patch text in which any whitespace matches any run of whitespace or markers."""
    return re.compile(r'[\s ]+'.join(re.escape(part) for part in find.split()))


# ---------------------------------------------------------------- witnesses

def a_page(page, patches):
    raw = (RAW / 'sobrietyclock' / f'p{page}.html').read_text(encoding='utf-8')
    article = re.search(r'<article[^>]*>([\s\S]*?)</article>', raw).group(1)
    body = re.search(r'<div class="body">([\s\S]*?)</div>', article).group(1)
    paras = [html.unescape(re.sub(r'<[^>]+>', '', p)).strip() for p in re.findall(r'<p[^>]*>([\s\S]*?)</p>', body)]
    title = re.search(r'<h2>([\s\S]*?)</h2>', article)
    if title and paras:
        first, _, rest = paras[0].partition('\n')
        if letters_only(first).upper() == letters_only(html.unescape(title.group(1))).upper():
            paras[0] = rest.strip()
    text = ''.join(PARA + p for p in paras if p)
    for patch in patches:
        if patch['page'] != page:
            continue
        pattern = flexible(patch['find'])
        count = len(pattern.findall(text))
        if count != 1:
            raise SystemExit(f'patch for page {page} must match once, matched {count} times: {patch["find"]!r}')
        # A patch can also mark italics that neither B nor C carries, as <i>...</i>.
        text = pattern.sub(lambda _: patch['replace'].replace('<i>', ION).replace('</i>', IOFF), text)
        patch['applied'] = True
    return text


def b_layout():
    chunks = (RAW / '12step' / 'layout.txt').read_text(encoding='utf-8').split('\f=== PDF ')[1:]
    pages = {}
    for chunk in chunks:
        index, _, text = chunk.partition('\n')
        pages[int(index) - PDF_OFFSET] = text.split('\n')
    return pages


def b_page(page, lines, footnotes):
    rows = [line.rstrip() for line in lines]
    used = [i for i, row in enumerate(rows) if row.strip()]
    head = rows[used[0]].strip()
    if re.fullmatch(r'Chapter \d+', head):
        drop = {used[0], used[1]}
        if rows[used[-1]].strip() == str(page):
            drop.add(used[-1])
    else:
        if not re.search(rf'(^|\s){page}($|\s)', head):
            raise SystemExit(f'PDF page {page}: running head not found in {head!r}')
        drop = {used[0]}
    body = [rows[i] for i in used if i not in drop and not any(rule.match(rows[i].strip()) for rule in B_DROP)]
    for n, row in enumerate(body):
        if n and row.lstrip().startswith('*'):
            footnotes.append((page, re.sub(r'\s+', ' ', ' '.join(r.strip() for r in body[n:]))))
            body = body[:n]
            break
    out, state = [], 'text'
    for row in body:
        indent = len(row) - len(row.lstrip(' '))
        content = row.strip().replace('*', '')  # footnote markers
        if indent <= 1:
            state = 'text'  # one stray space is a slip; paragraphs are indented two
        elif indent <= 5 or LIST_ITEM.match(row):
            out.append(PARA)
            state = 'item' if LIST_ITEM.match(row) else 'text'
        elif state == 'item':
            pass  # hanging indent of a list item
        else:
            out.append(DISPLAY if state == 'display' else PARA + DISPLAY)
            state = 'display'
        if content.endswith('--'):
            out.append(content)
        elif content.endswith('-') and len(content) > 1 and content[-2].isalpha():
            out.append(content[:-1] + SOFT)
        else:
            out.append(content + ' ')
    return ''.join(out)


def c_page(page):
    path = RAW / 'anonpress' / f'p{page}.html'
    if not path.exists():
        return None
    raw = path.read_bytes().decode('cp1252', errors='replace')
    start = re.search(rf'Page\s+{page}\s*</P>', raw, re.I)
    body = raw[start.end():] if start else raw
    body = re.sub(r'<script[\s\S]*?</script>', ' ', body, flags=re.I)
    body = re.sub(r'<P\s+ALIGN="?CENTER"?[^>]*>[\s\S]*?</P>', ' ', body, flags=re.I)  # chapter label and title
    body = re.sub(r'<(i|em)\b[^>]*>', ION, body, flags=re.I)
    body = re.sub(r'</(i|em)>', IOFF, body, flags=re.I)
    body = re.sub(r'<(p|li|center|ol|ul|dir)\b[^>]*>', PARA, body, flags=re.I)
    body = re.sub(r'<(br|dd)\b[^>]*>', ' ', body, flags=re.I)
    return re.sub(r'[ \t\r\n]+', ' ', html.unescape(re.sub(r'<[^>]+>', '', body)))


class Witness:
    """One chapter of one witness: its text with markers, and where each letter sits in it."""

    def __init__(self, pages):
        self.numbers = [n for n, _ in pages]
        self.text = PAGE.join(text for _, text in pages)
        self.pos = [i for i, ch in enumerate(self.text) if ch.isalnum()]
        self.breaks = [i for i, ch in enumerate(self.text) if ch == PAGE]
        self.atoms = []  # (first letter index, one past last) for each run of adjacent letters
        start = 0
        for k in range(1, len(self.pos) + 1):
            if k == len(self.pos) or self.pos[k] != self.pos[k - 1] + 1:
                self.atoms.append((start, k))
                start = k
        self.atom_of = [0] * len(self.pos)
        for index, (a, b) in enumerate(self.atoms):
            for k in range(a, b):
                self.atom_of[k] = index

    def letter(self, k):
        return self.text[self.pos[k]]

    def gap(self, k):
        """Everything between letter k and letter k + 1."""
        end = self.pos[k + 1] if k + 1 < len(self.pos) else len(self.text)
        return self.text[self.pos[k] + 1:end]

    def word(self, index):
        a, b = self.atoms[index]
        return self.text[self.pos[a]:self.pos[b - 1] + 1]

    def page_at(self, k):
        return self.numbers[bisect.bisect_left(self.breaks, self.pos[k])]

    def letter_after(self, offset):
        """Index of the first letter at or after a text offset."""
        return bisect.bisect_left(self.pos, offset)

    def between(self, a, b):
        """Raw text from letter a through letter b, both included."""
        return self.text[self.pos[a]:self.pos[b] + 1]


def plain(text):
    """Witness text for people: markers shown as signs, dashes unified, single spaces."""
    text = text.replace(SOFT, '').replace('*', '').replace(ION, '').replace(IOFF, '')
    text = re.sub(r'-{2,}', DASH, text)
    text = text.replace(PARA, ' ¶ ').replace(PAGE, ' ‖ ').replace(DISPLAY, ' / ')
    return re.sub(r'\s+', ' ', text).strip()


def flat(text):
    """Witness text with every marker and line break turned into a plain space."""
    for mark in MARKS + '\n':
        text = text.replace(mark, ' ')
    return re.sub(r' +', ' ', text.replace(SOFT, '').replace('*', '').replace(ION, '').replace(IOFF, '')).strip()


# ---------------------------------------------------------------- alignment

def align(x, y):
    """For each letter of x, the index of the matching letter of y, or -1."""
    mapping = [-1] * len(x.pos)
    keys_x = [x.word(i).lower() for i in range(len(x.atoms))]
    keys_y = [y.word(i).lower() for i in range(len(y.atoms))]
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, keys_x, keys_y, autojunk=False).get_opcodes():
        if tag == 'equal':
            for d in range(i2 - i1):
                (a, b), (c, _) = x.atoms[i1 + d], y.atoms[j1 + d]
                for e in range(b - a):
                    mapping[a + e] = c + e
        elif i1 < i2 and j1 < j2:
            a0, a1 = x.atoms[i1][0], x.atoms[i2 - 1][1]
            b0, b1 = y.atoms[j1][0], y.atoms[j2 - 1][1]
            sx = ''.join(x.letter(k) for k in range(a0, a1)).lower()
            sy = ''.join(y.letter(k) for k in range(b0, b1)).lower()
            for a, b, size in difflib.SequenceMatcher(None, sx, sy, autojunk=False).get_matching_blocks():
                for e in range(size):
                    mapping[a0 + a + e] = b0 + b + e
    return mapping


# ---------------------------------------------------------------- gaps

def canon(gap, witness):
    """A gap in comparable form: straight quotes, one kind of dash, single spaces.

    A writes some dashes as a spaced hyphen, and its line and paragraph breaks can be layout
    leftovers, so the space they stand for is marked MAYBE.
    """
    gap = gap.replace(ION, '').replace(IOFF, '').replace('*', '')
    for mark in MARKS + '\n':
        gap = gap.replace(mark, '\x00')
    gap = gap.replace('“', '"').replace('”', '"').replace('‘', "'").replace('’', "'").replace('`', "'")
    gap = re.sub(r'-{3,}', '\x02', gap.replace(DASH, '--').replace('\u2013', '--'))  # a name left out: "Mr. B----"
    gap = re.sub(r'-{2}', DASH, gap)
    if witness != 'B':
        gap = re.sub(r'[ \x00]+-[ \x00]+', DASH, gap)
    gap = re.sub(r'[ \x00]*' + DASH + r'[ \x00]*', DASH, gap).replace('\x02', DASH)
    gap = gap.replace('\x00', MAYBE if witness == 'A' else ' ')
    gap = re.sub(MAYBE + r'* +' + MAYBE + '*', ' ', gap)
    return re.sub(MAYBE + '+', MAYBE, re.sub(r' +', ' ', gap))


def classify(ga, gb):
    """Compares A's gap with B's. Returns (decided gap, conflict kind or None, note or None)."""
    options_a = [ga.replace(MAYBE, ' '), ga.replace(MAYBE, '')] if MAYBE in ga else [ga]
    options_b = [gb.replace(SOFT, ''), gb.replace(SOFT, '-')] if SOFT in gb else [gb]
    for x in options_a:
        for y in options_b:
            if x == y:
                return x, None, None
    for x in options_a:
        for y in options_b:
            if x.replace('-', DASH) == y:
                return y, None, 'dash'
    x = options_a[0]
    y = options_b[-1] if '-' in x else options_b[0]
    if x == '' and y.strip() == '':
        return x, None, 'b-space'  # a stray space inside a word in the PDF
    if x.replace(' ', '') == y.replace(' ', ''):
        return x, 'space', None
    if re.sub(r'[-— ]', '', x) == re.sub(r'[-— ]', '', y):
        return x, 'dash', None
    return x, 'punct', None


def split_gap(gap, marks_left=None):
    """Splits a gap at a paragraph or page break: closing marks stay left, opening marks go right.

    marks_left is how many punctuation marks B prints before the break, when B has it in this gap.
    """
    if marks_left is not None and marks_left <= len(gap.replace(' ', '')):
        seen = cut = 0
        while seen < marks_left:
            seen += gap[cut] != ' '
            cut += 1
        return gap[:cut].rstrip(), gap[cut:].lstrip()
    left, space, right = gap.partition(' ')
    return (left, right) if space else (gap, '')


# ---------------------------------------------------------------- typography

def smart_quotes(text, review):
    out = []
    for i, ch in enumerate(text):
        if ch not in '"\'':
            out.append(ch)
            continue
        before = text[:i].replace('_', '')
        after = text[i + 1:].replace('_', '')
        prev, nxt = before[-1:], after[:1]
        if ch == '"':
            follows = after.lstrip("'")[:1]
            opening = follows.isalnum() and not (prev.isalnum() or (prev and prev in '.,;:!?'))
            out.append('“' if opening else '”')
        elif (prev.isalnum() and nxt.isalnum()) or (prev == DASH and re.match(r's\b', after)):
            out.append('\u2019')
        elif nxt.isalnum() and not prev.isalnum() and not (prev and prev in '.,;:!?'):
            word = re.match(r"[A-Za-z0-9']+", after).group(0)
            if word.lower() in ('em', 'til', 'tis', 'twas', 'round', 'cause'):
                out.append('’')
            else:
                out.append('‘')
                review.append(word)
        else:
            out.append('’')
    return ''.join(out)


# ---------------------------------------------------------------- merge

def merge(chapter, patches, accepted, b_lines, report):
    number, slug, title, first, last = chapter
    footnotes = []
    a = Witness([(p, a_page(p, patches)) for p in range(first, last + 1)])
    b = Witness([(p, b_page(p, b_lines[p], footnotes)) for p in range(first, last + 1)])
    c_pages = [(p, c_page(p)) for p in range(first, last + 1)]
    c = Witness([(p, text or '') for p, text in c_pages])
    c_missing = [p for p, text in c_pages if not text]
    ab, ac = align(a, b), align(a, c)
    back = {j: k for k, j in enumerate(ab) if j >= 0}
    back_c = {j: k for k, j in enumerate(ac) if j >= 0}
    n, atoms = len(a.pos), a.atoms
    stats = dict(letters=n, pages=last - first + 1, c_missing=len(c_missing), dash_upgrades=0)
    conflicts = []
    matched = [all(ab[k] >= 0 and (k == k0 or ab[k] == ab[k - 1] + 1) for k in range(k0, k1)) for k0, k1 in atoms]

    def text_a(atom0, atom1):
        """A's text from atom0 through atom1 with plain spaces."""
        atom0, atom1 = max(0, atom0), min(len(atoms) - 1, atom1)
        return flat(a.between(atoms[atom0][0], atoms[atom1][1] - 1)) if atom0 <= atom1 else ''

    def text_b(atom0, atom1):
        """B's text opposite A's atom0 through atom1."""
        atom0, atom1 = max(0, atom0), min(len(atoms) - 1, atom1)
        lo = next((ab[k] for k in range(atoms[atom0][0], n) if ab[k] >= 0), None)
        hi = next((ab[k] for k in range(atoms[atom1][1] - 1, -1, -1) if ab[k] >= 0), None)
        return plain(b.between(lo, hi)) if lo is not None and hi is not None and lo <= hi else ''

    def text_c(atom0, atom1):
        atom0, atom1 = max(0, atom0), min(len(atoms) - 1, atom1)
        lo = next((ac[k] for k in range(atoms[atom0][0], n) if ac[k] >= 0), None)
        hi = next((ac[k] for k in range(atoms[atom1][1] - 1, -1, -1) if ac[k] >= 0), None)
        if lo is None or hi is None or lo > hi or hi - lo > 4 * (atoms[atom1][1] - atoms[atom0][0]) + 40:
            return None
        return plain(c.between(lo, hi))

    def searchable(index):
        """A word the scans can be searched for: agreed by A and B, letters only, free of hyphens and apostrophes."""
        if not (0 <= index < len(atoms)) or not matched[index] or not a.word(index).isalpha():
            return False
        k0, k1 = atoms[index]
        around = (a.gap(k0 - 1) if k0 else '') + a.gap(k1 - 1)
        return not re.search(r"[-'’—\f]", around)

    def phrase(start, step):
        """Up to six searchable words in a row, starting within three words of start."""
        for skip in range(4):
            words, index = [], start + skip * step
            while len(words) < 6 and searchable(index):
                words.append(a.word(index))
                index += step
            if len(words) >= 3:
                return ' '.join(words if step > 0 else reversed(words))
        return None

    def conflict(kind, left_end, right_start, a_read, b_read, pieces=None):
        """left_end and right_start are the atoms just outside the place where the witnesses differ."""
        k = atoms[min(max(left_end + 1, 0), len(atoms) - 1)][0]
        page = a.page_at(k)
        ctx = text_a(left_end - 4, right_start + 4)
        key = f'{kind}|{page}|{ctx}|{a_read}|{b_read}'
        item = dict(kind=kind, page=page, key=key, context=ctx, a=a_read, b=b_read, why=accepted.get(key))
        if kind in REFEREED:
            item.update(c=text_c(left_end - 1, right_start + 1), left=phrase(left_end, -1), right=phrase(right_start, 1),
                        cand_a=text_a(left_end - 1, right_start + 1), cand_b=text_b(left_end - 1, right_start + 1),
                        near_a=text_a(left_end, right_start), near_b=text_b(left_end, right_start))
            if pieces is not None:
                # The suggested patch: A's words with B's reading swapped in at the differing places.
                w0, w1 = max(0, left_end - 1), min(len(atoms) - 1, right_start + 1)
                while a.page_at(atoms[w0][0]) != page:
                    w0 += 1
                while a.page_at(atoms[w1][1] - 1) != page:
                    w1 -= 1
                start, end = a.pos[atoms[w0][0]], a.pos[atoms[w1][1] - 1] + 1
                fixed, cursor = [], start
                for cut0, cut1, replacement in pieces:
                    if cut0 < start or cut1 > end:
                        fixed = None
                        break
                    fixed += [a.text[cursor:cut0], replacement]
                    cursor = cut1
                if fixed is not None:
                    fixed.append(a.text[cursor:end])
                    item['fix'] = dict(page=page, find=flat(a.text[start:end]), replace=flat(''.join(fixed)))
        conflicts.append(item)

    def from_b(j0, j1, lower):
        """B's text strictly between letters j0 and j1, ready to stand in A."""
        raw = b.text[(b.pos[j0] + 1 if j0 >= 0 else 0):(b.pos[j1] if j1 < len(b.pos) else len(b.text))]
        text = re.sub(r' +', ' ', canon(raw, 'B').replace(SOFT, ''))
        return text.lower() if lower else text

    # Wording: letters of A or B that have no partner, grouped when they sit close together.
    anchors = [(-1, -1)] + [(k, j) for k, j in enumerate(ab) if j >= 0] + [(n, len(b.pos))]
    groups = []
    for (k0, j0), (k1, j1) in zip(anchors, anchors[1:]):
        if k1 - k0 > 1 or j1 - j0 > 1:
            if groups and k0 - groups[-1][-1][1] <= 12:
                groups[-1].append((k0, k1, j0, j1))
            else:
                groups.append([(k0, k1, j0, j1)])
    for group in groups:
        k_first, k_last = group[0][0], group[-1][1]
        left_end = (a.atom_of[k_first] if k_first >= 0 else 0) - 1
        right_start = (a.atom_of[k_last] if k_last < n else len(atoms) - 1) + 1
        b_letters = ''.join(b.letter(j) for _, _, j0, j1 in group for j in range(j0 + 1, j1) if b.letter(j).isalpha())
        near = [b.letter(j) for j in range(max(0, group[0][2] - 6), min(len(b.pos), group[-1][3] + 7)) if b.letter(j).isalpha()]
        lower = bool(near) and all(ch.isupper() for ch in near)  # inside an italic passage, set in capitals
        pieces = [((a.pos[k0] + 1 if k0 >= 0 else 0), (a.pos[k1] if k1 < n else len(a.text)), from_b(j0, j1, lower))
                  for k0, k1, j0, j1 in group]
        conflict('word', left_end, right_start, text_a(left_end + 1, right_start - 1), text_b(left_end + 1, right_start - 1), pieces)
        conflicts[-1]['caps_passage'] = lower and bool(b_letters)

    # Gaps: punctuation, dashes, and spacing between aligned neighbours.
    gaps = []
    for k in range(n - 1):
        ga = canon(a.gap(k), 'A')
        j = ab[k]
        if j >= 0 and ab[k + 1] == j + 1:
            gb = canon(b.gap(j), 'B')
            decided, kind, note = classify(ga, gb)
            if note == 'dash':
                stats['dash_upgrades'] += 1
            if kind:
                same = a.atom_of[k] == a.atom_of[k + 1]
                show_b = gb.replace(SOFT, '-' if '-' in ga else '')
                conflict(kind, a.atom_of[k] - same, a.atom_of[k + 1] + same,
                         ga.replace(MAYBE, ' ').replace(' ', '␣') or '(nothing)', show_b.replace(' ', '␣') or '(nothing)',
                         [(a.pos[k] + 1, a.pos[k + 1], show_b)])
            gaps.append(decided)
        else:
            gaps.append(ga.replace(MAYBE, ' '))
    lead = canon(a.text[:a.pos[0]], 'A').replace(MAYBE, ' ').strip()
    tail = canon(a.gap(n - 1), 'A').replace(MAYBE, ' ').strip()

    # Capitals: B sets italics in capitals. Anything else that differs is a conflict.
    caps = [None] * len(atoms)  # True: capitals in B only, False: same as A, None: cannot tell
    case_conflicts = []
    for index, (k0, k1) in enumerate(atoms):
        pairs = [(a.letter(k), b.letter(ab[k])) for k in range(k0, k1) if ab[k] >= 0 and a.letter(k).isalpha()]
        if not pairs:
            continue
        if all(x == y for x, y in pairs):
            caps[index] = None if all(x.isupper() for x, _ in pairs) else False
        elif all(y.isupper() for _, y in pairs) and any(x.islower() for x, _ in pairs):
            caps[index] = True
        else:
            caps[index] = False
            case_conflicts.append(index)
    runs = []
    index = 0
    while index < len(caps):
        if caps[index] is True:
            end = index
            while end + 1 < len(caps) and caps[end + 1] is not False:
                end += 1
            while caps[end] is None:
                end -= 1
            start = index
            # A capital "I" or "A" that opens the sentence belongs to the run.
            while start > 0 and caps[start - 1] is None and len(a.word(start - 1)) == 1 and a.word(start - 1).isalpha() \
                    and re.search(r'[.!?" \f]', a.gap(atoms[start - 1][0] - 1) if atoms[start - 1][0] else PARA):
                start -= 1
            runs.append((start, end))
            index = end + 1
        else:
            index += 1
    opening = [run for run in runs if run[0] <= 1]
    runs = [run for run in runs if run[0] > 1]
    if opening:
        stats['opening_caps'] = text_a(opening[0][0], opening[0][1])
    for run in list(runs):  # one capital letter alone is a case difference, never an italic passage
        if run[0] == run[1] and len(a.word(run[0])) == 1:
            runs.remove(run)
            case_conflicts.append(run[0])
    for index in sorted(case_conflicts):
        k0, k1 = atoms[index]
        word_b = ''.join(b.letter(ab[k]) if ab[k] >= 0 else a.letter(k) for k in range(k0, k1))
        conflict('case', index - 1, index + 1, a.word(index), word_b, [(a.pos[k0], a.pos[k1 - 1] + 1, word_b)])
    # Italics: B sets them in capitals but skips single words, and C marks them with tags. A lost them, but its
    # leftover line breaks show where a run began or ended, which settles the places where B and C differ.
    c_flag, para_c, on, cursor = {}, set(), False, 0
    for ch in c.text:
        if ch == ION:
            on = True
        elif ch == IOFF:
            on = False
        elif ch == PARA:
            para_c.add(cursor)
        elif ch.isalnum():
            c_flag[cursor] = on
            cursor += 1
    para_c = {back_c[j] for j in para_c if j in back_c}
    in_b = {i for s, e in runs for i in range(s, e + 1)}
    in_c = {i for i, (k0, k1) in enumerate(atoms)
            if any(ac[k] >= 0 for k in range(k0, k1)) and all(c_flag.get(ac[k], False) for k in range(k0, k1) if ac[k] >= 0)}
    if opening:
        in_c -= set(range(opening[0][1] + 1))

    def broke(i):
        """True when A breaks the line after atom i."""
        return 0 <= i < len(atoms) - 1 and bool(re.search(r'[\n\u2029]', a.gap(atoms[i][1] - 1)))

    def spans(indexes):
        out = []
        for i in sorted(indexes):
            if out and i == out[-1][1] + 1:
                out[-1][1] = i
            else:
                out.append([i, i])
        return out

    italic = in_b | in_c
    for s0, e0 in spans(in_b - in_c):
        # A and C agree the italics start after, or stop before, these words: B capitalised a whole line.
        if (e0 + 1 in in_c and broke(e0)) or (s0 - 1 in in_c and broke(s0 - 1)):
            italic -= set(range(s0, e0 + 1))
        elif not c_missing:
            conflict('italic', s0 - 1, e0 + 1, text_a(s0, e0), 'italic in B only')
    for s0, e0 in spans(in_c - in_b):
        if not (broke(s0 - 1) or broke(e0)):
            conflict('italic', s0 - 1, e0 + 1, text_a(s0, e0), 'italic in C only')
    # Italics marked by hand in a patch.
    on = False
    marked = set()
    for offset, ch in enumerate(a.text):
        if ch in (ION, IOFF):
            on = ch == ION
        elif on and ch.isalnum():
            marked.add(a.atom_of[a.letter_after(offset)])
    italic |= marked
    # For review only: short stretches that A sets off with line breaks, away from any italics. A lost its
    # italics but kept these breaks, so a stretch like this can be an italic passage that B and C both missed.
    edges = [i for i in range(len(atoms) - 1) if broke(i)]
    stats['set_off'] = []
    for left, right in zip(edges, edges[1:]):
        inside = set(range(left + 1, right + 1))
        around = a.text[a.pos[atoms[left][1] - 1]:a.pos[atoms[min(right + 1, len(atoms) - 1)][0]]]
        if 0 < len(inside) <= 8 and not (inside | {left, right + 1}) & italic and PARA not in around and PAGE not in around:
            stats['set_off'].append(f'p. {a.page_at(atoms[left + 1][0])}: {text_a(left + 1, right)}')
    # Structure from B, placed on A's letters.
    def on_a(j):
        while j < len(b.pos) and j not in back:
            j += 1
        return back.get(j, n)

    def word_start(k):
        """Moves forward to the first letter that follows whitespace, so breaks never split a word."""
        while 0 < k < n and not re.search(r'[\s \f]', a.gap(k - 1)):
            k += 1
        return k

    def marks_before(offset):
        """How many punctuation marks B prints between the previous letter and a marker, and all the marks in that gap."""
        j = b.letter_after(offset)
        start = b.pos[j - 1] + 1 if j else 0
        bare = lambda text: re.sub(r'\s', '', canon(text, 'B').replace(SOFT, ''))
        return len(bare(b.text[start:offset])), bare(b.text[start:(b.pos[j] if j < len(b.pos) else len(b.text))])

    para_b, display_b, page_b, marks = set(), set(), {}, {}
    for offset, ch in enumerate(b.text):
        if ch not in MARKS:
            continue
        j = b.letter_after(offset)
        k = word_start(on_a(j))
        if j in back and back[j] == k:
            marks.setdefault(k, marks_before(offset))
        if ch == PARA:
            para_b.add(k)
        elif ch == DISPLAY:
            display_b.add(k)
        else:
            page_b[k] = b.numbers[b.breaks.index(offset) + 1]
    para_a, page_a = set(), {}
    for offset, ch in enumerate(a.text):
        if ch == PARA:
            para_a.add(a.letter_after(offset))
        elif ch == PAGE:
            page_a[a.letter_after(offset)] = a.numbers[a.breaks.index(offset) + 1]
    para_b.discard(n)
    para_a -= set(page_a)  # every page file opens a paragraph, so those tell us nothing
    for k in sorted((para_a | para_b) - {0}):
        if (k in para_a) == (k in para_b) or k in page_a:
            continue
        if not c_missing and a.page_at(k) not in c_missing and (k in para_c) == (k in para_b):
            continue  # C sides with B
        index = a.atom_of[k]
        conflict('para', index - 1, index, f'break in {"A" if k in para_a else "B"} only',
                 'C has a break' if k in para_c else 'C has none')
    start_a = {page: k for k, page in page_a.items()}
    start_b = {page: k for k, page in page_b.items()}
    stats['page_moved'] = 0
    for page in range(first + 1, last + 1):
        ka, kb = start_a.get(page), start_b.get(page)
        if ka is None or kb is None:
            raise SystemExit(f'page {page}: start not found (A {ka}, B {kb})')
        if ka != kb:
            stats['page_moved'] += 1
            lo, hi = sorted((ka, kb))
            conflict('page', a.atom_of[lo] - 1, a.atom_of[hi], f'page {page} starts {"earlier" if ka < kb else "later"} in A',
                     text_a(a.atom_of[lo], a.atom_of[hi] - 1))
    page_start = {k: page for page, k in start_b.items()}

    # Italic runs, each kept inside one paragraph so its marks close before the paragraph's last punctuation.
    runs = []
    for s0, e0 in spans(italic):
        start = s0
        for i in range(s0 + 1, e0 + 1):
            if atoms[i][0] in para_b:
                runs.append((start, i - 1))
                start = i
        runs.append((start, e0))
    italic_start = {atoms[s][0] for s, _ in runs}
    italic_end = {atoms[e][1] - 1 for _, e in runs}
    stats['italic_runs'] = len(runs)

    # Assemble: a list of blocks, each a list of ('text', str) and ('page', n) parts.
    blocks, parts, buf, in_italic = [], [], [], False
    verse = 0 in display_b

    def close_text():
        if buf:
            parts.append(('text', ''.join(buf)))
            buf.clear()

    def close_block():
        nonlocal parts
        close_text()
        if parts:
            blocks.append((verse, parts))
        parts = []

    buf.append(lead)
    for k in range(n):
        if k:
            gap = gaps[k - 1]
            para, page, line = k in para_b, page_start.get(k), k in display_b and k not in para_b
            if para or page or line:
                # B says where the break falls among the marks, as long as it prints the same marks.
                count, printed = marks.get(k, (None, None))
                left, right = split_gap(gap, count if printed == gap.replace(' ', '') else None)
                buf.append(left)
                if in_italic and para:
                    buf.append('_')
                if para and page:
                    close_block()
                    blocks.append((False, [('page', page)]))
                elif para:
                    close_block()
                elif page:
                    close_text()
                    parts.append(('page', page))
                if line:
                    buf.append('\n')
                if para:
                    verse = k in display_b
                    if in_italic:
                        buf.append('_')
                buf.append(right)
            else:
                buf.append(gap)
        if k in italic_start:
            buf.append('_')
            in_italic = True
        buf.append(a.letter(k))
        if k in italic_end:
            buf.append('_')
            in_italic = False
    buf.append(tail)
    close_block()

    quotes = []
    lines = [f'# Chapter {number} | {title}', f'@id {slug}', '', f'@page {first}', '']
    for is_verse, block in blocks:
        if len(block) == 1 and block[0][0] == 'page':
            lines += [f'@page {block[0][1]}', '']
            continue
        if is_verse:
            lines.append('@verse')
        for kind, value in block:
            if kind == 'page':
                lines.append(f'@page {value}')
            else:
                lines += [line.strip() for line in smart_quotes(value.strip(), quotes).split('\n')]
        if is_verse:
            lines.append('@end')
        lines.append('')
    text = '\n'.join(lines).rstrip('\n') + '\n'
    stats['single_quote_openers'] = sorted(set(quotes))
    stats['blocks'] = sum(1 for _, block in blocks if not (len(block) == 1 and block[0][0] == 'page'))
    stats['dashes'] = text.count(DASH)
    report.append(dict(chapter=number, slug=slug, title=title, stats=stats, conflicts=conflicts, footnotes=footnotes))
    return text


def load(name, default):
    path = HERE / name
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else default


def with_notes(text, notes):
    """Sets each footnote on a line of its own under the paragraph its asterisk is printed in."""
    paragraphs = text.split('\n\n')
    for note in notes:
        spots = [i for i, paragraph in enumerate(paragraphs)
                 if note['after'] in re.sub(r'\n@page \S+\n', ' ', paragraph).replace('_', '')]
        if len(spots) != 1:
            raise SystemExit(f"footnote on page {note['page']}: {len(spots)} paragraphs contain {note['after']!r}")
        paragraphs[spots[0]] = paragraphs[spots[0]].rstrip('\n') + f"\n@note {note['after']} | {note['text']}"
    return '\n\n'.join(paragraphs)


def main(argv):
    strict = '--strict' in argv
    wanted = {int(arg) for arg in argv if arg.isdigit()}
    patches, accepted = load('patches.json', []), load('accepted.json', {})
    notes = load('footnotes.json', [])
    b_lines = b_layout()
    report = []
    for chapter in CHAPTERS:
        number, slug = chapter[0], chapter[1]
        if wanted and number not in wanted:
            continue
        text = with_notes(merge(chapter, patches, accepted, b_lines, report), [note for note in notes if chapter[3] <= note['page'] <= chapter[4]])
        folder = RAW / 'candidates' if number in HAND_EDITED else SOURCE
        folder.mkdir(parents=True, exist_ok=True)
        (folder / f'{number:02d}-{slug}.txt').write_text(text, encoding='utf-8')
    (RAW / 'merge-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf-8')
    open_count = 0
    for entry in report:
        kinds = {}
        for item in entry['conflicts']:
            kinds.setdefault(item['kind'], [0, 0])
            kinds[item['kind']][0 if item['why'] else 1] += 1
            open_count += 0 if item['why'] else 1
        summary = ', '.join(f'{kind} {done}+{todo}' for kind, (done, todo) in sorted(kinds.items()))
        stats = entry['stats']
        print(f"ch {entry['chapter']:>2} {entry['slug']:<22} letters {stats['letters']:>6} blocks {stats['blocks']:>3} "
              f"dashes {stats['dashes']:>3} italics {stats['italic_runs']:>3} C missing {stats['c_missing']:>2} | "
              f"conflicts decided+open: {summary or 'none'}")
    if not wanted:
        for patch in patches:
            if not patch.get('applied'):
                print(f'UNUSED PATCH page {patch["page"]}: {patch["find"]!r}')
        stale = set(accepted) - {item['key'] for entry in report for item in entry['conflicts']}
        for key in sorted(stale):
            print(f'STALE ACCEPTED KEY: {key!r}')
    print(f'{open_count} conflicts undecided')
    return 1 if strict and open_count else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
