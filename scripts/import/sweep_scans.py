#!/usr/bin/env python3
"""Asks both scans about every stretch of the text, so audit_scans.py can compare all of it.

The referee looked only where the transcriptions disagree. This walks the whole of content/source/,
one phrase every eighty characters or so, and stores what each scan prints around it. The Internet
Archive's full-text search returns about forty-five characters either side of a phrase, so
neighbouring answers overlap and together cover the page.

    python3 scripts/import/sweep_scans.py                  # everything, three lookups at a time
    python3 scripts/import/sweep_scans.py --pages 1 16     # a range of printed pages
    python3 scripts/import/sweep_scans.py --files 00       # only source files whose name starts so
    python3 scripts/import/sweep_scans.py --source content/raw/front   # text that is not in content/source/ yet
    python3 scripts/import/sweep_scans.py --gaps           # ask again, with other phrases, about what the audit could not find
    python3 scripts/import/sweep_scans.py --plan           # count the lookups and stop

Answers go to content/raw/ia-sweep/*.jsonl, one line per lookup. It can be stopped and started again:
lookups already answered there or in ia-cache.json are skipped. Run audit_scans.py afterwards.
"""
import json
import os
import pathlib
import queue
import re
import sys
import threading
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / 'content' / 'raw'
SWEEP = RAW / 'ia-sweep'
SCANS = ['alcoholicsanonym1955vari', 'alcoholicsanonym0000vari_x2p4']
STEP = 80      # characters between the starts of two phrases
WORDS = 6      # words in a phrase. Fewer when a stretch has no run that long.
AGENT = 'Mozilla/5.0 one-page-at-a-time-import/0.1'


def option(name, count):
    if name not in sys.argv:
        return None
    at = sys.argv.index(name)
    return sys.argv[at + 1:at + 1 + count]


def phrases(text):
    """Runs of plain words through one paragraph, about STEP characters apart."""
    tokens = [(match.start(), match.group()) for match in re.finditer(r'\S+', text)]
    bare = [re.sub(r'^[^A-Za-z]+|[^A-Za-z]+$', '', token) for _, token in tokens]
    plain = [bool(word) and word.isalpha() and word.isascii() for word in bare]
    out, at, edge = [], 0, 0
    while at < len(tokens):
        if tokens[at][0] < edge:
            at += 1
            continue
        chosen = None
        # The first run of WORDS plain words from here, or the longest shorter one within reach.
        for start in range(at, min(len(tokens), at + 14)):
            run = 0
            while start + run < len(tokens) and run < WORDS and plain[start + run]:
                run += 1
            if run == WORDS or (run >= 4 and (chosen is None or run > chosen[1])):
                chosen = (start, run)
                if run == WORDS:
                    break
        if chosen is None:
            at += 6
            continue
        start, run = chosen
        out.append(' '.join(bare[start:start + run]))
        edge = tokens[start][0] + STEP
        at = start + 1
    return out


def plan():
    pages = option('--pages', 2)
    first, last = (int(pages[0]), int(pages[1])) if pages else (None, None)
    prefix = (option('--files', 1) or [''])[0]
    wanted, page = [], None
    folder = ROOT / (option('--source', 1) or ['content/source'])[0]
    for path in sorted(folder.glob('*.txt')):
        if not path.name.startswith(prefix):
            continue
        mode = 'text'
        for line in path.read_text(encoding='utf-8').split('\n'):
            if line.startswith('@page'):
                page = line.split()[1]
            elif line.startswith('@table') or line.startswith('@verse'):
                mode = 'set'
            elif line.startswith('@end'):
                mode = 'text'
            elif line.startswith('@') or line.startswith('#') or not line.strip():
                continue
            elif first is not None and not (page and page.isdigit() and first <= int(page) <= last):  # a range of numbered pages
                continue
            elif mode == 'text':
                wanted += [(page, phrase) for phrase in phrases(line.replace('_', ''))]
            else:  # table rows and verse lines are short, so each is asked for whole where it can be
                cells = [cell.strip() for cell in line.split('|')]
                wanted += [(page, phrase) for cell in cells for phrase in phrases(cell.replace('_', ''))[:1]]
    return wanted


