// Ronin Gakuen — içerik denetimi (20 Aralık 2026) metin düzeltmeleri.
// Veri dosyalarındaki yazım/çeviri hatalarını birebir metin değiştirerek düzeltir. Tekrar çalıştırmak güvenlidir:
// zaten düzeltilmiş olan atlanır. Bir dosya başka bir dalda değişip birleştirmede çakışırsa, çakışmayı o dalın
// lehine çözüp bu betiği yeniden çalıştırmak yeter.
// Türkçe kaynak metin değişirse data/l10n/en/ içindeki aynı kaynak metin de değişmeli (l10n.js çeviriyi yalnız
// kaynak birebir aynıysa uygular); o dosyalar listede ayrıca yazılı.
// Çalıştır: node tools/metin-duzeltme.mjs            (sonra: node tools/gen-static.mjs)
//           node tools/metin-duzeltme.mjs --kontrol  (yalnız rapor; bekleyen düzeltme varsa çıkış kodu 1)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// [dil, dosyalar, eski, yeni, not]
export const FIXES = [
  // ---- Türkçe ----
  ['TR', ['data/lv-n4-gram.js', 'data/l10n/en/lv-n4.js'], '(ben bekletettim)', '(ben beklettim)', 'N4 ettirgen-edilgen dersi: "bekletettim" diye bir fiil yok; 待たせた = "beklettim".'],
  ['TR', ['data/readings-x2.js', 'data/l10n/en/common.js'], 'stoğa girmesi', 'stoka girmesi', 'TDK: stok, -ku (yumuşamaz) → "stoka".'],
  ['TR', ['data/dict/tr.json'], 'mal girişi (stoğa)', 'mal girişi (stoka)', 'TDK: stok → "stoka".'],
  ['TR', ['data/lv-n1-gram.js', 'data/l10n/en/lv-n1.js'], 'İki kişiyi zıtlayarak değerlendirme', 'İki kişiyi karşılaştırarak değerlendirme', '"zıtlamak" Türkçede yok.'],
  ['TR', ['data/lv-n4-words.js'], 'Bu civarda doğalgaz var mı?', 'Bu civarda doğal gaz var mı?', 'TDK: "doğal gaz" ayrı yazılır.'],
  ['TR', ['data/lv-n1-words.js'], '"tr":"önyargı"', '"tr":"ön yargı"', 'TDK: "ön yargı" ayrı yazılır.'],
  ['TR', ['data/lv-n2-gram.js', 'data/l10n/en/lv-n2.js'], 'Önyargıları ve aceleci', 'Ön yargıları ve aceleci', 'TDK: "ön yargı" ayrı yazılır.'],
  ['TR', ['data/lv-n1-words.js'], '"tr":"tüm salon, oybirliği"', '"tr":"tüm salon, oy birliği"', 'TDK: "oy birliği" ayrı yazılır.'],
  ['TR', ['data/lv-n1-words.js'], '"tr":"ipekböceği"', '"tr":"ipek böceği"', 'TDK: "ipek böceği" ayrı yazılır.'],
  ['TR', ['js/perks.js'], 'film ve dizi altyazıları', 'film ve dizi alt yazıları', 'TDK: "alt yazı" ayrı yazılır.'],
  ['TR', ['data/n5-lessons.js', 'data/l10n/en/n5.js'], 'Ayrılırken: さようなら; evden çıkarken', 'Ayrılırken (resmî ve biraz kalıcı bir veda hissi taşır; yakın arkadaşlar günlük hayatta pek kullanmaz): さようなら; evden çıkarken', 'Kullanıcı önerisi (sayonara çevirisi): さようなら "hoşça kal"tan daha resmî/kalıcıdır; bağlama göre (öğrenciden öğretmene günlük rutin vedada hâlâ doğru) blanket "elveda" yerine nüans notu eklendi.'],
  ['EN', ['data/l10n/en/n5.js'], 'When parting: さようなら; when leaving home', 'When parting (formal, with a sense of a more final farewell; rarely used among close friends in daily life): さようなら; when leaving home', 'İngilizce karşılığı, TR düzeltmesiyle eşleşsin diye güncellendi.'],
  // ---- İngilizce: kanji anlamlarındaki yazım hataları (KANJIDIC/JMdict kaynaklı) ----
  ['EN', ['data/lv-n1-words.js'], 'Tea Pavillion', 'Tea Pavilion', 'Yazım: pavilion.'],
  ['EN', ['data/lv-n1-words.js'], 'Cedar, Sandlewood, Spindle Tree', 'Cedar, Sandalwood, Spindle Tree', 'Yazım: sandalwood.'],
  ['EN', ['data/lv-n1-words.js'], 'model, dummy, marquette', 'model, dummy, maquette', 'Yazım: maquette (maket).'],
  ['EN', ['data/lv-n2-words.js'], 'cue, excuse, motive, impetus, occassion', 'cue, excuse, motive, impetus, occasion', 'Yazım: occasion.'],
  ['EN', ['data/lv-n2-words.js'], 'handy, convenient suitable, reasoanble, moderate', 'handy, convenient, suitable, reasonable, moderate', 'Yazım: reasonable; eksik virgül.'],
  ['EN', ['data/lv-n2-words.js'], 'Dirty, Pollute, Disgrace, Rape', 'Dirty, Pollute, Disgrace, Defile', 'Öğrenme uygulamasına uygun olmayan sözlük anlamı; aynı anlamı veren "defile" ile değişti.'],
  // ---- İngilizce: JMdict'ten kalan "-- … --" işaretleri ----
  ['EN', ['data/n5-vocab.js'], '-- honorific form for 人 (ひと) --; way of doing', 'person (honorific form of 人 ひと); way of doing', 'JMdict işaretleri ("-- … --") ekranda kalmış.'],
  ['EN', ['data/lv-n4-words.js'], '(someone else\'s) house; home -- polite word for 家 (いえ) --', '(someone else\'s) house; home (polite word for 家 いえ)', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n4-words.js'], '"-- honorific expression for いく, くる, and いる --"', '"to go, to come, to be (honorific for いく, くる and いる)"', 'JMdict işaretleri; anlam başa alındı.'],
  ['EN', ['data/lv-n4-words.js'], '"-- extra-modest expression for する --"', '"to do (humble form of する)"', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n4-words.js'], '"-- honorific expression for する --"', '"to do (honorific form of する)"', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n4-words.js'], '"-- extra-modest expression for いる --"', '"to be (humble form of いる)"', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n4-words.js'], '"-- extra-modest (humble) expression for 言う (いう) --"', '"to say (humble form of 言う いう)"', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n4-words.js'], '"-- humble expression for あげる --"', '"to give (humble form of あげる)"', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n4-words.js'], 'to be visible; -- polite verb meaning 来る (くる) --', 'to be visible; to come (polite form of 来る くる)', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n4-words.js'], '"-- honorific form of 食べる (たべる) and 飲む (のむ) --"', '"to eat, to drink (honorific form of 食べる たべる and 飲む のむ)"', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n4-words.js'], '"-- honorific expression for いう --"', '"to say (honorific form of いう)"', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n3-words.js'], '"-- colloquial form of ください; typically used by children or women --"', '"please (casual form of ください, used mostly by children and women)"', 'JMdict işaretleri.'],
  ['EN', ['data/lv-n1-words.js'], '"-- a formal greeting used at the beginning of a letter --"', '"Dear Sir or Madam (formal opening of a letter)"', 'JMdict işaretleri.'],
];

