// Basit, yaklaşık Türkçe (ve genel Latin) isim -> katakana çevirici.
// Eğlence/pazarlama amaçlı; resmi bir transliterasyon standardı değildir (sayfada belirtilir).
// Dönüş: { kana, exact }. exact=true: sözlükten (doğrulanmış), exact=false: kurallardan (yaklaşık, düzeltilebilir).

// Yaygın İngilizce isimler: yazım-okunuş uyuşmadığı için harf kurallarıyla değil, sabit sözlükle.
window.RG_EN_NAME_DICT = {
  jonathan: 'ジョナサン', michael: 'マイケル', emily: 'エミリー', sophie: 'ソフィー', chloe: 'クロエ',
  george: 'ジョージ', charlotte: 'シャーロット', william: 'ウィリアム', thomas: 'トーマス', jose: 'ホセ', 'josé': 'ホセ',
  james: 'ジェームズ', john: 'ジョン', robert: 'ロバート', david: 'デイビッド', richard: 'リチャード',
  mary: 'メアリー', patricia: 'パトリシア', jennifer: 'ジェニファー', linda: 'リンダ', elizabeth: 'エリザベス',
  susan: 'スーザン', jessica: 'ジェシカ', sarah: 'サラ', karen: 'カレン', nancy: 'ナンシー',
  lisa: 'リサ', betty: 'ベティ', margaret: 'マーガレット', anna: 'アンナ', emma: 'エマ',
  olivia: 'オリビア', isabella: 'イザベラ', sophia: 'ソフィア', mia: 'ミア', daniel: 'ダニエル',
  matthew: 'マシュー', anthony: 'アンソニー', christopher: 'クリストファー', joseph: 'ジョセフ', andrew: 'アンドリュー',
  joshua: 'ジョシュア', ryan: 'ライアン', nicholas: 'ニコラス', alexander: 'アレクサンダー', benjamin: 'ベンジャミン',
  samuel: 'サミュエル', jack: 'ジャック', henry: 'ヘンリー', nathan: 'ネイサン'
};

window.RG_NAME_TO_KATAKANA = function (raw) {
  const original = (raw || '').trim();
  if (!original) return { kana: '', exact: false };
  const lower = original.toLocaleLowerCase('tr');
  const dictHit = window.RG_EN_NAME_DICT[lower] || window.RG_EN_NAME_DICT[lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
  if (dictHit) return { kana: dictHit, exact: true };
  return { kana: ruleBased(lower), exact: false };
};

function ruleBased(raw) {
  let s = raw.replace(/x/g, 'ks').replace(/q/g, 'k');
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
  const isVowel = ch => ch != null && (VOW[ch] != null);
  let out = '';
  let lastWasVowel = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === 'ğ') { out += 'ー'; lastWasVowel = true; continue; }
    if (ch === "'" || ch === '-' || ch === ' ') { out += (ch === ' ' ? '・' : ''); lastWasVowel = false; continue; }
    if (!/[a-zçşıöü]/.test(ch)) continue;

    // ünlüden sonra gelen "y": uzatma/diftong olarak İ (örn. "ey"->エイ, "ay"->アイ)
    if (ch === 'y' && lastWasVowel) { out += 'イ'; lastWasVowel = true; continue; }

    // "n": kelime sonunda ya da ünsüzden önce (bir sonraki harf ünlü değilse) -> moraik ン, "na/ni/nu/ne/no" değil
    if (ch === 'n' && !isVowel(s[i + 1])) { out += 'ン'; lastWasVowel = false; continue; }

    if (VOW[ch]) { out += VOW[ch]; lastWasVowel = true; continue; }

    let row = ROW[ch];
    if (!row && ch === 'ö') { out += 'エ'; lastWasVowel = true; continue; } // başta tek başına ö (ünsüz yok)
    if (!row && ch === 'ü') { out += 'ユ'; lastWasVowel = true; continue; } // başta tek başına ü
    if (!row) { lastWasVowel = false; continue; }

    const next = s[i + 1];
    if (next === 'ö') {
      // ünsüz+ö: satırın i-sesi + küçük ョ (örn. "gö"->ギョ), t/d istisna: e-sesi + küçük ョ
      out += ((ch === 't' || ch === 'd') ? row[3] : row[1]) + 'ョ'; lastWasVowel = true; i++; continue;
    }
    if (next === 'ü') {
      // ünsüz+ü: satırın i-sesi + küçük ュ (örn. "bü"->ビュ), t/d istisna: e-sesi + küçük ュ (Atatürk->アタテュルク)
      out += ((ch === 't' || ch === 'd') ? row[3] : row[1]) + 'ュ'; lastWasVowel = true; i++; continue;
    }
    if (next && VI[next] != null) { out += row[VI[next]]; lastWasVowel = true; i++; continue; }

    // sessiz harften sonra ünlü yok (kelime sonu/ünsüz yığını): satırın 'u' tabanını kullan, t/d için 'o'
    out += (ch === 't' || ch === 'd') ? row[4] : row[2];
    lastWasVowel = false;
  }
  return out || '';
}
