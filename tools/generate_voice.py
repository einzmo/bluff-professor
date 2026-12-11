#!/usr/bin/env python3
"""
Pre-generate the professor's voice as small MP3 files (offline neural TTS: Kokoro bm_george
through sherpa-onnx). The game plays these files, so it needs no live model, no GPU and no
download from Hugging Face. Re-run whenever claims.json or the Lines bank changes; existing
clips are kept.

Setup (once):
    pip install sherpa-onnx numpy soundfile
    download https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-en-v0_19.tar.bz2
    and extract it (it makes a folder called kokoro-en-v0_19)
    ffmpeg must be installed

Run from the repo root:
    python tools/generate_voice.py --model-dir path/to/kokoro-en-v0_19
"""
import argparse, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf

BOOK = {'sid': 9, 'voice': 'bm_george'}        # British male
MASTER = ('highpass=f=70,equalizer=f=200:t=h:w=180:g=3,equalizer=f=2800:t=q:w=1:g=1.6,'
          'highshelf=f=7000:g=-3,acompressor=threshold=-21dB:ratio=3:attack=4:release=160,'
          'aecho=0.8:0.88:45:0.12,loudnorm=I=-16:TP=-1.5:LRA=9')

def norm(t):
    return re.sub(r'\s+', ' ', t).strip()

def clip_id(t):           # must match clipId() in index.html (FNV-1a 32 over UTF-8)
    t = norm(t); h = 0x811c9dc5
    for b in t.encode('utf-8'):
        h = ((h ^ b) * 0x01000193) & 0xffffffff
    return f'{h:08x}{len(t):03x}'

def speakable(t):
    t = re.sub('[\U0001F300-\U0001FAFF☀-➿]', '', t)
    for a, b in [(r'\bkm\b', 'kilometres'), (r'\bkg\b', 'kilograms'), (r'\bvs\.?\b', 'versus'), (r'\be\.g\.', 'for example'),
                 (r'\bi\.e\.', 'that is'), ('°C', ' degrees Celsius'), ('%', ' percent'), ('&', ' and ')]:
        t = re.sub(a, b, t, flags=re.I)
    t = norm(t)
    return t if re.search(r'[.!?…]$', t) else t + '.'

def speed_for(key):
    if re.match(r'(right|streak|end9|end10|perfect)', key or ''): return 1.0
    if re.match(r'(wrong|end0|end3|timeout)', key or ''): return .9
    return .95

_tts = None
def work(job):
    global _tts
    text, speed, model_dir, out = job
    import sherpa_onnx
    if _tts is None:
        cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{model_dir}/model.onnx', voices=f'{model_dir}/voices.bin',
                                                           tokens=f'{model_dir}/tokens.txt', data_dir=f'{model_dir}/espeak-ng-data'),
            num_threads=1, provider='cpu'))
        _tts = sherpa_onnx.OfflineTts(cfg)
    a = _tts.generate(speakable(text), sid=BOOK['sid'], speed=speed)
    x = np.asarray(a.samples, dtype=np.float32); sr = a.sample_rate
    idx = np.where(np.abs(x) > .006)[0]
    if len(idx): x = x[max(0, idx[0] - int(.05 * sr)): idx[-1] + int(.09 * sr)]
    cid = clip_id(text)
    with tempfile.TemporaryDirectory() as td:
        wav = os.path.join(td, 'a.wav'); sf.write(wav, x, sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', MASTER, '-ar', '24000', '-ac', '1',
                        '-c:a', 'libmp3lame', '-q:a', '5', os.path.join(out, cid + '.mp3')], check=True)
    return cid, round(len(x) / sr + .02, 3), text

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--model-dir', required=True); ap.add_argument('--out', default='voice')
    ap.add_argument('--workers', type=int, default=3); args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    lines = json.loads(subprocess.check_output(['node', 'tools/dump_lines.mjs']))
    claims = json.load(open('claims.json', encoding='utf-8'))
    items = {}                                   # text -> speed
    for key, arr in lines.items():
        for t in arr: items.setdefault(norm(t), speed_for(key))
    items.setdefault('Voice restored. Do try to keep up.', .95)
    for c in claims: items.setdefault(norm(c['t']), .95)
    mpath = os.path.join(args.out, 'manifest.json')
    man = json.load(open(mpath)) if os.path.exists(mpath) else {'voice': BOOK['voice'], 'clips': {}}
    todo = [(t, sp, args.model_dir, args.out) for t, sp in items.items() if not (clip_id(t) in man['clips'] and os.path.exists(os.path.join(args.out, clip_id(t) + '.mp3')))]
    print(f'{len(items)} texts, {len(todo)} to generate', flush=True)
    with ProcessPoolExecutor(args.workers) as ex:
        for n, (cid, dur, t) in enumerate(ex.map(work, todo), 1):
            man['clips'][cid] = {'d': dur}; print(f'[{n}/{len(todo)}] {cid} {dur:.1f}s {t[:60]}', flush=True)
            if n % 20 == 0: json.dump(man, open(mpath, 'w'))
    live = {clip_id(t) for t in items}
    for cid in list(man['clips']):
        if cid not in live: man['clips'].pop(cid); p = os.path.join(args.out, cid + '.mp3'); os.path.exists(p) and os.remove(p)
    json.dump(man, open(mpath, 'w'), separators=(',', ':'))
    print('done', len(man['clips']), 'clips')
if __name__ == '__main__': main()
