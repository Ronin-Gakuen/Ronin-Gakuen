/* Ronin Gakuen — kimliksiz kullanım sayaçları (denetim kararı K16)
   Amaç: yeni gelenlerin nerede bıraktığını görmek (ilk açılış → ilk adım → ilk ders → ertesi gün geri geldi mi).
   Kişisel veri YOK: kullanıcı kimliği, cihaz kimliği, IP, çerez tutulmaz. Yalnız günlük toplamlar:
     m/{YYYY-MM-DD}  { open_w: 12, open_a: 30, new_a: 4, ret1_w: 2, … }   (_w = web, _a = Android uygulaması)
   Tarayıcı her olayı günde en fazla bir kez gönderir (js/metrics.js), yani sayılar "o gün bunu yapan cihaz sayısı"dır.

   Nereden geldi (16 Ara, emir): 'open' ve 'new' olaylarıyla birlikte kaynak ADI gelir (ör. 'google', 'discord', 'direct',
   'android'); yalnız aşağıdaki SOURCES listesindekiler sayılır, gerisi 'other'. Tam adres, sayfa yolu, arama sözcüğü tutulmaz.
     m/{gün}  { src_google: 5 (o gün Google'dan gelen cihaz), nsrc_google: 2 (Google'dan gelen YENİ cihaz), … }
     mc/{gün} { reklam/paylaşım bağlantısındaki utm_campaign etiketi: n_<etiket> yeni, o_<etiket> ziyaret }
   (etiket küçük harf/rakam/_; Firestore alan adı olabilsin diye istemci - ve boşluğu _ yapar. Kampanyalar ayrı belgede: serbest metin olduğu için ana sayaç belgesini şişiremesin)
   Nasıl açtı: aynı anda v ('app' | 'pwa' | 'chrome' | 'safari' | …) ve o (işletim sistemi ailesi) → via_<v>, nvia_<v>, os_<o>.
   Android'de ilk açılışta kaynak, Play Install Referrer'dan (utm_source=google-play → 'play'; reklam/bağlantı etiketi varsa o).
   Misafir / hesaplı: 'guest' ve 'acct' olayları (o gün misafir ya da hesapla açan cihaz sayısı).

   POST /api/m      { e: ['open', 'les1'], p: 'a' | 'w', s?: 'google', v?: 'chrome', o?: 'android', c?: 'kis_kampanyasi' }   → { ok: true }
   GET  /api/m?n=30 → { days: [{ d, c: { open_w: 3, src_google: 2, … }, k: { n_kis: 1 } }] }  (yalnız geliştirici hesabı)

   Olay listesi aşağıda (EVENTS); bilinmeyen olay sessizce atlanır. Yeni olay eklerken js/metrics.js ile birlikte güncelle. */
import { HttpError, verifyFirebaseUser } from './premium.js';
import { fsStore } from './fsrest.js';
import { CONTENT } from './content-ids.js';

export const EVENTS = [
  'open',     // uygulamayı/siteyi açtı (günlük aktif cihaz)
  'new',      // ilk kez açtı (yeni cihaz)
  'ret1',     // ilk açılıştan 1 gün sonra geri geldi
  'ret7',     // 7–13. günlerde geri geldi (bir kez)
  'ret30',    // 30–59. günlerde geri geldi (bir kez)
  'tour',     // tanıtım turunu bitirdi
  'step1',    // ilk dersin 1. küçük adımını (あ satırı) bitirdi
  'les1',     // ilk dersi (1.1) geçti
  'study',    // o gün en az bir ders/alıştırma/sınav bitirdi
  'mock',     // deneme sınavını bitirdi
  'signup',   // hesapla giriş yaptı (misafirden hesaba)
  'remind',   // hatırlatmaları açtı
  'notif',    // uygulamayı hatırlatma bildiriminden açtı
  'rate_ask', // Play puan penceresi istendi
  'share',    // paylaş düğmesine bastı
  'guest',    // o gün hesapsız (misafir) kullandı
  'acct',     // o gün hesapla giriş yapmış olarak kullandı
  'journey',  // Yolculuk (#journey) sayfasını ilk kez açtı (keşif oranı, 21 Ara)
  'namecard'  // isim.html: İsminin Japoncası kartı oluşturdu (31 Ara, büyüme kampanyası)
];
// Geliş kaynakları (js/metrics.js aynı adları üretir). 'jlpt' = sitedeki /jlpt/ tanıtım sayfalarından (çoğu aramadan) geçip gelen.
export const SOURCES = ['direct', 'android', 'jlpt', 'google', 'bing', 'yandex', 'duckduckgo', 'yahoo', 'ecosia', 'brave', 'chatgpt',
  'perplexity', 'gemini', 'youtube', 'discord', 'reddit', 'x', 'instagram', 'facebook', 'tiktok', 'linkedin', 'github', 'telegram',
  'whatsapp', 'pinterest', 'eksisozluk', 'play', 'other'];
