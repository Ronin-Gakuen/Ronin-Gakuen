/* Ronin Gakuen — Premium (Google Play abonelikleri). worker/index.js /api/play/* isteklerini buraya yönlendirir.

   Premium güvenliği:
   - premium/{uid} belgesini YALNIZ bu Worker yazar (hizmet hesabıyla; Firestore kuralları tarayıcıdan yazmayı tamamen kapatır).
   - Bir satın alma, Google'a sorularak doğrulanmadan Premium verilmez.

   Gerekli gizli değişkenler (Cloudflare → Workers → ronin-gakuen → Settings → Variables and Secrets):
   - GCP_SA_KEY        (isteğe bağlı) Google Cloud hizmet hesabı JSON'u. Yoksa FIREBASE_SA kullanılır. Bu hesabın Play Console'da
                       (Kullanıcılar ve izinler) finans/abonelik görüntüleme ve sipariş yönetme izni olmalı.
   - PLAY_RTDN_SECRET  Google Play'in yenileme/iptal bildirimlerini gönderdiği adresteki gizli parola (uzun, rastgele bir metin)
   Ayarlar (wrangler.jsonc → vars): FIREBASE_PROJECT_ID, PLAY_PACKAGE, PLAY_PRODUCTS */

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }

export async function handlePremium(req, env, url) {
    try {
      return await route(req, env, url);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.code }, e.status);
      console.error('api error', e && e.stack || e);
      return json({ error: 'server' }, 500);
    }
}

async function route(req, env, url) {
  const p = url.pathname;
  if (p === '/api/play/verify' && req.method === 'POST') return playVerify(req, env);
  if (p === '/api/play/rtdn' && req.method === 'POST') return playRtdn(req, env, url);
  if (p === '/api/premium/waitlist' && req.method === 'POST') return waitlistJoin(req, env);
  if (p === '/api/premium/waitlist' && req.method === 'GET') return waitlistStatus(req, env);
  if (p === '/api/premium/waitlist' && req.method === 'DELETE') return waitlistLeave(req, env);
  if (p === '/api/admin/grant-legacy-premium' && req.method === 'POST') return grantLegacyPremium(req, env);
  if (p === '/api/admin/reset-my-grant' && req.method === 'POST') return resetMyGrant(req, env);
  if (p === '/api/admin/verify-fails' && req.method === 'GET') return listVerifyFails(req, env);
  if (p === '/api/admin/toggle-my-premium' && req.method === 'POST') return toggleMyPremium(req, env);
  throw new HttpError(404, 'not_found');
}

/* ───────────── yardımcılar: base64url, JWT ───────────── */
const enc = new TextEncoder();
function b64urlToBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64url(bytes) {
  let bin = '';
  const b = new Uint8Array(bytes);
  for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const b64urlJson = o => bytesToB64url(enc.encode(JSON.stringify(o)));
const parseJwtPart = s => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));
async function sha256Hex(s) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/* ───────────── Firebase kimlik doğrulama (ID token) ───────────── */
const FIREBASE_JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let jwksCache = { keys: null, exp: 0 };
async function firebaseKeys() {
  if (jwksCache.keys && Date.now() < jwksCache.exp) return jwksCache.keys;
  const r = await fetch(FIREBASE_JWKS);
  if (!r.ok) throw new Error('jwks ' + r.status);
  const m = /max-age=(\d+)/.exec(r.headers.get('Cache-Control') || '');
  jwksCache = { keys: (await r.json()).keys, exp: Date.now() + (m ? +m[1] : 3600) * 1000 };
  return jwksCache.keys;
}
// Başarılıysa kullanıcının uid'sini döndürür
async function verifyFirebaseUser(req, env) {
  const h = req.headers.get('Authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  const parts = token.split('.');
  if (parts.length !== 3) throw new HttpError(401, 'auth');
  let header, claims;
  try { header = parseJwtPart(parts[0]); claims = parseJwtPart(parts[1]); } catch { throw new HttpError(401, 'auth'); }
  if (header.alg !== 'RS256' || !header.kid) throw new HttpError(401, 'auth');
  const jwk = (await firebaseKeys()).find(k => k.kid === header.kid);
  if (!jwk) throw new HttpError(401, 'auth');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]), enc.encode(parts[0] + '.' + parts[1]));
  const now = Math.floor(Date.now() / 1000), pid = env.FIREBASE_PROJECT_ID || 'roningakuen';
  if (!ok
    || claims.aud !== pid
    || claims.iss !== 'https://securetoken.google.com/' + pid
    || !(claims.exp > now) || !(claims.iat <= now + 60) || !(claims.auth_time <= now + 60)
    || typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128) throw new HttpError(401, 'auth');
  return claims.sub;
}

