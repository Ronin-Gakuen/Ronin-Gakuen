// Basit, yaklaşık Türkçe (ve genel Latin) isim -> katakana çevirici.
// Eğlence/pazarlama amaçlı; resmi bir transliterasyon standardı değildir (sayfada belirtilir).
window.RG_NAME_TO_KATAKANA = function (raw) {
  let s = (raw || '').toLocaleLowerCase('tr').trim();
  if (!s) return '';
  s = s.replace(/x/g, 'ks').replace(/q/g, 'k');
  const VOW = { a: 'ア', e: 'エ', i: 'イ', o: 'オ', u: 'ウ', 'ı': 'ウ' };
  const ROW = {
    b: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'], d: ['ダ', 'ディ', 'ドゥ', 'デ', 'ド'], f: ['ファ', 'フィ', 'フ', 'フェ', 'フォ'],
    g: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'], h: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'], k: ['カ', 'キ', 'ク', 'ケ', 'コ'],
    l: ['ラ', 'リ', 'ル', 'レ', 'ロ'], m: ['マ', 'ミ', 'ム', 'メ', 'モ'], n: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'],
    p: ['パ', 'ピ', 'プ', 'ペ', 'ポ'], r: ['ラ', 'リ', 'ル', 'レ', 'ロ'], s: ['サ', 'スィ', 'ス', 'セ', 'ソ'],
    t: ['タ', 'ティ', 'トゥ', 'テ', 'ト'], v: ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ'], w: ['ワ', 'ウィ', 'ウ', 'ウェ', 'ウォ'],
    y: ['ヤ', 'イ', 'ユ', 'イェ', 'ヨ'], z: ['ザ', 'ズィ', 'ズ', 'ゼ', 'ゾ'],
    c: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'], 'ç': ['チャ', 'チ', 'チュ', 'チェ', 'チョ'], 'ş': ['シャ', 'シ', 'シュ', 'シェ', 'ショ'],
    j: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ']
  };
  const VI = { a: 0, e: 3, i: 1, o: 4, u: 2, 'ı': 2 };
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === 'ğ') { out += 'ー'; continue; }
    if (ch === "'" || ch === '-' || ch === ' ') { out += (ch === ' ' ? '・' : ''); continue; }
    if (!/[a-zçşıöü]/.test(ch)) continue;
    if (VOW[ch]) { out += VOW[ch]; continue; }
    let row = ROW[ch];
    if (!row && ch === 'ö') { const n = s[i + 1]; if (n && VI[n] != null) { } out += 'エ'; continue; }
    if (!row && ch === 'ü') {
      const prevHiragana = out.slice(-1);
      out += 'ュ'; continue;
    }
    if (!row) { out += ''; continue; }
    const next = s[i + 1];
    if (next && VI[next] != null) {
      // ö/ü birleşimi: consonant + ö -> satırın e sesi; consonant + ü -> satırın u sesi + küçük ュ
      if (next === 'ö') { out += row[3]; i++; continue; }
      if (next === 'ü') { out += row[2] + 'ュ'; i++; continue; }
      out += row[VI[next]]; i++; continue;
    }
    // sessiz harften sonra ünlü yok (kelime sonu/ünsüz yığını): satırın 'u' tabanını kullan, t/d için 'o'
    out += (ch === 't' || ch === 'd') ? row[4] : row[2];
  }
  return out || '';
};