// Nasıl açtı (16 Ara, emir: "Google Play'den girenler, Chrome'dan girenler"): app = Android uygulaması (Play'den kurulan),
// pwa = ana ekrana eklenmiş site, gerisi tarayıcı ailesi. İşletim sistemi yalnız aile adı. Tam tarayıcı kimliği (user-agent) gönderilmez.
export const VIA = ['app', 'pwa', 'chrome', 'safari', 'samsung', 'firefox', 'edge', 'opera', 'yandex', 'other'];
export const OS = ['android', 'ios', 'windows', 'mac', 'linux', 'chromeos', 'other'];
export const campaign = c => (typeof c === 'string' && /^[a-z0-9_]{1,24}$/.test(c)) ? c : '';
const PLAT = { a: 'a', w: 'w' };
export const ADMIN_UID = 'JEGpF8dDk0VwgDY1hMz3KvbKKEi1'; // firestore.rules isAdmin() ile aynı

const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: H });

export const dayKey = t => new Date(t).toISOString().slice(0, 10); // UTC günü

/** İstek gövdesinden artırılacak alanları çıkarır: { open_w: 1, … }. Geçersizse boş nesne. */
export function counters(body) {
  const p = PLAT[body && body.p] || 'w';
  const list = Array.isArray(body && body.e) ? body.e.slice(0, EVENTS.length) : [];
  const inc = {};
  for (const e of list) if (EVENTS.includes(e)) inc[e + '_' + p] = 1;
  const src = typeof (body && body.s) === 'string' ? (SOURCES.includes(body.s) ? body.s : 'other') : '';
  if (src && inc['open_' + p]) inc['src_' + src] = 1;
  if (src && inc['new_' + p]) inc['nsrc_' + src] = 1;
  const via = typeof (body && body.v) === 'string' ? (VIA.includes(body.v) ? body.v : 'other') : '';
  const os = typeof (body && body.o) === 'string' ? (OS.includes(body.o) ? body.o : 'other') : '';
  if (via && inc['open_' + p]) inc['via_' + via] = 1;
  if (via && inc['new_' + p]) inc['nvia_' + via] = 1;
  if (os && inc['open_' + p]) inc['os_' + os] = 1;
  return inc;
}
/** Kampanya etiketi sayaçları (ayrı belge mc/{gün}). */
export function campCounters(body) {
  const c = campaign(body && body.c), inc = {};
  if (!c || !Array.isArray(body.e)) return inc;
  if (body.e.includes('open')) inc['o_' + c] = 1;
  if (body.e.includes('new')) inc['n_' + c] = 1;
  return inc;
}

/* ---------- Ders tamamlama hunisi (21 Ara, emir: "birinci bölümü yaptı, ikinci bölümü yaptı… yüzdelik görmek istiyorum")
   Kişi/cihaz kimliği YOK: yalnız "bu dersi ilk kez geçen cihaz sayısı", ömür boyu toplam (günlük değil).
     POST /api/m { lid: { t: 'les', lv: 'N5', id: '1.1' }, p: 'a'|'w' }
     lf/{tür}-{seviye}  { c_<ders kimliği>: 12, … }  (yalnız içerikte GERÇEKTEN var olan kimlikler sayılır) */
