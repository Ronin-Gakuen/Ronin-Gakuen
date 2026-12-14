#!/usr/bin/env python3
"""Kana seslerini VOICEVOX ile yeniden üretir (Ronin Gakuen).

Neden ayrı bir araç: VOICEVOX'a tek bir kana metin olarak verilince metin çözümleyici
onu kelime gibi okur: は → "wa" (konu edatı), へ → "e" (yön edatı). Burada her kana
AquesTalk benzeri kana gösterimiyle (is_kana=true) mora mora verilir, böylece は "ha",
へ "he", を "o", ぢ "ji", づ "zu" okunur; ünlü biraz uzatılır, başa/sona sessizlik
eklenir, ses düzeyi eşitlenir ve daha yüksek bit hızıyla kodlanır. Tek hece cümle sonu gibi
boğuk/titrek çıkmasın diye taşıyıcı ünlüyle üretilip kesilir (bkz. synth) ve birkaç ayardan en kararlısı seçilir.

Kullanım:
  docker run -d -p 50021:50021 voicevox/voicevox_engine:cpu-latest
  python3 tools/kana_audio.py            # audio/ altındaki kana dosyalarının üzerine yazar
Dosya adı kuralı js/audio.js ile aynıdır: fnv1a(voice + '|' + metin).
"""
import io, json, os, subprocess, sys, tempfile, urllib.parse, urllib.request, wave

import numpy as np  # pip install numpy praat-parselmouth

ENGINE = os.environ.get('VOICEVOX', 'http://localhost:50021')
VOICE = 2  # dosya adı anahtarı: js/audio.js VOICES[0] (etiketsiz metin)
SYNTH_VOICE = 69  # 満別花丸 (ノーマル): 13 ses ölçüldü, tek hecede en kararlısı (en düşük jitter/shimmer)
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


VOW = {'a': 'ア', 'i': 'イ', 'u': 'ウ', 'e': 'エ', 'o': 'オ', 'N': 'ン'}
PRE = 0.10


def phrases(text):
    return json.loads(post('accent_phrases', {'speaker': SYNTH_VOICE, 'is_kana': 'true', 'text': text}))


def synth(kana_notation, single, v1min=0.22, keep=0.14, fade=0.08):
    """Titremesiz üretim. VOICEVOX son heceyi cümle sonu gibi kısıp boğuklaştırır (creaky voice): tek hecede bu,
    ünlünün çoğunun titrek/hırıltılı çıkması demek. Bu yüzden metnin sonuna aynı ünlü eklenir (カ → カア), son hecenin
    perdesi düz tutulur, ses eklenen ünlünün başında yumuşakça sönümlenerek kesilir: hece hiç "cümle sonu" olmaz."""
    last = phrases(kana_notation)[-1]['moras'][-1]['vowel']
    ph = phrases(kana_notation + VOW[last])
    ms = [m for p in ph for m in p['moras']]
    if single:
        ms[-2]['vowel_length'] = max(ms[-2]['vowel_length'], v1min)
    ms[-1]['vowel_length'] = 0.4
    ms[-1]['pitch'] = ms[-2]['pitch'] - 0.04 if ms[-2]['pitch'] > 0 else ms[-1]['pitch']
    q = json.loads(post('audio_query', {'speaker': SYNTH_VOICE, 'text': 'あ'}))
    q.update(accent_phrases=ph, speedScale=1.0 if single else 0.95, pitchScale=0.0, intonationScale=1.0, volumeScale=1.0,
             prePhonemeLength=PRE, postPhonemeLength=0.1, outputSamplingRate=24000, outputStereo=False)
    w = wave.open(io.BytesIO(post('synthesis', {'speaker': SYNTH_VOICE}, q)))
    sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)
    pauses = sum(p['pause_mora']['vowel_length'] for p in ph if p.get('pause_mora'))
    cut = PRE + pauses + sum((m['consonant_length'] or 0) + m['vowel_length'] for m in ms[:-1]) + (ms[-1]['consonant_length'] or 0) + keep
    fl = int(fade * sr); y = x[:int(cut * sr) + fl].copy()
    y[-fl:] *= np.cos(np.linspace(0, np.pi / 2, fl)) ** 2
    y = np.concatenate([y, np.zeros(int(0.25 * sr), np.float32)])
    b = io.BytesIO(); o = wave.open(b, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr)
    o.writeframes(np.clip(y, -32768, 32767).astype(np.int16).tobytes()); o.close()
    return b.getvalue()


def steadiness(wav):
    """Düşük = daha kararlı: perde titremesi (jitter %) + genlik titremesi (shimmer %) / 4 + boğuk kare cezası (Praat)."""
    import parselmouth
    from parselmouth.praat import call
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        t.write(wav); t.flush(); s = parselmouth.Sound(t.name)
    f = s.to_pitch(time_step=0.01, pitch_floor=75, pitch_ceiling=600).selected_array['frequency']
    v = f[f > 0]
    creak = float(np.mean(v < 0.6 * np.median(v))) * 40 if len(v) else 99.0  # perdenin aniden çöktüğü boğuk (creaky) kareler
    pp = call(s, 'To PointProcess (periodic, cc)', 75, 600)
    try:
        return call(pp, 'Get jitter (local)', 0, 0, 0.0001, 0.02, 1.3) * 100 + call([s, pp], 'Get shimmer (local)', 0, 0, 0.0001, 0.02, 1.3, 1.6) * 25 + creak
    except Exception:
        return 99.0


def best(kana_notation, single):
    """Birkaç küçük ayar dener (keep < 0: eklenen ünlüye hiç girmeden, iki ünlü arasındaki boğaz kapanmasından önce keser), ölçümle en kararlısını seçer."""
    opts = [(0.22, 0.14), (0.28, 0.14), (0.22, 0.10), (0.18, 0.16), (0.28, 0.06), (0.34, 0.06), (0.30, -0.04), (0.36, -0.04), (0.22, 0.0), (0.26, 0.0), (0.30, 0.0)] if single else [(0, 0.14), (0, 0.10), (0, 0.06), (0, -0.04)]
    cands = [synth(kana_notation, single, a, b, f) for a, b in opts for f in (0.08, 0.06)]
    scores = [steadiness(c) for c in cands]
    i = min(range(len(cands)), key=scores.__getitem__)
    return cands[i], scores[i]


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
        wav, sc = best(notation, single)
        encode(wav, out)
        print(text, notation, key, round(sc, 2))
    print(len(items), 'dosya', file=sys.stderr)


if __name__ == '__main__':
    main()
