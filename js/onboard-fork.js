/* Ronin Gakuen — ilk açılış çatallanması (2026-12-21).
   Uygulamada zaten var olan "aha anı" özelliği Seviye tespit sınavıdır (js/placement.js): birkaç dakikada
   kişiye özel seviye + "Yolculuğa başla" düğmesi verir. Ama yeni gelen biri bunu görmeden doğrudan
   Bugün'e (ve oradan 1.1 hiragana dersine) düşüyordu — biraz Japonca bilen biri için bu "sıfırdan
   başlıyormuş" hissi veriyor, değer anını gizliyor.
   Bu dosya hiçbir ilerlemesi olmayan yeni bir cihaza TEK SEFERLİK bir seçim ekranı ekler:
   "Biraz biliyorum → seviyemi öğren" (Seviye tespiti) ya da "Sıfırdan başlıyorum" (A.placementSkip).
   Paylaşılan bağlantıyla (#lesson-..., #lv-...) gelenlerde ya da misafir deep-link oturumunda çıkmaz. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);

function hasProgress() {
  const s = A.S || {};
  if ((s.tests || []).length) return true;
  if (s.lv) { for (const L of Object.keys(s.lv)) { const les = (s.lv[L] || {}).les || {}; if (Object.values(les).some(x => x && (x.pass || x.p))) return true; } }
  if (s.path && s.path.n && Object.keys(s.path.n).length) return true;
  if (Array.isArray(s.decks) && s.decks.length) return true;
  return false;
}
function eligible(h) {
  if (!/^(|today|bugun)$/.test(h)) return false; // yalnız varsayılan/Bugün girişinde
  try { if (sessionStorage.getItem('rg-deeplink')) return false; } catch (e) { }
  const set = (A.S && A.S.settings) || {};
  if (set.onbFork) return false;
  return !hasProgress();
}
function markSeen() { try { A.S.settings.onbFork = 1; A.save && A.save(); } catch (e) { } }

function render() {
  $v().innerHTML = `<div class="pg onb-fork">
   <section class="card fill" style="max-width:560px;margin:40px auto;text-align:center">
    <div class="lvl-tag">${T('Hoş geldin', 'Welcome')}</div>
    <h2>${T('Japoncan ne durumda?', "Where's your Japanese?")}</h2>
    <p class="lead">${T('Bu, sana uygun yerden başlatmamız için. 5–20 dakikalık kısa bir sınavla seviyeni söyleyebiliriz — tahmin değil, soruyla ölçeriz.', "This is so we can start you at the right place. A short 5-20 minute test can tell you your level — measured with questions, not a guess.")}</p>
    <div class="row c" style="flex-direction:column;gap:10px;margin-top:16px">
     <button class="btn pri lg" id="onb-know">${T('Biraz biliyorum, seviyemi ölç', 'I know some, measure my level')}</button>
     <button class="btn lg" id="onb-zero">${T('Sıfırdan başlıyorum', "I'm starting from zero")}</button>
    </div>
   </section></div>`;
  document.getElementById('onb-know').onclick = () => { markSeen(); location.hash = '#placement'; A.route(); };
  document.getElementById('onb-zero').onclick = () => { markSeen(); A.placementSkip(); };
}
function $v() { return document.getElementById('view'); }

const r0 = A.route;
A.route = function () {
  if (A.sess) return r0.apply(this, arguments);
  const h = A.rt ? A.rt((location.hash || '#today').slice(1)) : (location.hash || '').slice(1);
  if (eligible(h)) { render(); return; }
  return r0.apply(this, arguments);
};
})();