const safeField = id => 'c_' + String(id).replace(/[^a-zA-Z0-9]/g, '_').slice(0, 40);
export function validLesson(lid) {
  if (!lid || typeof lid !== 'object') return null;
  const t = lid.t, lv = lid.lv, id = lid.id;
  const list = CONTENT && CONTENT[t] && CONTENT[t][lv];
  if (!Array.isArray(list) || !list.includes(id)) return null;
  return { path: 'lf/' + t + '-' + lv, field: safeField(id) };
}
export async function recordLesson(store, body) {
  const v = validLesson(body && body.lid);
  if (!v) return false;
  await store.commit([{ path: v.path, data: {}, mask: [], inc: { [v.field]: 1 } }]);
  return true;
}
export async function funnelSummary(store) {
  const levels = Object.keys(CONTENT.les || {});
  const got = await store.getMany(levels.map(lv => 'lf/les-' + lv));
  const out = {};
  for (const lv of levels) out[lv] = (got.get('lf/les-' + lv) || {}).data || {};
  return { lv: out, order: CONTENT.les };
}

export async function record(store, body, now) {
  const inc = counters(body);
  if (!Object.keys(inc).length) return false;
  const w = [{ path: 'm/' + dayKey(now), data: {}, mask: [], inc }], ci = campCounters(body);
  if (Object.keys(ci).length) w.push({ path: 'mc/' + dayKey(now), data: {}, mask: [], inc: ci });
  await store.commit(w);
  return true;
}

/* ---------- Şu an aktif (16 Ara, emir: "sadece canlı sayı", kimlik yok) ----------
   Açık ve kullanılan her sekme/uygulama 5 dakikalık dilim başına EN FAZLA BİR "buradayım" sinyali yollar:
     POST /api/m { live: 1, p: 'a'|'w', v: 'chrome', u: 'g'|'h', s: 'google' }
   Sunucu yalnız o dilimin toplamlarını artırır: ml/{YYYYMMDD-HHMM} { n: 3, via_chrome: 2, u_g: 1, src_google: 1, … }
   Kimlik, IP, cihaz izi YOK: aynı kişinin iki sinyali birbirine bağlanamaz. "Şu an aktif" = son dilimdeki sayı. */
export const SLOT = 5 * 60e3;
export const slotKey = t => { const d = new Date(Math.floor(t / SLOT) * SLOT).toISOString(); return d.slice(0, 10).replace(/-/g, '') + '-' + d.slice(11, 13) + d.slice(14, 16); };
export function liveCounters(body) {
  if (!body || body.live !== 1) return {};
  const inc = { n: 1 };
  inc['p_' + (PLAT[body.p] || 'w')] = 1;
  if (typeof body.v === 'string') inc['via_' + (VIA.includes(body.v) ? body.v : 'other')] = 1;
  if (body.u === 'g' || body.u === 'h') inc['u_' + body.u] = 1;
  if (typeof body.s === 'string') inc['src_' + (SOURCES.includes(body.s) ? body.s : 'other')] = 1;
  return inc;
}
export async function recordLive(store, body, now) {
  const inc = liveCounters(body);
  if (!inc.n) return false;
  const h = 'h_' + String(new Date(now).getUTCHours()).padStart(2, '0'); // saatlik aktiflik: ömür boyu toplam, UTC saati (panelde yerel saate çevrilir)
  await store.commit([
    { path: 'ml/' + slotKey(now), data: {}, mask: [], inc },
    { path: 'mh/all', data: {}, mask: [], inc: { [h]: 1 } }
  ]);
  return true;
}
export async function hourSummary(store) {
  const d = await store.get('mh/all');
  return (d && d.data) || {};
}

/* ---------- Genel aktiflik (hesaplı kullanıcılar), yalnız SAYI — tek tek kişi listesi yok (21 Ara, emir: KVKK/mahremiyet
   endişesiyle "kaç dakika girmiş" ya da kişi bazlı "son görülme" istemiyoruz; yalnız "kaç hesap aktif" toplamı). */
