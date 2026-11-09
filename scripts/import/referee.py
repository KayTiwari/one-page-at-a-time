#!/usr/bin/env python3
"""Checks undecided conflicts from merge_witnesses.py against scans of the 1955 printing.

The Internet Archive's full-text search returns the scanned text around a phrase, punctuation
included, even for books that can only be borrowed. For each conflict this script searches both
scans for agreed words on either side of the place where the witnesses differ, then looks for
A's reading and B's reading in what comes back.

    python3 scripts/import/referee.py            # query, then print verdicts
    python3 scripts/import/referee.py --apply    # also record clear verdicts in patches.json and accepted.json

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


def main(argv):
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
