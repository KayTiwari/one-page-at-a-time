#!/usr/bin/env python3
"""Reads the same passages of Bill's Story in several voice models, for the owner to compare by ear.

Run it with the Python that generate.py uses (see that script for the setup), plus Phonon's runtime:

    uv pip install --python content/raw/narration/.venv/bin/python ptts
    content/raw/narration/.venv/bin/python -I scripts/narration/eartest.py

The free models that run through mlx-audio (Ming, ZONOS3-Mini, Qwen3-TTS, VoxCPM2) need a second Python, set up as
the first lines of mlx_read.py say. Their weights, about 8.7 GB in all, come from Hugging Face on first use.

Hosted models need a key in .env.local at the repo root (git ignores it). A model without a key is skipped,
and the page says so. Add a key and run the script again: it keeps what it has made and makes the rest.

    ELEVENLABS_API_KEY=...        a paid plan, which is what gives the right to publish the sound
    GEMINI_API_KEY=...            the paid tier
    FISH_API_KEY=...              with API credit: reads both Drama 3 and S3 Pro
    DASHSCOPE_API_KEY=...         Alibaba Model Studio, Singapore region
    DASHSCOPE_WORKSPACE_ID=...    the llm-... part of that workspace's API host

The request shapes were checked against each provider's documents on December 5, 2026 (docs/design.md has the
prices and what each says about publishing the sound). None has run against the real service yet.

Everything lands in content/raw/narration/eartest/. Serve that folder and open index.html.
--only kokoro-heart,phonon-hadley remakes just those voices. --force remakes everything asked for.
"""
import argparse
import base64
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import generate  # noqa: E402  (its Kokoro settings, loudness, and listener helpers)

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402

OUT = ROOT / 'content' / 'raw' / 'narration' / 'eartest'
AUDIO = OUT / 'audio'
SOURCE = ROOT / 'src' / 'core' / 'content' / 'generated' / '01-bills-story.json'
PAGE = pathlib.Path(__file__).resolve().parent / 'eartest.html'

# Three passages: one inward and dark, one with dialogue, one where the story turns.
CLIPS = [
    dict(id='despair', name='Alone', blocks=['8.1']),
    dict(id='visit', name='The visit', blocks=['9.1', '9.2', '9.3', '9.4']),
    dict(id='turning', name='Your own conception', blocks=['12.2', '12.3', '12.4']),
]

# How hosted models are asked to read. Gemini takes it as a spoken direction; the others get only the text.
DIRECTION = ('Read this as an audiobook narrator reading a memoir in the first person: calm, warm, and unhurried, '
             'with natural pauses between sentences. Do not perform the quotes as characters.')

