// Kalıcı ücretsiz hak (premiumGrant) ile gerçek Play aboneliği arasındaki öncelik mantığını sahte
// Firestore + Play Developer API ile sınar (gerçek ağ/kimlik bilgisi gerekmez).
// Çalıştır: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { writePremium, fsGet, fsSet, resyncPlaySubscriptions, applyGrant } from '../worker/premium.js';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const FAKE_SA = JSON.stringify({
  client_email: 'test@example.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  private_key_id: 'test',
});

function fakeEnv(playSubResponder) {
  const docs = new Map(); // 'collection/id' -> {field: value}
  function toJsonFields(data) {
    const fields = {};
    for (const [k, v] of Object.entries(data)) {
      if (v instanceof Date) fields[k] = { timestampValue: v.toISOString() };
      else if (typeof v === 'string') fields[k] = { stringValue: v };
      else fields[k] = { stringValue: String(v) };
    }
    return fields;
  }
  function fromJsonFields(fields) {
    const out = {};
    for (const [k, v] of Object.entries(fields || {})) out[k] = v.stringValue ?? v.timestampValue ?? v.booleanValue ?? (v.integerValue != null ? +v.integerValue : null);
    return out;
  }
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u === 'https://oauth2.googleapis.com/token') {
      return { ok: true, status: 200, json: async () => ({ access_token: 'fake', expires_in: 3600 }) };
    }
    if (u.startsWith('https://androidpublisher.googleapis.com/')) {
      const m = u.match(/tokens\/([^/:]+)/);
      const token = decodeURIComponent(m[1]);
      const sub = playSubResponder ? playSubResponder(token) : null;
      if (!sub) return { ok: false, status: 404, text: async () => 'not found' };
      return { ok: true, status: 200, json: async () => sub };
    }
    if (u.startsWith('https://firestore.googleapis.com/')) {
      const path = u.replace('https://firestore.googleapis.com/v1/projects/roningakuen/databases/(default)/documents/', '');
      const method = init.method || 'GET';
      if (method === 'GET' && path.includes('pageSize')) {
        const [coll] = path.split('?');
        const documents = [];
        for (const [k, data] of docs) {
          if (k.startsWith(coll.replace(/\/$/, '') + '/')) documents.push({ name: 'projects/x/databases/(default)/documents/' + k, fields: toJsonFields(data) });
        }
        return { ok: true, status: 200, json: async () => ({ documents }) };
      }
      if (method === 'GET') {
        const key = path.split('?')[0];
        if (!docs.has(key)) return { ok: false, status: 404, json: async () => ({}) };
        return { ok: true, status: 200, json: async () => ({ fields: toJsonFields(docs.get(key)) }) };
      }
      if (method === 'PATCH') {
        const [key, qs] = path.split('?');
        if (qs === 'currentDocument.exists=false' && docs.has(key)) return { ok: false, status: 409, text: async () => 'exists' };
        const body = JSON.parse(init.body);
        docs.set(key, fromJsonFields(body.fields));
        return { ok: true, status: 200, json: async () => ({}) };
      }
      if (method === 'DELETE') {
        docs.delete(path.split('?')[0]);
        return { ok: true, status: 200, json: async () => ({}) };
      }
    }
    throw new Error('beklenmeyen istek: ' + u);
  };
  return { env: { FIREBASE_SA: FAKE_SA, FIREBASE_PROJECT_ID: 'roningakuen', PLAY_PACKAGE: 'app.roningakuen.twa', PLAY_PRODUCTS: 'premium_monthly,premium_yearly' }, docs };
}

function sub(state, expiryTime, product = 'premium_monthly') {
  return { subscriptionState: state, lineItems: [{ productId: product, expiryTime }] };
}

test('hediye (premiumGrant) + gerçek abonelik: daha uzun olan kazanır, sonra abonelik bitince hediye geri gelir', async () => {
  const { env, docs } = fakeEnv();
  await fsSet(env, 'premiumGrant/u1', { until: new Date('2099-01-01'), upd: new Date() });
  // Gerçek abonelik daha kısa: hediye görünmeye devam eder.
  await writePremium(env, 'u1', { active: true, until: new Date('2027-06-01'), product: 'premium_monthly' }, 'tok1');
  assert.equal((await fsGet(env, 'premium/u1')).src, 'grant');
  assert.equal(new Date((await fsGet(env, 'premium/u1')).until).getFullYear(), 2099);
});

test('eski tip hediye (yalnız premium/{uid}.src=grant, premiumGrant yok) gerçek satın almadan önce otomatik taşınır', async () => {
  const { env } = fakeEnv();
  await fsSet(env, 'premium/u2', { until: new Date('2099-01-01'), src: 'grant', product: '', ref: 'legacy', upd: new Date() });
  // Gerçek abonelik daha kısa olsa bile hediyenin kaybolmaması gerekir (taşınıp korunur).
  await writePremium(env, 'u2', { active: true, until: new Date('2027-03-01'), product: 'premium_monthly' }, 'tok2');
  assert.equal((await fsGet(env, 'premium/u2')).src, 'grant');
  // premiumGrant artık ayrı kalıcı kayıtta da var: gerçek abonelik daha SONRA kısalsa/bitse bile kaybolmaz.
  const g = await fsGet(env, 'premiumGrant/u2');
  assert.ok(g && new Date(g.until).getFullYear() === 2099);
});