// Kanji anlamlarında küçük harfle kalmış özel adlar (KANJIDIC hepsini küçük yazar): yalnız İngilizce anlam alanlarında.
const PROPER = { spain: 'Spain', africa: 'Africa', asia: 'Asia', europe: 'Europe', italy: 'Italy', england: 'England', english: 'English',
  korea: 'Korea', chinese: 'Chinese', japanese: 'Japanese', japan: 'Japan', buddha: 'Buddha', buddhist: 'Buddhist', kyoto: 'Kyoto', usa: 'USA',
  france: 'France', germany: 'Germany', holland: 'Holland', india: 'India', confucian: 'Confucian', shinto: 'Shinto', russia: 'Russia',
  yao: 'Yao', manchu: 'Manchu', latin: 'Latin', nara: 'Nara', philippines: 'Philippines', poland: 'Poland', yamato: 'Yamato', sino: 'Sino',
  "t'ang": "T'ang" };
const PROPER_RE = new RegExp(`(^|[^A-Za-z'])(${Object.keys(PROPER).map(k => k.replace(/'/g, "\\'")).join('|')})(?![A-Za-z])`, 'g');
const cap = s => s.replace(PROPER_RE, (m, a, w) => a + PROPER[w]).replace(/\bSino-, china\b/g, 'Sino-, China').replace(/\b(T'ang), china\b/, '$1, China');
// alan seçiciler: [dosya, düzenli ifade (1. grup = İngilizce anlam)]
const CAP_FIELDS = [
  ['data/n5-kanji.js', /("en": ")([^"]*)(")/g],
  ['data/radicals.js', /(JD\.kmeanEn=)(\{[^}]*\})/g],
  ['data/radcomp.js', /(\["[^"\]]*",")([^"]*)(")/g],
];

// "dilbilgisi" → TDK yazımı "dil bilgisi" (emir'in kararı, 20 Ara). Adresler (/jlpt/n5/dilbilgisi/) değişmez:
// "/" ile komşu ya da tek tırnak içinde tek başına duran (adres parçası) kullanımlar atlanır.
const DB_FILES = ['js/kanjiguide.js', 'js/authfirst.js', 'js/placement.js', 'js/path.js', 'js/guide.js', 'js/gramtips.js', 'index.html',
  'data/lv-n4-gram.js', 'data/lv-n4-words.js', 'data/onkun.js', 'data/lv-n2-words.js', 'data/lv-n3-words.js', 'data/readings-x2.js',
  'data/dict/tr.json', 'data/l10n/en/onkun.js', 'data/l10n/en/common.js', 'data/l10n/en/lv-n4.js'];
const DB_RE = /(?<![\/\w-])([Dd])ilbilgis(?!i\/)(?!i')/g;

const check = process.argv.includes('--kontrol');
let pending = 0, done = 0, missing = 0;
const files = new Map();
const get = f => { if (!files.has(f)) files.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8')); return files.get(f); };
for (const [, fl, oldS, newS] of FIXES) {
  for (const f of fl) {
    const t = get(f);
    if (t.includes(oldS)) { pending++; files.set(f, t.split(oldS).join(newS)); }
    else if (t.includes(newS)) done++;
    else { missing++; console.warn(`! bulunamadı: ${f}: ${oldS.slice(0, 60)}`); }
  }
}
for (const [f, re] of CAP_FIELDS) {
  const t = get(f);
  const u = t.replace(re, (m, a, b, c = '') => {
    if (f === 'data/radicals.js') return a + b.replace(/:"([^"]*)"/g, (mm, v) => `:"${cap(v)}"`);
    return a + cap(b) + c;
  });
  if (u !== t) { pending++; files.set(f, u); }
}
for (const f of DB_FILES) { const t = get(f), u = t.replace(DB_RE, '$1il bilgis'); if (u !== t) { pending++; files.set(f, u); } }
if (check) { console.log(`bekleyen: ${pending}, uygulanmış: ${done}, bulunamayan: ${missing}`); process.exit(pending ? 1 : 0); }
for (const [f, t] of files) fs.writeFileSync(path.join(ROOT, f), t);
console.log(`uygulandı: ${pending}, zaten uygulanmış: ${done}, bulunamayan: ${missing}`);
