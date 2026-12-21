// İngilizce arayüz: çeviri alıştırmalarında Türkçe metin kalmamalı.
// N5 dersleri ve okuma metinleri data/l10n/en/n5.js ile İngilizceye çevrilir (js/l10n.js). Bu test aynı yükleme sırasını
// Node içinde kurar ve her çeviri alıştırmasının ekranda görünen alanlarını tarar:
//   Japonca → İngilizce (d: 'jt'): model çeviri (m) ve beklenen cevaplar (kp) İngilizce olmalı
//   İngilizce → Japonca (d: 'tj'): kaynak cümle (s) İngilizce olmalı, öğrenciyi Türk sayan cümle olmamalı
// Japonca metin ve özel adlar (ALLOW) tarama dışıdır. Türkçe arayüzde hiçbir verinin değişmediği de denetlenir.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['data/n5-lessons.js', 'data/n5-reading.js', 'js/l10n.js', 'data/l10n/en/n5.js', 'data/l10n/en/common.js'];

function load(ui) {
  const store = { 'rg-ui': ui };
  const ctx = { localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, navigator: { language: ui }, document: { write() { } } };
  ctx.window = ctx; vm.createContext(ctx);
  for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  const n = ctx.RG_L10N.apply('n5', ctx.JD);
  return { JD: ctx.JD, n };
}

// Özel adlar ve iki dilde aynı yazılan sözcükler (yer, kişi, yemek adları); Türkçe sayılmaz.
// Türkiye bilerek burada yok: İngilizcede ülke adı "Turkey" olmalı, "Türkiye" kalmışsa hata sayılır.
const ALLOW = ['Ali', 'Ayşe', 'Aişe', 'Mehmet', 'Emine', 'Yamada', 'Tanaka', 'Yuki', 'Anna', 'Tokyo', 'Osaka', 'Kyoto', 'Ankara',
  'İstanbul', 'Istanbul', 'Kamakura', 'Okinawa', 'Hokkaido', 'Fuji', 'ramen', 'sushi', 'park', 'yen', 'nattō'];
const allowRe = new RegExp(`\\b(${ALLOW.join('|')})\\b`, 'giu');
// Japonca (kana, kanji, tam genişlik) ve {漢字|かな} furigana biçimi taranmaz
const stripJP = s => String(s).replace(/\{[^}]*\}/g, ' ').replace(/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+/g, ' ');
const TR_LETTERS = /[çğıöşüÇĞİÖŞÜ]/;
const TR_WORDS = /(^|[^\p{L}])(ve|bir|bu|şu|su|için|ile|değil|ben|sen|biz|çok|ama|ne|nerede|kim|evet|hayır|öğrenci|öğretmen|ist|içmek|soğuk)(?=$|[^\p{L}])/iu;
const turkish = s => { const t = stripJP(s).replace(allowRe, ' '); return TR_LETTERS.test(t) || TR_WORDS.test(t); };

function exercises(JD) {
  const out = [];
  JD.lessons.forEach((L, i) => (L.trans || []).forEach((t, k) => out.push([`lessons.${i}.trans.${k}`, t])));
  JD.reading.forEach((R, i) => R.texts.forEach((x, j) => (x.trans || []).forEach((t, k) => out.push([`reading.${i}.texts.${j}.trans.${k}`, t]))));
  return out;
}

test('İngilizce arayüz: çeviri alıştırmalarında Türkçe metin yok', () => {
  const { JD } = load('en'), bad = [];
  const ex = exercises(JD);
  assert.ok(ex.length > 100, 'çeviri alıştırmaları bulunamadı');
  for (const [p, t] of ex) {
    if (t.d === 'jt') {
      if (turkish(t.m)) bad.push(`${p}.m: ${t.m}`);
      t.kp.forEach((alts, i) => alts.forEach((a, j) => { if (turkish(a)) bad.push(`${p}.kp.${i}.${j}: ${a}`); }));
    } else if (turkish(t.s)) bad.push(`${p}.s: ${t.s}`);
  }
  assert.deepEqual(bad, [], 'İngilizce arayüzde Türkçe kalan alanlar:\n' + bad.join('\n'));
});

test('İngilizce arayüz: beklenen cevaplar çevrilmiş (Türkçesiyle aynı kalmamış)', () => {
  const tr = exercises(load('tr').JD), en = exercises(load('en').JD), bad = [];
  tr.forEach(([p, t], n) => {
    if (t.d !== 'jt') return;
    const e = en[n][1];
    t.kp.forEach((alts, i) => alts.forEach((a, j) => {
      const b = (e.kp[i] || [])[j];
      if (b === a && stripJP(a).replace(allowRe, ' ').trim() && /\p{L}/u.test(stripJP(a).replace(allowRe, ' '))) bad.push(`${p}.kp.${i}.${j}: ${a}`);
    }));
  });
  assert.deepEqual(bad, [], 'Türkçesiyle aynı kalan beklenen cevaplar:\n' + bad.join('\n'));
});

test('İngilizce arayüz: öğrenciyi Türk sayan alıştırma cümlesi yok', () => {
  const bad = exercises(load('en').JD).filter(([, t]) => t.d === 'tj' && /\bI(?:'m| am)\b[^.]*\bTurkish\b/i.test(t.s)).map(([p, t]) => `${p}: ${t.s}`);
  assert.deepEqual(bad, []);
});

test('Türkçe arayüzde veri değişmez', () => {
  const { JD, n } = load('tr');
  assert.equal(n, 0);
  const t = JD.lessons[3].trans[2];
  assert.equal(t.s, "Ben Türk'üm.");
  assert.equal(JD.lessons[4].trans[0].kp[0][0], 'bu');
});
