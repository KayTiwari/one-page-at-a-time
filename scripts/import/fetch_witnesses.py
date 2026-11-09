#!/usr/bin/env python3
"""Downloads the text witnesses into content/raw/ (gitignored). Existing files are kept, so it is safe to re-run.

    python3 scripts/import/fetch_witnesses.py sobrietyclock 12step anonpress

sobrietyclock: page-by-page HTML, pages 1 to 164.
12step:        a 2000 digital reconstruction of the 1955 second edition, one PDF.
anonpress:     page-by-page HTML with italics. The server answers slowly, so this one takes hours.
"""
import pathlib
import sys
import time
import urllib.request

RAW = pathlib.Path(__file__).resolve().parents[2] / 'content' / 'raw'
AGENT = 'one-page-at-a-time-import/0.1'
PAGES = range(1, 165)
WITNESSES = {
    'sobrietyclock': dict(url='https://sobrietyclock.com/origins/p/{n}', file='p{n}.html', delay=0.6, timeout=40),
    '12step': dict(url='https://12step.org/docs/BigBook.pdf', file='BigBook.pdf', delay=0, timeout=120),
    'anonpress': dict(url='https://anonpress.org/bb/Page_{n}.htm', file='p{n}.html', delay=4, timeout=300),
}


def fetch(url, path, timeout):
    request = urllib.request.Request(url, headers={'User-Agent': AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        data = response.read()
    path.write_bytes(data)
    return len(data)


def run(name):
    spec = WITNESSES[name]
    folder = RAW / name
    folder.mkdir(parents=True, exist_ok=True)
    targets = PAGES if '{n}' in spec['url'] else [None]
    for n in targets:
        path = folder / spec['file'].format(n=n)
        if path.exists() and path.stat().st_size > 500:
            continue
        for attempt in range(3):
            try:
                size = fetch(spec['url'].format(n=n), path, spec['timeout'])
                print(f'{name} {path.name} {size} bytes', flush=True)
                break
            except Exception as error:  # network errors are retried, then reported
                print(f'{name} {path.name} attempt {attempt + 1} failed: {error}', flush=True)
                time.sleep(10)
        time.sleep(spec['delay'])


if __name__ == '__main__':
    for name in sys.argv[1:] or ['sobrietyclock', '12step']:
        run(name)