VOICES = [
    dict(id='samantha', family='Device voice', name='Samantha', note='What every chapter but Bill\'s Story uses on this Mac today.',
         engine='say', voice='Samantha'),
    dict(id='kokoro-heart', family='Kokoro 82M', name='Heart', note='Open, Apache 2.0. In the app now for Bill\'s Story.',
         engine='kokoro', voice='heart'),
    dict(id='kokoro-michael', family='Kokoro 82M', name='Michael', note='Open, Apache 2.0. In the app now for Bill\'s Story.',
         engine='kokoro', voice='michael'),
    dict(id='phonon-hadley', family='Phonon 31M', name='Hadley', note='Open, Apache 2.0. Runs on this Mac, or in a browser.',
         engine='phonon', voice='Hadley'),
    dict(id='phonon-preston', family='Phonon 31M', name='Preston', note='Open, Apache 2.0. Runs on this Mac, or in a browser.',
         engine='phonon', voice='Preston'),
    # Free models that run on this Mac through mlx-audio (see mlx_read.py). Chosen on December 5, 2026 for licenses that
    # let the sound be published and for fitting in 8 GB. The American voices come first: the book is an American's.
    dict(id='ming-james', family='Ming-3.0-tts 0.5B', name='James', note='Free and open (MIT). Runs on this Mac. The one free model that scores well above Kokoro.',
         engine='mlx', model='mlx-community/Ming-3.0-tts-0.5B-bf16', words=30, voice='US_James'),
    dict(id='ming-emma', family='Ming-3.0-tts 0.5B', name='Emma', note='Free and open (MIT). Runs on this Mac. The one free model that scores well above Kokoro.',
         engine='mlx', model='mlx-community/Ming-3.0-tts-0.5B-bf16', words=30, voice='US_Emma'),
    dict(id='ming-george', family='Ming-3.0-tts 0.5B', name='George (British)', note='Free and open (MIT). Runs on this Mac. The one free model that scores well above Kokoro.',
         engine='mlx', model='mlx-community/Ming-3.0-tts-0.5B-bf16', words=30, voice='UK_George'),
    dict(id='zonos-wyatt', family='ZONOS3-Mini', name='Wyatt', note='Free and open (Apache 2.0). Runs on this Mac. New, with no independent score yet.',
         engine='mlx', model='mlx-community/ZONOS3-Mini', words=60, voice='wyatt'),
    dict(id='zonos-savannah', family='ZONOS3-Mini', name='Savannah', note='Free and open (Apache 2.0). Runs on this Mac. New, with no independent score yet.',
         engine='mlx', model='mlx-community/ZONOS3-Mini', words=60, voice='savannah'),
    dict(id='qwen3-ryan', family='Qwen3-TTS 0.6B', name='Ryan', note='Free and open (Apache 2.0). Runs on this Mac. Its hosted form scores below Kokoro.',
         engine='mlx', model='mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit', words=45, voice='Ryan'),
    dict(id='qwen3-aiden', family='Qwen3-TTS 0.6B', name='Aiden', note='Free and open (Apache 2.0). Runs on this Mac. Its hosted form scores below Kokoro.',
         engine='mlx', model='mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit', words=45, voice='Aiden'),
    dict(id='voxcpm-man', family='VoxCPM2', name='A described man', note='Free and open (Apache 2.0). Runs on this Mac. The voice is made from a description, then kept for every passage.',
         engine='mlx', model='mlx-community/VoxCPM2-4bit', words=45,
         design='A warm, unhurried American man in his fifties with a low, steady voice, reading a memoir aloud as an audiobook narrator'),
    dict(id='voxcpm-woman', family='VoxCPM2', name='A described woman', note='Free and open (Apache 2.0). Runs on this Mac. The voice is made from a description, then kept for every passage.',
         engine='mlx', model='mlx-community/VoxCPM2-4bit', words=45,
         design='A warm, calm American woman in her forties with a clear, gentle voice, reading a memoir aloud as an audiobook narrator'),
    # ElevenLabs retires Brian and Sarah on December 31, 2026 and names these two as their replacements.
    dict(id='eleven-sawyer', family='ElevenLabs Eleven v4', name='Sawyer', note='Hosted. Near the top of the public listening arena. About $58 for the whole text in two voices.',
         engine='eleven', voice='8dEUmyPMdDdK91vboYih', key='ELEVENLABS_API_KEY'),
    dict(id='eleven-talia', family='ElevenLabs Eleven v4', name='Talia', note='Hosted. Near the top of the public listening arena. About $58 for the whole text in two voices.',
         engine='eleven', voice='OZ0L6eISlOejga3XjDFt', key='ELEVENLABS_API_KEY'),
    dict(id='gemini-algieba', family='Gemini 3.8 Flash TTS', name='Algieba', note='Hosted. About $11 for the whole text in two voices, twice that from January 2027.',
         engine='gemini', voice='Algieba', key='GEMINI_API_KEY'),
    dict(id='gemini-sulafat', family='Gemini 3.8 Flash TTS', name='Sulafat', note='Hosted. About $11 for the whole text in two voices, twice that from January 2027.',
         engine='gemini', voice='Sulafat', key='GEMINI_API_KEY'),
    dict(id='fish-s3', family='Fish Audio S3 Pro', name='', note='Hosted. Third in the arena. About $11 for the whole text in two voices.',
         engine='fish', voice='narrator', model='s3-pro', key='FISH_API_KEY'),
    dict(id='fish-drama', family='Fish Audio Drama 3', name='', note='Hosted. About $36 for the whole text in two voices.',
         engine='fish', voice='narrator', model='drama-3', key='FISH_API_KEY'),
    # The Plus model has four voices, all with Chinese names. Whether their English is native is not known until heard.
    dict(id='qwen-xunanchuan', family='Qwen-Audio 3.1 TTS Plus', name='Xunanchuan', note='Hosted by Alibaba in Singapore. Top of the arena. About $22 for the whole text in two voices.',
         engine='qwen', voice='xunanchuan_v3.1', key='DASHSCOPE_API_KEY'),
    dict(id='qwen-longanhuan', family='Qwen-Audio 3.1 TTS Plus', name='Longanhuan', note='Hosted by Alibaba in Singapore. Top of the arena. About $22 for the whole text in two voices.',
         engine='qwen', voice='longanhuan_v3.1', key='DASHSCOPE_API_KEY'),
]
SECRETS = {}


