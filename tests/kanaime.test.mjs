// Romajiden kanaya yazma (js/kanaime.js): "nn" → ん, n + ünsüz → ん, n' → ん, sondaki n → ん, çift ünsüz → っ.
// Hem tek seferde çeviri (A.romajiToKana) hem de harf harf yazma (A.attachKanaIME) denetlenir.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../js/kanaime.js', import.meta.url), 'utf8');
function load() {
  const el = () => ({ setAttribute() { }, querySelectorAll: () => [], insertAdjacentElement() { }, classList: { toggle() { } }, set innerHTML(v) { } });
  const APP = {}, ctx = { window: { APP }, document: { createElement: el }, localStorage: { getItem: () => null, setItem() { } }, Event: class { }, setTimeout: () => 0, console };
  vm.createContext(ctx); vm.runInContext(src, ctx); return APP;
}
const A = load();
// sahte giriş alanı: her tuşta değeri günceller ve "input" olayını çağırır (tarayıcıdaki gibi)
function typeInto(text, mode) {
  const L = {}, input = {
    value: '', selectionStart: 0, form: null,
    addEventListener(t, f) { (L[t] = L[t] || []).push(f); }, setAttribute() { }, insertAdjacentElement() { },
    setSelectionRange(a) { this.selectionStart = a; }, focus() { }
  };
  const fire = (t, e) => (L[t] || []).forEach(f => f(e || { key: '' }));
  A.attachKanaIME(input, { mode });
  for (const ch of text) {
    if (ch === '\b') { fire('keydown', { key: 'Backspace' }); input.value = input.value.slice(0, -1); }
    else { fire('keydown', { key: ch }); input.value += ch; }
    input.selectionStart = input.value.length; fire('input');
  }
  return { live: input.value, done: (fire('blur'), input.value) };
}

test('tek seferde çeviri', () => {
  const cases = [['nn', 'ん'], ['konnichiha', 'こんにちは'], ['minna', 'みんな'], ['onna', 'おんな'], ['sensei', 'せんせい'], ['shinbun', 'しんぶん'],
    ['zannen', 'ざんねん'], ["kin'en", 'きんえん'], ['hon', 'ほん'], ['kitte', 'きって'], ['gakkou', 'がっこう'], ['matcha', 'まっちゃ'], ['nnnn', 'んん']];
  for (const [r, k] of cases) assert.equal(A.romajiToKana(r, true), k, r);
  assert.equal(A.romajiToKana('nn', false, 'k'), 'ン');
  assert.equal(A.romajiToKana('KO-HI-', true), 'コーヒー');
});

test('yazarken "nn" hemen ん olur', () => {
  assert.equal(typeInto('nn', 'h').live, 'ん');
  assert.equal(typeInto('honn', 'h').live, 'ほん');
  assert.equal(typeInto('nn', 'k').live, 'ン');
  assert.equal(typeInto('rame-nn', 'k').live, 'ラメーン');
});

test('harf harf yazma: akıllı n', () => {
  const cases = [['konnichiha', 'こんにちは'], ['konnnichiha', 'こんにちは'], ['minna', 'みんな'], ['onna', 'おんな'], ['sensei', 'せんせい'],
    ['shinbun', 'しんぶん'], ['zannen', 'ざんねん'], ["kin'en", 'きんえん'], ['hon', 'ほん'], ['kitte', 'きって'], ['gakkou', 'がっこう'],
    ['nnnn', 'んん'], ['konnyaku', 'こんにゃく'], ['nnni', 'んに'], ['honn\bka', 'ほか']];
  for (const [r, k] of cases) assert.equal(typeInto(r, 'h').done, k, r);
  assert.equal(typeInto('konnichiha', 'k').done, 'コンニチハ');
});
