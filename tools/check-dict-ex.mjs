// Genel sözlük örnek cümleleri denetimi (data/dict/ex.json): her örnek cümle, eşleştiği kelimeyi (ya da çekimli bir hâlini)
// GERÇEKTEN içeriyor mu? Yalnız yazılışın geçmesi yetmez: cümledeki o yerin okunuşu (furigana) kelimenin okunuşuyla aynı
// olmalı. Örnek: 日 (ひ, gün) kelimesine {日曜日|にちようび} ya da {日本|にほん} içeren cümle düşerse yanlış eşleşmedir.
// Kelime sınırları için Japonca biçimbirim çözümleyici kuromoji (Apache-2.0) kullanılır: "あり" kelimesi "ありがとう"nun, "ページ"
// "ホームページ"nin içinde sayılmaz; 分かつ ile 分かる çekimleri ayrılır (kuromoji'nin verdiği sözlük biçimi).
// Veriyi DEĞİŞTİRMEZ; yalnız rapor yazar. Depoya bağımlılık eklenmez; önce geçici bir klasöre kur:
//   (cd /tmp/kz && npm i kuromoji@0.1.2)  sonra  KUROMOJI=/tmp/kz/node_modules/kuromoji node tools/check-dict-ex.mjs --md docs/denetim/ornek-cumleler.md
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const rows = [0, 1, 2].flatMap(k => JSON.parse(fs.readFileSync(path.join(root, `data/dict/jm-${k}.json`), 'utf8')));
const tr = JSON.parse(fs.readFileSync(path.join(root, 'data/dict/tr.json'), 'utf8'));
const ex = JSON.parse(fs.readFileSync(path.join(root, 'data/dict/ex.json'), 'utf8'));
const byId = {}; rows.forEach(r => { byId[r[6]] = r; });

const KANJI = /[一-鿿々〆ヵヶ]/;
const toH = s => [...String(s)].map(c => { const n = c.charCodeAt(0); return n >= 0x30a1 && n <= 0x30f6 ? String.fromCharCode(n - 0x60) : c; }).join('');
// furiganalı cümleyi parçalara ayır: [{t: yazılış, r: okunuş, g: furigana grubu mu}]
function parse(s) {
  const out = []; let last = 0;
  s.replace(/\{([^|}]*)\|([^}]*)\}/g, (m, k, r, i) => {
    for (const ch of s.slice(last, i)) out.push({ t: ch, r: ch, g: false });
    out.push({ t: k, r, g: true }); last = i + m.length; return m;
  });
  for (const ch of s.slice(last)) out.push({ t: ch, r: ch, g: false });
  return out;
}
// Cümlede f yazılışının geçtiği her yer için o yerin okunuşu; grup ortasında başlayan/biten eşleşme okunuşsuz (null) döner
function occurrences(parts, f) {
  const plain = parts.map(p => p.t).join(''), res = [];
  const starts = []; let pos = 0; for (const p of parts) { starts.push(pos); pos += p.t.length; }
  let i = plain.indexOf(f);
  while (i >= 0) {
    const j = i + f.length; let rd = '', clean = true;
    parts.forEach((p, n) => {
      const a = starts[n], b = a + p.t.length; if (b <= i || a >= j) return;
      if (a >= i && b <= j) rd += p.r; else clean = false; // grubun bir kısmı: okunuş bölünemez
    });
    res.push({ at: i, rd: clean ? toH(rd) : null, left: plain[i - 1] || '', right: plain[j] || '' });
    i = plain.indexOf(f, i + 1);
  }
  return res;
}
// Yazılışlar: r[1]'deki diğer yazılışlar "・" ile ayrılır, ama katakana kelimenin kendisi de "・" içerebilir (ホーム・ページ):
// parçaları ana yazılışın/okunuşun alt dizisiyse bölünmez, tek yazılış (noktasız) sayılır.
const forms = r => {
  const out = [r[0]];
  if (r[1]) { const ps = r[1].split('・'); if (ps.length > 1 && ps.every(x => r[0].includes(x) || r[2].includes(x))) out.push(ps.join('')); else out.push(...ps); }
  return [...new Set(out.filter(Boolean))];
};
const require = createRequire(import.meta.url);
const kuromoji = require(process.env.KUROMOJI || 'kuromoji');
const tokenizer = await new Promise((res, rej) => kuromoji.builder({ dicPath: path.join(path.dirname(require.resolve(process.env.KUROMOJI || 'kuromoji')), '..', 'dict') }).build((e, t) => e ? rej(e) : res(t)));
// f yazılışı cümlede kelime sınırlarına oturarak geçiyor mu: ardışık sözcüklerin yüzeyi f'ye eşit, ya da son sözcük çekimliyse
// (yüzeyler + son sözcüğün sözlük biçimi) f'ye eşit. Dönen: eşleşen düz metin aralığı [başlangıç, bitiş).
function tokenHits(toks, f) {
  const out = [];
  for (let a = 0; a < toks.length; a++) {
    let pre = '';
    for (let b = a; b < toks.length && pre.length < f.length; b++) {
      const t = toks[b];
      if (pre + t.surface_form === f || (b === a ? t.basic_form === f : pre + t.basic_form === f)) out.push([toks[a].word_position - 1, t.word_position - 1 + t.surface_form.length, pre + t.basic_form === f && pre + t.surface_form !== f]);
      pre += t.surface_form;
    }
  }
  return out;
}
// düz metin aralığının furigana okunuşu (grup bölünüyorsa null)
function spanReading(parts, i, j) {
  let pos = 0, rd = '', clean = true;
  for (const p of parts) { const a = pos, b = pos + p.t.length; pos = b; if (b <= i || a >= j) continue; if (a >= i && b <= j) rd += p.r; else clean = false; }
  return clean ? toH(rd) : null;
}

