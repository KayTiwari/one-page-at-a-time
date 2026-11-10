#!/usr/bin/env python3
"""Builds the front matter, pages xi to xxx, into content/source/00-N-slug.txt.

Witnesses:
  B      12step.org PDF, which follows the second edition here: printed lines, paragraphs, page
         ends, dashes, and italics set as capitals. It has many typing slips and drops a line or two.
  scans  the two Internet Archive scans, through sweep_scans.py and audit_scans.py.

The text is B's, corrected wherever the scans print something else. Each correction is an entry in
front-patches.json: the page, the words to find, the words to put, and the scan wording as evidence.

    python3 scripts/import/front_matter.py             # write the four files to content/raw/front/
    python3 scripts/import/front_matter.py --publish   # write them to content/source/, once the text is settled
    python3 scripts/import/front_matter.py --show      # print them without writing

Then: sweep_scans.py --source content/raw/front, audit_scans.py --source content/raw/front --marks, and read what differs.
"""
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from merge_witnesses import DASH, RAW, SOURCE, smart_quotes  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
# (file prefix, section id, title, first PDF page, last PDF page, printed number of the first page)
SECTIONS = [
    ('00-1', 'preface', 'Preface', 2, 3, 11),
    ('00-2', 'foreword-to-first-edition', 'Foreword to First Edition', 4, 5, 13),
    ('00-3', 'foreword-to-second-edition', 'Foreword to Second Edition', 6, 12, 15),
    ('00-4', 'the-doctors-opinion', 'The Doctor’s Opinion', 13, 20, 23),
]
NUMERALS = [(10, 'x'), (9, 'ix'), (5, 'v'), (4, 'iv'), (1, 'i')]
HEAD = re.compile(r"^(?:[ivxl]+\s+)?(?:PREFACE|FOREWORD(?: TO (?:THE )?(?:FIRST|SECOND) EDITION)?|THE DOCTOR'S OPINION)(?:\s+[ivxl]+)?$")


def roman(value):
    out = ''
    for amount, letters in NUMERALS:
        while value >= amount:
            out += letters
            value -= amount
    return out


def pdf_pages():
    chunks = (RAW / '12step' / 'layout.txt').read_text(encoding='utf-8').split('\f=== PDF ')[1:]
    return {int(chunk.partition('\n')[0]): chunk.partition('\n')[2].split('\n') for chunk in chunks}


def italic_capitals(text):
    """B sets italics as capitals: a run of two or more words in capitals becomes _italic_ lower case."""
    def lower(match):
        words = match.group(0)
        opens = match.start() == 0 or text[match.start() - 2:match.start()] in ('. ', '? ', '! ')
        return '_' + (words[0] + words[1:].lower() if opens else words.lower()) + '_'
    return re.sub(r"\b[A-Z][A-Z']+(?: [A-Z][A-Z']*)+\b", lower, text)


def vocabulary():
    words = set()
    for path in SOURCE.glob('[0-9][0-9]-[a-z]*.txt'):  # the chapters, whose text is settled
        words.update(re.findall(r"[a-z]+(?:-[a-z]+)*", path.read_text(encoding='utf-8').lower()))
    system = pathlib.Path('/usr/share/dict/words')
    if system.exists():
        words.update(word.lower() for word in system.read_text(encoding='utf-8', errors='ignore').split())
    return words


VOCABULARY = vocabulary()


def rejoin(text, review):
    """Puts back together the words B splits at line ends. A word split across two pages stays whole on the earlier page."""
    def join(match):
        left, mark, right = match.group(1), match.group(2) or '', match.group(3)
        solid, hyphened = (left + right).lower(), f'{left}-{right}'.lower()
        if solid in VOCABULARY or solid.rstrip('s') in VOCABULARY:
            word = left + right
        elif hyphened in VOCABULARY or left.lower() in ('ex', 'self', 'non', 'well', 'so', 'ultra', 'over', 'manic'):
            word = f'{left}-{right}'
        else:
            word = left + right
            review.append(f'{left}|{right}')
        return word + (mark and ' ' + mark)
    return re.sub(r"([A-Za-z']+)\u00ad[ \t]*(\n@page [ivxl]+\n)?[ \t]*([A-Za-z']+)", join, text)


