#!/usr/bin/env python3
"""Checks undecided conflicts from merge_witnesses.py against scans of the 1955 printing.

The Internet Archive's full-text search returns the scanned text around a phrase, punctuation
included, even for books that can only be borrowed. For each conflict this script searches both
scans for agreed words on either side of the place where the witnesses differ, then looks for
A's reading and B's reading in what comes back.

    python3 scripts/import/referee.py            # query, then print verdicts
    python3 scripts/import/referee.py --apply    # also record clear verdicts in patches.json and accepted.json
    python3 scripts/import/referee.py --pages    # check where each printed page starts, from content/source/

Run merge_witnesses.py first, and again after --apply. Answers are cached in content/raw/ia-cache.json.
"""
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / 'content' / 'raw'
HERE = pathlib.Path(__file__).resolve().parent
SCANS = ['alcoholicsanonym1955vari', 'alcoholicsanonym0000vari_x2p4']
REFEREED = ('word', 'punct', 'space', 'dash', 'case')
CACHE = RAW / 'ia-cache.json'
cache = json.loads(CACHE.read_text(encoding='utf-8')) if CACHE.exists() else {}


def fragments(scan, phrase):
    """The scan's text around each place the phrase occurs."""
    key = f'{scan}|{phrase}'
    if key not in cache:
        params = {'service_backend': 'fts', 'user_query': f'"{phrase}" AND identifier:{scan}', 'hits_per_page': '5', 'page': '1'}
        url = 'https://archive.org/services/search/beta/page_production/?' + urllib.parse.urlencode(params)
        request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 one-page-at-a-time-import/0.1'})
        found = None
        for attempt in range(3):
            try:
                with urllib.request.urlopen(request, timeout=60) as response:
                    body = json.loads(response.read().decode('utf-8', 'replace'))
                hits = body.get('response', {}).get('body', {}).get('hits', {}).get('hits', [])
                found = [text for hit in hits for text in hit.get('highlight', {}).get('text', [])]
                break
            except Exception as error:  # the search service sometimes times out
                print(f'  retry {attempt + 1} for {phrase!r}: {error}', flush=True)
                time.sleep(5)
        if found is None:
            return []
        cache[key] = found
        CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=0), encoding='utf-8')
        time.sleep(0.4)
    return cache[key]


def tidy(text):
    text = text.replace('{{{', '').replace('}}}', '').replace('\n', ' ')
    for sign in '¶‖/':
        text = text.replace(sign, ' ')
    text = text.replace('“', '"').replace('”', '"').replace('‘', "'").replace('’', "'")
    text = re.sub(r'¬\s*', '', text)  # a line-end hyphen in the scan text
    text = re.sub(r'\s*(?:[—–]|--)\s*', '—', text)
    return re.sub(r'\s+', ' ', text).strip()


def comparable(kind, text):
    text = tidy(text)
    if kind == 'word':
        return ''.join(ch for ch in text.lower() if ch.isalnum())
    if kind == 'case':
        return re.sub(r' +', ' ', re.sub(r'[^A-Za-z0-9 ]', '', text))
    return text.lower()


def judge(item):
    """Returns (verdict, evidence). The verdict is 'A', 'B', or 'unclear'."""
    seen, votes = [], {'A': [], 'B': []}
    for phrase in (item.get('left'), item.get('right')):
        if not phrase:
            continue
        for scan in SCANS:
            for fragment in fragments(scan, phrase):
                seen.append(tidy(fragment))
                text = comparable(item['kind'], fragment)
                for wide in (True, False):
                    cand_a = comparable(item['kind'], item['cand_a' if wide else 'near_a'])
                    cand_b = comparable(item['kind'], item['cand_b' if wide else 'near_b'])
                    if not cand_a or not cand_b or cand_a == cand_b:
                        continue
                    has_a, has_b = cand_a in text, cand_b in text
                    if has_a != has_b:
                        votes['A' if has_a else 'B'].append(tidy(fragment))
                        break
    if votes['A'] and not votes['B']:
        return 'A', votes['A'][0]
    if votes['B'] and not votes['A']:
        return 'B', votes['B'][0]
    return 'unclear', ' || '.join(dict.fromkeys(seen)) or 'nothing found'


def overlap(x, y):
    """True when two patch texts share a run of three words."""
    words = x.split()
    return any(' '.join(words[i:i + 3]) in y for i in range(max(1, len(words) - 2)))


