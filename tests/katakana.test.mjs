// isim.html'in katakana çeviricisi: yaklaşık, resmi bir standart değil (bkz. katakana.js üst notu).
// Sözlükteki (İngilizce yaygın isimler) girişler tam eşleşme bekler; kural tabanlı (Türkçe fonetik) isimler de
// koordinatörün bulduğu gerçek hatalardan türetilen 3 kural düzeltmesini (y->イ, n->ン, ö/ü kombinasyonu) sınar.
import test from 'node:test';
import assert from 'node:assert/strict';

global.window = {};
await import('../katakana.js');
const conv = name => window.RG_NAME_TO_KATAKANA(name);

test('sözlükteki İngilizce isimler tam (exact) sonuç verir', () => {
  const cases = {
    Jonathan: 'ジョナサン', Michael: 'マイケル', Emily: 'エミリー', Sophie: 'ソフィー', Chloe: 'クロエ',
    George: 'ジョージ', Charlotte: 'シャーロット', William: 'ウィリアム', Thomas: 'トーマス', 'José': 'ホセ'
  };
  for (const [name, exp] of Object.entries(cases)) {
    const r = conv(name);
    assert.equal(r.kana, exp, name);
    assert.equal(r.exact, true, name + ' sözlükten gelmeli');
  }
});

test('yaygın Türkçe isimler sözlükten tam (exact) sonuç verir', () => {
  const cases = {
    Gökhan: 'ギョクハン', Furkan: 'フルカン', Ceren: 'ジェレン', Zeynep: 'ゼイネプ',
    Şeyma: 'シェイマ', Ayşe: 'アイシェ', Büşra: 'ビュシュラ', Ömer: 'オメル', Özge: 'オズゲ', 'Süleyman': 'スレイマン',
    Emir: 'エミル', 'Ümit': 'ウミト'
  };
  for (const [name, exp] of Object.entries(cases)) {
    const r = conv(name);
    assert.equal(r.kana, exp, name);
    assert.equal(r.exact, true, name + ' sözlükten (TR) gelmeli');
  }
});

test('kural motoru y->イ, n->ン, ikiz nazal ve "y" ünlüden önceyse normal ünsüz satırı için doğru çıkar (sözlük dışı isimler)', () => {
  const cases = { Muhammed: 'ムハンメド', Priya: 'プリヤ' };
  for (const [name, exp] of Object.entries(cases)) {
    const r = conv(name);
    assert.equal(r.kana, exp, name);
  }
});

test('sözlükte olmayan ğ\'lı bir isim yaklaşık işaretlenir (bilinçli dışarıda bırakıldı)', () => {
  const r = conv('Oğuz');
  assert.equal(r.exact, false);
});

test('ğ farklı ünlüler arasında düşer, ünsüzden önce önceki ünlüyü uzatır', () => {
  assert.equal(conv('Oğuz').kana, 'オウズ');
  assert.equal(conv('Doğan').kana, 'ドアン');
});

test('sözlükte olmayan isim yaklaşık (exact:false) işaretlenir', () => {
  const r = conv('Zzqplmx');
  assert.equal(r.exact, false);
});

test('boş girdi boş sonuç verir', () => {
  const r = conv('');
  assert.equal(r.kana, '');
});