def keys():
    """KEY=value lines from .env.local, then the environment. Values are never printed."""
    found = {}
    env = ROOT / '.env.local'
    if env.exists():
        for line in env.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                name, value = line.split('=', 1)
                found[name.strip()] = value.strip().strip('"').strip("'")
    for name in ('ELEVENLABS_API_KEY', 'GEMINI_API_KEY', 'FISH_API_KEY', 'DASHSCOPE_API_KEY', 'DASHSCOPE_WORKSPACE_ID'):
        if os.environ.get(name):
            found[name] = os.environ[name]
    return found


def request(url, headers, body=None, method=None):
    data = None if body is None else json.dumps(body).encode('utf-8')
    req = urllib.request.Request(url, data=data, method=method or ('POST' if data else 'GET'),
                                 headers={'Content-Type': 'application/json', **headers})
    try:
        with urllib.request.urlopen(req, timeout=180) as response:
            return response.read()
    except urllib.error.HTTPError as error:
        detail = error.read().decode('utf-8', 'replace')[:400]
        raise RuntimeError(f'HTTP {error.code}: {detail}') from None


# Each engine writes a sound file for `text` and returns its path, plus a note on what it used.

def by_say(voice, text, folder, _):
    path = folder / 'say.aiff'
    subprocess.run(['say', '-v', voice['voice'], '-o', str(path), text], check=True)
    return path, ''


KOKORO = {}


def by_kokoro(voice, text, folder, _):
    if 'pipeline' not in KOKORO:
        from kokoro import KPipeline
        KOKORO['pipeline'] = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')
    # The same settings and joins the app's recordings were made with.
    audio, _ = generate.record(KOKORO['pipeline'], text, generate.VOICES[voice['voice']])
    path = folder / 'kokoro.wav'
    sf.write(path, audio, generate.RATE, subtype='PCM_16')
    return path, f"pace {generate.VOICES[voice['voice']]['pace']}, as in the app"


PHONON = {}


def by_phonon(voice, text, folder, _):
    if 'tts' not in PHONON:
        import ptts
        PHONON['tts'] = ptts.TTS('hf://gradium/phonon-31m-en', lang='en', quant='q8')
    tts = PHONON['tts']
    # Phonon reads long text a sentence at a time; give it a paragraph at a time and leave a passage's pause between.
    parts = []
    for index, paragraph in enumerate(text.split('\n\n')):
        if index:
            parts.append(np.zeros(int(0.6 * tts.sample_rate), dtype=np.float32))
        parts.append(np.asarray(tts.synth(paragraph, voice=voice['voice']), dtype=np.float32))
    path = folder / 'phonon.wav'
    sf.write(path, np.concatenate(parts), tts.sample_rate, subtype='PCM_16')
    return path, 'q8 weights'


def by_eleven(voice, text, folder, secret):
    # The voice is named by its id: the newer voices carry long names, and an account lists only the ones it has added.
    sound = request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice['voice']}?output_format=mp3_44100_128",
                    {'xi-api-key': secret}, dict(text=text, model_id='eleven_v4'))
    path = folder / 'eleven.mp3'
    path.write_bytes(sound)
    return path, 'eleven_v4, default settings'