def page_starts():
    """Checks each page start in content/source/ against the running heads in the scans.

    The scanned text runs straight through the page tops, so a search for a page's first words
    comes back with the running head and page number just before them.
    """
    results = {}
    for path in sorted((ROOT / 'content' / 'source').glob('*.txt')):
        text = path.read_text(encoding='utf-8')
        title = re.search(r'^# [^|]*\| (.+)$', text, re.M).group(1)
        starts = [(int(m.group(1)), m.end()) for m in re.finditer(r'^@page (\d+)$', text, re.M)]
        for page, offset in starts[1:]:  # a chapter's first page has no running head
            body = re.sub(r'^@.*$', ' ', text[offset:offset + 900], flags=re.M).replace('_', '')
            tokens = body.split()[:26]
            bare = [re.sub(r'^[^A-Za-z]+|[^A-Za-z]+$', '', token) for token in tokens]
            phrase = None
            for skip in range(13):
                run = []
                for word in bare[skip:]:
                    if not word.isalpha():
                        break
                    run.append(word)
                if len(run) >= 4:
                    phrase = ' '.join(run[:6])
                    break
            ours = ''.join(ch for ch in ' '.join(tokens).lower() if ch.isalnum())
            # The head as printed: the page number beside ALCOHOLICS ANONYMOUS or the chapter title. Character
            # recognition often misreads the small number, so the head alone also counts, noted as such.
            name = r'\W*'.join(re.findall(r'[A-Z]+', title.upper()))
            last = re.findall(r'[A-Z]+', title.upper())[-1]  # a snippet can cut the title short
            numbered = re.compile(rf'\b{page}\s+ALCOHOLICS\s+ANONYMOUS\b|(?:{name}|{last})\s+{page}\b')
            unnumbered = re.compile(rf'ANONYMOUS|{name}')
            outcome, shown = 'no phrase', ''
            for scan in SCANS if phrase else []:
                for fragment in fragments(scan, phrase):
                    before, _, rest = fragment.partition('{{{')
                    shown = shown or tidy(fragment)
                    for pattern, verdict in ((numbered, 'confirmed'), (unnumbered, 'confirmed, number misread')):
                        heads = list(pattern.finditer(before))
                        if not heads:
                            continue
                        after = ''.join(ch for ch in tidy(before[heads[-1].end():] + rest).lower() if ch.isalnum())
                        if 0 <= after.find(ours[:24]) <= 14:
                            outcome, shown = verdict, tidy(fragment)
                        elif not outcome.startswith('confirmed'):
                            outcome = 'words differ'
                        break
                    else:
                        if not outcome.startswith('confirmed'):
                            outcome = 'head not seen'
                    if outcome.startswith('confirmed'):
                        break
                if outcome.startswith('confirmed'):
                    break
            results[page] = dict(chapter=title, phrase=phrase, outcome=outcome, scan=shown)
    (RAW / 'page-starts.json').write_text(json.dumps(results, ensure_ascii=False, indent=1), encoding='utf-8')
    counts = {}
    for item in results.values():
        counts[item['outcome']] = counts.get(item['outcome'], 0) + 1
    print(f'page starts checked: {len(results)}  ' + '  '.join(f'{k}: {v}' for k, v in sorted(counts.items())))
    for page, item in results.items():
        if not item['outcome'].startswith('confirmed'):
            print(f"  p{page} {item['outcome']}: {item['phrase']!r} -> {item['scan'][:150]}")


def main(argv):
    if '--pages' in argv:
        page_starts()
        return
    apply = '--apply' in argv
    report = json.loads((RAW / 'merge-report.json').read_text(encoding='utf-8'))
    patches = json.loads((HERE / 'patches.json').read_text(encoding='utf-8')) if (HERE / 'patches.json').exists() else []
    accepted = json.loads((HERE / 'accepted.json').read_text(encoding='utf-8')) if (HERE / 'accepted.json').exists() else {}
    added, counts, unclear = [], {'A': 0, 'B': 0, 'unclear': 0, 'B held': 0}, []
    for entry in report:
        for item in entry['conflicts']:
            if item['kind'] not in REFEREED or item['why']:
                continue
            verdict, evidence = judge(item)
            if verdict == 'A':
                accepted[item['key']] = f'A stands. 1955 scan: "{evidence}"'
            elif verdict == 'B':
                fix = item.get('fix')
                if not fix or item.get('caps_passage') or any(p['page'] == fix['page'] and overlap(fix['find'], p['find']) for p in added):
                    verdict = 'B held'  # needs a hand-written patch, or waits for the next round
                    unclear.append((entry['chapter'], item, verdict, evidence))
                else:
                    patch = dict(page=fix['page'], find=fix['find'], replace=fix['replace'], why=f'1955 scan: "{evidence}"')
                    added.append(patch)
            else:
                unclear.append((entry['chapter'], item, verdict, evidence))
            counts[verdict] += 1
    print(f"A stands: {counts['A']}   B is right: {counts['B']}   B right but held: {counts['B held']}   unclear: {counts['unclear']}")
    for chapter, item, verdict, evidence in unclear:
        print(f"\n[{verdict}] ch {chapter} p{item['page']} {item['kind']}: A {item['a']!r} | B {item['b']!r}")
        print(f"   A: {item['cand_a']!r}\n   B: {item['cand_b']!r}\n   C: {item.get('c')!r}\n   scan: {evidence}")
        if item.get('fix'):
            print(f"   fix: {json.dumps(item['fix'], ensure_ascii=False)}")
    if apply:
        (HERE / 'patches.json').write_text(json.dumps(patches + added, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        (HERE / 'accepted.json').write_text(json.dumps(accepted, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print(f'\nrecorded {len(added)} patches and {counts["A"]} accepted readings')


if __name__ == '__main__':
    main(sys.argv[1:])