function check(id, e) {
  const r = byId[id];
  if (!r) return { id, why: 'Sözlükte bu kimlikle kelime yok', r: null, e };
  const parts = parse(e[0]), plain = parts.map(p => p.t).join(''), rd = toH(r[2]);
  const toks = tokenizer.tokenize(plain);
  const fs2 = forms(r).concat(KANJI.test(r[2]) ? [] : [r[2]]);
  let bad = null, inside = null;
  for (const f of [...new Set(fs2)]) {
    for (const [i, j, conj] of tokenHits(toks, f)) {
      if (!KANJI.test(f)) return null; // kana yazılış kelime sınırına oturuyor: doğru
      const got = spanReading(parts, i, j);
      if (got === null) { inside = inside || f; continue; }
      // çekimli: sözlük biçiminin son harfi atılmış okunuş, cümledeki okunuşun başı olmalı (食べ|た ← たべる)
      const want = conj ? rd.slice(0, -1) : rd;
      if (conj ? got.startsWith(want.slice(0, Math.max(1, want.length - 1))) && got.slice(0, want.length - 1) === want.slice(0, -1) : got === want) return null;
      bad = bad || { f, got };
    }
  }
  // yazılış kelime sınırında hiç yoksa: daha uzun bir kelimenin içinde mi geçiyor?
  const sub = fs2.find(f => plain.includes(f));
  // お/ご ön ekiyle (お菓子, お願い, お母さん) geçmesi doğru kullanım sayılır
  if (sub && KANJI.test(sub) && (plain.includes('お' + sub) || plain.includes('ご' + sub))) return null;
  const conjW = r[4] === 'v' || r[4] === 'adj';
  // gerçek çekim gövdesi yalnız sonu kana olan yazılışta olur (食べる → 食べ); 計画的 → 計画 gövde değil, başka kelimedir
  const stemIn = conjW && fs2.some(f => KANJI.test(f) && f.length >= 2 && !KANJI.test(f[f.length - 1]) && plain.includes(f.slice(0, -1)));
  const affix = r[4] === 'suf' || r[4] === 'pref';
  const tokAt = i => toks.find(t => t.word_position - 1 <= i && i < t.word_position - 1 + t.surface_form.length);
  const devoice = x => x.normalize('NFD').replace(/[\u3099\u309a]/g, '').normalize('NFC').replace(/[っつちくき]/g, '*'); // っ ↔ ち/つ/く/き (一ヶ月 いちかげつ ↔ いっかげつ)
  let why, sure;
  if (bad) {
    why = `Cümlede "${bad.f}" var ama okunuşu ${bad.got}; kelimenin okunuşu ${rd}`;
    const g = devoice(bad.got), w = devoice(rd);
    sure = affix || !(r[4] === 'v' || r[4] === 'adj' ? g.startsWith(w.slice(0, -1)) : g === w); // yalnız ses değişimi (び/ひ, っ/ち): cümlenin furiganası hatalı olabilir
    why += affix ? ' (sözlükteki kelime bir ek, ör. -づくり; cümlede bağımsız kelime var)' : sure ? ' (başka kelime)' : ' (fark yalnız ses değişiminde; cümlenin furiganası hatalı olabilir)';
  } else if (inside) { why = `"${inside}" furigana grubunun içinde, başka okunuşla`; sure = true; }
  else if (sub) {
    // kana: başka kelime (どう → どうも). Ad/ek, bir fiilin parçasıysa (取り → 取り上げる) başka kelime. Birleşik ad (大学 → 大学生) anlamca yakın olabilir.
    const t = tokAt(plain.indexOf(sub)), verbal = t && /^(動詞|形容詞|助動詞)$/.test(t.pos);
    sure = !KANJI.test(sub) || affix || (verbal && !conjW);
    why = `"${sub}" yalnız daha uzun bir kelimenin parçası olarak geçiyor` + (t ? ` (${t.surface_form})` : '');
  }
  else if (stemIn) {
    // gövde başka bir fiil/sıfatın parçasıysa (分かつ ↔ 分かる, 少なめ ↔ 少ない, 楽しむ ↔ 楽しい) başka kelime; ad hâli (手伝い) için emin değilim
    const f = fs2.find(x => KANJI.test(x) && x.length >= 2 && !KANJI.test(x[x.length - 1]) && plain.includes(x.slice(0, -1)));
    const t = tokAt(plain.indexOf(f.slice(0, -1))), other = t && /^(動詞|形容詞|連体詞)$/.test(t.pos) && !fs2.includes(t.basic_form);
    sure = !!other;
    why = other ? `Cümlede başka bir kelime var: ${t.basic_form} (${t.pos === '動詞' ? 'fiil' : t.pos === '形容詞' ? 'sıfat' : 'sıfat/belirleyici'})`
      : `Kelimenin kendisi yok; yalnız gövdesi başka bir biçimde geçiyor${t ? ' (' + t.surface_form + ')' : ''}`;
  }
  else { why = 'Kelime (ya da çekimi) cümlede yok'; sure = true; }
  return { id, why, sure, r, e };
}