def by_gemini(voice, text, folder, secret):
    model = 'gemini-3.8-flash-tts'
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
    config = dict(responseModalities=['AUDIO'])
    # The text is read word for word, and the direction travels beside it. An older form of the request names the
    # voice another way and takes the direction as a first line, so that form is tried if this one is refused.
    body = dict(contents=[dict(role='user', parts=[dict(text=text, speech_metadata=dict(style=DIRECTION))])],
                generationConfig=dict(config, speechConfig=dict(voiceConfig=dict(voice=voice['voice']))))
    used = f'{model}, with a narrator direction'
    try:
        reply = json.loads(request(url, {'x-goog-api-key': secret}, body))
    except RuntimeError as error:
        if 'HTTP 400' not in str(error):
            raise
        body = dict(contents=[dict(role='user', parts=[dict(text=f'{DIRECTION}\n\n{text}')])],
                    generationConfig=dict(config, speechConfig=dict(
                        voiceConfig=dict(prebuiltVoiceConfig=dict(voiceName=voice['voice'])))))
        reply = json.loads(request(url, {'x-goog-api-key': secret}, body))
        used += ' as a first line (the older request form)'
    part = next(p for p in reply['candidates'][0]['content']['parts'] if 'inlineData' in p)['inlineData']
    raw = base64.b64decode(part['data'])
    mime = part.get('mimeType', '')
    path = folder / 'gemini.wav'
    if raw[:4] == b'RIFF':
        path.write_bytes(raw)
    else:
        # 16-bit little-endian PCM, at the rate the mime type names.
        rate = int(mime.split('rate=')[1].split(';')[0]) if 'rate=' in mime else 24000
        sf.write(path, np.frombuffer(raw, dtype='<i2').astype(np.float32) / 32768, rate, subtype='PCM_16')
    return path, used


FISH = {}


def by_fish(voice, text, folder, secret):
    headers = {'Authorization': f'Bearer {secret}'}
    if 'voice' not in FISH:
        # Only voices Fish Audio has licensed. The library also holds voices that people uploaded, whose rights are unknown.
        query = urllib.parse.urlencode(dict(page_size=10, language='en', title=voice['voice'], sort_by='score', licensed='true'))
        found = json.loads(request(f'https://api.fish.audio/model?{query}', headers)).get('items', [])
        if not found:
            raise RuntimeError(f"no licensed English voice titled like {voice['voice']!r} in Fish Audio's library")
        FISH['voice'] = found[0]
    chosen = FISH['voice']
    # A model header the service does not know is not refused: it reads with another model. So it is always sent.
    sound = request('https://api.fish.audio/v1/tts', {**headers, 'model': voice['model']},
                    dict(text=text, reference_id=chosen['_id'], format='mp3', mp3_bitrate=128, latency='normal'))
    path = folder / 'fish.mp3'
    path.write_bytes(sound)
    return path, f"{voice['model']}, library voice \"{chosen.get('title', chosen['_id'])}\""


def by_qwen(voice, text, folder, secret):
    workspace = SECRETS.get('DASHSCOPE_WORKSPACE_ID', '')
    if not workspace:
        raise RuntimeError('Add DASHSCOPE_WORKSPACE_ID to .env.local: the llm-... part of the workspace\'s API host.')
    model = 'qwen-audio-3.1-tts-plus'
    reply = json.loads(request(
        f'https://{workspace}.ap-southeast-1.maas.aliyuncs.com/api/v1/services/audio/tts/SpeechSynthesizer',
        {'Authorization': f'Bearer {secret}'},
        dict(model=model, input=dict(text=text, voice=voice['voice'], format='mp3', sample_rate=24000, language_hints=['en']))))
    # The reply is a link to the sound, good for a day.
    link = reply['output']['audio']['url']
    if not link.startswith('https://'):
        raise RuntimeError('the reply did not carry an https link to the sound')
    with urllib.request.urlopen(urllib.request.Request(link), timeout=180) as response:
        sound = response.read()
    path = folder / 'qwen.mp3'
    path.write_bytes(sound)
    return path, f"{model}, voice {voice['voice']}"


