/* Ronin Gakuen — arayüz düzeni: masaüstünde yan menü, telefonda alt sekme çubuğu + "Daha fazla" sayfası,
   menü simgeleri, üst çubukta seri ve XP rozetleri, yazı boyutu ve hareket azaltma ayarları. */
(function () {
const A = window.APP, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const PRIMARY = ['bugun', 'yol', 'kanji', 'sinavlar'];
const pk = () => A.uiPack || {};

function decorateNav() {
  const nav = $('#nav'); if (!nav) return;
  A.applyUi && A.applyUi();
  $$('#nav a[data-h]').forEach(a => a.classList.toggle('prim', PRIMARY.includes(a.dataset.h)));
  let more = $('#navmore');
  if (!more) { more = document.createElement('button'); more.id = 'navmore'; more.type = 'button'; more.setAttribute('aria-expanded', 'false'); nav.appendChild(more); more.onclick = () => setOpen(!nav.classList.contains('open')); }
  nav.appendChild(more);
  more.innerHTML = `<span class="ni" aria-hidden="true"></span><span class="nl">${pk().more || T('Daha fazla', 'More')}</span>`;
}
function setOpen(on) { const nav = $('#nav'); nav.classList.toggle('open', on); const m = $('#navmore'); if (m) m.setAttribute('aria-expanded', String(on)); document.body.classList.toggle('sheet', on); }
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#nav a')) setOpen(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#nav.open')) setOpen(false); });
window.addEventListener('hashchange', () => setOpen(false));

// üst çubuk: seri, XP ve rütbe artık yalnız profil sayfasında (üst çubuk sade kalsın)
function stats() { const w = $('#hstats'); if (w) w.remove(); }
// görünüm ayarları
A.applyLook = () => applyLook(); A.downloadIcs = r => downloadIcs(r);
function applyLook() {
  const s = A.S.settings, r = document.documentElement;
  r.style.setProperty('--fs', ((s.fs || 100) / 100).toString());
  r.classList.toggle('calm', !!s.calm);
  r.classList.toggle('hc', !!s.hc);
}
A.applyLook = applyLook;

// rota sonrası: istatistikleri tazele
const r0 = A.route;
A.route = function () { const out = r0.apply(this, arguments); try { stats(); if ($$('#nav a[data-h]').some(a => !a.querySelector('.ni')) || ($('#navmore') && $('#navmore').nextElementSibling)) decorateNav(); } catch (e) { } return out; };

// yedek hatırlatması: 14 günden uzun süredir yedek alınmadıysa ve ilerleme varsa Bugün'de küçük not
A.backupNote = function () {
    const S = A.S, n = Object.keys(S.items || {}).length, lb = S.lastBackup;
    const old = !lb || (Date.now() - new Date(lb).getTime()) > 14 * 864e5;
    return n >= 30 && old ? `<p class="notice sm">${T('İlerlemen yalnızca bu tarayıcıda. ', 'Your progress lives only in this browser. ')}<a href="#settings">${T('Ayarlar → Verilerim', 'Settings → My data')}</a>${T(' bölümünden yedek dosyası indirmeni öneririz.', ' — download a backup file.')}</p>` : '';
};

// takvim dosyası: seçilen günlerde, seçilen saatte tekrar eden hatırlatma (yerel saat)
function downloadIcs(r) {
  const [hh, mm] = (r.time || '19:00').split(':');
  // başlangıç: seçili günlerden ilk uygun gün (bazı takvimler DTSTART'ı ayrıca bir tekrar sayar)
  const KEYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']; const d = new Date(); for (let i = 0; i < 7 && !r.days.includes(KEYS[d.getDay()]); i++) d.setDate(d.getDate() + 1);
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const st = `${ymd}T${hh}${mm}00`;
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +hh, +mm + 15);
  const en = `${end.getFullYear()}${String(end.getMonth() + 1).padStart(2, '0')}${String(end.getDate()).padStart(2, '0')}T${String(end.getHours()).padStart(2, '0')}${String(end.getMinutes()).padStart(2, '0')}00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const url = location.href.split('#')[0];
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ronin Gakuen//TR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:ronin-gakuen-remind-${stamp}@ronin-gakuen`, `DTSTAMP:${stamp}`, `DTSTART:${st}`, `DTEND:${en}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${r.days.join(',')}`, `SUMMARY:${T('Japonca çalışma — Ronin Gakuen', 'Japanese study — Ronin Gakuen')}`,
    `DESCRIPTION:${T('Bugünün planı ve tekrarların seni bekliyor.', 'Your plan and reviews are waiting.')}\\n${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${T('Japonca çalışma zamanı', 'Time for Japanese')}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const b = new Blob([ics], { type: 'text/calendar' }), u = URL.createObjectURL(b), l = document.createElement('a');
  l.href = u; l.download = 'ronin-gakuen-hatirlatma.ics'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
}
// uygulama açıkken bildirim: seçili gün, saat geçti, bugün çalışma yok, bugün henüz bildirilmedi
function remindTick() {
  const r = A.S.settings.remind; if (!r || !r.notif || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date(), day = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][now.getDay()];
  const ymd = now.toLocaleDateString('sv-SE'), hm = now.toTimeString().slice(0, 5);
  if (!(r.days || []).includes(day) || hm < (r.time || '19:00') || r.last === ymd) return;
  const lg = (A.S.log || {})[ymd]; if (lg && ((lg.s || 0) > 60 || (lg.r || 0) > 0)) return;
  r.last = ymd; A.save();
  const title = T('Japonca çalışma zamanı', 'Time for Japanese'), body = T('Bugün henüz çalışmadın. 10 dakikalık kısa bir oturum bile serini korur.', 'You have not studied today. Even 10 minutes keeps your streak.');
  (navigator.serviceWorker && navigator.serviceWorker.ready ? navigator.serviceWorker.ready.then(g => g.showNotification(title, { body, icon: 'icon-192.png', tag: 'rg-remind' })) : Promise.reject()).catch(() => { try { new Notification(title, { body, icon: 'icon-192.png' }); } catch (e) { } });
}
A.remindTick = remindTick;
setInterval(remindTick, 60000); setTimeout(remindTick, 5000);

// ---- klavye kısayolları ----
const NAVKEYS = { b: 'bugun', p: 'program', d: 'dersler', h: 'kana', k: 'kanji', e: 'kelime', o: 'okuma', l: 'dinleme', s: 'sinavlar', i: 'ilerleme', ı: 'ilerleme', a: 'ayarlar', r: 'rehber' };
const typing = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
A.showKeys = () => {
  const nl = h => (pk().nav && pk().nav[h]) || h;
  const rows = [['1–4', T('Şık seç', 'Choose option')], ['0', T('Bilmiyorum', "I don't know")], ['Enter', T('Kontrol / sonraki soru', 'Check / next')], ['R', T('Sesi tekrar dinle', 'Replay audio')], ['Esc', T('Oturumdan çık (sınavda iki kez)', 'Leave session (twice in exams)')], [T('Boşluk', 'Space'), T('Kartı çevir', 'Flip card')], ['1 / 2', T('Kartta: bilmiyordum / biliyordum', 'Card: no / yes')]];
  const nav = Object.entries(NAVKEYS).filter(([k]) => k !== 'ı').map(([k, h]) => [k.toUpperCase(), nl(h)]);
  A.modal(`<h3>${T('Klavye kısayolları', 'Keyboard shortcuts')}</h3>
    <h4>${T('Soru ve kartlarda', 'In questions and cards')}</h4><table class="ktab">${rows.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}</table>
    <h4>${T('Sayfalar arasında (oturum dışında)', 'Pages (outside a session)')}</h4><table class="ktab">${nav.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}<tr><td><kbd>?</kbd></td><td>${T('Bu pencere', 'This window')}</td></tr></table>
    <p class="muted sm">${T('Telefonda: kartta sağa kaydır = biliyordum, sola kaydır = bilmiyordum; soruyu cevapladıktan sonra sola kaydır = sonraki soru.', 'On phones: swipe right = knew it, left = did not; after answering, swipe left = next.')}</p>`);
};
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
  const md = document.querySelector('#modal:not([hidden])');
  if (md) { if (e.key === 'Escape') { const c = md.querySelector('.mclose'); if (c) c.click(); } return; }
  if (document.querySelector('.celebrate, .tourbox, .tour')) return;
  if (e.key === '?') { e.preventDefault(); A.showKeys(); return; }
  if (A.sess) {
    if (e.key === '0') { const b = $('#s-idk'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
    else if (e.key === 'r' || e.key === 'R') { const b = $('#s-say') || $('#s-fb [data-say]'); if (b) { e.preventDefault(); b.click(); } }
    else if (e.key === 'Escape') { const b = $('#s-x'); if (b) { e.preventDefault(); b.click(); } }
    return;
  }
  if ($('#f-card')) return; // kart çalışmasının kendi tuşları var
  const h = NAVKEYS[e.key.toLocaleLowerCase('tr')] || NAVKEYS[e.key.toLowerCase()];
  if (h && e.key.length === 1) { e.preventDefault(); location.hash = A.enHash('#' + h); }
});
// ---- telefonda kaydırma ----
let tx = null, ty = null;
document.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
document.addEventListener('touchend', e => {
  if (tx === null) return; const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
  if (e.target.closest && e.target.closest('input, textarea, select, .opts, nav, .lvchips, table, .scroll')) return;
  const card = $('#f-card');
  if (card) { const g = $('#f-grade'); if (g && !g.hidden) { (dx > 0 ? $('#f-yes') : $('#f-no')).click(); } else card.click(); return; }
  if (A.sess && dx < 0) { const n = $('#s-next'); if (n && !n.hidden) n.click(); }
}, { passive: true });

applyLook(); decorateNav(); stats();
})();
