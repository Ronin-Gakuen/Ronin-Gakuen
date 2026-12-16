// Genel sözlük kelimelerine örnek cümle: uygulamanın kendi (Türkçe çevirili) örnek cümlelerinden, kelimeyi içerenler.
// Çıktı: data/dict/ex.json = { JMdict no: [furiganalı cümle, Türkçe, İngilizce, kaynak] }. Çalıştır: node tools/gen-dict-ex.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('..', import.meta.url).pathname;
const c = {}; c.window = c; vm.createContext(c);
for (const f of ['lv-n4-words', 'lv-n3-words', 'lv-n2-words', 'lv-n1-words', 'n5-vocab']) vm.runInContext(fs.readFileSync(root + 'data/' + f + '.js', 'utf8'), c);
const S = [], seen = new Set();
const plain = ex => ex.replace(/\{([^|}]*)\|[^}]*\}/g, '$1');
const push = (ex, tr, en, src) => { if (!ex || !tr) return; const p = plain(ex); if (seen.has(p) || p.length > 40) return; seen.add(p); S.push({ ex, p, tr, en: en || '', src: src || '' }); };
for (const L in c.JD.lv) (c.JD.lv[L].vocab || []).forEach(v => push(v.ex, v.etr, v.ee, v.src));
(c.JD.vocab || []).forEach(v => push(v.ex, v.et, v.ee, v.src));
const rows = [0, 1, 2].flatMap(k => JSON.parse(fs.readFileSync(root + `data/dict/jm-${k}.json`, 'utf8')));
const out = {};
const KANJI = /[一-鿿]/;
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
  const cand = S.filter(s => fs2.some(f => s.p.includes(f))).sort((a, b) => a.p.length - b.p.length);
  if (cand.length) { const s = cand[0]; out[r[6]] = [s.ex, s.tr, s.en, s.src]; }
}
fs.writeFileSync(root + 'data/dict/ex.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'kelimeye örnek', fs.statSync(root + 'data/dict/ex.json').size, 'bayt');