MLX_PYTHON = ROOT / 'content' / 'raw' / 'narration' / '.venv-mlx' / 'bin' / 'python'
MLX_READER = pathlib.Path(__file__).resolve().parent / 'mlx_read.py'
# A designed voice is made once from its description, and that sample is the voice for every passage after.
DESIGN_LINE = 'My name is of no importance. I am here to read you a story, slowly and plainly, the way it was written.'


def mlx_read(entry, text, folder, **extra):
    """Runs mlx_read.py in its own Python for one entry of VOICES and returns the pieces it wrote, with its timings."""
    if not MLX_PYTHON.exists():
        raise RuntimeError('the mlx-audio Python is not set up. See the first lines of scripts/narration/mlx_read.py.')
    command = [str(MLX_PYTHON), str(MLX_READER), '--model', entry['model'], '--out', str(folder), '--words', str(entry.get('words', 40))]
    for name, value in extra.items():
        if value:
            command += [f'--{name}', str(value)]
    done = subprocess.run(command, input=text, capture_output=True, text=True, env={**os.environ, 'HF_HUB_DISABLE_TELEMETRY': '1'})
    if done.returncode:
        raise RuntimeError((done.stderr or done.stdout).strip().splitlines()[-1][:400] if (done.stderr or done.stdout).strip() else 'the reader stopped with no message')
    return json.loads((folder / 'pieces.json').read_text())


def by_mlx(voice, text, folder, _):
    extra = dict(voice=voice.get('voice'), instruct=voice.get('instruct'))
    if voice.get('design'):
        sample = OUT / 'voices' / f"{voice['id']}.wav"
        if not sample.exists():
            sample.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.TemporaryDirectory() as scratch:
                mlx_read(voice, DESIGN_LINE, pathlib.Path(scratch), instruct=voice['design'])
                shutil.copyfile(pathlib.Path(scratch) / '0001.wav', sample)
        extra = dict(ref_audio=sample, ref_text=DESIGN_LINE)
    made = mlx_read(voice, text, folder / 'pieces', **extra)
    # The pieces in order, with a breath after each sentence group and a longer one after a paragraph.
    parts, rate = [], None
    for piece in made['pieces']:
        sound, piece_rate = sf.read(folder / 'pieces' / piece['file'], dtype='float32')
        if sound.ndim > 1:
            sound = sound.mean(axis=1)
        rate = rate or piece_rate
        if piece_rate != rate:
            raise RuntimeError('the pieces came back at different sample rates')
        parts += [sound, np.zeros(int(rate * (0.65 if piece['ends_paragraph'] else 0.3)), dtype=np.float32)]
    path = folder / 'mlx.wav'
    sf.write(path, np.concatenate(parts[:-1]), rate, subtype='PCM_16')
    told = voice.get('voice') or 'a voice made from a description'
    return path, f"{voice['model'].split('/')[-1]}, {told}, {len(made['pieces'])} pieces, read in {made['read_seconds']}s on this Mac after {made['load_seconds']}s to load"


ENGINES = dict(mlx=by_mlx, say=by_say, kokoro=by_kokoro, phonon=by_phonon, eleven=by_eleven, gemini=by_gemini, fish=by_fish, qwen=by_qwen)


def finish(source, path):
    """The same loudness for every voice, so that louder does not sound better. AAC in an m4a, as the app uses."""
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(source), '-af', 'loudnorm=I=-18:TP=-1.5:LRA=11',
                    '-ar', '44100', '-ac', '1', '-c:a', 'aac', '-b:a', '96k', str(path)], check=True)
    seconds = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0',
                                    str(path)], check=True, capture_output=True, text=True).stdout.strip())
    return seconds


LISTENER = {}


