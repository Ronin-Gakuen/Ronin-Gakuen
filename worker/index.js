/* Ronin Gakuen — Cloudflare Worker
   Statik dosyalar (assets) aynen sunulur; yalnız /api/* istekleri buraya gelir (wrangler.jsonc → run_worker_first).

   POST /api/auth-email  { type: "reset" | "verify" | "signin", email?, lang?: "tr"|"en" }
     Firebase'in e-posta şablonlarındaki bağlantı (action URL) bu projede konsoldan değiştirilemiyor
     (EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED). Bu yüzden bağlantıyı Firebase'e ürettirip (returnOobLink) e-postayı
     kendimiz gönderiyoruz; bağlantı doğrudan https://roningakuen.app/?mode=…&oobCode=… sayfamıza açılır.

   Gerekli gizli değerler (wrangler secret put …):
     FIREBASE_SA   Firebase hizmet hesabı JSON'u (Proje ayarları → Hizmet hesapları → Yeni özel anahtar)
     RESEND_KEY    Resend API anahtarı (roningakuen.app alan adı Resend'de doğrulanmış olmalı)
   İsteğe bağlı değişkenler (vars): MAIL_FROM, SITE_URL

   /api/lg/*  → worker/league.js (JLPT liglerine göre sıralama, sıralama puanı ve ryo; sunucu doğrular)
   POST /api/play/verify, /api/play/rtdn  → worker/premium.js (Premium aboneliği; ayrıntılar orada)
   GET/POST /api/premium/waitlist         → worker/premium.js (satın alma kapalıyken "çıkınca haberdar et" kaydı)
   POST/GET /api/admin/*                  → worker/premium.js (geliştirici paneli: eski üyelere ücretsiz Premium, test satın alma sıfırlama, başarısız doğrulama listesi)
   POST /api/feedback  → worker/feedback.js (giriş yapmamış kullanıcının geri bildirimi)
   POST/GET /api/m     → worker/metrics.js (kimliksiz günlük kullanım sayaçları; kişisel veri yok)
   Gizli değerler yoksa 503 döner; uygulama o zaman Firebase'in kendi e-postasına geri düşer. */

import { handlePremium, resyncPlaySubscriptions } from './premium.js';
import { handleFeedback } from './feedback.js';
import { handleLeague, pruneLeague } from './league-http.js';
import { handleMetrics } from './metrics.js';
import { appCheckGate } from './appcheck.js';

const PROJECT = 'roningakuen';
const OK = { ok: true };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/api/auth-email') return handleAuthEmail(req, env);
    if (url.pathname === '/api/feedback') return handleFeedback(req, env); // misafir geri bildirimi (worker/feedback.js)
    if (url.pathname.startsWith('/api/play/') || url.pathname === '/api/premium/waitlist' || url.pathname.startsWith('/api/admin/')) return handlePremium(req, env, url); // Premium: Google Play abonelikleri + bekleme listesi + geliştirici paneli (worker/premium.js)
    if (url.pathname.startsWith('/api/lg/')) return handleLeague(req, env, url); // Sıralama, puan ve ryo (worker/league.js)
    if (url.pathname === '/api/m') return handleMetrics(req, env, url); // kimliksiz kullanım sayaçları (worker/metrics.js)
    if (url.pathname.startsWith('/api/')) return json({ error: 'not-found' }, 404);
    return env.ASSETS.fetch(req);
  },
  async scheduled(event, env, ctx) {
    // Haftada bir: 8 haftadan eski haftalık sıralama kayıtları silinir (veri saklama süresi)
    if (event.cron === '0 3 * * 1') return ctx.waitUntil(pruneLeague(env));
    // Günde bir: gerçek zamanlı bildirim (RTDN) kurulu değilken her gerçek Play aboneliğini doğrudan Play'e
    // sorup tazeler (yenileme/iptal/askıya alma/iade), kullanıcı uygulamayı hiç açmasa bile (worker/premium.js)
    if (event.cron === '0 4 * * *') return ctx.waitUntil(resyncPlaySubscriptions(env));
  }
};

