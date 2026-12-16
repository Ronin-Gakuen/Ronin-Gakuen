// Genel sözlük kelimelerine örnek cümle: uygulamanın kendi (Türkçe çevirili) örnek cümlelerinden, kelimeyi içerenler.
// Çıktı: data/dict/ex.json = { JMdict no: [furiganalı cümle, Türkçe, İngilizce, kaynak] }. Çalıştır: node tools/gen-dict-ex.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('..', import.meta.url).pathname;
const c = {}; c.window = c; vm.createContext(c);
for (const f of ['lv-n4-words', 'lv-n3-words', 'lv-n2-words', 'lv-n1-words', 'n5-vocab']) vm.runInContext(fs.readFileSync(root + 'data/' + f + '.js', 'utf8'), c);
const S = [], seen = new Set();
const plain = ex => ex.replace(/\{([^|}]*)\|[^}]*\}/g, '$1');
// Furigana grupları ({日本|にほん}) düz metinde hangi aralığa düşüyor: eşleşme bir grubun ortasında başlayıp bitemez
// (16 Ara 2026: "日" kelimesine "日本" içeren cümle, "いる"ya "はいる" düşüyordu).
const spans = ex => { const out = []; let pos = 0, last = 0; ex.replace(/\{([^|}]*)\|[^}]*\}/g, (m, k, i) => { pos += i - last; out.push([pos, pos + k.length]); pos += k.length; last = i + m.length; return m; }); return out; };
const push = (ex, tr, en, src) => { if (!ex || !tr) return; const p = plain(ex); if (seen.has(p) || p.length > 40) return; seen.add(p); S.push({ ex, p, sp: spans(ex), tr, en: en || '', src: src || '' }); };
for (const L in c.JD.lv) (c.JD.lv[L].vocab || []).forEach(v => push(v.ex, v.etr, v.ee, v.src));
(c.JD.vocab || []).forEach(v => push(v.ex, v.et, v.ee, v.src));
const rows = [0, 1, 2].flatMap(k => JSON.parse(fs.readFileSync(root + `data/dict/jm-${k}.json`, 'utf8')));
const out = {};
const KANJI = /[一-鿿]/, KANA = /[ぁ-ゖァ-ヺー]/, KATA = /[ァ-ヺー]/;
// Kelime sınırı: kanjili biçim önünde/arkasında başka kanjiyle birleşmez (日本 ≠ 日本語) ve grup ortasında kesilmez;
// furigana grubu sınırına denk gelen eşleşme (去年|日本) birleşik sayılmaz. Kana biçim önünde aynı yazı türü (hiragana/katakana)
// olmamalı; 2 harflik kana kelime yalnız cümle başında ya da boşluk/noktalamadan sonra.
// stem: fiil/sıfat gövdesi (食べ): arkasından çekim eki gelir, sağ sınır aranmaz.
function hits(s, f, stem) {
  const t = s.p; let i = t.indexOf(f);
  while (i >= 0) {
    const j = i + f.length, a = t[i - 1] || '', b = t[j] || '';
    const inGroup = s.sp.some(([x, y]) => (i > x && i < y) || (j > x && j < y));
    const atL = s.sp.some(([x]) => x === i), atR = s.sp.some(([, y]) => y === j); // grup sınırına denk geliyor
    const HIRA = /[ぁ-ゖ]/;
    let ok = !inGroup;
    if (ok && KANJI.test(f)) { if (KANJI.test(f[0]) && KANJI.test(a) && !atL) ok = false; if (!stem && KANJI.test(f[f.length - 1]) && KANJI.test(b) && !atR) ok = false; }
    else if (ok) {
      const same = c => HIRA.test(f[0]) ? HIRA.test(c) : KATA.test(c); // aynı yazı türü yan yana: kelimenin parçası olabilir
      if (same(a)) ok = false;
      if (f.length < 3 && (KANA.test(a) || KANJI.test(a))) ok = false; // 2 harflik kana kelime yalnız cümle başında ya da boşluk/noktalamadan sonra
      if (KATA.test(f[f.length - 1]) && KATA.test(b)) ok = false;
      if (f.length < 3 && HIRA.test(f) && HIRA.test(b) && !/[はがをにでともかよねへ]/.test(b)) ok = false; // おい|しい, しか|し
    }
    if (ok) return true;
    i = t.indexOf(f, i + 1);
  }
  return false;
}
for (const r of rows.slice(0, 15000)) {
  // aranacak biçimler: yazılışlar (en az 2 karakter ya da kanjili); fiil/sıfatta son kana atılarak gövde (çekimli hâlleri de yakalar)
  const sp = [r[0]].concat(r[1] ? r[1].split('・') : []).filter(w => w.length >= 2 || KANJI.test(w));
  const forms = new Set();
  for (const w of sp) {
    forms.add(w);
    if ((r[4] === 'v' || r[4] === 'adj') && w.length >= 3 && KANJI.test(w)) forms.add(w.slice(0, -1));
  }
  const fs2 = [...forms].filter(f => f.length >= 2 || (KANJI.test(f) && f.length === 1 && sp.length === 1 && r[0].length === 1 ? false : f.length >= 2));
  if (!fs2.length) continue;
  const cand = S.filter(s => fs2.some(f => hits(s, f, f !== r[0] && !sp.includes(f)))).sort((a, b) => a.p.length - b.p.length);
  if (cand.length) { const s = cand[0]; out[r[6]] = [s.ex, s.tr, s.en, s.src]; }
}
fs.writeFileSync(root + 'data/dict/ex.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'kelimeye örnek', fs.statSync(root + 'data/dict/ex.json').size, 'bayt');