def heard(path, text):
    """The share of words a speech recognizer heard as something else, and where."""
    if 'model' not in LISTENER:
        from faster_whisper import WhisperModel
        LISTENER['model'] = WhisperModel('base.en', device='cpu', compute_type='int8')
    # Decoded here, at the 16,000 samples a second the recognizer wants: its own decoder disagrees with this PyAV.
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                         check=True, capture_output=True).stdout
    sound = np.frombuffer(pcm, dtype=np.float32)
    segments, _ = LISTENER['model'].transcribe(sound, beam_size=5, condition_on_previous_text=False)
    return generate.heard_wrong(text, ' '.join(s.text.strip() for s in segments))


def main():
    parser = argparse.ArgumentParser(description='Read the same passages in several voice models.')
    parser.add_argument('--only', default='')
    parser.add_argument('--force', action='store_true')
    args = parser.parse_args()
    only = set(filter(None, args.only.split(',')))

    blocks = {b['id']: b['text'] for b in json.loads(SOURCE.read_text())['blocks']}
    clips = [dict(clip, text='\n\n'.join(blocks[b] for b in clip['blocks'])) for clip in CLIPS]
    AUDIO.mkdir(parents=True, exist_ok=True)
    manifest_path = OUT / 'samples.json'
    old = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    old_samples = {(s['voice'], s['clip']): s for s in old.get('samples', [])}
    secrets = keys()
    SECRETS.update(secrets)
    samples = []

    for voice in VOICES:
        wanted = not only or voice['id'] in only
        secret = secrets.get(voice.get('key', ''), '')
        for clip in clips:
            path = AUDIO / f"{voice['id']}-{clip['id']}.m4a"
            before = old_samples.get((voice['id'], clip['id']))
            if before and before.get('status') == 'ready' and path.exists() and not (wanted and args.force):
                samples.append(before)
                continue
            sample = dict(voice=voice['id'], clip=clip['id'])
            if not wanted:
                samples.append(before or dict(sample, status='skipped'))
                continue
            if voice.get('key') and not secret:
                samples.append(dict(sample, status='no key', detail=f"Add {voice['key']} to .env.local and run the script again."))
                print(f"{voice['id']:>16} {clip['id']:<8} no key ({voice['key']})")
                continue
            started = time.time()
            try:
                with tempfile.TemporaryDirectory() as folder:
                    source, used = ENGINES[voice['engine']](voice, clip['text'], pathlib.Path(folder), secret)
                    seconds = finish(source, path)
                share, notes = heard(path, clip['text'])
                words = len(generate.normal(clip['text']))
                sample.update(status='ready', file=f'audio/{path.name}', seconds=round(seconds, 2),
                              wpm=round(words / seconds * 60), heard_wrong=round(share * 100, 1), heard_notes=notes,
                              used=used, made_in=round(time.time() - started, 1))
                print(f"{voice['id']:>16} {clip['id']:<8} {seconds:5.1f}s {sample['wpm']:>4} wpm  "
                      f"{sample['heard_wrong']:4.1f}% heard wrong  ({sample['made_in']}s)")
            except Exception as error:  # one failed voice should not stop the rest
                sample.update(status='error', detail=str(error)[:500])
                print(f"{voice['id']:>16} {clip['id']:<8} failed: {str(error)[:300]}")
            samples.append(sample)

    voices = [{k: v for k, v in voice.items() if k not in ('engine', 'key', 'model', 'instruct', 'design', 'words')} | dict(needs=voice.get('key'))
              for voice in VOICES]
    # A Fish Audio voice is found in its library as the script runs, so its name is known only after a run.
    for voice in voices:
        if not voice['id'].startswith('fish-'):
            continue
        before = next((v['name'] for v in old.get('voices', []) if v['id'] == voice['id']), '')
        voice['name'] = FISH['voice'].get('title', '') if FISH.get('voice') else before
    manifest = dict(made=time.strftime('%Y-%m-%d %H:%M'), direction=DIRECTION,
                    clips=[dict(id=c['id'], name=c['name'], blocks=c['blocks'], text=c['text']) for c in clips],
                    voices=voices, samples=samples)
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
    shutil.copyfile(PAGE, OUT / 'index.html')
    ready = sum(s['status'] == 'ready' for s in samples)
    print(f'\n{ready} of {len(samples)} samples ready in {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
