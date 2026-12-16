// Ek Firestore kural testi (16 Ara uçtan uca test turu, 53 kontrol: takip, raporlar, presence, pub hilesi…). tests/rules-emulator.mjs ile birlikte; emülatörle çalışır, CANLI veriye dokunmaz. CI çalıştırmaz:
//   mkdir -p /tmp/fb && cd /tmp/fb && npm i @firebase/rules-unit-testing firebase firebase-tools
//   cp <depo>/firestore.rules <depo>/tests/rules-extra-emulator.mjs . && echo '{"firestore":{"rules":"firestore.rules"}}' > firebase.json
//   npx firebase emulators:exec --only firestore --project demo-rg "node rules-extra-emulator.mjs"
// (Java gerekir. Proje kimliği demo-rg: emülatör dışında hiçbir yere bağlanmaz.)
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, limit, serverTimestamp, runTransaction } from 'firebase/firestore';
import fs from 'node:fs';
const env = await initializeTestEnvironment({ projectId: 'demo-rg', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
const res = []; const t = async (name, p, expectOk) => { try { await (expectOk ? assertSucceeds(p) : assertFails(p)); res.push(['PASS', name]); } catch (e) { res.push(['FAIL', name, String(e.message || e).slice(0, 160)]); } };
await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
  await setDoc(doc(d, 'usernames/alice'), { uid: 'alice' }); await setDoc(doc(d, 'usernames/bob'), { uid: 'bob' });
  await setDoc(doc(d, 'progress/bob'), { state: '{}', upd: 1, v: 2 });
  await setDoc(doc(d, 'pub/bob'), { u: 'bob', xp: 100, lvl: 2, st: 1, d: [], hide: true, upd: Date.now() - 3600000 });
  await setDoc(doc(d, 'premium/alice'), { until: 1 });
});
const A = env.authenticatedContext('alice').firestore(), B = env.authenticatedContext('bob').firestore(), U = env.unauthenticatedContext().firestore();
const now = Date.now();
// İlerleme izolasyonu
await t('A kendi ilerlemesini yazar', setDoc(doc(A, 'progress/alice'), { state: '{}', upd: now, v: 2, updatedAt: serverTimestamp() }), true);
await t('A, B\'nin ilerlemesini okuyamaz', getDoc(doc(A, 'progress/bob')), false);
await t('A, B\'nin ilerlemesini yazamaz', setDoc(doc(A, 'progress/bob'), { state: '{}', upd: now, v: 2, updatedAt: serverTimestamp() }), false);
await t('A, B\'nin ilerlemesini silemez', deleteDoc(doc(A, 'progress/bob')), false);
await t('Misafir ilerleme okuyamaz', getDoc(doc(U, 'progress/bob')), false);
await t('İlerlemeye fazladan alan yazılamaz', setDoc(doc(A, 'progress/alice'), { state: '{}', upd: now + 9, v: 2, updatedAt: serverTimestamp(), xp: 1 }), false);
await t('İlerleme 5 sn içinde ikinci kez yazılamaz', setDoc(doc(A, 'progress/alice'), { state: '{}', upd: now + 10, v: 2, updatedAt: serverTimestamp() }), false);
// Sunucuya ayrılmış koleksiyonlar
for (const c of ['lg/alice', 'lgc/alice_x', 'lga/x_alice', 'lgw/x_x_alice', 'playTokens/x']) {
  await t(`${c} tarayıcıdan okunamaz`, getDoc(doc(A, c)), false);
  await t(`${c} tarayıcıdan yazılamaz`, setDoc(doc(A, c), { pts: 999999, ryo: 99999 }), false);
}
await t('A kendine Premium yazamaz', setDoc(doc(A, 'premium/alice'), { until: 9e12 }), false);
await t('A kendi Premium belgesini okur', getDoc(doc(A, 'premium/alice')), true);
await t('B, A\'nın Premium belgesini okuyamaz', getDoc(doc(B, 'premium/alice')), false);
// Kullanıcı adı
await t('A başkasının adını alamaz (bob)', setDoc(doc(A, 'usernames/bob'), { uid: 'alice' }), false);
await t('A ayrılmış ad alamaz (admin)', setDoc(doc(A, 'usernames/admin'), { uid: 'alice' }), false);
await t('A uygunsuz ad alamaz', setDoc(doc(A, 'usernames/xfuckx'), { uid: 'alice' }), false);
await t('A, B\'nin adını silemez', deleteDoc(doc(A, 'usernames/bob')), false);
await t('A profilde B\'nin adını kullanamaz', setDoc(doc(A, 'profiles/alice'), { username: 'bob', updated: serverTimestamp() }), false);
await t('A profilde kendi adını kullanır', setDoc(doc(A, 'profiles/alice'), { username: 'alice', updated: serverTimestamp() }), true);
await t('B, A\'nın profilini okuyamaz', getDoc(doc(B, 'profiles/alice')), false);
// pub (sıralama/arkadaş özeti) hile koruması
const pub = o => ({ u: 'alice', xp: 0, lvl: 1, st: 0, d: [], hide: false, upd: Date.now(), ...o });
await t('pub: başkasının adıyla yazılamaz', setDoc(doc(A, 'pub/alice'), pub({ u: 'bob' })), false);
await t('pub: XP/seviye uyumsuz yazılamaz', setDoc(doc(A, 'pub/alice'), pub({ xp: 100000, lvl: 1 })), false);
await t('pub: 300.000 üstü XP ile başlanamaz', setDoc(doc(A, 'pub/alice'), pub({ xp: 400000, lvl: 82 })), false);
await t('pub: bilinmeyen avatar yazılamaz', setDoc(doc(A, 'pub/alice'), pub({ av: '<img src=x onerror=alert(1)>' })), false);
await t('pub: rastgele alan yazılamaz', setDoc(doc(A, 'pub/alice'), pub({ admin: true })), false);
await t('pub: geçerli özet yazılır', setDoc(doc(A, 'pub/alice'), pub({ xp: 60, lvl: 2 })), true);
await t('pub: hemen ardından +50.000 XP yazılamaz', setDoc(doc(A, 'pub/alice'), pub({ xp: 50060, lvl: 29, upd: Date.now() + 1000 })), false);
await t('pub: B\'nin özeti A tarafından değiştirilemez', setDoc(doc(A, 'pub/bob'), pub({ u: 'bob' })), false);
await t('pub: tüm liste tek seferde çekilemez (limit yok)', getDocs(collection(A, 'pub')), false);
await t('pub: en fazla 60 kişilik sorgu', getDocs(query(collection(A, 'pub'), limit(60))), true);
await t('pub: misafir okuyamaz', getDoc(doc(U, 'pub/bob')), false);
await t('pub: ilerleme silinmeden özet silinemez (B)', deleteDoc(doc(B, 'pub/bob')), false);
// GİZLİLİK: hide=true olan özet başka kullanıcılarca okunabiliyor mu?
await t('GİZLİLİK: hide=true olan B\'nin özeti A tarafından okunabilir (beklenen: okunabilir, bilgi amaçlı)', getDoc(doc(A, 'pub/bob')), true);
// follows
await t('follows: A, B\'yi takip eder', setDoc(doc(A, 'follows/alice_bob'), { a: 'alice', b: 'bob', t: Date.now() }), true);
await t('follows: A, B adına takip oluşturamaz', setDoc(doc(A, 'follows/bob_alice'), { a: 'bob', b: 'alice', t: Date.now() }), false);
await t('follows: kendini takip edemez', setDoc(doc(A, 'follows/alice_alice'), { a: 'alice', b: 'alice', t: Date.now() }), false);
await t('follows: B, A\'nın takibini kaldırabilir', deleteDoc(doc(B, 'follows/alice_bob')), true);
await t('follows: limitsiz liste yok', getDocs(collection(A, 'follows')), false);
// reports
const slot = Math.floor(now / 20000);
await t('reports: kendi adına bildirim', setDoc(doc(A, `reports/alice_${slot}`), { uid: 'alice', u: '', kind: 'hata', text: 'x', page: '#today', ui: 'tr', ua: 'x', t: now, err: '', st: 'new', title: '', where: '', el: '' }), true);
await t('reports: aynı 20 sn dilimde ikinci bildirim yok', setDoc(doc(A, `reports/alice_${slot}`), { uid: 'alice', u: '', kind: 'hata', text: 'y', page: '#today', ui: 'tr', ua: 'x', t: now, err: '', st: 'new', title: '', where: '', el: '' }), false);
await t('reports: başkası adına yok', setDoc(doc(A, `reports/bob_${slot}`), { uid: 'bob', u: '', kind: 'hata', text: 'x', page: '#', ui: 'tr', ua: 'x', t: now, err: '', st: 'new', title: '', where: '', el: '' }), false);
await t('reports: kullanıcı okuyamaz', getDoc(doc(A, `reports/alice_${slot}`)), false);
await t('reports: misafir yazamaz (Worker üzerinden gider)', setDoc(doc(U, `reports/x_${slot}`), { uid: 'x' }), false);
// seen / presence
await t('seen: B, A\'nın son görülmesini okuyamaz', getDoc(doc(B, 'seen/alice')), false);
await t('presence: misafir kendi cihazını yazar', setDoc(doc(U, 'presence/abcdefghij123456'), { t: now, f: now, p: 'pc', ui: 'tr', a: false, s: false, v: '1' }), true);
await t('presence: kimse okuyamaz', getDoc(doc(A, 'presence/abcdefghij123456')), false);
for (const r of res) console.log(r.join(' | '));
console.log(`${res.filter(r => r[0] === 'PASS').length}/${res.length} PASS`);
await env.cleanup();
if (res.some(r => r[0] !== 'PASS')) process.exitCode = 1;
