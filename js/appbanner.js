/* Ronin Gakuen — web ziyaretçisine Android uygulamasını öneren, kapatılabilir alt bant.
   js/premium.js'teki webAppPromoHtml() (yalnız Premium sayfasında) ile aynı amaç ama her sakin sayfada görünür.
   Kurallar: yalnız web'de (uygulama içinde, window.RG_NATIVE iken hiç yüklenmez); Play'de yayına girene kadar
   (PLAY_LISTED = true, premium.js'teki aynı adlı bayrakla birlikte açılır) hiç görünmez; ders/alıştırma/sınav
   sırasında (APP.sess) asla; ilk 24 saat sakin (reklamsız ilk gün kuralıyla aynı ruhta); kapatılınca 14 gün
   tekrar çıkmaz. Önizleme: konsolda localStorage.setItem('rg-promo-preview','1') (premium.js ile ortak bayrak).
   "Aç" bağlantısı A.playStoreUrl() kullanır: bekleyen bir davet kodu varsa referrer= ile eklenir (js/rate.js). */
(() => {
  const APP = window.APP; if (!APP) return;
  if (window.RG_NATIVE) return;
  const PLAY_LISTED = false; // Play'de yayına girince true yap (premium.js'teki PLAY_LISTED ile birlikte)
  const PLAY_PACKAGE = 'app.roningakuen.twa';
  let preview = false;
  try { preview = localStorage.getItem('rg-promo-preview') === '1'; } catch (e) { }
  if (!PLAY_LISTED && !preview) return;
  const T = (a, b) => (APP.T ? APP.T(a, b) : a);
  const FIRST_KEY = 'rg-ab-first', DISMISS_KEY = 'rg-ab-dismiss';
  const GRACE = 24 * 3600e3, COOLDOWN = 14 * 24 * 3600e3;
  try { if (!localStorage.getItem(FIRST_KEY)) localStorage.setItem(FIRST_KEY, String(Date.now())); } catch (e) { }
  const ls = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
  const warm = () => Date.now() - (ls(FIRST_KEY) || Date.now()) >= GRACE;
  const dismissedRecently = () => Date.now() - ls(DISMISS_KEY) < COOLDOWN;

  const style = document.createElement('style');
  style.textContent = `
#rg-appbanner{position:fixed;left:12px;right:12px;bottom:12px;z-index:950;max-width:480px;margin:0 auto;display:flex;gap:10px;align-items:center;
background:var(--rg-surface,var(--paper,#fff));color:var(--rg-ink,var(--ink,#1a1a1a));border:1px solid var(--rg-line-strong,var(--line,#ccc));
border-radius:var(--rg-r-lg,12px);padding:10px 10px 10px 12px;box-shadow:0 10px 32px rgba(0,0,0,.24);font-size:13px;line-height:1.3}
#rg-appbanner .rg-ab-art{width:38px;height:38px;flex:none}
#rg-appbanner .rg-ab-art svg,#rg-appbanner .rg-ab-art img{width:100%;height:100%;display:block}
#rg-appbanner .rg-ab-t{flex:1;min-width:0}
#rg-appbanner .rg-ab-t b{display:block;font-size:13px}
#rg-appbanner .rg-ab-t span{opacity:.7;font-size:12px}
#rg-appbanner .rg-ab-go{flex:none;white-space:nowrap;text-decoration:none}
#rg-appbanner .rg-ab-x{flex:none;background:none;border:0;font-size:17px;line-height:1;cursor:pointer;color:inherit;opacity:.55;padding:4px}
#rg-appbanner .rg-ab-x:hover{opacity:1}
@media(max-width:380px){#rg-appbanner .rg-ab-t span{display:none}}`;
  document.head.appendChild(style);

  let el = null;
  function render() {
    const show = warm() && !dismissedRecently() && !APP.sess;
    if (!show) { if (el) { el.remove(); el = null; } return; }
    if (el) return;
    el = document.createElement('div');
    el.id = 'rg-appbanner';
    const art = APP.konArt ? APP.konArt('cheer', 38) : (APP.mascot ? APP.mascot('cheer', 38) : '');
    el.innerHTML = `<span class="rg-ab-art">${art}</span>
<span class="rg-ab-t"><b>${T('Ronin Gakuen uygulamasını edinin', 'Get the Ronin Gakuen app')}</b><span>${T('Android için ücretsiz, aynı hesapla devam et.', 'Free on Android, continue with the same account.')}</span></span>
<a class="btn sm rg-ab-go" href="${APP.playStoreUrl ? APP.playStoreUrl(PLAY_PACKAGE) : 'https://play.google.com/store/apps/details?id=' + PLAY_PACKAGE}" target="_blank" rel="noopener">${T('Aç', 'Open')}</a>
<button type="button" class="rg-ab-x" aria-label="${T('Kapat', 'Close')}">✕</button>`;
    document.body.appendChild(el);
    el.querySelector('.rg-ab-x').addEventListener('click', () => {
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { }
      el.remove(); el = null;
    });
  }
  window.addEventListener('hashchange', render);
  setInterval(render, 1500);
  setTimeout(render, 500);
})();
