/* Ronin Gakuen — Android ana ekran widget'ları ("Bugün", "Günün kelimesi" ve "Günün kanjisi").
   Yalnız Android uygulamasında çalışır (RGWidget yerel eklentisi, mobile/.../RGWidgetPlugin.java). Site her kayıttan
   (A.save) birkaç saniye sonra, açılışta ve uygulamadan çıkarken widget'a küçük bir özet gönderir: seri, bugünkü dakika ve
   hedef, günün görevi, 7 günlük tekrar tahmini ve 7 günün kelimesi. Widget bu özeti gün değişince kendisi yorumlar
   (uygulama açılmasa da yarının kelimesi ve tekrar sayısı görünür). Ayarlar → Bildirimler'in sonuna "Ana ekrana ekle" düğmeleri eklenir. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const ymd = d => d.toLocaleDateString('sv-SE');
const C = () => window.Capacitor;
const W = () => { const c = C(); return window.RG_NATIVE && RG_NATIVE.android && c && c.Plugins && c.Plugins.RGWidget && (!c.isPluginAvailable || c.isPluginAvailable('RGWidget')) ? c.Plugins.RGWidget : null; };
const DAYS = 7;
const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const ruby = s => String(s || '').replace(/\{([^|}]+)\|[^}]*\}/g, '$1');   // {漢字|かな} → 漢字
const lo = L => L.toLowerCase();
const isTr = () => (document.documentElement.lang || 'tr') === 'tr';   // widget yalnız Türkçe/İngilizce; diğer arayüz dilleri İngilizce görür

/* ---------- günün kelimesi: öğrencinin seviyesinden, henüz oturmamış kelimelerden; gün içinde değişmez ---------- */
function pool() {
  const L = A.activeLevel ? A.activeLevel() : 'N5', JD = window.JD || {};
  let list = null, lv = L;
  if (L !== 'N5' && JD.lv && JD.lv[L] && JD.lv[L].vocab && JD.lv[L].vocab.length) list = JD.lv[L].vocab;
  if (!list) { list = (JD.vocab || []); lv = 'N5'; }
  const ok = v => v.w && (v.tr || v.en) && !/[〜~]/.test(v.w);          // ön/son ek kalıpları (お〜) tek başına kelime değil
  const fresh = list.filter(v => ok(v) && A.box(v.id) < 3);
  return { lv, list: fresh.length >= 20 ? fresh : list.filter(ok) };
}
function words(now) {
  let memo = {}; try { memo = JSON.parse(localStorage.getItem('rg-wotd') || '{}') || {}; } catch (e) { }
  const { lv, list } = pool(); if (!list.length) return { lv, out: [] };
  const byId = {}; list.forEach(v => { byId[v.id] = v; });
  const all = window.JD && JD.lv && JD.lv[lv] && JD.lv[lv].vocab ? JD.lv[lv].vocab : (window.JD && JD.vocab) || [];
  const find = id => byId[id] || all.find(v => v.id === id);
  const out = [], keep = {}, used = new Set();
  for (let k = 0; k < DAYS; k++) {
    const day = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + k));
    let v = memo[day] && memo[day].lv === lv ? find(memo[day].id) : null;
    if (!v) {
      let i = Math.abs([...day + lv].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)) % list.length;
      while (used.has(list[i].id) && used.size < list.length) i = (i + 1) % list.length;
      v = list[i];
    }
    used.add(v.id); keep[day] = { id: v.id, lv };
    const en = !isTr();
    out.push({ d: day, w: v.w, r: v.r || '', m: strip(v.tr || v.en).slice(0, 80), ex: ruby(v.ex).slice(0, 60),
      et: strip(en ? (v.ee || v.et || '') : (v.etr || v.et || '')).slice(0, 90), h: lv === 'N5' ? '#vocab' : `#lv-${lo(lv)}-vocab` });
  }
  try { localStorage.setItem('rg-wotd', JSON.stringify(keep)); } catch (e) { }
  return { lv, out };
}

/* ---------- günün kanjisi: aynı yöntem; okunuşlar, çizgi sayısı ve o kanjiyle bir örnek kelime ---------- */
function kanjiOf(now) {
  const L = A.activeLevel ? A.activeLevel() : 'N5', JD = window.JD || {};
  let list = null, lv = L;
  if (L !== 'N5' && JD.lv && JD.lv[L] && JD.lv[L].kanji && JD.lv[L].kanji.length) list = JD.lv[L].kanji;
  if (!list) { list = JD.kanji || []; lv = 'N5'; }
  const ok = k => k.k && (k.tr || k.en), fresh = list.filter(k => ok(k) && A.box('kj:' + k.k) < 3);
  const pl = fresh.length >= 10 ? fresh : list.filter(ok); if (!pl.length) return [];
  let memo = {}; try { memo = JSON.parse(localStorage.getItem('rg-kotd') || '{}') || {}; } catch (e) { }
  const out = [], keep = {}, used = new Set(), I = A.ITEM || {};
  for (let d = 0; d < DAYS; d++) {
    const day = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + d));
    let k = memo[day] && memo[day].lv === lv ? list.find(x => x.k === memo[day].k) : null;
    if (!k) {
      let i = Math.abs([...day + lv + 'k'].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 11)) % pl.length;
      while (used.has(pl[i].k) && used.size < pl.length) i = (i + 1) % pl.length;
      k = pl[i];
    }
    used.add(k.k); keep[day] = { k: k.k, lv };
    const w = (k.ws || []).map(id => I[id]).find(v => v && v.w && v.w.includes(k.k) && v.w !== k.k) || null;
    const rd = a => (a || []).slice(0, 3).join('・');
    out.push({ d: day, k: k.k, m: strip(k.tr || k.en).slice(0, 60), on: rd(k.on), kun: rd(k.kun), st: k.st || 0,
      w: w ? w.w : '', wr: w ? (w.r || '') : '', wm: w ? strip(w.tr || w.en).slice(0, 50) : '', h: lv === 'N5' ? '#kanji' : `#lv-${lo(lv)}-kanji` });
  }
  try { localStorage.setItem('rg-kotd', JSON.stringify(keep)); } catch (e) { }
  return out;
}

