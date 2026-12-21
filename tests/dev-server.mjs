// Yerel deneme sunucusu: statik dosyalar + /api/lg/* (worker/league.js, bellek içi Firestore ile).
// Kimlik doğrulama YOK: "Authorization: Bearer test:<uid>" kabul edilir. Yalnız yerel test içindir, yayına gitmez.
// Çalıştır: node tests/dev-server.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { memStore } from './memstore.mjs';
import * as LG from '../worker/league.js';
import * as M from '../worker/metrics.js';
const root = process.env.ROOT ? path.resolve(process.env.ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = +process.argv[2] || 8787;
const store = memStore();
let clockOffset = 0; // testlerde zamanı ileri almak için: POST /__clock {ms}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (s, o) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (url.pathname === '/__clock') { let b = ''; for await (const c of req) b += c; clockOffset += JSON.parse(b || '{}').ms || 0; return send(200, { clockOffset }); }
  if (url.pathname === '/api/m') { // kimliksiz sayaçlar (worker/metrics.js); GET için "Bearer test:<ADMIN_UID>"
    const now = Date.now() + clockOffset;
    if (req.method === 'POST') {
      let b = ''; for await (const c of req) b += c; let body = null; try { body = JSON.parse(b || 'null'); } catch { }
      if (body && body.live === 1) await M.recordLive(store, body, now);
      else { await M.record(store, body, now); if (body && body.lid) await M.recordLesson(store, body); }
      return send(200, { ok: true });
    }
    if ((req.headers.authorization || '') !== 'Bearer test:' + M.ADMIN_UID) return send(403, { error: 'forbidden' });
    if (url.searchParams.get('live')) return send(200, { live: await M.liveSummary(store, now), now });
    if (url.searchParams.get('funnel')) return send(200, await M.funnelSummary(store));
    if (url.searchParams.get('hours')) return send(200, { h: await M.hourSummary(store) });
    if (url.searchParams.get('active')) return send(200, await M.activeAccounts(store, now));
    return send(200, await M.summary(store, url.searchParams.get('n'), now));
  }
  if (url.pathname.startsWith('/api/lg/')) {
    const m = /^Bearer test:([a-z0-9_]+)$/.exec(req.headers.authorization || '');
    if (!m) return send(401, { error: 'auth' });
    const uid = m[1];
    if (!store.docs.has('profiles/' + uid)) store.docs.set('profiles/' + uid, { data: { username: uid }, ut: 'p' });
    let body = {}; if (req.method === 'POST') { let b = ''; for await (const c of req) b += c; try { body = JSON.parse(b || '{}'); } catch { } }
    const now = Date.now() + clockOffset, p = url.pathname;
    try {
      if (p === '/api/lg/sync') return send(200, await LG.sync(store, uid, body, now));
      if (p === '/api/lg/prefs') return send(200, await LG.prefs(store, uid, body, now));
      if (p === '/api/lg/board') return send(200, await LG.board(store, uid, Object.fromEntries(url.searchParams), now));
      if (p === '/api/lg/spend') return send(200, await LG.spend(store, uid, body, now));
      if (p === '/api/lg/wipe') return send(200, await LG.wipe(store, uid));
      if (p === '/api/lg/me') return send(200, await LG.me(store, uid, now));
      return send(404, { error: 'not-found' });
    } catch (e) { return send(e.status || 500, { error: e.code || String(e) }); }
  }
  let f = path.join(root, decodeURIComponent(url.pathname));
  if (!f.startsWith(root)) return send(403, {});
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log('dev server http://localhost:' + port));
