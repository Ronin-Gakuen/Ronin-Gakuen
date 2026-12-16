// Firestore kural testi (emülatörle): 39 olumlu/olumsuz senaryo (başkasının verisi, hile, Premium, sunucu tabloları…).
// node --test bunu çalıştırmaz (emülatör gerekir). Çalıştırmak için (Java gerekir), boş bir klasörde:
//   npm i firebase-tools @firebase/rules-unit-testing firebase
//   npx firebase emulators:exec --only firestore --project rg-test "node <depo>/tests/rules-emulator.mjs"
// Kural değişince bunu çalıştır; çıktının sonunda "BAŞARISIZ 0" olmalı.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
// Paketler komutun çalıştırıldığı klasörden yüklenir (depoya bağımlılık eklenmez)
const req = createRequire(process.cwd() + '/');
const load = m => import(pathToFileURL(req.resolve(m)).href);
const { initializeTestEnvironment, assertSucceeds, assertFails } = await load('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, limit, getDocs, serverTimestamp } = await load('firebase/firestore');
const env = await initializeTestEnvironment({ projectId: 'rg-test', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const res = []; let i = 0;
async function t(name, expect, fn) { try { await (expect ? assertSucceeds(fn()) : assertFails(fn())); res.push(['OK', name]); } catch (e) { res.push(['FAIL', name, String(e.message).slice(0, 150)]); } }
const A = env.authenticatedContext('alice').firestore(), B = env.authenticatedContext('bob').firestore(), G = env.unauthenticatedContext().firestore();
const now = Date.now();
await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
  await setDoc(doc(d, 'usernames/alice_k'), { uid: 'alice' }); await setDoc(doc(d, 'usernames/bob_k'), { uid: 'bob' });
  await setDoc(doc(d, 'progress/bob'), { state: '{}', upd: 1, v: 2 });
  await setDoc(doc(d, 'pub/bob'), { u: 'bob_k', xp: 100, lvl: 2, st: 1, d: [], hide: false, upd: now - 3600000 });
  await setDoc(doc(d, 'premium/bob'), { until: 9e12 }); await setDoc(doc(d, 'lg/bob'), { x: 1 }); await setDoc(doc(d, 'reports/bob_1'), { kind: 'hata' });
});
// İlerleme
await t('Kendi ilerlemesini yazabilir', true, () => setDoc(doc(A, 'progress/alice'), { state: '{}', upd: 1, v: 2, updatedAt: serverTimestamp() }));
await t('Başkasının ilerlemesini OKUYAMAZ', false, () => getDoc(doc(A, 'progress/bob')));
await t('Başkasının ilerlemesini YAZAMAZ', false, () => setDoc(doc(A, 'progress/bob'), { state: '{}', upd: 2, v: 2, updatedAt: serverTimestamp() }));
await t('Misafir ilerleme okuyamaz', false, () => getDoc(doc(G, 'progress/bob')));
await t('İlerlemeye yabancı alan eklenemez', false, () => setDoc(doc(A, 'progress/alice'), { state: '{}', upd: 1, v: 2, updatedAt: serverTimestamp(), admin: true }));
// Kullanıcı adı
await t('Başkasının adını kendine alamaz (var olan ad)', false, () => setDoc(doc(A, 'usernames/bob_k'), { uid: 'alice' }));
await t('Ayrılmış ad alınamaz (admin)', false, () => setDoc(doc(A, 'usernames/admin'), { uid: 'alice' }));
await t('Küfürlü ad alınamaz', false, () => setDoc(doc(A, 'usernames/siktir12'), { uid: 'alice' }));
await t('Başka biri adına ad alınamaz', false, () => setDoc(doc(A, 'usernames/zzz_1'), { uid: 'bob' }));
await t('Başkasının adını silemez', false, () => deleteDoc(doc(A, 'usernames/bob_k')));
await t('Ad listesi çekilemez', false, () => getDocs(query(collection(A, 'usernames'), limit(10))));
// pub / sıralama
await t('Başkasının pub özetini değiştiremez', false, () => updateDoc(doc(A, 'pub/bob'), { xp: 999999 }));
await t('pub: başkasının adıyla özet açamaz', false, () => setDoc(doc(A, 'pub/alice'), { u: 'bob_k', xp: 0, lvl: 1, st: 0, d: [], hide: false, upd: Date.now() }));
await t('pub: geçerli kendi özeti', true, () => setDoc(doc(A, 'pub/alice'), { u: 'alice_k', xp: 0, lvl: 1, st: 0, d: [], hide: false, upd: Date.now() }));
await t('pub: XP-seviye uyumsuz reddedilir', false, () => setDoc(doc(A, 'pub/alice'), { u: 'alice_k', xp: 50000, lvl: 1, st: 0, d: [], hide: false, upd: Date.now() }));
await t('pub: tek yazmada büyük XP artışı reddedilir', false, () => updateDoc(doc(A, 'pub/alice'), { xp: 60000, lvl: 32, upd: Date.now() + 1000 }));
await t('pub: haftalık puan 200.000 reddedilir', false, () => updateDoc(doc(A, 'pub/alice'), { wx_2026_W51: 200000, upd: Date.now() + 1000 }));
await t('pub: serbest metin avatar reddedilir', false, () => updateDoc(doc(A, 'pub/alice'), { av: 'http://evil', upd: Date.now() + 1000 }));
await t('pub: kur çerçevesi (depodaki kural) kabul', true, () => updateDoc(doc(A, 'pub/alice'), { av: 'c-kon.kur.kur', upd: Date.now() + 1000 }));
await t('pub: 60 üstü liste reddedilir', false, () => getDocs(query(collection(A, 'pub'), limit(61))));
await t('pub: 60 liste izinli', true, () => getDocs(query(collection(A, 'pub'), limit(60))));
await t('pub: misafir okuyamaz', false, () => getDoc(doc(G, 'pub/bob')));
await t('pub: bulut ilerlemesi varken silinemez (bob kendisi)', false, () => deleteDoc(doc(B, 'pub/bob')));
// Takip
await t('Başkası adına takip açamaz', false, () => setDoc(doc(A, 'follows/bob_alice'), { a: 'bob', b: 'alice', t: Date.now() }));
await t('Kendini takip edemez', false, () => setDoc(doc(A, 'follows/alice_alice'), { a: 'alice', b: 'alice', t: Date.now() }));
await t('Geçerli takip', true, () => setDoc(doc(A, 'follows/alice_bob'), { a: 'alice', b: 'bob', t: Date.now() }));
await t('Takip listesi 500 sınırlı (501 red)', false, () => getDocs(query(collection(A, 'follows'), limit(501))));
// Premium ve sunucu tabloları
await t('Kendine Premium veremez', false, () => setDoc(doc(A, 'premium/alice'), { until: 9e12 }));
await t('Başkasının Premium kaydını okuyamaz', false, () => getDoc(doc(A, 'premium/bob')));
await t('Sıralama tablosu (lg) okunamaz', false, () => getDoc(doc(A, 'lg/bob')));
await t('Sıralama tablosu (lgw) yazılamaz', false, () => setDoc(doc(A, 'lgw/x_alice'), { p: 1 }));
await t('playTokens yazılamaz', false, () => setDoc(doc(A, 'playTokens/x'), { uid: 'alice' }));
// Bildirimler
await t('Başkasının bildirimini okuyamaz', false, () => getDoc(doc(A, 'reports/bob_1')));
const tt = Date.now();
await t('Kendi bildirimini yazabilir', true, () => setDoc(doc(A, 'reports/alice_' + Math.floor(tt / 20000)), { uid: 'alice', u: 'alice_k', kind: 'hata', text: 'x', page: '#today', ui: 'tr', ua: 'x', t: tt, err: '', st: 'new', title: '', where: '', el: '' }));
await t('Başkasının adıyla bildirim yazamaz', false, () => setDoc(doc(A, 'reports/alice_' + (Math.floor(tt / 20000) + 1)), { uid: 'alice', u: 'bob_k', kind: 'hata', text: 'x', page: '#', ui: 'tr', ua: 'x', t: tt + 20000, err: '', st: 'new', title: '', where: '', el: '' }));
// Presence (misafir)
await t('Misafir anonim presence yazabilir (tasarım gereği)', true, () => setDoc(doc(G, 'presence/abcdefghij123456'), { t: Date.now(), f: Date.now(), p: 'pc', ui: 'tr', a: false, s: false, v: '1' }));
await t('Misafir presence okuyamaz', false, () => getDoc(doc(G, 'presence/abcdefghij123456')));
await t('Seen: başkası adına yazamaz', false, () => setDoc(doc(A, 'seen/bob'), { t: Date.now() }));
await t('Bilinmeyen koleksiyon kapalı', false, () => setDoc(doc(A, 'foo/bar'), { x: 1 }));
await env.cleanup();
for (const r of res) console.log(r.join(' | '));
process.exitCode = res.some(r => r[0] === 'FAIL') ? 1 : 0;
console.log('TOPLAM', res.length, 'BAŞARISIZ', res.filter(r => r[0] === 'FAIL').length);