const bad = Object.entries(ex).map(([id, e]) => check(id, e)).filter(Boolean);
const plainS = s => s.replace(/\{([^|}]*)\|[^}]*\}/g, '$1');
console.log(`${Object.keys(ex).length} örnek cümle denetlendi, şüpheli eşleşme: ${bad.length}`);
for (const b of bad.slice(0, 400)) console.log(`${b.sure ? 'YANLIŞ' : 'EMİN DEĞİLİM'}\t${b.id}\t${b.r ? b.r[0] + '（' + b.r[2] + '）' : '?'}\t${plainS(b.e[0])}\t${b.why}`);
console.log(`kesin yanlış: ${bad.filter(b => b.sure).length}, emin değilim: ${bad.filter(b => !b.sure).length}`);

// Öneri: aynı cümleyi gerçekten içeren başka bir sözlük kelimesi (okunuşu tutan) varsa ona taşınabilir; yoksa bu kelimeden kaldır
const byForm = {}; rows.forEach(r => forms(r).forEach(f => { (byForm[f] = byForm[f] || []).push(r); }));
function suggest(b) {
  const w = b.r ? b.r[0] : '?';
  const parts = parse(b.e[0]), plain = parts.map(p => p.t).join('');
  // cümledeki sözcüklerden sözlükte karşılığı olanlar; yanlış eşleşen kelimeyle ortak parçası olan (レンズ ↔ コンタクトレンズ) önce
  const cands = [];
  for (const t of tokenizer.tokenize(plain)) {
    if (!/^(名詞|動詞|形容詞|副詞)$/.test(t.pos) || t.surface_form.length < 2 && !KANJI.test(t.surface_form)) continue;
    const i = t.word_position - 1, got = spanReading(parts, i, i + t.surface_form.length);
    for (const f of [t.basic_form, t.surface_form]) for (const r of byForm[f] || []) {
      if (String(r[6]) === String(b.id) || cands.includes(r)) continue;
      if (KANJI.test(f) && (got === null || (t.basic_form === t.surface_form && toH(r[2]) !== got))) continue; // furigana grubunun parçası ya da okunuşu tutmayan eş yazılış
      cands.push(r);
    }
  }
  const near = r => (w.includes(r[0]) || r[0].includes(w.replace(/[いるめ]$/, '')) || (KANJI.test(w[0]) && r[0][0] === w[0])) ? 0 : 1;
  cands.sort((x, y) => near(x) - near(y) || x[5] - y[5]);
  const free = cands.find(r => !ex[r[6]] && near(r) === 0);
  if (free && near(free) === 0) return `Cümleyi "${free[0]}（${free[2]}）" kelimesine taşı (cümlede o geçiyor, örneği yok); "${w}" için yeni cümle yaz.`;
  if (cands.length && near(cands[0]) === 0) return `"${w}" örneğini kaldır; cümle "${cands[0][0]}（${cands[0][2]}）" için doğru ama onun zaten örneği var. "${w}" için yeni cümle yaz.`;
  return `"${w}" örneğini kaldır ya da kelimeyi içeren yeni bir cümle yaz.`;
}

