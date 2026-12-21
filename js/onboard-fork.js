/* Ronin Gakuen — ilk açılış çatallanması (2026-12-21, emir'in isteğiyle 3 kademeye çıkarıldı).
   Uygulamada zaten var olan "aha anı" özelliği Seviye tespit sınavıdır (js/placement.js): birkaç dakikada
   kişiye özel seviye + "Yolculuğa başla" düğmesi verir. Ama yeni gelen biri bunu görmeden doğrudan
   Bugün'e (ve oradan 1.1 hiragana dersine) düşüyordu — biraz Japonca bilen biri için bu "sıfırdan
   başlıyormuş" hissi veriyor, değer anını gizliyor.
   Bu dosya hiçbir ilerlemesi olmayan yeni bir cihaza TEK SEFERLİK 3 seçenekli bir ekran ekler:
   1) "Yeni başlıyorum" → A.placementSkip() (sınavsız, N5'ten başla)
   2) "Biraz biliyorum, seviyemi ölç" → Seviye tespiti sayfası (#placement), açıklamayla, kana dahil
   3) "İleri seviyedeyim, direkt sına" → sınava kana basamaklarını atlayıp doğrudan N5 dil basamağından başlar
      (A.placementStart(2)); kana zaten bilindiği varsayılır, en hızlı yoldan ölçer.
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
  // Rehber (js/guide.js) sayfasındaki .pg > .hero kalıbıyla aynı: lvl-tag + h2 + lead + row.hero-acts
  // (ds.css/layout.css'teki hazır bileşenler), uygulamaya yeni bir görsel dil eklemeden.
  $v().innerHTML = `<div class="pg">
   <section class="hero"><div>
    <div class="lvl-tag">${T('Hoş geldin', 'Welcome')}</div>
    <h2>${T('Japoncan ne durumda?', "Where's your Japanese?")}</h2>
    <p class="lead">${T('Bu, sana uygun yerden başlatmamız için. 5–20 dakikalık kısa bir sınavla seviyeni söyleyebiliriz — tahmin değil, soruyla ölçeriz.', "This is so we can start you at the right place. A short 5-20 minute test can tell you your level — measured with questions, not a guess.")}</p>
    <div class="row hero-acts">
     <button class="btn" id="onb-zero">${T('Yeni başlıyorum', "I'm new to Japanese")}</button>
     <button class="btn pri" id="onb-know">${T('Biraz biliyorum, seviyemi ölç', 'I know some, measure my level')}</button>
     <button class="btn" id="onb-adv">${T('İleri seviyedeyim, direkt sına', "I'm advanced, test me directly")}</button>
    </div>
   </div></section></div>`;
  document.getElementById('onb-zero').onclick = () => { markSeen(); A.placementSkip(); };
  document.getElementById('onb-know').onclick = () => { markSeen(); location.hash = '#placement'; A.route(); };
  // location.hash ataması hashchange'i tetikler ve A.route() bunu asenkron (bir sonraki tick'te) çağırır;
  // sınavı o yeniden çizimin üstüne, ondan SONRA başlatmak gerekir, yoksa test ekranı hemen silinir.
  document.getElementById('onb-adv').onclick = () => { markSeen(); location.hash = '#placement'; setTimeout(() => A.placementStart(2), 0); };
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