export async function activeAccounts(store, now) {
  const [d7, d30] = await Promise.all([
    store.count({ col: 'seen', where: [['t', '>', now - 7 * 864e5]] }),
    store.count({ col: 'seen', where: [['t', '>', now - 30 * 864e5]] })
  ]);
  return { d7, d30 };
}
// son 1 saat (12 dilim), yeniden eskiye; ilki şu anki (dolmakta olan) dilim
export async function liveSummary(store, now) {
  const keys = []; for (let i = 0; i < 12; i++) keys.push(slotKey(now - i * SLOT));
  const got = await store.getMany(keys.map(k => 'ml/' + k));
  return keys.map((k, i) => ({ t: Math.floor((now - i * SLOT) / SLOT) * SLOT, c: (got.get('ml/' + k) || {}).data || {} }));
}

export async function summary(store, n, now) {
  n = Math.max(1, Math.min(90, +n || 30));
  const keys = []; for (let i = 0; i < n; i++) keys.push(dayKey(now - i * 864e5));
  const got = await store.getMany(keys.flatMap(k => ['m/' + k, 'mc/' + k]));
  return { days: keys.map(d => ({ d, c: (got.get('m/' + d) || {}).data || {}, k: (got.get('mc/' + d) || {}).data || {} })) };
}

export async function handleMetrics(req, env, url) {
  try {
    if (!env.FIREBASE_SA && !env.GCP_SA_KEY) return json({ error: 'not-configured' }, 503);
    const store = fsStore(env), now = Date.now();
    if (req.method === 'POST') {
      // Kimliksiz yazma yolu: Origin kontrolü burada gerekli (CSRF/kötüye kullanım). Tarayıcı aynı-kökenli
      // basit GET isteklerinde Origin göndermeyebilir, bu yüzden bu kontrol GET'e UYGULANMAZ (21 Ara düzeltmesi:
      // geliştirici paneli "Analiz" sekmesi gerçek tarayıcıda hep 403 veriyordu, çünkü GET'te Origin boş geliyordu).
      const site = env.SITE_URL || 'https://roningakuen.app';
      const origin = req.headers.get('Origin') || '';
      const allowed = [site, 'https://www.roningakuen.app', 'https://ronin-gakuen.roningakuen.workers.dev'];
      if (!allowed.includes(origin) && !/^https:\/\/[a-z0-9-]+-ronin-gakuen\.roningakuen\.workers\.dev$/.test(origin)) return json({ error: 'origin' }, 403);
      if (+(req.headers.get('Content-Length') || 0) > 2000) return json({ error: 'too-big' }, 413);
      // IP yalnız hız sınırı anahtarı olarak bellekte kullanılır, hiçbir yere yazılmaz
      const ip = req.headers.get('CF-Connecting-IP') || '';
      if (env.RL_LG && !(await env.RL_LG.limit({ key: 'm:' + ip })).success) return json({ error: 'too-many' }, 429);
      const body = await req.json().catch(() => null);
      if (body && body.live === 1) await recordLive(store, body, now);
      else { await record(store, body, now); if (body && body.lid) await recordLesson(store, body); }
      return json({ ok: true });
    }
    if (req.method === 'GET') {
      const uid = await verifyFirebaseUser(req, env);
      if (uid !== (env.ADMIN_UID || ADMIN_UID)) return json({ error: 'forbidden' }, 403);
      if (url.searchParams.get('live')) return json({ live: await liveSummary(store, now), now });
      if (url.searchParams.get('funnel')) return json(await funnelSummary(store));
      if (url.searchParams.get('hours')) return json({ h: await hourSummary(store) });
      if (url.searchParams.get('active')) return json(await activeAccounts(store, now));
      return json(await summary(store, url.searchParams.get('n'), now));
    }
    return json({ error: 'method' }, 405);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code }, e.status);
    console.error('metrics error', e && e.stack || e);
    return json({ error: 'server' }, 500);
  }
}
