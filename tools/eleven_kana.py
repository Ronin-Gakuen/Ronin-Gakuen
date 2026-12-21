#!/usr/bin/env python3
"""Kana seslerini ElevenLabs ile üretir (Ronin Gakuen).

Hiragana ve katakana aynı okunur: her ses bir kez üretilir, iki dosya adına da yazılır
(104 tekil ses + uzun ünlü/küçük っ alıştırmasının 12 kelimesi). Tek kana katakana olarak
gönderilir (ハ, ヘ, ヲ), böylece model は/へ/を'yu edat gibi "wa/e" okumaz.
Kodlama tools/kana_audio.py ile aynı: −1.5 dBFS tepe, 24 kHz mono, 96 kb/s MP3.

Seçilen ses (20 Ara 2026, emir onayı): Kaori - Lively Japanese Teacher (WxBDzj1es31zXimqa3ou),
model eleven_v3. v2 Japoncada zayıf kaldı, kullanılmaz. v3 kısa metinlerde sonu kesebilir:
metnin sonuna "。" eklemek bunu çözer (kelimelerde gerekirse "…").

Sesler ElevenLabs MCP bağlayıcısıyla da üretilebilir (API anahtarı gerekmez): her metni
"<gönderilen metin>.mp3" adıyla bir klasöre indirip --from <klasör> ile kodla.

Kullanım:
  ELEVEN_VOICE=<ses kimliği> python3 tools/eleven_kana.py --sample --only ハ,ヘ,ヲ,ヂ,ヅ,ン
      → örnekler /tmp/eleven-ornek/ altına (audio/ değişmez)
  ELEVEN_VOICE=<ses kimliği> python3 tools/eleven_kana.py
      → audio/ altındaki kana dosyalarının üzerine yazar
  python3 tools/eleven_kana.py --from /tmp/el/final
      → önceden indirilmiş sesleri kodlar (ElevenLabs'e istek göndermez)
Anahtar: ELEVEN_KEY ortam değişkeni; yoksa ağ gizlisi (proxy başlığı doldurur) için yer tutucu.
Krediyi korumak için: var olan örnek dosyası tekrar üretilmez; --dry kaç karakter harcanacağını yazar.
"""
import argparse, json, os, subprocess, sys, tempfile, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kana_audio import HROWS, DROWS, YBASE, WORDS, to_kata, fnv  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VOICE_SLOT = 2  # js/audio.js VOICES[0]: dosya adı anahtarı bu numarayla hesaplanır
MODEL = os.environ.get('ELEVEN_MODEL', 'eleven_v3')


def items():
    singles = [c for row in HROWS + DROWS for c in row] + [b + s for b in YBASE for s in 'ゃゅょ']
    out = [(to_kata(h), [h, to_kata(h)]) for h in singles]          # (gönderilen metin, dosya metinleri)
    out += [(w, [w]) for w in WORDS]
    return out


def tts(text, voice):
    body = json.dumps({'text': text, 'model_id': MODEL, 'language_code': 'ja',
                       'voice_settings': {'stability': 0.6, 'similarity_boost': 0.75, 'style': 0.0, 'speed': 0.9}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128',
                                 data=body, method='POST', headers={
                                     'Content-Type': 'application/json',
                                     'xi-api-key': os.environ.get('ELEVEN_KEY', 'sk_placeholder_from_network_secret')})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def encode(src_bytes, out):
    with tempfile.NamedTemporaryFile(suffix='.mp3') as t:
        t.write(src_bytes); t.flush()
        # baştaki/sondaki sessizliği kırp, VOICEVOX dosyalarındaki gibi 0,12 s / 0,30 s sessizlik ekle
        trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
        # sonda kısa yumuşak kısılma: kesik biten dosyalarda "tık" sesini önler
        fade = 'areverse,afade=t=in:d=0.04,areverse'
        pad = 'adelay=120,apad=pad_dur=0.30'
        r = subprocess.run(['ffmpeg', '-hide_banner', '-i', t.name, '-af', f'{trim},volumedetect', '-f', 'null', '-'],
                           capture_output=True, text=True).stderr
        peak = float(r.split('max_volume:')[1].split('dB')[0])
        af = f'{trim},volume={-1.5 - peak:.2f}dB,{fade},{pad}'
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', t.name, '-af', af,
                        '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '96k', out], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', help='virgülle: gönderilecek metinler (ör. ハ,ヘ,きって)')
    ap.add_argument('--sample', action='store_true', help='audio/ yerine /tmp/eleven-ornek/ altına yaz')
    ap.add_argument('--from', dest='src', help='ElevenLabs yerine bu klasördeki "<metin>.mp3" dosyalarını kodla')
    ap.add_argument('--dry', action='store_true', help='yalnız karakter sayısını yaz')
    a = ap.parse_args()
    lst = items()
    if a.only:
        want = set(a.only.split(','))
        lst = [x for x in lst if x[0] in want or set(x[1]) & want]
    chars = sum(len(t) for t, _ in lst)
    print(f'{len(lst)} istek, {chars} karakter ({MODEL})', file=sys.stderr)
    if a.dry:
        return
    voice = None if a.src else os.environ['ELEVEN_VOICE']
    for text, names in lst:
        if a.sample:
            outs = [os.path.join('/tmp/eleven-ornek', f'{text}.mp3')]
            if os.path.exists(outs[0]):
                continue
        else:
            outs = []
            for n in names:
                k = fnv(f'{VOICE_SLOT}|{n}')
                outs.append(os.path.join(ROOT, 'audio', k[:2], k + '.mp3'))
        os.makedirs(os.path.dirname(outs[0]), exist_ok=True)
        if a.src:
            with open(os.path.join(a.src, f'{text}.mp3'), 'rb') as f:
                data = f.read()
        else:
            data = tts(text, voice)
        encode(data, outs[0])
        for o in outs[1:]:
            subprocess.run(['cp', outs[0], o], check=True)
        print(text, *names)


if __name__ == '__main__':
    main()
