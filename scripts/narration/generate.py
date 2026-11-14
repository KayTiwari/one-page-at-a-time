#!/usr/bin/env python3
"""Records a section of the book with an open voice model, and keeps the time of every word.

The model is Kokoro (Apache 2.0), run on this machine. Set it up once, in a folder git ignores:

    mkdir -p content/raw/narration && cd content/raw/narration
    uv venv --python 3.12 .venv
    uv pip install --python .venv/bin/python kokoro soundfile faster-whisper \\
        "en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"

Then, from the repo root:

    content/raw/narration/.venv/bin/python -I scripts/narration/generate.py bills-story heart
    content/raw/narration/.venv/bin/python -I scripts/narration/generate.py bills-story heart --check

The first writes one sound file for each passage to public/narration/<voice>/<block id>.m4a, the word times to
public/narration/<voice>/<section id>.json, and the list of what is recorded to src/core/narration/recordings.json.
--check plays each passage to a speech recognizer and prints the passages where it heard other words.
--only 1.1,1.2 records just those passages. --force records again what is already kept in content/raw/narration/out/.

`npm run content:check` holds every recording to the text it was made from, so a passage whose words change
must be recorded again.
"""
import argparse
import difflib
import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import sys

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parents[2]
GENERATED = ROOT / 'src' / 'core' / 'content' / 'generated'
WORK = ROOT / 'content' / 'raw' / 'narration' / 'out'
PUBLIC = ROOT / 'public' / 'narration'
MANIFEST = ROOT / 'src' / 'core' / 'narration' / 'recordings.json'
RATE = 24000

# `pace` is the model's speed setting that makes the voice read at about 160 words a minute, an audiobook's pace.
# Played at 2x that is about 320 words a minute, which a listener can still follow.
VOICES = {
    'heart': dict(model='af_heart', pace=0.85, name='Heart'),
    'michael': dict(model='am_michael', pace=0.95, name='Michael'),
}
SAMPLE = 'Rarely have we seen a person fail who has thoroughly followed our path.'

LEAD = 0.08   # seconds of quiet kept before the first word
TAIL = 0.25   # and after the last
# The quiet to leave where the model was given the text in pieces, by how the earlier piece ends.
JOIN = [(r'[.!?…]["”’)\]]*$', 0.6), (r'[,;:—]["”’)\]]*$', 0.3), (r'', 0.45)]
STRIP = r'[.,;:!?…]+["”’\')\]]*$'


def digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()[:12]


def synthesize(pipeline, text, voice):
    """The sound of `text` and its tokens as (text, start, end), in seconds. A token the model did not time has None."""
    parts, tokens, at, before = [], [], 0.0, None
    for result in pipeline(text, voice=voice['model'], speed=voice['pace'], split_pattern=r'\n+'):
        audio = result.audio.numpy().astype(np.float32)
        timed = [t for t in result.tokens or [] if t.start_ts is not None]
        if before is not None and timed:
            want = next(seconds for pattern, seconds in JOIN if re.search(pattern, before['text'].strip()))
            gap = before['quiet'] + timed[0].start_ts
            if gap < want:
                parts.append(np.zeros(int((want - gap) * RATE), dtype=np.float32))
                at += len(parts[-1]) / RATE
        for token in result.tokens or []:
            tokens.append((token.text, bool(token.whitespace), None if token.start_ts is None else at + token.start_ts,
                           None if token.end_ts is None else at + token.end_ts))
        parts.append(audio)
        at += len(audio) / RATE
        if timed:
            before = dict(text=result.graphemes, quiet=len(audio) / RATE - timed[-1].end_ts)
    return np.concatenate(parts), tokens