const md = arg('--md');
if (md) {
  const lines = [
    '# Sözlük örnek cümleleri: yanlış eşleşmeler', '',
    `Üretim: \`node tools/check-dict-ex.mjs --md ${md}\` (${new Date().toISOString().slice(0, 10)}). Veri değiştirilmedi; düzeltme onay bekliyor.`, '',
    `Denetlenen: \`data/dict/ex.json\` içindeki ${Object.keys(ex).length} örnek cümle (genel sözlük, JMdict kelimeleri). Şüpheli: **${bad.length}**.`, '',
    'Ölçüt: cümle kelimenin yazılışını (ya da fiil/sıfatsa çekimli hâlinin gövdesini) içermeli ve o yerin okunuşu (furigana) kelimenin',
    'okunuşuyla aynı olmalı. Yazılış daha uzun bir kelimenin içinde (ör. 日 → 日本) ya da farklı okunuşla (ör. 人 ひと → 人 にん) geçiyorsa yanlış sayılır.',
    'Kana ile yazılmış kelimelerde yalnız yazılışın geçmesine bakılır (okunuş denetlenemez); bunlar listede yoksa da gözden kaçmış olabilir.', '',
    `Sonuç: **${bad.filter(b => b.sure).length} kesin yanlış**, **${bad.filter(b => !b.sure).length} emin değilim** (birleşik kelime, ad hâli ya da furigana farkı; elle bakılmalı).`, '',
    'Not: Kana ile yazılan kelimelerde anlam denetlenemez (ör. それは "of course" anlamıyla mı, "o + konu eki" olarak mı geçiyor); bu tür eşleşmeler listede olmayabilir.', '',
    ...[['Kesin yanlış', true], ['Emin değilim', false]].flatMap(([h, k]) => [`## ${h}`, '',
      '| # | Kimlik | Kelime | Anlam (TR) | Örnek cümle | Sorun | Öneri |', '|---|---|---|---|---|---|---|',
      ...bad.filter(b => b.sure === k).map((b, i) => `| ${i + 1} | ${b.id} | ${b.r ? b.r[0] + '（' + b.r[2] + '）' : '?'} | ${(tr[b.id] || (b.r ? b.r[3] : '')).replace(/\|/g, '/').slice(0, 40)} | ${plainS(b.e[0]).replace(/\|/g, '/')}<br>${String(b.e[1] || '').replace(/\|/g, '/')} | ${b.why.replace(/\|/g, '/')} | ${(k ? '' : 'Emin değilim: ') + suggest(b).replace(/\|/g, '/')} |`), '']),
    '## Onaydan sonra', '',
    'Onay verilen satırlar için `data/dict/ex.json` güncellenir (yanlış kimlik silinir ya da cümle doğru kelimeye taşınır). Asıl neden',
    '`tools/gen-dict-ex.mjs`: (1) "・" ile ayrılmış katakana kelimeyi parçalıyor (ホーム・ページ → ページ), (2) "adj" türündeki adları da',
    'son harfi atarak gövde sayıyor (計画的 → 計画, 少なめ → 少な), (3) okunuşa bakmıyor (五月 さつき ↔ ごがつ). Üretici düzeltilip yeniden',
    'çalıştırılırsa aynı hatalar geri gelmez; bu da onay bekliyor.', ''];
  fs.mkdirSync(path.dirname(path.join(root, md)), { recursive: true });
  fs.writeFileSync(path.join(root, md), lines.join('\n'));
  console.log('rapor:', md);
}
const js = arg('--json'); if (js) fs.writeFileSync(js, JSON.stringify(bad.map(b => ({ id: b.id, w: b.r && b.r[0], r: b.r && b.r[2], ex: b.e[0], why: b.why })), null, 1));