test('hediyesi olmayan kullanıcıda gerçek abonelik normal şekilde yazılır', async () => {
  const { env } = fakeEnv();
  await writePremium(env, 'u3', { active: true, until: new Date('2027-01-01'), product: 'premium_yearly' }, 'tok3');
  const p = await fsGet(env, 'premium/u3');
  assert.equal(p.src, 'play'); assert.equal(p.ref, 'tok3');
});

test('toplu hediye (Şimdi ver) tekrar basılırsa gerçek Play aboneliğinin üzerine yazmaz', async () => {
  const { env } = fakeEnv();
  // u7 önce 21 Aralık eski-üye hediyesini almış (src:'grant'), sonra gerçekten abone olmuş (src:'play',
  // bitişi 2099'dan kısa). "Şimdi ver" tekrar basılırsa bu gerçek abonelik kaydı bozulmamalı.
  await fsSet(env, 'premiumGrant/u7', { until: new Date('2099-01-01'), upd: new Date() });
  await fsSet(env, 'premium/u7', { until: new Date('2027-02-01'), src: 'play', product: 'premium_monthly', ref: 'tokreal', upd: new Date() });
  const r = await applyGrant(env, 'u7');
  assert.equal(r, 'atlandı');
  const p = await fsGet(env, 'premium/u7');
  assert.equal(p.src, 'play'); // gerçek abonelik kaydı korunmuş
  assert.equal(p.ref, 'tokreal');
  assert.equal(new Date(p.until).toISOString().slice(0, 10), '2027-02-01');
  // Kalıcı hak ayrı kayıtta hâlâ duruyor: gerçek abonelik bir gün biterse writePremium/resync onu geri getirir.
  const g = await fsGet(env, 'premiumGrant/u7');
  assert.ok(g && new Date(g.until).getFullYear() === 2099);
});

test('günlük senkronizasyon: yenileme bulunur, iptal/iade kaybolan abonelik hediyeyi geri getirir, Play\'e ulaşılamazsa kimse Premium\'u kaybetmez', async () => {
  const { env, docs } = fakeEnv(token => {
    if (token === 'renewed') return sub('SUBSCRIPTION_STATE_ACTIVE', '2027-09-01T00:00:00Z');
    if (token === 'refunded') return null; // Play artık bu token'ı tanımıyor (iade/iptal sonrası 404/410 benzeri)
    if (token === 'unreachable') throw new Error('ağ hatası (simüle)');
    return null;
  });
  // u4: Android'de yenilenmiş gerçek abone — eski kayıt kısa görünüyor, senkron sonrası uzasın.
  await fsSet(env, 'premium/u4', { until: new Date('2027-01-01'), src: 'play', product: 'premium_monthly', ref: 'h4', upd: new Date() });
  await fsSet(env, 'playTokens/h4', { uid: 'u4', product: 'premium_monthly', token: 'renewed', t: new Date() });
  // u5: hediyesi de olan ama gerçek aboneliği iade edilmiş/iptal edilmiş kullanıcı — hediye geri gelmeli.
  await fsSet(env, 'premiumGrant/u5', { until: new Date('2099-01-01'), upd: new Date() });
  await fsSet(env, 'premium/u5', { until: new Date('2027-01-01'), src: 'play', product: 'premium_monthly', ref: 'h5', upd: new Date() });
  await fsSet(env, 'playTokens/h5', { uid: 'u5', product: 'premium_monthly', token: 'refunded', t: new Date() });
  // u6: Play'e şu an ulaşılamıyor (geçici ağ hatası) — Premium'u ASLA kaybetmemeli.
  await fsSet(env, 'premium/u6', { until: new Date('2027-05-01'), src: 'play', product: 'premium_monthly', ref: 'h6', upd: new Date() });
  await fsSet(env, 'playTokens/h6', { uid: 'u6', product: 'premium_monthly', token: 'unreachable', t: new Date() });

  const r = await resyncPlaySubscriptions(env);
  assert.equal(r.scanned, 3);
  assert.equal(r.failed, 1); // yalnız u6 (ağ hatası)

  assert.equal(new Date((await fsGet(env, 'premium/u4')).until).toISOString().slice(0, 10), '2027-09-01'); // yenileme yakalandı
  assert.equal((await fsGet(env, 'premium/u5')).src, 'grant'); // hediye geri geldi
  const u6 = await fsGet(env, 'premium/u6');
  assert.equal(new Date(u6.until).toISOString().slice(0, 10), '2027-05-01'); // dokunulmadı, Premium kaybolmadı
});