def word_times(text, tokens):
    """Each word of `text` as [start, end, seconds in, seconds out]. Offsets are into `text`. An em-dash parts two words."""
    rebuilt, owner = [], []
    for index, (token, space, _, _) in enumerate(tokens):
        rebuilt.extend(token)
        owner.extend([index] * len(token))
        if space:
            rebuilt.append(' ')
            owner.append(-1)
    plain = re.sub(r'\s', ' ', text)
    token_at = [-1] * len(plain)
    for a, b, size in difflib.SequenceMatcher(None, plain, ''.join(rebuilt), autojunk=False).get_matching_blocks():
        for k in range(size):
            token_at[a + k] = owner[b + k]
    words = []
    for match in re.finditer(r'[^\s—]+', plain):
        word = match.group()
        end = match.start() + (len(re.sub(STRIP, '', word)) or len(word))
        ids = sorted({token_at[i] for i in range(match.start(), match.end()) if token_at[i] >= 0})
        spoken = [tokens[i] for i in ids if tokens[i][2] is not None and re.search(r'\w', tokens[i][0])]
        words.append([match.start(), end, min(t[2] for t in spoken) if spoken else None, max(t[3] for t in spoken) if spoken else None])
    # A word the model gave no time takes the gap between its neighbors.
    for index, word in enumerate(words):
        if word[2] is None:
            earlier = next((w[3] for w in reversed(words[:index]) if w[3] is not None), 0.0)
            later = next((w[2] for w in words[index + 1:] if w[2] is not None), earlier)
            word[2], word[3] = earlier, max(earlier, later)
    return words


def record(pipeline, text, voice):
    """A passage's sound, trimmed to a short quiet at each end, and its word times."""
    audio, tokens = synthesize(pipeline, text, voice)
    words = word_times(text, tokens)
    if not words:
        raise SystemExit(f'no words in {text[:40]!r}')
    cut = max(0.0, words[0][2] - LEAD)
    stop = min(len(audio) / RATE, words[-1][3] + TAIL)
    audio = audio[int(cut * RATE):int(stop * RATE)]
    short = int((words[-1][3] + TAIL - cut) * RATE) - len(audio)
    if short > 0:
        audio = np.concatenate([audio, np.zeros(short, dtype=np.float32)])
    for word in words:
        word[2], word[3] = round(word[2] - cut, 3), round(word[3] - cut, 3)
    return audio, words