async function handleAuthEmail(req, env) {
  const site = env.SITE_URL || 'https://roningakuen.app';
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  // Yalnız kendi sitemizden gelen istekler (tarayıcı Origin başlığını kendisi koyar)
  const origin = req.headers.get('Origin') || '';
  const allowed = [site, 'https://www.roningakuen.app', 'https://ronin-gakuen.roningakuen.workers.dev'];
  if (!allowed.includes(origin)) return json({ error: 'origin' }, 403);
  if (!env.FIREBASE_SA || !env.RESEND_KEY) return json({ error: 'not-configured' }, 503);
  // Bot koruması (App Check): APPCHECK_ENFORCE="1" ise geçerli jeton zorunlu (worker/appcheck.js)
  { const deny = await appCheckGate(req, env); if (deny) return deny; }

  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad-json' }, 400); }
  const type = body && body.type;
  const lang = body && body.lang === 'en' ? 'en' : 'tr';
  let email = String((body && body.email) || '').trim().toLowerCase();

  // Kötüye kullanıma karşı basit hız sınırı (Cloudflare rate limit bağlamaları varsa)
  const ip = req.headers.get('CF-Connecting-IP') || '';
  if (env.RL_IP && !(await env.RL_IP.limit({ key: ip })).success) return json({ error: 'too-many' }, 429);

  let token;
  try { token = await googleToken(env.FIREBASE_SA); } catch (e) { return json({ error: 'token' }, 500); }

  let req2;
  if (type === 'reset') {
    if (!validEmail(email)) return json({ error: 'auth/invalid-email' }, 400);
    req2 = { requestType: 'PASSWORD_RESET', email };
  } else if (type === 'signin') {
    if (!validEmail(email)) return json({ error: 'auth/invalid-email' }, 400);
    req2 = { requestType: 'EMAIL_SIGNIN', email, continueUrl: site + '/', canHandleCodeInApp: true };
  } else if (type === 'verify') {
    // Doğrulama e-postası yalnız giriş yapmış kullanıcının kendi adresine gider
    const idToken = String((body && body.idToken) || '');
    const who = await gapi(token, 'accounts:lookup', { idToken });
    const u = who.ok && who.data.users && who.data.users[0];
    if (!u || !u.email) return json({ error: 'auth/invalid-user-token' }, 401);
    if (u.emailVerified) return json(OK);
    email = u.email.toLowerCase();
    req2 = { requestType: 'VERIFY_EMAIL', email };
  } else {
    return json({ error: 'type' }, 400);
  }
  if (env.RL_EMAIL && !(await env.RL_EMAIL.limit({ key: type + ':' + email })).success) return json({ error: 'too-many' }, 429);

  const r = await gapi(token, 'accounts:sendOobCode', { ...req2, returnOobLink: true });
  if (!r.ok) {
    const msg = (r.data && r.data.error && r.data.error.message) || '';
    // Hesap yoksa da "gönderildi" deriz (hangi adreslerin kayıtlı olduğu dışarıdan anlaşılmasın)
    if (/EMAIL_NOT_FOUND|USER_NOT_FOUND/.test(msg)) return json(OK);
    if (/INVALID_EMAIL/.test(msg)) return json({ error: 'auth/invalid-email' }, 400);
    if (/TOO_MANY|QUOTA/.test(msg)) return json({ error: 'too-many' }, 429);
    return json({ error: 'firebase', detail: msg.slice(0, 80) }, 502);
  }
  const link = ourLink(r.data.oobLink, site, lang);
  if (!link) return json({ error: 'link' }, 502);

  const mail = template(type, lang, link, email);
  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM || 'Ronin Gakuen <noreply@roningakuen.app>',
      to: [email], subject: mail.subject, html: mail.html, text: mail.text
    })
  });
  if (!sent.ok) return json({ error: 'mail' }, 502);
  return json(OK);
}

/* Firebase'in verdiği bağlantıdan mode ve oobCode'u alıp kendi sayfamıza yönlendiren bağlantı kurar */
function ourLink(oobLink, site, lang) {
  try {
    const u = new URL(oobLink);
    const p = u.searchParams;
    const mode = p.get('mode'), code = p.get('oobCode');
    if (!mode || !code) return null;
    const q = new URLSearchParams({ mode, oobCode: code, lang });
    if (p.get('apiKey')) q.set('apiKey', p.get('apiKey'));
    return site + '/?' + q.toString();
  } catch { return null; }
}

const T = {
  reset: {
    tr: { subject: 'Ronin Gakuen · Şifreni sıfırla', h: 'Şifreni sıfırla', p: 'Ronin Gakuen hesabın ({email}) için şifre sıfırlama isteği aldık. Yeni şifreni belirlemek için aşağıdaki düğmeye bas.', b: 'Yeni şifre belirle', n: 'Bu isteği sen yapmadıysan bu e-postayı görmezden gelebilirsin; şifren değişmez. Bağlantı 1 saat geçerlidir.' },
    en: { subject: 'Ronin Gakuen · Reset your password', h: 'Reset your password', p: 'We received a request to reset the password for your Ronin Gakuen account ({email}). Press the button below to choose a new password.', b: 'Set a new password', n: "If you didn't ask for this, you can ignore this email; your password won't change. The link is valid for 1 hour." }
  },
  verify: {
    tr: { subject: 'Ronin Gakuen · E-posta adresini doğrula', h: 'E-posta adresini doğrula', p: 'Ronin Gakuen hesabındaki e-posta adresinin ({email}) sana ait olduğunu doğrulamak için aşağıdaki düğmeye bas.', b: 'Adresimi doğrula', n: 'Bu hesabı sen açmadıysan bu e-postayı görmezden gelebilirsin.' },
    en: { subject: 'Ronin Gakuen · Verify your email', h: 'Verify your email address', p: 'Press the button below to confirm that {email} belongs to you and finish setting up your Ronin Gakuen account.', b: 'Verify my email', n: "If you didn't create this account, you can ignore this email." }
  },
  signin: {
    tr: { subject: 'Ronin Gakuen · Giriş bağlantın', h: 'Giriş bağlantın', p: 'Ronin Gakuen\'e ({email}) şifresiz giriş yapmak için aşağıdaki düğmeye bas.', b: 'Giriş yap', n: 'Bu isteği sen yapmadıysan bu e-postayı görmezden gelebilirsin. Bağlantı yalnız bir kez kullanılabilir.' },
    en: { subject: 'Ronin Gakuen · Your sign-in link', h: 'Your sign-in link', p: 'Press the button below to sign in to Ronin Gakuen ({email}) without a password.', b: 'Sign in', n: "If you didn't ask for this, you can ignore this email. The link can be used only once." }
  }
};