def build(section, pages, patches):
    prefix, slug, title, first, last, number = section
    # Each block: its lines, whether it is a centred or right-hand line (a note under the title, a signature),
    # the page label it opens when it is the first thing on a page, and page marks inside it.
    blocks, current = [], None

    for index in range(first, last + 1):
        label = roman(number + index - first)
        rows = [row.rstrip() for row in pages[index]]
        body = [row for row in rows if not row.strip() or (not HEAD.match(row.strip()) and row.strip() != label)]
        while body and not body[0].strip():
            body.pop(0)
        if not any(row.strip() for row in body):
            raise SystemExit(f'PDF page {index} ({label}) has no text')
        blank, top = False, True
        for row in body:
            if not row.strip():
                blank = True
                continue
            indent = len(row) - len(row.lstrip(' '))
            content = row.strip()
            display = indent >= 10 or (indent >= 4 and slug == 'foreword-to-first-edition' and not any(not b['display'] for b in blocks + ([current] if current else [])))
            # Text sits at the margin (0) or inset (2) and a paragraph opens one step in (3 or 4).
            opens = indent in (3, 4) and not display
            if top and current and not current['display'] and not display and not opens:
                current['parts'].append(f'\n@page {label}\n')  # the paragraph runs on from the page before
            elif display and current and current['display'] and not top:
                current['parts'].append('\n')  # the next line of a signature
            elif top or blank or opens or display or current is None or current['display']:
                if current:
                    blocks.append(current)
                current = dict(parts=[], display=display, page=label if top else None)
            if content.endswith('--'):
                current['parts'].append(content)
            elif content.endswith('-') and len(content) > 1 and content[-2].isalpha():
                current['parts'].append(content[:-1] + '\u00ad')  # a word split at the line end, joined below
            else:
                current['parts'].append(content + ' ')
            blank, top = False, False
    if current:
        blocks.append(current)

    lines = [f'# | {title}', f'@id {slug}', '@group Front matter', '']
    review = []
    opened = False
    for block in blocks:
        text = ''.join(block['parts'])
        text = rejoin(text, review)
        text = re.sub(r'[ \t]+', ' ', text)
        text = re.sub(r' ?\n ?', '\n', text).strip()
        text = re.sub(r'\s*--\s*', DASH, text)
        if block['display']:
            # Signatures in capitals are set in ordinary type, and the note under a title in italics.
            text = '\n'.join(line.title() if line.isupper() else line for line in text.split('\n'))
            if not opened:
                text = f'_{text}_'
        else:
            if not opened:
                # A section opens in small capitals: "THIS IS the second edition". Set it as an ordinary sentence.
                text = re.sub(r"^[A-Z][A-Z,']*(?: [A-Z][A-Z,']*)*(?= )", lambda m: m.group(0)[0] + m.group(0)[1:].lower(), text)
            opened = True
            text = italic_capitals(text)
        text = smart_quotes(text, review)
        if block['page']:
            lines += [f"@page {block['page']}", '']
        if block['display'] and '\n' in text:
            lines += ['@verse', *text.split('\n'), '@end', '']
        else:
            lines += [text, '']
    text = '\n'.join(lines)
    for patch in patches:
        if patch['section'] != slug:
            continue
        if text.count(patch['find']) != 1:
            raise SystemExit(f"{slug}: patch text found {text.count(patch['find'])} times: {patch['find']!r}")
        text = text.replace(patch['find'], patch['replace'])
        patch['applied'] = True
    return prefix, slug, text, review


def main():
    path = HERE / 'front-patches.json'
    patches = json.loads(path.read_text(encoding='utf-8')) if path.exists() else []
    pages = pdf_pages()
    for section in SECTIONS:
        prefix, slug, text, review = build(section, pages, patches)
        if '--show' in sys.argv:
            print(text)
            print('=' * 80)
        else:
            folder = SOURCE if '--publish' in sys.argv else RAW / 'front'
            folder.mkdir(parents=True, exist_ok=True)
            (folder / f'{prefix}-{slug}.txt').write_text(text, encoding='utf-8')
            print(f'{prefix}-{slug}: {len(text.split())} words, {text.count("@page")} pages' + (f', to check by eye: {review}' if review else ''))
    for patch in patches:
        if not patch.get('applied'):
            print(f"UNUSED PATCH {patch['section']}: {patch['find']!r}")


if __name__ == '__main__':
    main()
