// Çeviri alıştırmalarında (data/n5-lessons.js: trans[].kp) olumlu/olumsuz anlam tutarlılığını denetler.
// Geçmişte bulunan gerçek hata: bir kp alternatifi "yüzebilirim" derken model cevap "yüzemem" diyordu
// (zıt anlam). Bu test o hata sınıfını otomatik yakalar: aynı boşluk için kp alternatifleri ile
// model cevabın (m) olumsuzluk durumu (negatif mi değil mi) tutarsızsa başarısız olur.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('..', import.meta.url);
const load = f => { const ctx = { window: {} }; ctx.window.JD = {}; ctx.JD = ctx.window.JD; vm.createContext(ctx); vm.runInContext(fs.readFileSync(fileURLToPath(new URL(f, ROOT)), 'utf8'), ctx); return ctx.JD; };

// Türkçe: "değil/yok/hayır/asla" gibi açık olumsuzluk sözcükleri, veya "-ebil/-abil" (yapabilirim) ile
// çelişen "-eme-/-ama-/-emez/-amaz/-emedi/-amadı" (yapamam) olumsuz yeterlilik ekleri.
// Japonca: ない/ません/なかった/ませんでした gibi standart olumsuzluk ekleri.
function negScore(s) {
  const t = String(s || '');
  const trNeg = /\b(değil|yok|hayır|asla|hiçbir)\b/i.test(t) || /\b\w*(eme|ama)(m|z|di|dı|yor|yeceğim|yecek|yacak)\w*\b/i.test(t);
  const trPos = /\b\w*(ebil|abil)\w*\b/i.test(t);
  const jpNeg = /ない|ません|なかった/.test(t);
  if (trNeg && !trPos) return 1;
  if (jpNeg) return 1;
  if (trPos) return -1; // açıkça olumlu yeterlilik
  return 0; // nötr: ne açık olumsuzluk ne de "yapabilir" kalıbı
}

function auditTrans(label, trans) {
  const problems = [];
  trans.forEach((t, i) => {
    const m = negScore(t.m);
    (t.kp || []).forEach((alts, bi) => {
      alts.forEach(alt => {
        const a = negScore(alt);
        // yalnız biri kesin olumsuz (1), diğeri kesin olumlu-yeterlilik (-1) ise çelişki say.
        if ((m === 1 && a === -1) || (m === -1 && a === 1)) {
          problems.push(`${label} trans[${i}] (${t.d}, "${t.s}") kp[${bi}] alternatifi "${alt}" model cevap "${t.m}" ile zıt anlamlı görünüyor.`);
        }
      });
    });
  });
  return problems;
}

test('N5 çeviri alıştırmaları: kp alternatifleri model cevapla zıt anlamlı değil', () => {
  const JD = load('data/n5-lessons.js');
  const problems = [];
  for (const l of JD.lessons) problems.push(...auditTrans(`Ders ${l.id}`, l.trans || []));
  assert.deepEqual(problems, []);
});
