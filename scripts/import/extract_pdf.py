#!/usr/bin/env python3
"""Extracts line-for-line text from the 12step.org PDF into content/raw/12step/layout.txt.

    pip install pypdf
    python3 scripts/import/extract_pdf.py

Layout mode keeps the printed line breaks, paragraph indents, and page numbers that
merge_witnesses.py relies on. Each PDF page is written after a form feed and a "=== PDF n" line.
"""
import pathlib

from pypdf import PdfReader

FOLDER = pathlib.Path(__file__).resolve().parents[2] / 'content' / 'raw' / '12step'

reader = PdfReader(str(FOLDER / 'BigBook.pdf'))
with open(FOLDER / 'layout.txt', 'w', encoding='utf-8') as out:
    for index, page in enumerate(reader.pages):
        out.write(f'\f=== PDF {index}\n{page.extract_text(extraction_mode="layout")}\n')
print(f'wrote {len(reader.pages)} pages to {FOLDER / "layout.txt"}')