function template(type, lang, link, email) {
  const t = T[type][lang];
  const p = esc(t.p).replace('{email}', '<b>' + esc(email) + '</b>');
  const alt = lang === 'en' ? 'If the button does not work, copy this link into your browser:' : 'Düğme çalışmazsa bu bağlantıyı tarayıcına yapıştır:';
  // Gönderen kimliği (6563 s. Kanun, e-posta iletilerinde hizmet sağlayıcının tanınabilmesi). Bu e-postalar yalnız kullanıcının isteğiyle giden
  // hesap iletileridir (pazarlama değil), bu yüzden abonelikten çıkma bağlantısı gerekmez; bunu açıkça yazıyoruz.
  const foot = lang === 'en'
    ? 'You received this account email because it was requested for this address. We do not send marketing emails. Ronin Studio · support@roningakuen.app · https://roningakuen.app/contact.html'
    : 'Bu hesap e-postası, bu adres için istendiği için gönderildi. Pazarlama e-postası göndermeyiz. Ronin Studio · destek@roningakuen.app · https://roningakuen.app/contact.html';
  const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"></head>
<body style="margin:0;padding:0;background:#0f141c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0f141c;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Noto Sans JP',sans-serif;color:#e8e6e3">
<tr><td align="center" style="padding-bottom:18px">
 <div style="display:inline-block;width:52px;height:52px;line-height:50px;border:2px solid #e25b45;border-radius:10px;color:#e25b45;font-size:30px;font-weight:700;transform:rotate(-4deg)">学</div>
 <div style="font-size:22px;font-weight:700;margin-top:10px;color:#f2f0ed">Ronin Gakuen</div>
 <div style="font-size:12px;color:#8b93a1">浪人学園</div>
</td></tr>
<tr><td style="background:#161d28;border:1px solid #263041;border-radius:14px;padding:26px 24px">
 <h1 style="margin:0 0 12px;font-size:19px;color:#f2f0ed">${esc(t.h)}</h1>
 <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#c9cdd4">${p}</p>
 <p style="margin:0 0 22px;text-align:center"><a href="${esc(link)}" style="display:inline-block;background:#e25b45;color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 26px;border-radius:10px">${esc(t.b)}</a></p>
 <p style="margin:0;font-size:13px;line-height:1.55;color:#8b93a1">${esc(t.n)}</p>
</td></tr>
<tr><td style="padding:18px 6px 0;font-size:12px;line-height:1.5;color:#6b7384">${esc(alt)}<br><a href="${esc(link)}" style="color:#e25b45;word-break:break-all">${esc(link)}</a></td></tr>
<tr><td style="padding:14px 6px 0;font-size:11px;line-height:1.5;color:#5b6272">${esc(foot)}</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${t.h}\n\n${t.p.replace('{email}', email)}\n\n${link}\n\n${t.n}\n\nRonin Gakuen · 浪人学園\n${foot}`;
  return { subject: t.subject, html, text };
}

/* --- Google API --- */
async function gapi(token, method, body) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT}/${method}`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  let data = {}; try { data = await r.json(); } catch { }
  return { ok: r.ok, data };
}

let cached = null; // { token, exp } — aynı Worker örneği içinde yeniden kullanılır
async function googleToken(saJson) {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.token;
  const sa = JSON.parse(saJson);
  const enc = o => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const head = enc({ alg: 'RS256', typ: 'JWT' });
  const claim = enc({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/firebase', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + claim));
  const jwt = head + '.' + claim + '.' + b64url(new Uint8Array(sig));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + jwt
  });
  const d = await r.json();
  if (!r.ok || !d.access_token) throw new Error('token');
  cached = { token: d.access_token, exp: now + (d.expires_in || 3600) };
  return cached.token;
}

function b64url(bytes) {
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const validEmail = e => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function json(o, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
