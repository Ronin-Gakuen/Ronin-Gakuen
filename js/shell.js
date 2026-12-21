/* Ronin Gakuen — uygulama kabuğu (Faz 3): menüye eksik girişleri ekler.
   Kitsune'nin Yolu ve Bildir menüde yoktu; telefonda sabit Bildir balonu kaldırıldığı için Bildir menüden açılır.
   Girişler yalnız eklenir, hiçbir mevcut giriş silinmez ya da taşınmaz. */
(function () {
'use strict';
const A = window.APP;
const T = (a, b) => (A && A.T ? A.T(a, b) : a);
const ITEMS = [['hikaye', '#stories', () => T("Kitsune'nin Yolu", "The Way of the Kitsune")], ['community', '#community', () => T('Topluluk', 'Community')], ['bildir', '#report', () => T('Bildir', 'Feedback')]];
function add() {
  const nav = document.getElementById('nav'); if (!nav) return;
  ITEMS.forEach(([h, href, label]) => {
    let a = nav.querySelector(`a[data-h="${h}"]`);
    if (!a) {
      a = document.createElement('a'); a.href = href; a.dataset.h = h;
      a.innerHTML = '<span class="ni" aria-hidden="true"></span><span class="nl"></span>';
      const more = document.getElementById('navmore');
      nav.insertBefore(a, more && more.parentNode === nav ? more : null);
    }
    const nl = a.querySelector('.nl'); if (nl && nl.textContent !== label()) nl.textContent = label();
  });
  // sonradan eklenen girişler (ör. Rehber) simgesiz kalıyordu ve "Daha fazla" düğmesinin arkasına düşüyordu
  nav.querySelectorAll('a[data-h]').forEach(a => {
    if (!a.querySelector('.ni')) { const t = a.textContent; a.textContent = ''; a.insertAdjacentHTML('beforeend', '<span class="ni" aria-hidden="true"></span><span class="nl"></span>'); a.querySelector('.nl').textContent = t; }
  });
  const more = document.getElementById('navmore'); if (more && more.parentNode === nav && more !== nav.lastElementChild) nav.appendChild(more);
  // etkin sekme: hikâye bölümleri de "Kitsune'nin Yolu"nu işaretler
  const h = A && A.rt ? A.rt((location.hash || '').slice(1)) : '';
  if (/^hikaye/.test(h)) { nav.querySelectorAll('a[data-h]').forEach(x => x.classList.toggle('on', x.dataset.h === 'hikaye')); }
  if (/^(bildir|hata-bildir)$/.test(h)) { nav.querySelectorAll('a[data-h]').forEach(x => x.classList.toggle('on', x.dataset.h === 'bildir')); }
}
// üst çubuktaki hesap düğmesi: giriş yapmış kullanıcıda seçilen avatar (misafirde "?" giriş işareti kalır)
function chip() {
  const c = document.getElementById('userchip'), av = c && c.querySelector('.av');
  if (!c || !av || c.getAttribute('href') === '#login' || !A || !A.avatarHtml) return;
  const want = A.avatarHtml('chipav'); if (av.dataset.k !== want) { av.innerHTML = want; av.dataset.k = want; av.classList.add('hasav'); }
}
window.addEventListener('hashchange', () => setTimeout(() => { add(); chip(); }, 0));
window.addEventListener('rg-auth-ready', () => setTimeout(chip, 300));
setInterval(chip, 4000);
document.addEventListener('rg-avatar', chip);
window.addEventListener('rg-auth-ready', add);
window.addEventListener('rg-lang', add);
setTimeout(add, 0); setTimeout(add, 700); setTimeout(add, 2000);
// açılış perdesi (css/shell.css): tüm betikler çalışıp ilk sayfa #view'e çizilince kaldır; en geç 3 sn (oturum beklenirken 6 sn)
function reveal() {
  const de = document.documentElement, t0 = Date.now();
  (function check() {
    if (!de.classList.contains('rg-boot')) return;
    const dt = Date.now() - t0;
    if (document.querySelector('#view [data-boot]') && dt < 3000) return setTimeout(check, 40);
    // giriş yapmış kullanıcının oturumu ve hesabı henüz gelmediyse bekle (js/boot.js RG_AUTH_OK, o da en geç 6 sn); yoksa bir an
    // giriş ekranı ya da boş misafir ilerlemesi görünüyordu. Oturumu olmayan ziyaretçide bu işaret hemen gelir.
    if (!window.RG_AUTH_OK && dt < 6000) return setTimeout(check, 40);
    add(); requestAnimationFrame(() => de.classList.remove('rg-boot'));
  })();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reveal); else reveal();
})();
