// İçerik doğruluğu otomatik denetimi (japonca-icerik-denetimi skill'inin CI karşılığı).
// Yeni eklenen her çeviri alıştırması (trans) ve çoktan seçmeli soru (quiz) için, veriyi elle okumadan,
// gerçek uygulama mantığıyla (js/engine.js A.checkTrans, js/l10n.js) iki şeyi doğrular:
//   1) Model cevap kendi anahtar noktalarını (kp) gerçekten karşılıyor mu? Karşılamıyorsa ya kp yanlış/eksik
//      ya da kp ile model cevap ZIT ANLAMLI (örn. kp "can swim" ama model cümle "I can't swim" diyor).
//   2) Çoktan seçmeli sorularda doğru cevap, seçenekler arasında tam olarak bir kez mi geçiyor?
// Hem Türkçe hem (data/l10n/en ile çevrilmiş) İngilizce arayüz verisi taranır.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Taranacak içerik dosyaları: N5 dersleri/okuma + N4-N1 dilbilgisi/dinleme/kelime verileri.
const DATA_FILES = [
  'data/n5-lessons.js', 'data/n5-reading.js', 'data/n5-listening.js', 'data/n5-mock.js', 'data/n5-exampool.js', 'data/n5-vocab.js', 'data/n5-kanji.js',
  ...['n4', 'n3', 'n2', 'n1'].flatMap(lv => ['words', 'gram', 'listen'].map(p => `data/lv-${lv}-${p}.js`)),
];
const L10N_PACKS = ['n5', 'common', 'lv-n4', 'lv-n3', 'lv-n2', 'lv-n1'];

function load(ui) {
  const store = { 'rg-ui': ui };
  const ctx = {
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    navigator: { language: ui }, document: { write() { } }, console,
  };
  ctx.window = ctx; vm.createContext(ctx);
  for (const f of DATA_FILES) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  vm.runInContext(fs.readFileSync(path.join(root, 'js/l10n.js'), 'utf8'), ctx, { filename: 'js/l10n.js' });
  if (ui !== 'tr') {
    for (const pack of L10N_PACKS) {
      const f = path.join(root, 'data/l10n', ui, `${pack}.js`);
      if (fs.existsSync(f)) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
    }
    const JD = ctx.JD;
    ctx.RG_L10N.apply('n5', JD);
    ctx.RG_L10N.apply('common', JD);
    for (const lv of ['N4', 'N3', 'N2', 'N1']) if (JD.lv && JD.lv[lv]) ctx.RG_L10N.apply('lv-' + lv.toLowerCase(), JD.lv[lv]);
  }
  return ctx.JD;
}

// ---------- js/engine.js A.checkTrans'ın birebir kopyası (tam modülü yüklemek ITEM/N5/DOM bağımlılığı gerektirir) ----------
const foldTR = s => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }[c])).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ');
const RUBY = /\{([^|{}]+)\|([^|{}]+)\}/g;
const plain = s => String(s).replace(RUBY, '$1');
const reading = s => String(s).replace(RUBY, '$2');
const normJP = s => String(s).replace(/[\s。、！？!?.,「」・『』（）()]/g, '');
// Not: js/engine.js A.checkTrans, tj yönünde normJP(input)'u yalnız alts'in plain/reading biçimleriyle karşılaştırır,
// çünkü gerçek kullanımda input öğrencinin kendi yazdığı düz metindir (furigana parantezi yok). Burada input
// t.m (model cümle) olup furigana içerebilir ({漢字|かな}); bu yüzden hem kanji hem kana biçimiyle denenir.
function checkTransOk(t, input) {
  return t.kp.map(alts => {
    if (t.d === 'jt') { const u = ' ' + foldTR(input) + ' '; return alts.some(a => u.includes(foldTR(a).trim())); }
    const uPlain = normJP(plain(input)), uReading = normJP(reading(input));
    return alts.some(a => uPlain.includes(normJP(plain(a))) || uPlain.includes(normJP(reading(a))) || uReading.includes(normJP(plain(a))) || uReading.includes(normJP(reading(a))));
  });
}

// ---------- JD ağacında trans (çeviri) nesnelerini ve quiz (çoktan seçmeli) dizilerini bulan genel gezinti ----------
function isTrans(o) { return o && typeof o === 'object' && !Array.isArray(o) && (o.d === 'jt' || o.d === 'tj') && typeof o.s === 'string' && typeof o.m === 'string' && Array.isArray(o.kp); }
function isQuiz(a) { return Array.isArray(a) && a.length >= 3 && typeof a[0] === 'string' && typeof a[1] === 'string' && Array.isArray(a[2]) && a[2].length >= 2 && a[2].every(x => typeof x === 'string'); }
function collect(JD) {
  const transItems = [], quizItems = [];
  const seen = new Set();
  (function walk(o, p) {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (isTrans(o)) { transItems.push([p, o]); return; }
    if (isQuiz(o)) { quizItems.push([p, o]); return; }
    if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${p}.${i}`));
    else for (const k of Object.keys(o)) walk(o[k], `${p}.${k}`);
  })(JD, 'JD');
  return { transItems, quizItems };
}

for (const ui of ['tr', 'en']) {
  test(`içerik denetimi (${ui}): çeviri alıştırmaları kendi anahtar noktalarını karşılıyor`, () => {
    const JD = load(ui);
    const { transItems } = collect(JD);
    assert.ok(transItems.length > 50, `beklenenden az çeviri alıştırması bulundu (${transItems.length}) — veri yükleme bozulmuş olabilir`);
    const fails = [];
    for (const [p, t] of transItems) {
      const oks = checkTransOk(t, t.m);
      oks.forEach((ok, i) => { if (!ok) fails.push(`${p}: kp[${i}]=${JSON.stringify(t.kp[i])} model cümlede (${JSON.stringify(t.m)}) yok — kp yanlış/eksik ya da zıt anlamlı olabilir`); });
    }
    assert.deepEqual(fails, [], `${fails.length} çeviri alıştırmasında model cevap kendi anahtar noktasını karşılamıyor:\n` + fails.join('\n'));
  });

  test(`içerik denetimi (${ui}): çoktan seçmeli sorularda doğru cevap seçenekler arasında tam bir kez var`, () => {
    const JD = load(ui);
    const { quizItems } = collect(JD);
    assert.ok(quizItems.length > 50, `beklenenden az çoktan seçmeli soru bulundu (${quizItems.length}) — veri yükleme bozulmuş olabilir`);
    const fails = [];
    for (const [p, q] of quizItems) {
      const [question, answer, choices] = q;
      const n = choices.filter(c => c === answer).length;
      if (n === 0) fails.push(`${p}: doğru cevap ${JSON.stringify(answer)} seçenekler arasında yok (${JSON.stringify(choices)}) — soru: ${JSON.stringify(question)}`);
      else if (n > 1) fails.push(`${p}: doğru cevap ${JSON.stringify(answer)} seçenekler arasında ${n} kez tekrarlanmış (${JSON.stringify(choices)})`);
    }
    assert.deepEqual(fails, [], `${fails.length} soruda doğru cevap/seçenek tutarsızlığı:\n` + fails.join('\n'));
  });
}
