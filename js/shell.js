/* Ronin Gakuen — uygulama kabuğu (Faz 3): menüye eksik girişleri ekler.
   Kitsune'nin Yolu ve Bildir menüde yoktu; telefonda sabit Bildir balonu kaldırıldığı için Bildir menüden açılır.
   Girişler yalnız eklenir, hiçbir mevcut giriş silinmez ya da taşınmaz. */
(function () {
'use strict';
const A = window.APP;
const T = (a, b) => (A && A.T ? A.T(a, b) : a);
const ITEMS = [['hikaye', '#stories', () => T("Kitsune'nin Yolu", "Kitsune's Path")], ['community', '#community', () => T('Topluluk', 'Community')], ['bildir', '#report', () => T('Bildir', 'Feedback')]];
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
window.addEventListener('hashchange', () => setTimeout(add, 0));
window.addEventListener('rg-auth-ready', add);
window.addEventListener('rg-lang', add);
setTimeout(add, 0); setTimeout(add, 700); setTimeout(add, 2000);
})();
