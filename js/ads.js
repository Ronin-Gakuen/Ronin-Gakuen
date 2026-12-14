/* Ronin Gakuen — reklamlar (Google AdSense)
   - Premium kullanıcılara reklam kodu hiç yüklenmez.
   - Reklam yalnız sakin sayfaların (Bugün, Yolculuk, liste sayfaları, İlerleme) en altında görünür;
     ders, alıştırma, sınav ve dikte sırasında görünmez (hem öğrenmeyi bölmesin hem de yanlışlıkla tıklanmasın).
   - Avrupa/İngiltere ziyaretçileri için onay penceresini Google'ın kendi CMP'si gösterir (AdSense → Gizlilik ve mesajlaşma).
     Türkiye'deki ziyaretçilere (KVKK) kişiselleştirilmiş reklam için kendi küçük onay kutumuz sorulur; izin yoksa
     kişiselleştirilmemiş reklam gösterilir.
   AYAR: client ve slot AdSense panelinden gelir. client boşsa reklam sistemi tamamen kapalıdır. */
(() => {
  const RG_ADS = {
    client: 'ca-pub-5641713458682248', // AdSense yayıncı kimliği (index.html meta etiketi ve ads.txt ile aynı)
    slot: '',     // görüntülü reklam biriminin kimliği, ör. '1234567890'. Boşsa sayfalarda reklam alanı açılmaz (onay beklenirken).
    // Ödüllü reklam ("reklam izle, serini koru") Google'ın Ad Placement API'siyle (AdSense H5 oyun reklamları) gelir.
    // AdSense'te ayrıca H5 Games Ads için onay gerekir; onay yoksa reklam hiç teklif edilmez ve seçenek görünmez.
    rewarded: true,
    rewardedTest: false, // true: Google'ın test reklamları (yayından önce denemek için)
  };
  const APP = window.APP || {};
  if (!/^ca-pub-\d{10,20}$/.test(RG_ADS.client)) return;
  const hasSlot = /^\d{5,20}$/.test(RG_ADS.slot);

  // Reklam gösterilebilecek sayfalar (iç adlarla; A.rt adres çubuğundaki İngilizce adları çevirir)
  const ALLOW = new Set(['bugun', 'yol', 'program', 'dersler', 'okuma', 'dinleme', 'sinavlar', 'ilerleme', 'kana', 'kanji', 'kelime']);
  const CONSENT_KEY = 'rg-ad-consent'; // 'yes' | 'no'
  const T = (tr, en) => (APP.T ? APP.T(tr, en) : tr);
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
  const inTurkey = tz === 'Europe/Istanbul';

  const style = document.createElement('style');
  style.textContent = `.rg-ad{margin:28px auto 8px;max-width:760px;text-align:center}
.rg-ad small{display:block;opacity:.55;font-size:11px;margin-bottom:4px}
.rg-ad a.rg-ad-premium{font-size:12px;opacity:.75}
html.premium .rg-ad,html.premium #rg-ad-consent{display:none!important}
#rg-ad-consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:auto;background:var(--card,#fff);color:inherit;
border:1px solid var(--line,#ccc);border-radius:12px;padding:14px 16px;box-shadow:0 6px 24px rgba(0,0,0,.18);font-size:14px}
#rg-ad-consent .b{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap}`;
  document.head.appendChild(style);

  let loaded = false;
  function loadScript() {
    if (loaded) return;
    loaded = true;
    const w = window.adsbygoogle = window.adsbygoogle || [];
    if (localStorage.getItem(CONSENT_KEY) !== 'yes' && inTurkey) w.requestNonPersonalizedAds = 1;
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + RG_ADS.client;
    // Ad Placement API (ödüllü reklam) ayarları aynı etiket üzerinden
    s.dataset.adClient = RG_ADS.client;
    s.dataset.adFrequencyHint = '30s';
    if (RG_ADS.rewardedTest) s.dataset.adbreakTest = 'on';
    document.head.appendChild(s);
    window.adBreak = window.adConfig = o => w.push(o);
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
  }

  /* Ödüllü reklam: offer() reklam varsa {show} döndürür, yoksa null. show() izlenip bitirildiyse true döner.
     Kurallar: ödül uygulama dışında değeri olmayan bir şeydir (seri koruması); kullanıcı izlemeyi kendisi seçer. */
  function offer(name) {
    if (!RG_ADS.rewarded || document.documentElement.classList.contains('premium')) return Promise.resolve(null);
    loadScript();
    return new Promise(resolve => {
      let offered = false, done = null, watched = false;
      const finish = new Promise(r => { done = r; });
      const t = setTimeout(() => { if (!offered) resolve(null); }, 8000);
      try {
        window.adBreak({
          type: 'reward', name,
          beforeReward: showAdFn => { offered = true; clearTimeout(t); resolve({ show: () => { showAdFn(); return finish; } }); },
          beforeAd: () => { document.body.classList.add('rg-adbreak'); },
          adViewed: () => { watched = true; },
          adDismissed: () => { watched = false; },
          afterAd: () => { document.body.classList.remove('rg-adbreak'); },
          adBreakDone: () => { if (!offered) { clearTimeout(t); resolve(null); } done(watched); },
        });
      } catch (e) { clearTimeout(t); resolve(null); }
    });
  }
  APP.ads = { offerRewarded: offer };

  function page() {
    const h = (location.hash || '#today').slice(1);
    return APP.rt ? APP.rt(h) : h;
  }
  function allowedNow() {
    if (document.documentElement.classList.contains('premium')) return false;
    if (APP.sess) return false; // alıştırma / sınav oturumu
    if (page() === 'premium') return false;
    if (document.body.classList.contains('authscreen')) return false;
    return ALLOW.has(page());
  }

  function place() {
    const view = document.getElementById('view');
    if (!view) return;
    const cur = view.querySelector(':scope > .rg-ad');
    if (!hasSlot || !allowedNow()) { if (cur) cur.remove(); return; }
    if (cur && cur.dataset.page === page()) return;
    if (cur) cur.remove();
    loadScript();
    const box = document.createElement('div');
    box.className = 'rg-ad';
    box.dataset.page = page();
    box.innerHTML = `<small>${T('Reklam', 'Advertisement')} · <a class="rg-ad-premium" href="#premium">${T('Reklamları kaldır', 'Remove ads')}</a></small>`
      + `<ins class="adsbygoogle" style="display:block" data-ad-client="${RG_ADS.client}" data-ad-slot="${RG_ADS.slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    view.appendChild(box);
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { }
  }

  // Türkiye (KVKK): kişiselleştirilmiş reklam için bir kez sor
  function askConsent() {
    if (!inTurkey || localStorage.getItem(CONSENT_KEY) || document.getElementById('rg-ad-consent')) return;
    const d = document.createElement('div');
    d.id = 'rg-ad-consent';
    d.setAttribute('role', 'dialog');
    d.innerHTML = `<div>${T(
      'Ronin Gakuen\'i ücretsiz tutmak için reklam gösteriyoruz. Google, ilgi alanlarına göre reklam göstermek için çerez kullanabilir. İzin vermezsen yine reklam görürsün ama kişiselleştirilmez.',
      'We show ads to keep Ronin Gakuen free. Google may use cookies to show ads based on your interests. If you decline, you will still see ads, but not personalized ones.')}
      <a href="privacy.html" target="_blank" rel="noopener">${T('Gizlilik politikası', 'Privacy policy')}</a></div>
      <div class="b"><button class="btn" data-c="no">${T('Kişiselleştirme', 'Don\'t personalize')}</button><button class="btn pri" data-c="yes">${T('İzin ver', 'Allow')}</button></div>`;
    d.addEventListener('click', e => {
      const c = e.target.closest('button[data-c]');
      if (!c) return;
      localStorage.setItem(CONSENT_KEY, c.dataset.c);
      d.remove();
      // seçim bir sonraki sayfa yüklemesinde tam uygulanır; şimdiki reklamlar için de ayarla
      if (window.adsbygoogle) window.adsbygoogle.requestNonPersonalizedAds = c.dataset.c === 'yes' ? 0 : 1;
    });
    document.body.appendChild(d);
  }

  // Ayarlar sayfasından tekrar sormak için
  APP.adsConsentReset = () => { localStorage.removeItem(CONSENT_KEY); askConsent(); };

  let started = false;
  function start() {
    if (started || document.documentElement.classList.contains('premium')) return;
    started = true;
    loadScript(); // AdSense kodu her sayfada (site onayı ve ödüllü reklam için); reklam alanı yalnız izinli sayfalarda
    askConsent();
    place();
    const view = document.getElementById('view');
    if (view) new MutationObserver(() => place()).observe(view, { childList: true });
  }
  // Premium durumu belli olana kadar bekle (Premium kullanıcıya reklam kodu hiç inmesin); en fazla 4 sn
  window.addEventListener('rg-premium', e => { if (e.detail && e.detail.active) document.querySelectorAll('.rg-ad').forEach(x => x.remove()); else start(); });
  if (APP.premium && APP.premium.loaded) start(); else setTimeout(start, 4000);
})();