/* ---------- 7 günlük tekrar tahmini (bugün hiç çalışılmazsa o gün birikecek kart sayısı) ---------- */
function dueBy(now) {
  const I = A.ITEM || {}, K = ['kana', 'kanji', 'word', 'gram'], days = [];
  for (let k = 0; k < DAYS; k++) days.push(ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + k)));
  const out = {}; days.forEach(d => { out[d] = 0; });
  for (const [id, it] of Object.entries(A.S.items || {})) {
    if (!I[id] || !K.includes(I[id].kind) || !(it.b > 0) || !it.due) continue;
    for (const d of days) if (it.due <= d) out[d]++;
  }
  return out;
}

function snapshot() {
  const now = new Date(), day = ymd(now), lg = A.dayLog ? A.dayLog() : { r: 0, s: 0 };
  const goal = A.S.settings.minutes || 30, min = Math.round((lg.s || 0) / 60);
  let next = '', href = '#today', done = false, pct = Math.min(100, Math.round(min / goal * 100));
  try {
    const h = A.hubDecide && A.hubDecide();
    if (h && h.main) { next = strip(h.main.title); done = !!h.main.done; if (h.main.href && /^#[\w-]+$/.test(h.main.href)) href = h.main.href; }
    if (h && h.progress && h.progress.total) pct = h.progress.pct;
  } catch (e) { }
  const by = dueBy(now), w = words(now);
  return { v: 1, day, lang: isTr() ? 'tr' : 'en', origin: location.origin,
    streak: A.streak ? A.streak() : 0, studied: !!(lg.r > 0 || (lg.s || 0) >= 60), min, goal, pct, done,
    next: next.slice(0, 90), href, due: by[day] || 0, dueBy: by, lv: w.lv, words: w.out, kanji: kanjiOf(now) };
}

let last = '', tmr = null;
async function push(force) {
  const P = W(); if (!P) return;
  let s; try { s = JSON.stringify(snapshot()); } catch (e) { return; }
  if (!force && s === last) return;
  last = s;
  try { await P.update({ data: s }); } catch (e) { last = ''; }
}
A.widgetPush = push;

if (W()) {
  const save0 = A.save;
  A.save = function () { const o = save0.apply(this, arguments); if (!tmr) tmr = setTimeout(() => { tmr = null; push(); }, 5000); return o; };
  setTimeout(() => push(true), 4000);
  document.addEventListener('visibilitychange', () => push(document.visibilityState === 'visible'));
}

/* ---------- Ayarlar → Bildirimler: "Ana ekrana ekle" (yalnız widget destekleyen uygulama sürümünde) ---------- */
function row() {
  return `<details class="set-more" id="wg-more"><summary>${T('Ana ekran widget\'ı', 'Home screen widget')}</summary>
  <p class="muted sm">${T('Telefonunun ana ekranında serin, bugünkü hedefin, bekleyen tekrarların, günün kelimesi ya da günün kanjisi görünsün. Dokununca uygulama kaldığın yerden açılır.', 'See your streak, today\'s goal, reviews due, the word or the kanji of the day on your home screen. Tap it to continue where you left off.')}</p>
  <div class="row"><button class="btn sm" id="wg-today">🦊 ${T('"Bugün" widget\'ını ekle', 'Add the "Today" widget')}</button><button class="btn sm ind" id="wg-word">語 ${T('"Günün kelimesi"ni ekle', 'Add "Word of the day"')}</button><button class="btn sm ind" id="wg-kanji">字 ${T('"Günün kanjisi"ni ekle', 'Add "Kanji of the day"')}</button></div>
  <p class="muted sm" id="wg-how" hidden>${T('Ana ekranda boş bir yere uzun bas → Widget\'lar → Ronin Gakuen.', 'Long-press an empty spot on your home screen → Widgets → Ronin Gakuen.')}</p></details>`;
}
function settingsRow() {
  const P = W(), sec = document.getElementById('set-bildirim');
  if (!P || !sec || document.getElementById('wg-more')) return;
  sec.insertAdjacentHTML('beforeend', row());
  const go = kind => async () => {
    await push(true);
    let r = null; try { r = await P.pin({ kind }); } catch (e) { }
    const how = document.getElementById('wg-how'); if (!(r && r.ok) && how) how.hidden = false;
  };
  document.getElementById('wg-today').onclick = go('today');
  document.getElementById('wg-word').onclick = go('word');
  document.getElementById('wg-kanji').onclick = go('kanji');
}
if (W()) {
  const r0 = A.route;
  if (r0) A.route = function () { const o = r0.apply(this, arguments); setTimeout(settingsRow, 0); return o; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(settingsRow, 300)); else setTimeout(settingsRow, 300);
}
})();
