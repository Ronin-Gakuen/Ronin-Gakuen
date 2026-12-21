/* Ronin Gakuen — misafir geri bildirimi (2026-12-15 talimatı, bölüm 3).
   POST /api/feedback  { kind, text, page, title, where, ui, hp }   (where: soru/alıştırma/sözlük kaydı simgesinden gelince öğe bilgisi)
   Giriş yapmış kullanıcılar bildirimi doğrudan Firestore'a yazar (js/account.js, kurallar: reports/{uid}_{dilim}).
   Misafirin Firebase oturumu olmadığından o yol kapalı; Firestore kurallarını gevşetmek yerine misafir bildirimi
   bu Worker'dan, hizmet hesabıyla aynı reports koleksiyonuna yazılır. Belge adı: g_{20 sn dilimi}_{rastgele}; uid "guest".
   Koruma: yalnız kendi sitemizden (Origin), IP başına dakikada 2 (RL_EMAIL bağlaması, "fb:" önekli anahtar) ve 10 (RL_IP),
   alan doğrulaması, gizli tuzak alanı (hp: botlar doldurur, insanlar görmez). Kişisel veri (e-posta, IP) kaydedilmez. */
import { fsSet } from './premium.js';
import { appCheckGate } from './appcheck.js';

const KINDS = ['hata', 'oneri', 'ceviri', 'icerik', 'hesap', 'sikayet', 'diger']; // sikayet: kullanıcı adı/avatar/içerik şikâyeti ve kaldırma talebi (contact.html)
const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: H });
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);

export async function handleFeedback(req, env) {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const site = env.SITE_URL || 'https://roningakuen.app';
  const origin = req.headers.get('Origin') || '';
  const ok = [site, 'https://www.roningakuen.app', 'https://ronin-gakuen.roningakuen.workers.dev'];
  // PR önizlemeleri (…-ronin-gakuen.roningakuen.workers.dev) de kendi adresinden gönderebilsin
  if (!ok.includes(origin) && !/^https:\/\/[a-z0-9-]+-ronin-gakuen\.roningakuen\.workers\.dev$/.test(origin)) return json({ error: 'origin' }, 403);
  if (!(env.GCP_SA_KEY || env.FIREBASE_SA)) return json({ error: 'not-configured' }, 503);
  { const deny = await appCheckGate(req, env); if (deny) return deny; } // bot koruması (worker/appcheck.js)
  const len = +(req.headers.get('Content-Length') || 0);
  if (len > 8000) return json({ error: 'too-big' }, 413);

  const ip = req.headers.get('CF-Connecting-IP') || '';
  if (env.RL_EMAIL && !(await env.RL_EMAIL.limit({ key: 'fb:' + ip })).success) return json({ error: 'too-many' }, 429);
  if (env.RL_IP && !(await env.RL_IP.limit({ key: ip })).success) return json({ error: 'too-many' }, 429);

  let b;
  try { b = await req.json(); } catch { return json({ error: 'bad-json' }, 400); }
  if (!b || typeof b !== 'object') return json({ error: 'bad-json' }, 400);
  if (b.hp) return json({ ok: true }); // tuzak alan dolu: bot. Sessizce kabul et, yazma.
  const kind = KINDS.includes(b.kind) ? b.kind : 'diger';
  const text = str(b.text, 2000).trim();
  if (text.length < 3) return json({ error: 'text' }, 400);
  const t = Date.now();
  const doc = {
    uid: 'guest', u: '', kind, text,
    page: str(b.page, 120), title: str(b.title, 150),
    ui: b.ui === 'en' ? 'en' : 'tr',
    ua: str(req.headers.get('User-Agent'), 300),
    t, err: '', st: 'new', where: str(b.where, 200), el: ''
  };
  const rnd = Array.from(crypto.getRandomValues(new Uint8Array(6)), x => x.toString(16).padStart(2, '0')).join('');
  try {
    await fsSet(env, `reports/g_${Math.floor(t / 20000)}_${rnd}`, doc, true);
  } catch (e) {
    return json({ error: 'store' }, 502);
  }
  return json({ ok: true });
}