/* ───────────── Google hizmet hesabı erişim anahtarı ───────────── */
let saToken = { token: null, exp: 0 };
async function googleAccessToken(env) {
  if (saToken.token && Date.now() < saToken.exp) return saToken.token;
  const saJson = env.GCP_SA_KEY || env.FIREBASE_SA;
  if (!saJson) throw new HttpError(503, 'not-configured');
  const sa = JSON.parse(saJson);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64urlJson({ alg: 'RS256', typ: 'JWT', kid: sa.private_key_id }) + '.' + b64urlJson({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600,
  });
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(unsigned));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + bytesToB64url(sig) }),
  });
  if (!r.ok) throw new Error('oauth ' + r.status + ' ' + await r.text());
  const j = await r.json();
  saToken = { token: j.access_token, exp: Date.now() + (j.expires_in - 120) * 1000 };
  return saToken.token;
}
async function gfetch(env, url, init = {}) {
  const t = await googleAccessToken(env);
  return fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' } });
}

/* ───────────── Firestore (REST) ───────────── */
const fsBase = env => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID || 'roningakuen'}/databases/(default)/documents/`;
function toFields(o) {
  const f = {};
  for (const [k, v] of Object.entries(o)) {
    if (v instanceof Date) f[k] = { timestampValue: v.toISOString() };
    else if (typeof v === 'string') f[k] = { stringValue: v };
    else if (typeof v === 'boolean') f[k] = { booleanValue: v };
    else if (Number.isInteger(v)) f[k] = { integerValue: String(v) };
  }
  return f;
}
async function fsGet(env, path) {
  const r = await gfetch(env, fsBase(env) + path);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('firestore get ' + r.status);
  const d = await r.json(), out = {};
  for (const [k, v] of Object.entries(d.fields || {})) out[k] = v.stringValue ?? v.timestampValue ?? v.booleanValue ?? (v.integerValue != null ? +v.integerValue : null);
  return out;
}
// Belgeyi baştan yazar. onlyIfNew: belge zaten varsa yazmaz ve false döner.
async function fsSet(env, path, data, onlyIfNew = false) {
  const r = await gfetch(env, fsBase(env) + path + (onlyIfNew ? '?currentDocument.exists=false' : ''), {
    method: 'PATCH', body: JSON.stringify({ fields: toFields(data) }),
  });
  if (onlyIfNew && (r.status === 409 || r.status === 400 || r.status === 412)) return false;
  if (!r.ok) throw new Error('firestore set ' + r.status + ' ' + await r.text());
  return true;
}
async function fsDelete(env, path) {
  const r = await gfetch(env, fsBase(env) + path, { method: 'DELETE' });
  if (!r.ok && r.status !== 404) throw new Error('firestore delete ' + r.status + ' ' + await r.text());
}

/* ───────────── Google Play abonelikleri ───────────── */
const playProducts = env => String(env.PLAY_PRODUCTS || '').split(',').map(s => s.trim()).filter(Boolean);
const ACTIVE_STATES = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED'];

async function playSubscription(env, token) {
  const r = await gfetch(env, `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${env.PLAY_PACKAGE}/purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`);
  if (r.status === 400 || r.status === 404 || r.status === 410) return null;
  if (!r.ok) throw new Error('play get ' + r.status);
  return r.json();
}
// Aboneliğin geçerli olduğu son an (Date) ve ürün. Geçersizse until = şimdi (Premium kapanır).
function playEntitlement(env, sub) {
  const allowed = playProducts(env);
  const items = (sub.lineItems || []).filter(li => allowed.includes(li.productId));
  const expiry = Math.max(0, ...items.map(li => Date.parse(li.expiryTime) || 0));
  // CANCELED: kullanıcı yenilemeyi kapattı ama ödediği süre bitene kadar Premium sürer
  const active = ACTIVE_STATES.includes(sub.subscriptionState) && expiry > Date.now();
  return { active, until: new Date(active ? expiry : Date.now()), product: items[0] ? items[0].productId : '' };
}
// Bir koleksiyondaki her belgeyi (kimlik + alanlar) sayfalayarak döndürür — fsGet'teki alan çözümlemesiyle aynı.
async function fsListAll(env, collection) {
  const out = [];
  let pageToken;
  do {
    const qs = new URLSearchParams({ pageSize: '300' });
    if (pageToken) qs.set('pageToken', pageToken);
    const r = await gfetch(env, fsBase(env) + collection + '?' + qs.toString());
    if (!r.ok) throw new Error('firestore list ' + r.status + ' ' + await r.text());
    const d = await r.json();
    for (const doc of d.documents || []) {
      const fields = {};
      for (const [k, v] of Object.entries(doc.fields || {})) fields[k] = v.stringValue ?? v.timestampValue ?? v.booleanValue ?? (v.integerValue != null ? +v.integerValue : null);
      out.push({ id: doc.name.slice(doc.name.lastIndexOf('/') + 1), ...fields });
    }
    pageToken = d.nextPageToken;
  } while (pageToken);
  return out;
}
async function playAcknowledge(env, productId, token) {
  const r = await gfetch(env, `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${env.PLAY_PACKAGE}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(token)}:acknowledge`, { method: 'POST', body: '{}' });
  if (!r.ok && r.status !== 400) throw new Error('play ack ' + r.status);
}
// premiumGrant/{uid}: KALICI ücretsiz hak (ör. eski üyelere verilen, ya da ileride elle verilecek destek hakkı).
// premium/{uid} (herkese açık, istemcinin okuduğu belge) her zaman premiumGrant ile "son bilinen GERÇEK Play
// aboneliği" arasında HANGİSİ daha uzunsa onu gösterir — böylece gerçek bir abonelik biterse/iptal olursa/iade
// edilirse, altındaki kalıcı hak (varsa) kendiliğinden geri gelir; hediyeli bir üyenin parası boşa gitmiş olmaz,
// gerçek aboneliği bitince de Premium'u tamamen kaybetmez.
async function effectiveGrant(env, uid) {
  const g = await fsGet(env, 'premiumGrant/' + uid);
  return g && g.until ? new Date(g.until) : null;
}
async function writePremium(env, uid, ent, ref) {
  // Aynı hesapta başka (daha uzun süreli) GERÇEK bir abonelik varsa, eski bir aboneliğin bitiş bildirimi onu
  // kapatmasın (ör. geç gelen bir RTDN iptal bildirimi, az önce yenilenmiş aboneliği kısaltmasın).
  const cur = await fsGet(env, 'premium/' + uid);
  if (cur && cur.src === 'play' && cur.ref !== ref && Date.parse(cur.until) > ent.until.getTime()) return;
  // premiumGrant tanıtılmadan ÖNCE verilmiş eski tip bir kalıcı hak (premium/{uid}.src==='grant') varsa, gerçek
  // satın alma onu silip üzerine yazmadan önce premiumGrant/{uid}'ye taşınır — aksi halde "Şimdi ver" hiç tekrar
  // basılmasa bile, önce hediye alıp sonra gerçekten abone olan biri kalıcı hakkını hiç geri alamazdı.
  if (cur && cur.src === 'grant' && !(await effectiveGrant(env, uid))) {
    await fsSet(env, 'premiumGrant/' + uid, { until: new Date(cur.until), upd: new Date() });
  }
  const grantUntil = await effectiveGrant(env, uid);
  if (grantUntil && grantUntil.getTime() > ent.until.getTime()) {
    // Gerçek abonelik bitmiş/iptal olmuş ya da kalıcı haktan daha kısa: kalıcı hak kazanır, Premium kapanmaz.
    await fsSet(env, 'premium/' + uid, { until: grantUntil, src: 'grant', product: '', ref: 'legacy', upd: new Date() });
    return;
  }
  await fsSet(env, 'premium/' + uid, { until: ent.until, src: 'play', product: ent.product, ref, upd: new Date() });
}

// Gerçek zamanlı bildirimler (RTDN) Play Console'da kurulmadığı sürece (bkz. "satın alma olası ihtimalleri"
// denetimi, 31 Ara): yenileme/iptal/askıya alma/iade gibi olaylar, kullanıcı uygulamayı yeniden açıp
// kendiliğinden yeniden doğrulama (restore) tetiklenmedikçe sunucuya hiç ulaşmaz. Bunun yerine her gün bir kez
// (worker/index.js'in scheduled() işleyicisi) GERÇEK (src:'play') her abonelik için Play'e doğrudan sorulur ve
// premium/{uid} güncellenir — kullanıcı web'den girip uygulamayı hiç açmasa bile. Pub/Sub/RTDN kurulunca bu iş
// gereksiz hale gelir ama kurulana kadar (ya da hiç kurulmazsa) satışı açmanın önündeki tek engel bu değildir.
export async function resyncPlaySubscriptions(env) {
  const docs = await fsListAll(env, 'premium');
  const plays = docs.filter(d => d.src === 'play' && d.ref);
  let updated = 0, failed = 0;
  await mapLimit(plays, 5, async d => {
    try {
      const owner = await fsGet(env, 'playTokens/' + d.ref);
      if (!owner || !owner.token) return; // eski kayıt, token saklanmadan önce yazılmış: elden geçirilemez
      const sub = await playSubscription(env, owner.token);
      const ent = sub ? playEntitlement(env, sub) : { active: false, until: new Date(), product: owner.product || '' };
      await writePremium(env, d.id, ent, d.ref);
      updated++;
    } catch (e) { failed++; console.error('resync', d.id, e && e.stack || e); }
  });
  return { scanned: plays.length, updated, failed };
}
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  async function worker() { while (i < items.length) { const idx = i++; out[idx] = await fn(items[idx]); } }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

// Uygulama içinden satın alma sonrası (ve "satın alımları geri yükle"de) çağrılır
// Google'ın ücret aldığı ama bizim onaylayamadığımız bir satın almayı görünür kılar (geliştirici paneli →
// "Başarısız doğrulamalar"). Tam token'ı DEĞİL, geri döndürülemez kısa bir özetini (ilk 12 hane) saklar —
// hesap + ürün + ne zaman + neden yeter, kullanıcıyı teşhis etmeye yetecek kadar.
async function logVerifyFail(env, uid, product, reason, token) {
  try {
    const tokHash = token ? (await sha256Hex(token)).slice(0, 12) : '';
    await fsSet(env, 'verifyFails/' + uid + '_' + Date.now(), { uid, product: product || '', reason, tokHash, t: new Date() });
  } catch (e) { console.error('verify-fail log error', e && e.stack || e); } // günlüğe yazamamak satın almayı etkilemesin
}
async function playVerify(req, env) {
  const uid = await verifyFirebaseUser(req, env);
  let body;
  try { body = await req.json(); } catch { throw new HttpError(400, 'bad_request'); }
  const token = body && body.purchaseToken;
  if (typeof token !== 'string' || token.length < 10 || token.length > 4096) throw new HttpError(400, 'bad_request');

  let sub;
  try {
    sub = await playSubscription(env, token);
  } catch (e) {
    await logVerifyFail(env, uid, '', 'play_api_error: ' + (e && e.message || e), token);
    throw e;
  }
  if (!sub) { await logVerifyFail(env, uid, '', 'invalid_purchase', token); throw new HttpError(400, 'invalid_purchase'); }
  const ent = playEntitlement(env, sub);
  if (!ent.product) { await logVerifyFail(env, uid, '', 'unrecognized_product', token); throw new HttpError(400, 'invalid_purchase'); }

  // Bir satın alma yalnız bir hesaba bağlanır: başka hesap aynı kodla Premium alamaz.
  // Abonelik yükseltilir/yeniden alınırsa yeni kod eskisine (linkedPurchaseToken) bağlıdır; o hesaba devam eder.
  const key = 'playTokens/' + await sha256Hex(token);
  let owner = (await fsGet(env, key));
  if (!owner && sub.linkedPurchaseToken) {
    const old = await fsGet(env, 'playTokens/' + await sha256Hex(sub.linkedPurchaseToken));
    if (old && old.uid !== uid) { await logVerifyFail(env, uid, ent.product, 'owned_by_other_account', token); throw new HttpError(409, 'owned_by_other_account'); }
  }
  if (!owner) {
    // token da saklanır: gerçek zamanlı bildirim (RTDN) kurulu olmadığında günlük yeniden-doğrulama (resyncPlaySubscriptions)
    // bu token'ı kullanarak Play'e sorup yenileme/iptal/iade gibi değişiklikleri (kullanıcı uygulamayı hiç açmasa bile) yakalar.
    const created = await fsSet(env, key, { uid, product: ent.product, token, t: new Date() }, true);
    owner = created ? { uid } : await fsGet(env, key);
  }
  if (!owner || owner.uid !== uid) { await logVerifyFail(env, uid, ent.product, 'owned_by_other_account', token); throw new HttpError(409, 'owned_by_other_account'); }

  // 3 gün içinde onaylanmayan satın almayı Google iade eder
  try {
    if (sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING') await playAcknowledge(env, ent.product, token);
    await writePremium(env, uid, ent, key.split('/')[1]);
  } catch (e) {
    await logVerifyFail(env, uid, ent.product, 'write_error: ' + (e && e.message || e), token);
    throw e;
  }
  return json({ premium: ent.active, until: ent.until.toISOString() });
}

// Google Play gerçek zamanlı bildirimleri (yenileme, iptal, iade…) Pub/Sub "push" ile buraya gelir.
// Adres: https://roningakuen.app/api/play/rtdn?secret=<PLAY_RTDN_SECRET>
async function playRtdn(req, env, url) {
  if (!env.PLAY_RTDN_SECRET || !safeEqual(url.searchParams.get('secret') || '', env.PLAY_RTDN_SECRET)) throw new HttpError(403, 'forbidden');
  let msg;
  try {
    const body = await req.json();
    msg = JSON.parse(new TextDecoder().decode(b64urlToBytes(body.message.data)));
  } catch { return new Response(null, { status: 204 }); } // bozuk ileti: tekrar gönderilmesin
  if (msg.packageName && msg.packageName !== env.PLAY_PACKAGE) return new Response(null, { status: 204 });
  const n = msg.subscriptionNotification;
  if (!n || !n.purchaseToken) return new Response(null, { status: 204 }); // test bildirimi vb.

  const hash = await sha256Hex(n.purchaseToken);
  const owner = await fsGet(env, 'playTokens/' + hash);
  if (!owner) return new Response(null, { status: 204 }); // henüz uygulama doğrulamadı; doğrulayınca yazılır
  const sub = await playSubscription(env, n.purchaseToken);
  const ent = sub ? playEntitlement(env, sub) : { active: false, until: new Date(), product: owner.product || '' };
  await writePremium(env, owner.uid, ent, hash);
  return new Response(null, { status: 204 });
}

/* ───────────── Premium bekleme listesi ("çıkınca haberdar et") ─────────────
   Satın alma açılana kadar sayfa tam satış sayfası yerine tek bir "haberdar et" düğmesi gösterir (js/premium.js).
   waitlist/{uid} = { at }. Hesaba bağlı olduğu için aynı kullanıcı hangi cihazdan bakarsa baksın (web ya da
   Android uygulaması) kayıt durumu aynıdır. Tarayıcı Firestore'u hiç doğrudan okumaz/yazmaz: bu uç nokta
   üzerinden hizmet hesabıyla okunur/yazılır, bu yüzden kural yayını gerekmez. */
async function waitlistJoin(req, env) {
  const uid = await verifyFirebaseUser(req, env);
  await fsSet(env, 'waitlist/' + uid, { at: new Date() }, true); // onlyIfNew: zaten kayıtlıysa tarihi değiştirme
  return json({ joined: true });
}
async function waitlistStatus(req, env) {
  const uid = await verifyFirebaseUser(req, env);
  const cur = await fsGet(env, 'waitlist/' + uid);
  return json({ joined: !!cur });
}
// Satış açılınca js/premium.js tek seferlik "artık açık" bildirimini gösterdikten sonra bu uç noktayla
// kendi kaydını siliyor, böylece hangi cihazdan girerse girsin ikinci kez bildirilmiyor.
async function waitlistLeave(req, env) {
  const uid = await verifyFirebaseUser(req, env);
  await fsDelete(env, 'waitlist/' + uid);
  return json({ left: true });
}

/* ───────────── Mevcut üyelere ömür boyu ücretsiz Premium (emir, 31 Ara 2026, "şu ana kadar kayıtlı olanlar") ─────────────
   Yalnız geliştirici hesabı tetikleyebilir (js/devtools.js). profiles/ (kullanıcı adı seçmiş) ve
   progress/ (ilerleme kaydetmiş) koleksiyonlarının birleşimi "kayıtlı kullanıcı" yerine geçiyor —
   ne biri ne diğeri her hesabı garanti kapsamaz (ör. yalnız Google ile girip kullanıcı adı seçmemiş,
   hiç çalışmamış bir hesap ikisinde de yok). Firebase Authentication'ı DOĞRUDAN (her hesap, kayıt
   tarihiyle) listelemek için Identity Toolkit API gerekir; bu Worker'ın hizmet hesabının o izne
   (yeni bir OAuth kapsamı + muhtemelen yeni bir IAM rolü) sahip olup olmadığı buradan doğrulanamadı,
   bu yüzden bu yaklaşım yerine Firestore'un zaten yazdığı belge oluşturma zamanı (createTime) kullanıldı.
   LEGACY_CUTOFF: yalnız bu tarihten ÖNCE oluşmuş profiles/progress belgesi olan hesaplar kapsanır — bir
   hesabın iki belgesinden biri varsa EN ERKEN olanı alınır. Bu, düğmeye ileride tekrar basılırsa
   (ör. yanlışlıkla ya da yeni bir sebeple) yeni kayıt olan kullanıcıların sessizce dahil olmasını
   engeller; emir "şu ana kadar kayıtlı olanlar" dediği an (bu PR'ın açıldığı sıradaki mesajı) sabitlendi.
   Not: createTime, hesabın GERÇEK kayıt anı değil (kullanıcı adını/ilk ilerlemeyi kayıttan sonra
   seçmiş/kaydetmiş olabilir) — tam doğru bir yöntem değil, elde mevcut en iyi yaklaşık.
   src:'grant' + ref:'legacy' işaretlenir; writePremium'daki "daha uzun süreli aboneliği koru" kuralı
   bu kaydı (until 2099) gerçek bir Play aboneliği asla kısaltmaz çünkü kontrol tam tersi yönde çalışır
   (yalnız BAŞKA bir ref'in daha uzun süresi bu kaydı değiştirmekten korunur) — bkz. not aşağıda. */
const ADMIN_UID = 'JEGpF8dDk0VwgDY1hMz3KvbKKEi1';
const LEGACY_UNTIL = new Date('2099-01-01T00:00:00Z');
const LEGACY_CUTOFF = new Date('2026-12-31T09:05:00Z'); // emir'in "şu ana kadar kayıtlı olanlar" dediği an (≈12:05 İstanbul)

async function fsListWithCreateTime(env, collection) {
  const out = [];
  let pageToken;
  do {
    const qs = new URLSearchParams({ pageSize: '300', 'mask.fieldPaths': '__name__' });
    if (pageToken) qs.set('pageToken', pageToken);
    const r = await gfetch(env, fsBase(env) + collection + '?' + qs.toString());
    if (!r.ok) throw new Error('firestore list ' + r.status + ' ' + await r.text());
    const d = await r.json();
    for (const doc of d.documents || []) out.push({ id: doc.name.slice(doc.name.lastIndexOf('/') + 1), t: Date.parse(doc.createTime) });
    pageToken = d.nextPageToken;
  } while (pageToken);
  return out;
}
// premiumGrant/{uid}'ye kalıcı hakkı yazar ve görünür premium/{uid} belgesini gerekirse tazeler (bkz. writePremium
// üstündeki not: premium/{uid} her zaman kalıcı hak ile son bilinen gerçek abonelik arasında daha uzun olanı gösterir).
async function applyGrant(env, uid) {
  await fsSet(env, 'premiumGrant/' + uid, { until: LEGACY_UNTIL, upd: new Date() });
  const cur = await fsGet(env, 'premium/' + uid);
  // Gerçek bir Play aboneliğine (src:'play') asla dokunulmaz, bitiş tarihi kalıcı haktan kısa olsa bile:
  // writePremium zaten premiumGrant'i de hesaba katıp daha uzun olanı gösterir.
  if (cur && cur.src === 'play') return 'atlandı';
  if (cur && cur.until && Date.parse(cur.until) >= LEGACY_UNTIL.getTime()) return 'atlandı'; // zaten en az bu kadar uzun bir hak görünüyor
  await fsSet(env, 'premium/' + uid, { until: LEGACY_UNTIL, src: 'grant', product: '', ref: 'legacy', upd: new Date() });
  return 'verildi';
}
async function grantLegacyPremium(req, env) {
  const uid = await verifyFirebaseUser(req, env);
  if (uid !== (env.ADMIN_UID || ADMIN_UID)) throw new HttpError(403, 'forbidden');
  const [profiles, progress] = await Promise.all([fsListWithCreateTime(env, 'profiles'), fsListWithCreateTime(env, 'progress')]);
  const earliest = new Map();
  for (const { id, t } of [...profiles, ...progress]) {
    const cur = earliest.get(id);
    if (cur == null || t < cur) earliest.set(id, t);
  }
  const cutoffMs = LEGACY_CUTOFF.getTime();
  const uids = [...earliest.entries()].filter(([, t]) => t <= cutoffMs).map(([id]) => id);
  const afterCutoff = earliest.size - uids.length;
  const results = await mapLimit(uids, 10, u => applyGrant(env, u));
  const granted = results.filter(r => r === 'verildi').length;
  return json({ scanned: uids.length, granted, skipped: uids.length - granted, afterCutoff, cutoff: LEGACY_CUTOFF.toISOString() });
}

// Geliştirici hesabının KENDİ kalıcı ücretsiz hakkını (premiumGrant/{uid}) kaldırır — gerçek bir satın almayı
// test etmek için kullanılır: aksi halde writePremium bu kalıcı hakkı (2099'a kadar) test satın almasının
// süresinden uzun bulup her zaman onu gösterir ve test hiçbir şey kanıtlamaz. Yalnız kendi hesabının kalıcı
// hakkı silinebilir — gerçek bir Play aboneliğine asla dokunmaz (premium/{uid} yalnız o anda src:'grant'
// gösteriyorsa, yani altında gerçek bir abonelik yoksa, birlikte temizlenir).
async function resetMyGrant(req, env) {
  const uid = await verifyFirebaseUser(req, env);
  if (uid !== (env.ADMIN_UID || ADMIN_UID)) throw new HttpError(403, 'forbidden');
  const grant = await fsGet(env, 'premiumGrant/' + uid);
  if (!grant) return json({ removed: false, reason: 'none' });
  await fsDelete(env, 'premiumGrant/' + uid);
  const cur = await fsGet(env, 'premium/' + uid);
  if (cur && cur.src === 'grant') await fsDelete(env, 'premium/' + uid);
  return json({ removed: true });
}
// Geliştirici hesabının kendi Premium'unu açar/kapatır — emir'in kendi ana hesabıyla uygulamayı Premium
// OLMAYAN bir kullanıcı gibi (reklam dahil) görebilmesi için. Yalnız bu hesabın kalıcı hakkını (premiumGrant,
// resetMyGrant'ın sildiği aynı kayıt) etkiler ve kaldırdığı gibi geri de verir (LEGACY_UNTIL ile aynı, süresiz).
// Gerçek bir Play aboneliği varsa (src:'play') HİÇ dokunmaz — hata döner, kazara kapatılmasın diye.
async function toggleMyPremium(req, env) {
  const uid = await verifyFirebaseUser(req, env);
  if (uid !== (env.ADMIN_UID || ADMIN_UID)) throw new HttpError(403, 'forbidden');
  const cur = await fsGet(env, 'premium/' + uid);
  if (cur && cur.src === 'play') throw new HttpError(409, 'real_subscription');
  const grant = await fsGet(env, 'premiumGrant/' + uid);
  if (grant) {
    await fsDelete(env, 'premiumGrant/' + uid);
    if (cur && cur.src === 'grant') await fsDelete(env, 'premium/' + uid);
    return json({ active: false });
  }
  await applyGrant(env, uid);
  return json({ active: true });
}
// Son 50 başarısız doğrulamayı en yeniden eskiye döndürür (geliştirici paneli).
async function listVerifyFails(req, env) {
  const uid = await verifyFirebaseUser(req, env);
  if (uid !== (env.ADMIN_UID || ADMIN_UID)) throw new HttpError(403, 'forbidden');
  const all = await fsListAll(env, 'verifyFails');
  all.sort((a, b) => Date.parse(b.t) - Date.parse(a.t));
  return json({ fails: all.slice(0, 50) });
}

// worker/feedback.js (misafir geri bildirimi) aynı Firestore yazma yardımcısını kullanır
export { fsSet };
// Sıralama (worker/league.js) aynı kimlik doğrulama ve hizmet hesabı yardımcılarını kullanır.
export { HttpError, verifyFirebaseUser, gfetch };
// tests/premium-grant.test.mjs: kalıcı hak/gerçek abonelik mantığını sahte Firestore+Play API ile sınar.
export { fsGet, writePremium, applyGrant };
