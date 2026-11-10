#!/usr/bin/env python3
"""Reads a stretch of a scan forward from a starting phrase, one search answer at a time.

The Internet Archive's full-text search returns about forty-five characters after a phrase. This asks
for a phrase, keeps what follows it, takes the next phrase from the end of that, and goes on. It is how
text that no transcription has, such as a footnote or a dropped line, is read from a scan that can only
be borrowed. What comes back is the scan's character recognition, slips and running heads included.

    python3 scripts/import/read_scan.py later "This refers to" --steps 12
    python3 scripts/import/read_scan.py early "Fully explained" --until "ALCOHOLICS ANONYMOUS"

`early` is alcoholicsanonym1955vari and `later` is alcoholicsanonym0000vari_x2p4. Answers are kept in
content/raw/ia-sweep/read.jsonl, so reading the same stretch again costs nothing.
"""
import json
import pathlib
import re
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sweep_scans  # noqa: E402

SCAN = {'early': sweep_scans.SCANS[0], 'later': sweep_scans.SCANS[1]}
STORE = sweep_scans.SWEEP / 'read.jsonl'
answers = {}


def ask(scan, phrase):
    key = f'{scan}|{phrase}'
    if not answers and STORE.exists():
        for line in STORE.read_text(encoding='utf-8').split('\n'):
            if line.strip():
                row = json.loads(line)
                answers[row['key']] = row['fragments']
    if key not in answers:
        found = None
        for wait in (5, 15, 30, None):
            try:
                found = sweep_scans.ask(scan, phrase)
                break
            except Exception:  # the search service times out now and then
                if wait is None:
                    raise
                time.sleep(wait)
        answers[key] = found
        sweep_scans.SWEEP.mkdir(parents=True, exist_ok=True)
        with STORE.open('a', encoding='utf-8') as out:
            out.write(json.dumps(dict(key=key, fragments=found), ensure_ascii=False) + '\n')
        time.sleep(0.3)
    return answers[key]


def tidy(text):
    return re.sub(r'\s+', ' ', text.replace('{{{', '').replace('}}}', ''))


def searchable(token):
    """A word as the scan prints it, without the marks that mean something to the search syntax."""
    word = re.sub(r'[+\-&|!(){}\[\]^"~*?:\\/“”]', ' ', token).strip()
    return word if re.search(r'[A-Za-z0-9]', word) and ' ' not in word else ''


def last_phrase(text, skip=0):
    """The last run of three to five searchable words in the text, with the offset just past it. `skip` passes over later runs."""
    tokens = [(m.start(), m.end(), searchable(m.group())) for m in re.finditer(r'\S+', text)]
    end = len(tokens)
    while end > 0:
        start = end
        while start > 0 and tokens[start - 1][2] and end - start < 5:
            start -= 1
        if end - start >= 3:
            if skip == 0:
                return ' '.join(word for _, _, word in tokens[start:end]), tokens[end - 1][1]
            skip -= 1
            end -= 1
        else:
            end = start - 1 if start < end else end - 1
    return None, None


def read_forward(scan, start, steps=20, until=None, say=None):
    text = start
    stalled = 0
    for _ in range(steps):
        grown = False
        for skip in range(4):  # when the newest words give no answer, try a phrase a little further back
            phrase, at = last_phrase(text, skip)
            if not phrase:
                break
            before = re.sub(r'[^a-z]', '', text[:at - len(phrase)].lower())[-40:]
            best, score = None, -1
            for fragment in ask(scan, phrase):
                match = re.search(r'\{\{\{(.*?)\}\}\}(.*)$', fragment, re.S)
                if not match:
                    continue
                lead = re.sub(r'[^a-z]', '', tidy(fragment[:match.start()]).lower())[-40:]
                same = sum(1 for a, b in zip(reversed(lead), reversed(before)) if a == b)  # tells one place from another
                if same > score:
                    best, score = tidy(match.group(2)), same
            if best is None:
                continue
            # The answer's last word may be cut short, so it waits for the next answer.
            tail = best.rsplit(' ', 1)[0] if ' ' in best.strip() else best
            candidate = text[:at] + tail
            if len(candidate) > len(text) + 3:
                text, grown = candidate, True
                break
        if say:
            say(text)
        if until and until.lower() in text.lower():
            break
        stalled = 0 if grown else stalled + 1
        if stalled:
            break
    return text


if __name__ == '__main__':
    args = [a for a in sys.argv[1:]]
    steps = int(args[args.index('--steps') + 1]) if '--steps' in args else 20
    until = args[args.index('--until') + 1] if '--until' in args else None
    words = [a for i, a in enumerate(args[1:], 1) if not a.startswith('--') and args[i - 1] not in ('--steps', '--until')]
    print(read_forward(SCAN[args[0]], ' '.join(words), steps, until))
