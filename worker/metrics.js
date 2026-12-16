/* Ronin Gakuen — kimliksiz kullanım sayaçları (denetim kararı K16)
   Amaç: yeni gelenlerin nerede bıraktığını görmek (ilk açılış → ilk adım → ilk ders → ertesi gün geri geldi mi).
   Kişisel veri YOK: kullanıcı kimliği, cihaz kimliği, IP, çerez tutulmaz. Yalnız günlük toplamlar:
     m/{YYYY-MM-DD}  { open_w: 12, open_a: 30, new_a: 4, ret1_w: 2, … }   (_w = web, _a = Android uygulaması)
   Tarayıcı her olayı günde en fazla bir kez gönderir (js/metrics.js), yani sayılar "o gün bunu yapan cihaz sayısı"dır.

   POST /api/m      { e: ['open', 'les1'], p: 'a' | 'w' }   → { ok: true }   (herkes; kaynak + hız sınırı)
   GET  /api/m?n=30 → { days: [{ d, c: { open_w: 3, … } }] }  (yalnız geliştirici hesabı; Firebase kimliğiyle)

   Olay listesi aşağıda (EVENTS); bilinmeyen olay sessizce atlanır. Yeni olay eklerken js/metrics.js ile birlikte güncelle. */
import { HttpError, verifyFirebaseUser } from './premium.js';
import { fsStore } from './fsrest.js';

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
  'share'     // paylaş düğmesine bastı
];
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
  return inc;
}

export async function record(store, body, now) {
  const inc = counters(body);
  if (!Object.keys(inc).length) return false;
  await store.commit([{ path: 'm/' + dayKey(now), data: {}, mask: [], inc }]);
  return true;
}

export async function summary(store, n, now) {
  n = Math.max(1, Math.min(90, +n || 30));
  const keys = []; for (let i = 0; i < n; i++) keys.push(dayKey(now - i * 864e5));
  const got = await store.getMany(keys.map(k => 'm/' + k));
  return { days: keys.map(d => ({ d, c: (got.get('m/' + d) || {}).data || {} })) };
}

export async function handleMetrics(req, env, url) {
  try {
    const site = env.SITE_URL || 'https://roningakuen.app';
    const origin = req.headers.get('Origin') || '';
    const allowed = [site, 'https://www.roningakuen.app', 'https://ronin-gakuen.roningakuen.workers.dev'];
    if (!allowed.includes(origin) && !/^https:\/\/[a-z0-9-]+-ronin-gakuen\.roningakuen\.workers\.dev$/.test(origin)) return json({ error: 'origin' }, 403);
    if (!env.FIREBASE_SA && !env.GCP_SA_KEY) return json({ error: 'not-configured' }, 503);
    const store = fsStore(env), now = Date.now();
    if (req.method === 'POST') {
      if (+(req.headers.get('Content-Length') || 0) > 2000) return json({ error: 'too-big' }, 413);
      // IP yalnız hız sınırı anahtarı olarak bellekte kullanılır, hiçbir yere yazılmaz
      const ip = req.headers.get('CF-Connecting-IP') || '';
      if (env.RL_LG && !(await env.RL_LG.limit({ key: 'm:' + ip })).success) return json({ error: 'too-many' }, 429);
      const body = await req.json().catch(() => null);
      await record(store, body, now);
      return json({ ok: true });
    }
    if (req.method === 'GET') {
      const uid = await verifyFirebaseUser(req, env);
      if (uid !== (env.ADMIN_UID || ADMIN_UID)) return json({ error: 'forbidden' }, 403);
      return json(await summary(store, url.searchParams.get('n'), now));
    }
    return json({ error: 'method' }, 405);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code }, e.status);
    console.error('metrics error', e && e.stack || e);
    return json({ error: 'server' }, 500);
  }
}
