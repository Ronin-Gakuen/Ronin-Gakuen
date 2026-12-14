#!/usr/bin/env python3
"""Kana seslerini VOICEVOX ile yeniden üretir (Ronin Gakuen).

Neden ayrı bir araç: VOICEVOX'a tek bir kana metin olarak verilince metin çözümleyici
onu kelime gibi okur: は → "wa" (konu edatı), へ → "e" (yön edatı). Burada her kana
AquesTalk benzeri kana gösterimiyle (is_kana=true) mora mora verilir, böylece は "ha",
へ "he", を "o", ぢ "ji", づ "zu" okunur; ünlü biraz uzatılır, başa/sona sessizlik
eklenir, ses düzeyi eşitlenir ve daha yüksek bit hızıyla kodlanır.

Kullanım:
  docker run -d -p 50021:50021 voicevox/voicevox_engine:cpu-latest
  python3 tools/kana_audio.py            # audio/ altındaki kana dosyalarının üzerine yazar
Dosya adı kuralı js/audio.js ile aynıdır: fnv1a(voice + '|' + metin).
"""
import json, os, subprocess, sys, tempfile, urllib.parse, urllib.request

ENGINE = os.environ.get('VOICEVOX', 'http://localhost:50021')
VOICE = 2  # 四国めたん (ノーマル) — js/audio.js VOICES[0]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

HROWS = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ',
         'まみむめも', 'やゆよ', 'らりるれろ', 'わを', 'ん']
DROWS = ['がぎぐげご', 'ざじずぜぞ', 'だぢづでど', 'ばびぶべぼ', 'ぱぴぷぺぽ']
YBASE = 'きしちにひみりぎじびぴ'
# Uzun ünlü / küçük っ alıştırması (js/app.js SPECIAL): kelime ve doğru vurgu (AquesTalk gösterimi;
# ' vurgu çekirdeği, sonda ' düz vurgu; gösterim ー kabul etmediği için uzun ünlü açıkça yazılır)
WORDS = {'きって': "キッテ'", 'おばあさん': "オバ'アサン", 'おばさん': "オバサン'", 'がっこう': "ガッコオ'",
         'しゃしん': "シャシン'", 'きょう': "キョ'オ", 'びょういん': "ビョオイン'", 'ちょっと': "チョ'ット",
         'コーヒー': "コオヒ'イ", 'パーティー': "パ'アティイ", 'せんせい': "センセ'エ", 'いっしょ': "イッショ'"}


def to_kata(s):
    return ''.join(chr(ord(c) + 0x60) if 'ぁ' <= c <= 'ゖ' else c for c in s)


def fnv(s):
    h = 0x811c9dc5
    for b in s.encode('utf-8'):
        h ^= b
        h = (h * 0x01000193) & 0xffffffff
    return '%08x' % h


def post(path, params, body=None):
    url = f'{ENGINE}/{path}?' + urllib.parse.urlencode(params)
    data = json.dumps(body).encode() if body is not None else b''
    req = urllib.request.Request(url, data=data, method='POST', headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req) as r:
        return r.read()


def synth(kana_notation, single):
    phrases = json.loads(post('accent_phrases', {'speaker': VOICE, 'is_kana': 'true', 'text': kana_notation}))
    for p in phrases:
        for m in p['moras']:
            if single:  # tek hece: ünlüyü duyulacak kadar uzat (doğal ama net)
                m['vowel_length'] = max(m['vowel_length'] * 1.5, 0.30)
    q = json.loads(post('audio_query', {'speaker': VOICE, 'text': 'あ'}))
    q.update(accent_phrases=phrases, speedScale=1.0 if single else 0.95, pitchScale=0.0, intonationScale=1.0,
             volumeScale=1.0, prePhonemeLength=0.12, postPhonemeLength=0.30, outputSamplingRate=24000, outputStereo=False)
    return post('synthesis', {'speaker': VOICE}, q)


def encode(wav, out):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        t.write(wav); t.flush()
        # tepe değeri ölç → -1.5 dBFS'e eşitle; sondaki tıkırtıyı önlemek için kısa sönümleme
        r = subprocess.run(['ffmpeg', '-hide_banner', '-i', t.name, '-af', 'volumedetect', '-f', 'null', '-'],
                           capture_output=True, text=True).stderr
        peak = float(r.split('max_volume:')[1].split('dB')[0])
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', t.name],
                                   capture_output=True, text=True).stdout)
        gain = -1.5 - peak
        af = f'volume={gain:.2f}dB,afade=t=out:st={max(0, dur - 0.08):.3f}:d=0.08'
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', t.name, '-af', af,
                        '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '96k', out], check=True)


def main():
    items = []
    singles = [c for row in HROWS + DROWS for c in row] + [b + s for b in YBASE for s in 'ゃゅょ']
    for h in singles:
        k = to_kata(h)
        items += [(h, k + "'", True), (k, k + "'", True)]
    items += [(w, n, False) for w, n in WORDS.items()]
    for text, notation, single in items:
        key = fnv(f'{VOICE}|{text}')
        out = os.path.join(ROOT, 'audio', key[:2], key + '.mp3')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        encode(synth(notation, single), out)
        print(text, notation, key)
    print(len(items), 'dosya', file=sys.stderr)


if __name__ == '__main__':
    main()
