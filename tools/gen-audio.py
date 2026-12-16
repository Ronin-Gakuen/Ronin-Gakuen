#!/usr/bin/env python3
"""audio/todo.json'daki eksik sesleri VOICEVOX ile üretir (Ronin Gakuen).

Önce:  node tools/audio-todo.mjs        (eksik listeyi çıkarır)
Motor: VOICEVOX uygulaması açık olsun ya da
       docker run -d -p 50021:50021 voicevox/voicevox_engine:cpu-latest
Sonra: python tools/gen-audio.py [--jobs 3] [--only lv]
Yarıda kesilirse yeniden çalıştır: var olan dosyaları atlar. Sonunda audio/index-*.json ve
audio/index.json paket listelerini günceller. Dosya adı kuralı js/audio.js ile aynı.
Ses düzeyi ve kodlama tools/kana_audio.py ile aynı (−1.5 dBFS tepe, 24 kHz mono, 96 kb/s MP3).
"""
import json, os, subprocess, sys, tempfile, threading, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

ENGINE = os.environ.get('VOICEVOX', 'http://127.0.0.1:50021')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PACK_NAMES = {'lv': 'N4–N1 gramer, dinleme ve okuma kütüphanesi', 'sozluk': 'Genel sözlük kelimeleri ve örnekleri'}


def post(p, params, body=None):
    url = f'{ENGINE}/{p}?' + urllib.parse.urlencode(params)
    data = json.dumps(body).encode() if body is not None else b''
    req = urllib.request.Request(url, data=data, method='POST', headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def synth(voice, text):
    q = json.loads(post('audio_query', {'speaker': voice, 'text': text}))
    q.update(prePhonemeLength=0.1, postPhonemeLength=0.25, outputSamplingRate=24000, outputStereo=False)
    return post('synthesis', {'speaker': voice}, q)


def encode(wav, out):
    fd, name = tempfile.mkstemp(suffix='.wav'); os.close(fd)
    try:
        with open(name, 'wb') as f: f.write(wav)
        r = subprocess.run(['ffmpeg', '-hide_banner', '-i', name, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        peak = float(r.split('max_volume:')[1].split('dB')[0])
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', name], capture_output=True, text=True).stdout)
        af = f'volume={-1.5 - peak:.2f}dB,afade=t=out:st={max(0, dur - 0.08):.3f}:d=0.08'
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', name, '-af', af, '-ac', '1', '-ar', '24000',
                        '-c:a', 'libmp3lame', '-b:a', '96k', out], check=True)
    finally:
        os.remove(name)


def main():
    jobs = int(sys.argv[sys.argv.index('--jobs') + 1]) if '--jobs' in sys.argv else 3
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    todo = json.load(open(os.path.join(ROOT, 'audio', 'todo.json'), encoding='utf-8'))
    if only: todo = [t for t in todo if t[3] == only]
    lock, done, fail = threading.Lock(), [0], []

    def one(t):
        key, voice, text, pack = t
        out = os.path.join(ROOT, 'audio', key[:2], key + '.mp3')
        if os.path.exists(out): return
        os.makedirs(os.path.dirname(out), exist_ok=True)
        try:
            encode(synth(voice, text), out + '.tmp.mp3'); os.replace(out + '.tmp.mp3', out)
        except Exception as e:
            fail.append((key, text, str(e)))
        with lock:
            done[0] += 1
            if done[0] % 200 == 0: print(f'{done[0]}/{len(todo)}', flush=True)

    with ThreadPoolExecutor(jobs) as ex: list(ex.map(one, todo))
    # paket listeleri
    idx_path = os.path.join(ROOT, 'audio', 'index.json'); idx = json.load(open(idx_path, encoding='utf-8'))
    for pack in sorted({t[3] for t in todo}):
        p = os.path.join(ROOT, 'audio', f'index-{pack}.json')
        keys = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else []
        have = set(keys)
        keys += [t[0] for t in todo if t[3] == pack and t[0] not in have and os.path.exists(os.path.join(ROOT, 'audio', t[0][:2], t[0] + '.mp3'))]
        json.dump(keys, open(p, 'w', encoding='utf-8'))
        mb = round(sum(os.path.getsize(os.path.join(ROOT, 'audio', k[:2], k + '.mp3')) for k in keys) / 1048576, 1)
        ent = next((x for x in idx if x['id'] == pack), None)
        if not ent: ent = {'id': pack, 'name': PACK_NAMES.get(pack, pack)}; idx.append(ent)
        ent.update(mb=mb, n=len(keys))
    json.dump(idx, open(idx_path, 'w', encoding='utf-8'), ensure_ascii=False)
    print('bitti:', done[0], 'hata:', len(fail))
    for f in fail[:20]: print('  HATA', *f)


if __name__ == '__main__':
    main()
