/* Ronin Gakuen — Dönüş Yolu: uzun aradan (30+ gün) sonra dönenleri baskısız, dürüst karşılama (21 Ara, tek omurga
   tasarımının parçası — bkz. js/titles.js, js/story.js).
   Eski seri SAHTE şekilde geri verilmez (js/learn.js'teki rütbenin "puanla alınamaz" ilkesiyle tutarlı; ayrıca
   serisini hiç bozmamış kullanıcılara haksızlık olurdu). Bunun yerine: dönüşten sonraki 9 günün 7'sinde çalışınca
   yeni, dürüst bir rozet + ryo kazanılır (js/motivation.js A.badges → js/league.js'in genel bdg: kuralıyla +3 ryo). */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const LONG_GAP = 30, WINDOW = 9, NEED = 7;

function studyDays() { const log = A.S.log || {}; return Object.keys(log).filter(d => log[d] && (log[d].r || 0) >= 10).sort(); }
function addDays(d, n) { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('sv-SE'); }
const today = () => A.today ? A.today() : new Date().toLocaleDateString('sv-SE');

// bugün çalışıldı mı ve öncesinde LONG_GAP+ gün boşluk var mı
function detect() {
  const days = studyDays(); if (days.length < 2 || days[days.length - 1] !== today()) return null;
  const prev = days[days.length - 2];
  const gap = Math.round((Date.parse(today()) - Date.parse(prev)) / 864e5);
  return gap >= LONG_GAP ? { from: prev, gap } : null;
}
function challengeDone() {
  const cb = A.S.cb; if (!cb) return false;
  return studyDays().filter(d => d >= cb.start && d <= cb.end).length >= NEED;
}
A.comebackChallenge = () => { const cb = A.S.cb; if (!cb) return null; return { ...cb, have: studyDays().filter(d => d >= cb.start && d <= cb.end).length, need: NEED, done: challengeDone() }; };

// Başarımlar'a ekle: koşul yalnız A.S.cb'den hesaplanır, ayrı bir sayaç tutulmaz
if (A.badges) {
  const b0 = A.badges;
  A.badges = function () {
    const l = b0.apply(this, arguments);
    try { if (A.S.cb) l.push({ key: 'cmbk', icon: '🦊', name: T('Dönüş Yolu', 'The Way Back'), desc: T(`Uzun aradan dönüp ${WINDOW} günün ${NEED}'inde çalış`, `Return after a long break and study ${NEED} of the next ${WINDOW} days`), ok: challengeDone() }); } catch (e) { }
    return l;
  };
}
if (A.badgeCat) { const bc0 = A.badgeCat; A.badgeCat = b => b.key === 'cmbk' ? 'habit' : bc0(b); }

function showWelcome(gap) {
  if (A.S.settings && A.S.settings.celebrate === false) { A.toast && A.toast(T('🦊 Tekrar hoş geldin! Dönünce 9 günde 7 gün çalışırsan yeni bir rozet ve ryo kazanırsın.', '🦊 Welcome back! Study 7 of the next 9 days to earn a new badge and ryo.')); return; }
  if (document.getElementById('cb-welcome')) return;
  const d = document.createElement('div'); d.id = 'cb-welcome'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);padding:16px';
  d.innerHTML = `<div class="card" style="max-width:420px;width:100%;text-align:center;padding:22px">
    ${A.mascot ? `<div>${A.konArt ? A.konArt('cheer', 84) : A.mascot('cheer', 72)}</div>` : ''}
    <h3>${T('Tekrar hoş geldin! 🦊', 'Welcome back! 🦊')}</h3>
    <p class="muted">${T(`${gap} gündür yoktun, önemli değil. Eski serini sahte şekilde geri vermiyoruz, ama dönüşünü ödüllendirmek istiyoruz.`, `You were away ${gap} days — that's fine. We won't fake your old streak back, but we do want to reward your return.`)}</p>
    <p><b>${T(`Önümüzdeki ${WINDOW} günün ${NEED}'inde çalış`, `Study ${NEED} of the next ${WINDOW} days`)}</b><br><span class="muted sm">${T('yeni bir rozet ve ryo kazan', 'earn a new badge and ryo')}</span></p>
    <button class="btn pri" type="button" data-x style="margin-top:10px">${T('Hadi başlayalım', "Let's go")}</button></div>`;
  const close = () => d.remove();
  d.querySelector('[data-x]').onclick = close;
  d.addEventListener('click', e => { if (e.target === d) close(); });
  document.body.appendChild(d);
}

function check() {
  if (!A.S || A.sess) return;
  const hit = detect();
  if (!hit || A.S.cbSeen === hit.from) return;
  A.S.cbSeen = hit.from;
  A.S.cb = { start: today(), end: addDays(today(), WINDOW - 1) };
  A.save();
  setTimeout(() => showWelcome(hit.gap), 900);
}
setTimeout(check, 1500);
window.addEventListener('hashchange', () => setTimeout(check, 200));
})();