def loudness(sounds):
    """One gain for the whole voice: speech at about -20 dB, and no peak above -1.5 dB."""
    frames = np.concatenate([s[:len(s) // 240 * 240].reshape(-1, 240) for s in sounds])
    level = np.sqrt((frames ** 2).mean(axis=1))
    speech = level[level > level.max() * 0.05]
    gain = 0.1 / np.sqrt((speech ** 2).mean())
    peak = max(float(np.abs(s).max()) for s in sounds)
    return min(gain, 0.84 / peak)


def encode(audio, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    wav = path.with_suffix('.tmp.wav')
    sf.write(wav, audio, RATE, subtype='PCM_16')
    if shutil.which('afconvert'):
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '48000', str(wav), str(path)], check=True)
    else:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-c:a', 'aac', '-b:a', '48k', str(path)], check=True)
    wav.unlink()


def normal(text):
    text = text.lower().replace('’', "'").replace('—', ' ').replace('-', ' ')
    return re.sub(r"[^a-z0-9' ]+", ' ', text).split()


def heard_wrong(reference, heard):
    """The share of the reference's words a listener got wrong, and the stretches that differ."""
    ref, hyp = normal(reference), normal(heard)
    matcher = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
    wrong, notes = 0, []
    for tag, a0, a1, b0, b1 in matcher.get_opcodes():
        if tag == 'equal':
            continue
        wrong += max(a1 - a0, b1 - b0)
        notes.append(f"{' '.join(ref[a0:a1]) or '(nothing)'} -> {' '.join(hyp[b0:b1]) or '(nothing)'}")
    return wrong / max(1, len(ref)), notes


def main():
    parser = argparse.ArgumentParser(description='Record a section of the book with a voice model.')
    parser.add_argument('section')
    parser.add_argument('voice', choices=sorted(VOICES))
    parser.add_argument('--only', default='')
    parser.add_argument('--force', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    voice = VOICES[args.voice]
    sections = [json.loads(path.read_text()) for path in sorted(GENERATED.glob('*.json'))]
    section = next((s for s in sections if s['id'] == args.section), None)
    if not section:
        raise SystemExit(f"no section {args.section!r}. There are: {', '.join(s['id'] for s in sections)}")
    only = set(filter(None, args.only.split(',')))
    blocks = [b for b in section['blocks'] if not only or b['id'] in only]
    kept = WORK / args.voice
    kept.mkdir(parents=True, exist_ok=True)

    if args.check:
        from faster_whisper import WhisperModel
        listener = WhisperModel('base.en', device='cpu', compute_type='int8')
        total, missed = 0, 0
        for block in blocks:
            audio, _ = sf.read(kept / f"{block['id']}.wav", dtype='float32')
            # The recognizer wants 16,000 samples a second.
            audio16 = np.interp(np.arange(0, len(audio), 1.5), np.arange(len(audio)), audio).astype(np.float32)
            segments, _ = listener.transcribe(audio16, beam_size=5, condition_on_previous_text=False)
            share, notes = heard_wrong(block['text'], ' '.join(s.text.strip() for s in segments))
            count = len(normal(block['text']))
            total += count
            missed += share * count
            if notes:
                print(f"{block['id']:>7}  {share * 100:5.1f}%  {' | '.join(notes)}")
        print(f"\n{args.voice}, {section['id']}: {missed / max(1, total) * 100:.1f}% of {total} words heard as something else")
        return

    from kokoro import KPipeline
    pipeline = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')
    made = 0
    for block in blocks:
        wav, times = kept / f"{block['id']}.wav", kept / f"{block['id']}.json"
        mark = dict(hash=digest(block['text']), model=voice['model'], pace=voice['pace'])
        if not args.force and wav.exists() and times.exists() and json.loads(times.read_text())['mark'] == mark:
            continue
        audio, words = record(pipeline, block['text'], voice)
        sf.write(wav, audio, RATE)
        times.write_text(json.dumps(dict(mark=mark, words=words)))
        made += 1
        print(f"{block['id']:>7}  {len(audio) / RATE:6.1f} s  {len(words):4} words", flush=True)
    sample = kept / 'sample.wav'
    if args.force or not sample.exists():
        sf.write(sample, record(pipeline, SAMPLE, voice)[0], RATE)

    # Publish the whole section, with one gain for the voice.
    every = [b for b in section['blocks'] if (kept / f"{b['id']}.wav").exists()]
    sounds = {b['id']: sf.read(kept / f"{b['id']}.wav", dtype='float32')[0] for b in every}
    gain = loudness(list(sounds.values()))
    out = PUBLIC / args.voice
    timings, seconds = {}, 0.0
    for block in every:
        kept_times = json.loads((kept / f"{block['id']}.json").read_text())
        if kept_times['mark']['hash'] != digest(block['text']):
            raise SystemExit(f"{block['id']} was recorded from other words. Run again with --only {block['id']}.")
        encode(sounds[block['id']] * gain, out / f"{block['id']}.m4a")
        duration = len(sounds[block['id']]) / RATE
        seconds += duration
        timings[block['id']] = dict(
            hash=kept_times['mark']['hash'], ms=round(duration * 1000),
            # start, end, milliseconds in, milliseconds out, for each word in turn
            words=[n for s, e, t0, t1 in kept_times['words'] for n in (s, e, round(t0 * 1000), round(t1 * 1000))])
    encode(sf.read(sample, dtype='float32')[0] * gain, out / 'sample.m4a')
    (out / f"{section['id']}.json").write_text(json.dumps(dict(voice=args.voice, section=section['id'], blocks=timings), separators=(',', ':')))

    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else dict(voices={})
    entry = manifest['voices'].setdefault(args.voice, dict(name=voice['name'], sections={}))
    entry.update(name=voice['name'])
    entry['sections'][section['id']] = dict(passages=len(every), of=len(section['blocks']), seconds=round(seconds))
    MANIFEST.write_text(json.dumps(manifest, indent=2) + '\n')
    size = sum(path.stat().st_size for path in out.glob('*.m4a')) / 1e6
    print(f"\n{args.voice}, {section['id']}: {made} recorded now, {len(every)} of {len(section['blocks'])} passages published, "
          f"{seconds / 60:.1f} minutes, {size:.1f} MB in {out.relative_to(ROOT)}")


if __name__ == '__main__':
    sys.exit(main())
