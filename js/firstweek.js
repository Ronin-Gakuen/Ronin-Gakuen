/* Ronin Gakuen — İlk hafta listesi (Bugün sayfası).
   Yeni başlayan öğrenciye alışkanlığı kurduran 5 gerçek adım: ilk ders, ilk 20 cevap, ilk deste, hatırlatma, 2 gün üst üste.
   Adımlar yapılan işten kendiliğinden işaretlenir (okumakla değil). Kayıttan sonraki 14 gün görünür; gizlenebilir;
   hepsi bitince bir kez kutlanır ve kaybolur. */
(function () {
'use strict';
const A = window.APP, V = A.V;
if (!A || !V) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const S = () => A.S || {};
const set = () => (S().settings = S().settings || {});
const daysSince = d => { const t = Date.parse(d || ''); return isNaN(t) ? 0 : Math.floor((Date.now() - t) / 864e5); };
const lvl = () => set().level || 'N5';
const lessonDone = () => Object.values(S().lv || {}).some(l => Object.values((l && l.les) || {}).some(x => x && (x.pass || x.p >= 80)));
const answers = () => Object.values(S().log || {}).reduce((a, d) => a + ((d && d.r) || 0), 0);
const hasDeck = () => (Array.isArray(S().decks) && S().decks.length > 0) || Object.keys(S().myWords || {}).length > 0;
// Hatırlatma ayarı A.S.settings.remind'da (js/remind.js). Günler herkese varsayılan yazıldığından sayılmaz.
const hasRemind = () => { const r = (S().settings || {}).remind || {}; return !!(r.on || r.notif); };
const streak2 = () => { try { return A.streak() >= 2; } catch (e) { return false; } };
const firstLesson = () => lvl() === 'N5' ? '#lesson-1-1' : '#lv-' + lvl().toLowerCase();
function steps() {
  const n = answers();
  return [
    { ok: lessonDone(), t: T('İlk dersi bitir', 'Finish your first lesson'), d: T('%80 ile geçince işaretlenir', 'Ticked when you pass with 80%'), href: firstLesson() },
    { ok: n >= 20, t: T('20 soru cevapla', 'Answer 20 questions'), d: n >= 20 ? '' : T(`${n}/20`, `${n}/20`), href: firstLesson() },
    { ok: hasDeck(), t: T('İlk desteni oluştur', 'Create your first deck'), d: T('Hazır kütüphaneden ya da kendi kelimelerinle', 'From the library or your own words'), href: '#decks' },
    { ok: hasRemind(), t: T('Hatırlatma kur', 'Set a reminder'), d: T('Hangi gün ve saatte çalışacağını seç', 'Pick the days and time you study'), href: '#settings' },
    { ok: streak2(), t: T('İki gün üst üste çalış', 'Study two days in a row'), d: T('Yarın da gel, seri başlar', 'Come back tomorrow to start a streak'), href: '#today' }
  ];
}
function card() {
  const s = set();
  if (s.fwHide || s.fwDone) return '';
  if (daysSince(S().created) > 14) return '';
  const st = steps(), done = st.filter(x => x.ok).length;
  if (done === st.length) {
    s.fwDone = 1; A.save && A.save();
    setTimeout(() => { try { A.toast(T('İlk hafta listesi tamam! Alışkanlık kuruldu 🎉', 'First-week list complete! Habit started 🎉')); } catch (e) { } }, 400);
    return '';
  }
  const pct = Math.round(done / st.length * 100);
  return `<section class="card rg-fw" aria-label="${T('İlk hafta listesi', 'First-week list')}">
  <div class="rg-fw-h"><b>${T('İlk haftan', 'Your first week')}</b><span class="sm muted">${done}/${st.length}</span><button class="btn sm ghost" data-fwhide aria-label="${T('Listeyi gizle', 'Hide the list')}">${T('Gizle', 'Hide')}</button></div>
  <div class="rg-fw-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
  <ol class="rg-fw-l">${st.map(x => `<li class="${x.ok ? 'ok' : ''}"><a href="${x.href}"><span class="rg-fw-c" aria-hidden="true">${x.ok ? '✓' : ''}</span><span><b>${x.t}</b>${x.d && !x.ok ? `<small class="muted">${x.d}</small>` : ''}</span></a><span class="sr-only">${x.ok ? T('tamamlandı', 'done') : T('yapılmadı', 'not done')}</span></li>`).join('')}</ol>
</section>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fwhide]'); if (!b) return;
  set().fwHide = 1; A.save && A.save(); const c = b.closest('.rg-fw'); if (c) c.remove();
  try { A.toast(T('Liste gizlendi', 'List hidden')); } catch (err) { }
});
// Bugün: odak kartının hemen altına
const add = h => { try { const c = card(); if (!c) return h; const k = h.indexOf('hub-focus'), i = k >= 0 ? h.indexOf('</section>', k) : -1; return i >= 0 ? h.slice(0, i + 10) + c + h.slice(i + 10) : c + h; } catch (e) { return h; } };
if (V.bugun) { const b0 = V.bugun.html; V.bugun.html = function (a) { return add(b0.call(this, a)); }; }
if (A.lvViews && A.lvViews.today) { const t0 = A.lvViews.today; A.lvViews.today = L => add(t0(L)); }
A.firstWeek = { steps, card };
})();