def gap_plan():
    """More phrases for the stretches audit_scans.py could not find in a scan: denser, and starting a little before each."""
    elsewhere = option('--source', 1)
    audit = json.loads((RAW / ('scan-audit.json' if not elsewhere else f'scan-audit-{pathlib.Path(elsewhere[0]).name}.json')).read_text(encoding='utf-8'))
    wanted = []
    for gap in audit.get('gaps', []):
        tokens = [re.sub(r'^[^A-Za-z]+|[^A-Za-z]+$', '', token) for token in gap['text'].split()]
        plain = [bool(word) and word.isalpha() and word.isascii() for word in tokens]
        found = 0
        for size in (5, 4, 6, 3):  # other lengths than the first pass used, so the phrases are new
            for start in range(0, len(tokens) - size + 1, 2):
                if all(plain[start:start + size]) and found < 6:
                    wanted.append((gap['scan'], str(gap['page']), ' '.join(tokens[start:start + size])))
                    found += 1
    return wanted


def known():
    done = set()
    cache = RAW / 'ia-cache.json'
    if cache.exists():
        done.update(json.loads(cache.read_text(encoding='utf-8')))
    for path in SWEEP.glob('*.jsonl'):
        for line in path.read_text(encoding='utf-8').split('\n'):
            if line.strip():
                done.add(json.loads(line)['key'])
    return done


def ask(scan, phrase):
    params = {'service_backend': 'fts', 'user_query': f'"{phrase}" AND identifier:{scan}', 'hits_per_page': '5', 'page': '1'}
    request = urllib.request.Request('https://archive.org/services/search/beta/page_production/?' + urllib.parse.urlencode(params),
                                     headers={'User-Agent': AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        body = json.loads(response.read().decode('utf-8', 'replace'))
    hits = body.get('response', {}).get('body', {}).get('hits', {}).get('hits', [])
    return [text for hit in hits for text in hit.get('highlight', {}).get('text', [])]


def worker(number, tasks, counts, lock):
    # One file per worker of each run, so two sweeps at once never write to the same file.
    with (SWEEP / f'run-{os.getpid()}-{number}.jsonl').open('a', encoding='utf-8') as out:
        while True:
            try:
                scan, page, phrase = tasks.get_nowait()
            except queue.Empty:
                return
            answer = None
            for wait in (5, 15, 30, 60, None):
                try:
                    answer = ask(scan, phrase)
                    break
                except Exception as error:  # the search service times out now and then
                    if wait is None:
                        print(f'  gave up on {phrase!r} in {scan}: {error}', flush=True)
                    else:
                        time.sleep(wait)
            with lock:
                if answer is None:
                    counts['failed'] += 1
                else:
                    out.write(json.dumps(dict(key=f'{scan}|{phrase}', page=page, fragments=answer), ensure_ascii=False) + '\n')
                    out.flush()
                    counts['done'] += 1
                    counts['empty'] += not answer
                total = counts['done'] + counts['failed']
                if total % 100 == 0:
                    rate = total / max(1e-9, time.time() - counts['started'])
                    print(f"{total} of {counts['all']} asked, {counts['empty']} with no answer, {counts['failed']} failed, "
                          f"about {int((counts['all'] - total) / max(rate, 1e-9) / 60)} minutes left", flush=True)
            time.sleep(0.25)


def main():
    SWEEP.mkdir(parents=True, exist_ok=True)
    done = known()
    tasks = queue.Queue()
    if '--gaps' in sys.argv:
        wanted = gap_plan()
        pairs = [(scan, page, phrase) for scan, page, phrase in wanted]
    else:
        wanted = plan()
        pairs = [(scan, page, phrase) for scan in SCANS for page, phrase in wanted]
    for scan, page, phrase in pairs:
        if f'{scan}|{phrase}' not in done:
            done.add(f'{scan}|{phrase}')
            tasks.put((scan, page, phrase))
    print(f'{len(wanted)} phrases, {tasks.qsize()} lookups still to make', flush=True)
    if '--plan' in sys.argv or tasks.empty():
        return
    counts = dict(done=0, failed=0, empty=0, all=tasks.qsize(), started=time.time())
    lock = threading.Lock()
    threads = [threading.Thread(target=worker, args=(n, tasks, counts, lock)) for n in range(int((option('--workers', 1) or ['3'])[0]))]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    print(f"finished: {counts['done']} answered ({counts['empty']} with nothing found), {counts['failed']} failed", flush=True)


if __name__ == '__main__':
    main()
