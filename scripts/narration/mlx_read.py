#!/usr/bin/env python3
"""Reads a text aloud with a voice model that runs through mlx-audio, one short piece at a time.

It runs in its own Python, apart from the one generate.py uses, so the two sets of packages cannot disturb each other:

    uv venv content/raw/narration/.venv-mlx --python 3.12
    uv pip install --python content/raw/narration/.venv-mlx/bin/python "mlx-audio>=0.6.1"
    content/raw/narration/.venv-mlx/bin/python scripts/narration/mlx_read.py \\
        --model mlx-community/Ming-3.0-tts-0.5B-bf16 --voice UK_George --out some/folder < text.txt

A model's weights come from Hugging Face the first time it is named. The text arrives on standard input. It is cut
at sentence ends into pieces of about --words words, because these models skip or invent words on long passages,
and each piece is written to the folder as 0001.wav, 0002.wav, and so on. pieces.json beside them says which
pieces end a paragraph, so the caller can set the right pause after each. The model loads once for all of them.
"""
import argparse
import json
import pathlib
import re
import sys
import time


def pieces(text, limit):
    """Sentences gathered into pieces of at most `limit` words, never across a paragraph break. A longer sentence stands alone."""
    out = []
    for paragraph in [p.strip() for p in re.split(r'\n\s*\n', text) if p.strip()]:
        sentences = re.findall(r'.+?(?:[.!?]["”’)]*(?=\s|$)|$)', ' '.join(paragraph.split()))
        sentences = [s.strip() for s in sentences if s.strip()]
        held, count = [], 0
        for sentence in sentences:
            words = len(sentence.split())
            if held and count + words > limit:
                out.append(dict(text=' '.join(held), ends_paragraph=False))
                held, count = [], 0
            held.append(sentence)
            count += words
        if held:
            out.append(dict(text=' '.join(held), ends_paragraph=True))
    return out


def main():
    parser = argparse.ArgumentParser(description='Read standard input aloud, piece by piece, with an mlx-audio voice model.')
    parser.add_argument('--model', required=True)
    parser.add_argument('--out', required=True, help='folder for the numbered sound files')
    parser.add_argument('--voice')
    parser.add_argument('--instruct')
    parser.add_argument('--ref_audio')
    parser.add_argument('--ref_text')
    parser.add_argument('--words', type=int, default=40)
    args = parser.parse_args()

    out = pathlib.Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    listed = pieces(sys.stdin.read(), args.words)
    if not listed:
        sys.exit('no text on standard input')

    from mlx_audio.tts.generate import generate_audio
    from mlx_audio.tts.utils import load_model

    started = time.time()
    model = load_model(model_path=args.model)
    loaded = time.time() - started
    extra = {k: v for k, v in dict(voice=args.voice, instruct=args.instruct, ref_audio=args.ref_audio, ref_text=args.ref_text).items() if v}
    for number, piece in enumerate(listed, 1):
        prefix = f'{number:04d}'
        generate_audio(text=piece['text'], model=model, output_path=str(out), file_prefix=prefix, audio_format='wav',
                       join_audio=True, verbose=False, **extra)
        made = sorted(out.glob(f'{prefix}*.wav'))
        if not made:
            sys.exit(f'the model wrote no sound for piece {number}: {piece["text"][:80]!r}')
        # One file per piece, under the plain number.
        made[0].rename(out / f'{prefix}.wav')
        for spare in made[1:]:
            spare.unlink()
        piece['file'] = f'{prefix}.wav'
    (out / 'pieces.json').write_text(json.dumps(dict(model=args.model, load_seconds=round(loaded, 1),
                                                     read_seconds=round(time.time() - started - loaded, 1), pieces=listed), indent=2))


if __name__ == '__main__':
    main()
