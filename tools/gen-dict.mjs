// Genel sözlük verisini üretir: data/dict/jm-0.json … jm-2.json
// Kaynak: @langle/ja ve @langle/ja-en npm paketleri (JMdict © EDRDG, CC BY-SA 4.0; sıklık: FrequencyWords/OpenSubtitles,
// Wiktionary, Leipzig, Tatoeba). Kullanım: npm pack @langle/ja @langle/ja-en, açıp klasör yollarını ver:
//   node tools/gen-dict.mjs <ja-paket-klasörü> <ja-en-paket-klasörü> [adet=30000]
// Çıktı satırı: [yazılış, diğer yazılışlar, okunuş, İngilizce anlam, tür, sıklık sırası, JMdict no]
import fs from 'node:fs';
import path from 'node:path';
const [jaDir, enDir, nArg] = process.argv.slice(2);
if (!jaDir || !enDir) { console.error('kullanım: node tools/gen-dict.mjs <ja> <ja-en> [adet]'); process.exit(1); }
const N = +nArg || 30000;
const load = (dir) => Object.assign({}, ...fs.readdirSync(dir).filter(f => /^dict-\d+\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))));
const E = load(path.join(jaDir, 'entries')), EN = load(enDir), FR = JSON.parse(fs.readFileSync(path.join(jaDir, 'freq.json'), 'utf8'));
const POS = { verb: 'v', noun: 'n', adjective: 'adj', adverb: 'adv', pronoun: 'pron', particle: 'prt', conjunction: 'conj', interjection: 'int', expression: 'exp', counter: 'ctr', prefix: 'pref', suffix: 'suf', 'auxiliary verb': 'aux', numeric: 'num' };
const rows = []; const seen = new Set();
FR.forEach((w, i) => {
  const e = E[w], en = EN[w]; if (!e || !en || seen.has(w) || rows.length >= N) return; seen.add(w);
  const senses = []; let len = 0;
  for (const [, g] of en) { if (senses.length >= 3 || len > 70) break; const s = g.replace(/\s+/g, ' ').trim(); senses.push(s); len += s.length; }
  let gloss = senses.join('; '); if (gloss.length > 110) gloss = gloss.slice(0, 107).replace(/[;,]?\s*\S*$/, '') + '…';
  const p = (en[0] && POS[en[0][0]]) || '';
  rows.push([w, (e[0] || []).filter(x => x !== w).slice(0, 2).join('・'), (e[2] || [w])[0], gloss, p, i + 1, e[4] || 0]);
});
const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'data', 'dict');
fs.mkdirSync(out, { recursive: true });
const cuts = [0, 5000, 15000, N];
for (let k = 0; k < 3; k++) fs.writeFileSync(path.join(out, `jm-${k}.json`), JSON.stringify(rows.slice(cuts[k], cuts[k + 1])));
fs.writeFileSync(path.join(out, 'README.md'), `# Genel sözlük verisi\n\nEn sık kullanılan ${rows.length} Japonca kelime, sıklık sırasına göre (jm-0: 1–5.000, jm-1: 5.001–15.000, jm-2: sonrası).\nSatır: [yazılış, diğer yazılışlar, okunuş, İngilizce anlam, tür, sıklık sırası, JMdict no]. Üretici: tools/gen-dict.mjs.\n\n## Kaynaklar ve lisans\n\nBu klasördeki veri **CC BY-SA 4.0** lisanslıdır (uygulamanın geri kalanı bu lisansa bağlı değildir).\n\n- JMdict: Electronic Dictionary Research and Development Group (EDRDG), Jim Breen ve katkıcılar. https://www.edrdg.org/edrdg/licence.html (CC BY-SA 4.0)\n- Sıklık sıraları ve seçim: Langle (@langle/ja, @langle/ja-en, CC BY-SA 4.0), şu kaynaklardan: FrequencyWords / OpenSubtitles 2018 (Hermit Dave, CC BY-SA 4.0), English Wiktionary / kaikki.org (CC BY-SA 4.0), Leipzig Corpora Collection (CC BY 4.0), Tatoeba (CC BY 2.0 FR).\n- Değişiklikler: kelimeler sıklığa göre seçildi, anlamlar kısaltıldı, biçim değiştirildi.\n`);
console.log(rows.length, 'kelime', cuts.slice(1).map((c, k) => fs.statSync(path.join(out, `jm-${k}.json`)).size));
