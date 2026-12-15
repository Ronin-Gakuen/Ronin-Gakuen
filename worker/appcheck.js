/* Firebase App Check jetonunu doğrular (bot koruması). İstemci jetonu X-Firebase-AppCheck başlığında gönderir
   (js/appcheck.js → window.RG_APPCHECK_TOKEN; kullananlar: js/account.js e-posta isteği, js/feedback.js misafir bildirimi).

   Durum: 'ok' (geçerli), 'missing' (başlık yok), 'invalid' (imza/süre/proje tutmuyor).
   Zorunluluk: wrangler.jsonc → vars.APPCHECK_ENFORCE = "1" olunca jetonsuz ya da geçersiz istek 401 ile reddedilir.
   Değişken yoksa yalnız ölçülür (istek geçer): önce Firebase konsolundaki App Check ölçümleri izlenir, sonra açılır. */
const PROJECT_NUMBER = '291623320624';
const JWKS = 'https://firebaseappcheck.googleapis.com/v1/jwks';
let cache = { keys: null, exp: 0 };

function b64u(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const part = s => JSON.parse(new TextDecoder().decode(b64u(s)));

async function keys(fetchImpl) {
  if (cache.keys && Date.now() < cache.exp) return cache.keys;
  const r = await fetchImpl(JWKS);
  if (!r.ok) throw new Error('jwks ' + r.status);
  cache = { keys: (await r.json()).keys || [], exp: Date.now() + 6 * 3600 * 1000 }; // Google 6 saat önbelleklemeyi önerir
  return cache.keys;
}

export async function appCheckStatus(req, env, fetchImpl = fetch) {
  const token = req.headers.get('X-Firebase-AppCheck') || '';
  if (!token) return 'missing';
  try {
    const p = token.split('.');
    if (p.length !== 3) return 'invalid';
    const h = part(p[0]), c = part(p[1]);
    if (h.alg !== 'RS256' || h.typ !== 'JWT' || !h.kid) return 'invalid';
    const jwk = (await keys(fetchImpl)).find(k => k.kid === h.kid);
    if (!jwk) return 'invalid';
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(p[2]), new TextEncoder().encode(p[0] + '.' + p[1]));
    const num = env.FIREBASE_PROJECT_NUMBER || PROJECT_NUMBER;
    const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
    const now = Math.floor(Date.now() / 1000);
    if (!ok || c.iss !== 'https://firebaseappcheck.googleapis.com/' + num || !aud.includes('projects/' + num) || !(c.exp > now)) return 'invalid';
    return 'ok';
  } catch {
    return 'invalid';
  }
}

// Zorunluysa ve jeton geçerli değilse reddedilecek yanıtı, değilse null döndürür
export async function appCheckGate(req, env) {
  const st = await appCheckStatus(req, env);
  if (st !== 'ok') console.log('app-check', st, new URL(req.url).pathname); // Cloudflare günlüklerinde oran izlenebilir
  if (st !== 'ok' && String(env.APPCHECK_ENFORCE || '') === '1') {
    return new Response(JSON.stringify({ error: 'app-check' }), { status: 401, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  }
  return null;
}
