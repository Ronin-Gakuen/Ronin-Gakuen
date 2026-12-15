/* /api/lg/* isteklerini worker/league.js'e bağlar: kaynak (Origin) denetimi, Firebase kimlik doğrulaması, hız sınırı. */
import { HttpError, verifyFirebaseUser } from './premium.js';
import { fsStore } from './fsrest.js';
import * as LG from './league.js';

const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: H });

export async function handleLeague(req, env, url) {
  try {
    const site = env.SITE_URL || 'https://roningakuen.app';
    const origin = req.headers.get('Origin');
    // Tarayıcı Origin'i kendisi koyar; başka sitelerden gelen istekler reddedilir (Android uygulaması siteyi roningakuen.app'ten açar)
    const allowed = [site, 'https://www.roningakuen.app', 'https://ronin-gakuen.roningakuen.workers.dev', ...(env.EXTRA_ORIGINS ? String(env.EXTRA_ORIGINS).split(',') : [])];
    if (origin && !allowed.includes(origin) && !/^https:\/\/[a-z0-9-]+-ronin-gakuen\.roningakuen\.workers\.dev$/.test(origin)) return json({ error: 'origin' }, 403);
    if (!env.FIREBASE_SA && !env.GCP_SA_KEY) return json({ error: 'not-configured' }, 503);
    const uid = await verifyFirebaseUser(req, env);
    if (env.RL_LG && !(await env.RL_LG.limit({ key: uid })).success) return json({ error: 'too-many' }, 429);
    const store = fsStore(env), now = Date.now(), p = url.pathname;
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    if (p === '/api/lg/sync' && req.method === 'POST') return json(await LG.sync(store, uid, body, now));
    if (p === '/api/lg/prefs' && req.method === 'POST') return json(await LG.prefs(store, uid, body, now));
    if (p === '/api/lg/board' && req.method === 'GET') return json(await LG.board(store, uid, Object.fromEntries(url.searchParams), now));
    if (p === '/api/lg/spend' && req.method === 'POST') return json(await LG.spend(store, uid, body, now));
    if (p === '/api/lg/wipe' && req.method === 'POST') return json(await LG.wipe(store, uid));
    if (p === '/api/lg/me' && req.method === 'GET') return json(await LG.me(store, uid, now));
    return json({ error: 'not-found' }, 404);
  } catch (e) {
    if (e instanceof HttpError || e instanceof LG.ApiError) return json({ error: e.code }, e.status);
    console.error('league error', e && e.stack || e);
    return json({ error: 'server' }, 500);
  }
}

// Zamanlanmış görev: eski haftalık tabloları sil (wrangler.jsonc → triggers.crons)
export async function pruneLeague(env) {
  if (!env.FIREBASE_SA && !env.GCP_SA_KEY) return 0;
  return LG.prune(fsStore(env), Date.now());
}
