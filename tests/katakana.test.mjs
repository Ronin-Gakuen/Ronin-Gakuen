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

test('Türkçe isimler kural motoruyla doğru çıkar (y->イ, n->ン, ö/ü kombinasyonu)', () => {
  const cases = {
    Gökhan: 'ギョクハン', Furkan: 'フルカン', Ceren: 'ジェレン', Zeynep: 'ゼイネプ',
    Şeyma: 'シェイマ', Ayşe: 'アイシェ', Büşra: 'ビュシュラ'
  };
  for (const [name, exp] of Object.entries(cases)) {
    const r = conv(name);
    assert.equal(r.kana, exp, name);
    assert.equal(r.exact, false, name + ' kuraldan gelmeli (yaklaşık)');
  }
});

test('sözlükte olmayan isim yaklaşık (exact:false) işaretlenir', () => {
  const r = conv('Zzqplmx');
  assert.equal(r.exact, false);
});

test('boş girdi boş sonuç verir', () => {
  const r = conv('');
  assert.equal(r.kana, '');
});
