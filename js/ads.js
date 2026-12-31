/* Ronin Gakuen — reklamlar (web sitesinde Google AdSense, Android uygulamasında Google AdMob)
   - Premium kullanıcılara reklam kodu hiç yüklenmez.
   - Reklam yalnız sakin sayfaların (Bugün, Yolculuk, liste sayfaları, İlerleme) en altında görünür;
     ders, alıştırma, sınav ve dikte sırasında görünmez (hem öğrenmeyi bölmesin hem de yanlışlıkla tıklanmasın).
   - Avrupa/İngiltere ziyaretçileri için onay penceresini Google'ın kendi CMP'si gösterir (AdSense → Gizlilik ve mesajlaşma).
     Türkiye'deki ziyaretçilere (KVKK) kişiselleştirilmiş reklam için kendi küçük onay kutumuz sorulur; izin yoksa
     kişiselleştirilmemiş reklam gösterilir.
   AYAR: client ve slot AdSense panelinden gelir. client boşsa reklam sistemi tamamen kapalıdır.
   Web'de AdSense otomatik reklamları da açıktır (RG_ADS.auto): yalnız sayfa içi biçimler, yalnız sakin sayfalarda.
   Android uygulamasında (js/native.js) AdSense hiç yüklenmez (Google, AdSense'in uygulama içinde gösterilmesine izin vermez);
   aynı kurallarla AdMob kullanılır: sakin sayfalarda alt kenarda tek bir banner, isteğe bağlı ödüllü reklam (seri koruma) ve
   bir geçiş reklamı (31 Ara 2026'dan beri her 2 bitmiş dersten/alıştırmadan sonra en fazla bir kez, aralarında en az 5 dakika,
   günde en fazla 4, uygulama açıldıktan ilk 3 dakikada hiç; ders sırasında asla, yalnız sonuç ekranından çıkıp sakin bir
   sayfaya geçerken).
   İlk deneyim reklamsız (16 Ara): yeni bir kullanıcı ilk dersini/alıştırmasını bitirene kadar ya da ilk açılıştan 24 saat geçene
   kadar hiç reklam görmez; geçiş reklamı en erken 3. bitmiş dersten sonra gelir.
   AdMob'un onay penceresi (UMP: AB/İngiltere) Google'ın kendi formudur; Türkiye için aşağıdaki kendi onay kutumuz geçerlidir. */
(() => {
  const RG_ADS = {
    client: 'ca-pub-5641713458682248', // AdSense yayıncı kimliği (index.html meta etiketi ve ads.txt ile aynı)
    slot: '',     // görüntülü reklam biriminin kimliği, ör. '1234567890'. Boşsa sayfalarda reklam alanı açılmaz (onay beklenirken).
    // Ödüllü reklam ("reklam izle, serini koru") Google'ın Ad Placement API'siyle (AdSense H5 oyun reklamları) gelir.
    // AdSense'te ayrıca H5 Games Ads için onay gerekir; onay yoksa reklam hiç teklif edilmez ve seçenek görünmez.
    rewarded: false, // AdSense H5 onayı ve üretim koşulları tamamlanana kadar kapalı (gerçek reklam yayını başlatılmaz)
    rewardedTest: false, // true: Google'ın test reklamları (yayından önce denemek için)
    // Otomatik reklamlar (yalnız web sitesinde): AdSense → Reklamlar → roningakuen.app → Otomatik reklamlar.
    // Biçimler AdSense panelinde seçilir: yalnız sayfa içi reklamlar açık; sabit alt şerit (anchor), tam ekran geçiş (vignette)
    // ve kenar şeritleri kapalı, çünkü bunlar ders sırasında da ekranda kalırdı.
    // Kod yalnız reklama izin verilen sakin bir sayfa açıkken yüklenir; ders, alıştırma, sınav sırasında ve Premium'da hiç yüklenmez.
    // Sayfa içi otomatik reklamlar #view içine yerleşir; derse geçilince sayfa yeniden çizildiği için kendiliğinden kalkar.
    auto: true,
  };
  // Android uygulaması: AdMob reklam birimleri (AdMob → Uygulamalar → Ronin Gakuen → Reklam birimleri). Boşsa o reklam türü kapalı.
  const RG_ADMOB = {
    banner: 'ca-app-pub-5641713458682248/1060453619',   // "Alt banner" (uyarlanabilir banner)
    rewarded: 'ca-app-pub-5641713458682248/1196184986', // "Seri koruma odullu" (reklam izle, serini koru)
    interstitial: 'ca-app-pub-5641713458682248/9389856427', // "Ders arasi gecis": ders/alıştırma bittikten sonra, sonraki sayfaya geçerken
    interstitialOn: true, // 16 Ara: gerçek reklamlar açıldı; geçiş reklamı yalnız ders/alıştırma bittikten sonra, seyrek (IST kuralları)
    test: false,  // true: Google'ın test reklamları (gelir getirmez). 16 Ara'dan beri gerçek reklam (uygulama güncellemesi gerekmez)
  };
  const APP = window.APP || {};
  const NATIVE = !!(window.RG_NATIVE && window.RG_NATIVE.android);
  if (!NATIVE && !/^ca-pub-\d{10,20}$/.test(RG_ADS.client)) return;
  const hasSlot = /^\d{5,20}$/.test(RG_ADS.slot);
  // 15 Ara (izin denetimi): web'de gerçek reklam envanteri (görüntülü birim ya da ödüllü reklam) yoksa AdSense kodu hiç
  // yüklenmez ve izin penceresi açılmaz. Site doğrulaması index.html'deki meta etiketi ve ads.txt ile yapılır.
  const webInventory = hasSlot || !!RG_ADS.rewarded || !!RG_ADS.auto;

  // Reklam gösterilebilecek sayfalar (iç adlarla; A.rt adres çubuğundaki İngilizce adları çevirir)
  const ALLOW = new Set(['bugun', 'yol', 'program', 'dersler', 'okuma', 'dinleme', 'sinavlar', 'ilerleme', 'kana', 'kanji', 'kelime']);
  const CONSENT_KEY = 'rg-ad-consent'; // 'yes' | 'no'
  const T = (tr, en) => (APP.T ? APP.T(tr, en) : tr);
  // İlk deneyim reklamsız: ilk açılış zamanı ve bitirilen ders/alıştırma sayısı (yalnız bu cihazda, sunucuya gitmez)
  const FIRST_KEY = 'rg-ad-first', DONE_KEY = 'rg-ad-done';
  // Reklam SDK hataları kullanıcıya gösterilmez ama yutulmaz: konsola uyarı olarak yazılır (js/debuglog.js bunları
  // geliştirici panelindeki "Hata ayıklama" kaydına da alır; Android'de ekran şeridiyle görülebilir).
  const adWarn = tag => e => { try { console.warn('[ads] ' + tag + ':', (e && (e.message || e.code)) || e); } catch (x) { } };
  const lsNum = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
  if (!lsNum(FIRST_KEY)) { try { localStorage.setItem(FIRST_KEY, String(Date.now())); } catch (e) { } }
  const doneCount = () => lsNum(DONE_KEY);
  const warm = () => doneCount() >= 1 || Date.now() - (lsNum(FIRST_KEY) || Date.now()) >= 24 * 3600e3;
  // Ders/alıştırma/sınav oturumu (APP.sess) bitince sayacı artır; geçiş reklamı da bu olayı dinler
  let sessWas = false;
  setInterval(() => {
    const s = !!(APP.sess || window.APP && window.APP.sess);
    if (!s && sessWas) { try { localStorage.setItem(DONE_KEY, String(doneCount() + 1)); } catch (e) { } window.dispatchEvent(new Event('rg-sess-done')); }
    if (s && !sessWas) window.dispatchEvent(new Event('rg-sess-start'));
    sessWas = s;
  }, 1000);
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
  const inTurkey = tz === 'Europe/Istanbul';

  const style = document.createElement('style');
  style.textContent = `.rg-ad{margin:28px auto 8px;max-width:760px;text-align:center}
.rg-ad small{display:block;opacity:.55;font-size:11px;margin-bottom:4px}
.rg-ad a.rg-ad-premium{font-size:12px;opacity:.75}
html.premium .rg-ad,html.premium #rg-ad-consent{display:none!important}
#rg-ad-consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:auto;background:var(--rg-surface,var(--paper,#fff));color:var(--rg-ink,var(--ink,#1a1a1a));
border:1px solid var(--rg-line-strong,var(--line,#ccc));border-radius:var(--rg-r-lg,12px);padding:14px 16px;box-shadow:0 10px 32px rgba(0,0,0,.28);font-size:14px;line-height:1.5}
#rg-ad-consent a{color:var(--rg-red-ink,var(--red));text-decoration:underline}
#rg-ad-consent .b{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap}
body.rg-banner{padding-bottom:calc(var(--rg-banner-off,0px) + var(--rg-banner-h,0px) + 8px)!important}
body.rg-banner .toast,body.rg-banner #rp-fab,body.rg-banner #pback,body.rg-banner #rg-ad-consent{margin-bottom:var(--rg-banner-h,0px)}`;
  document.head.appendChild(style);
  if (NATIVE) { nativeAds(); return; }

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
      } catch (e) { adWarn('adBreak')(e); clearTimeout(t); resolve(null); }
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
    if (document.body.classList.contains('djon')) return false; // Yolculuk dojo adımı (js/dojo.js, kendi oturum bayrağı yok)
    if (page() === 'premium') return false;
    if (document.body.classList.contains('authscreen')) return false;
    if (!warm()) return false; // ilk ders bitene ya da 24 saat geçene kadar reklam yok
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
    box.innerHTML = `<small>${T('Reklam', 'Advertisement')}${APP.buyOpen && !APP.buyOpen() ? '' : ` · <a class="rg-ad-premium" href="#premium">${T('Reklamları kaldır', 'Remove ads')}</a>`}</small>`
      + `<ins class="adsbygoogle" style="display:block" data-ad-client="${RG_ADS.client}" data-ad-slot="${RG_ADS.slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    view.appendChild(box);
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { adWarn('adsbygoogle.push')(e); }
  }

  // Türkiye (KVKK): kişiselleştirilmiş reklam için bir kez sor
  function askConsent() {
    if (document.documentElement.classList.contains('premium') || (!NATIVE && !webInventory)) return;
    if (!inTurkey || localStorage.getItem(CONSENT_KEY) || document.getElementById('rg-ad-consent')) return;
    if (!warm()) { if (!askConsent.w) { askConsent.w = 1; window.addEventListener('rg-sess-done', () => setTimeout(askConsent, 1500)); } return; } // ilk deneyim sırasında sorma
    // Karşılama turu, bir pencere ya da güncelleme ekranı açıkken üstüne binmesin: kapanınca sorulur
    if (document.querySelector('#tour, #modal:not([hidden]), [aria-modal="true"], body > .celebrate')) { clearTimeout(askConsent.t); askConsent.t = setTimeout(askConsent, 3000); return; }
    const d = document.createElement('div');
    d.id = 'rg-ad-consent';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', T('Reklam izni', 'Ad consent'));
    d.innerHTML = `<div>${T(
      'Ronin Gakuen\'i ücretsiz tutmak için reklam gösteriyoruz. Google, ilgi alanlarına göre reklam göstermek için çerez kullanabilir. İzin vermezsen yine reklam görürsün ama kişiselleştirilmez.',
      'We show ads to keep Ronin Gakuen free. Google may use cookies to show ads based on your interests. If you decline, you will still see ads, but not personalized ones.')}
      <a href="privacy.html" target="_blank" rel="noopener">${T('Gizlilik politikası', 'Privacy policy')}</a></div>
      <div class="b"><button class="btn" data-c="no">${T('Kişiselleştirilmesin', 'Don\'t personalize')}</button><button class="btn pri" data-c="yes">${T('İzin ver', 'Allow')}</button></div>`;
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
  // Ayarlar'da "Reklam izinleri" yalnız gerçekten sorulacak bir izin varken görünür
  APP.adsConsentAvailable = () => !document.documentElement.classList.contains('premium') && (NATIVE || (webInventory && inTurkey));

  // Her sayfa değişiminde: izinli sayfadaysa (otomatik reklamlar için) kodu yükle; değilse otomatik yerleşmiş reklamları kaldır
  function tick() {
    if (allowedNow()) { if (RG_ADS.auto) loadScript(); }
    else document.querySelectorAll('.google-auto-placed').forEach(x => x.remove());
    place();
  }

  let started = false;
  function start() {
    if (started || document.documentElement.classList.contains('premium')) return;
    started = true;
    if (!webInventory) return; // gerçek reklam yok: kod yüklenmez, izin sorulmaz
    askConsent();
    tick();
    const view = document.getElementById('view');
    if (view) new MutationObserver(tick).observe(view, { childList: true });
    window.addEventListener('hashchange', () => setTimeout(tick, 0));
  }
  // Premium durumu belli olana kadar bekle (Premium kullanıcıya reklam kodu hiç inmesin); en fazla 4 sn
  window.addEventListener('rg-premium', e => { if (e.detail && e.detail.active) document.querySelectorAll('.rg-ad, .google-auto-placed').forEach(x => x.remove()); else start(); });
  if (APP.premium && APP.premium.loaded) start(); else setTimeout(start, 4000);

  /* ───────── Android uygulaması: AdMob ─────────
     Banner yerel bir görünüm olarak WebView'ın üstünde, alt gezinme çubuğunun hemen üstünde durur; yalnız reklama izin verilen
     sakin sayfalarda görünür, ders/alıştırma/sınav sırasında, bir pencere açıkken ve Premium'da gizlenir. */
  function nativeAds() {
    const AD = window.RG_NATIVE.plugins.AdMob;
    const unit = id => /^ca-app-pub-\d{10,20}\/\d{5,20}$/.test(id || '');
    const premium = () => document.documentElement.classList.contains('premium');
    const npa = () => inTurkey && localStorage.getItem(CONSENT_KEY) !== 'yes';
    if (!AD) { APP.ads = { offerRewarded: () => Promise.resolve(null) }; return; }

    let ready = null, consent = null;
    function init() {
      if (!ready) ready = (async () => {
        // 15 Ara (izin denetimi): Google'ın önerdiği sıra — önce UMP izin bilgisi ve gerekirse form, sonra canRequestAds
        // denetimi; SDK yalnız reklam istenebiliyorsa başlatılır. canRequestAds false ise hiçbir reklam isteği gönderilmez.
        let info = await AD.requestConsentInfo();
        if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable) info = await AD.showConsentForm();
        consent = info || null;
        if (!info || !info.canRequestAds) { ready = null; return false; } // bir sonraki denemede yeniden sorulur
        await AD.initialize({ initializeForTesting: !!RG_ADMOB.test });
        return true;
      })().catch(e => { adWarn('init/consent')(e); ready = null; return false; });
      return ready;
    }

    const root = document.documentElement;
    let state = 'none', margin = -1, lastH = 0;
    const setH = h => { root.style.setProperty('--rg-banner-h', (h || 0) + 'px'); document.body.classList.toggle('rg-banner', h > 0); };
    AD.addListener('bannerAdSizeChanged', sz => { lastH = (sz && sz.height) || 0; if (state === 'shown') setH(lastH); });
    AD.addListener('bannerAdFailedToLoad', () => { lastH = 0; setH(0); });
    // Telefonda alt gezinme çubuğu sabit; banner onun üstüne yerleşir
    function navH() {
      // yeni alt menü (#rgbar, js/nav.js) ya da eski #nav: hangisi telefonda sabit görünüyorsa
      let h = 0;
      ['rgbar', 'nav'].forEach(id => { const n = document.getElementById(id); if (!n) return; const cs = getComputedStyle(n); if (cs.position === 'fixed' && cs.display !== 'none') h = Math.max(h, Math.round(n.getBoundingClientRect().height)); });
      return h;
    }
    const overlay = () => !!document.querySelector('#modal:not([hidden]), #rg-streak, #rg-ad-consent, #tour, body > .celebrate');
    let chain = Promise.resolve();
    const place = () => { chain = chain.then(placeNow).catch(adWarn('banner')); };
    async function placeNow() {
      const want = unit(RG_ADMOB.banner) && !premium() && allowedNow() && !overlay();
      if (!want) {
        if (state === 'shown') { state = 'hidden'; setH(0); await AD.hideBanner(); }
        return;
      }
      if (!(await init())) return;
      // init() birkaç yerel çağrı bekleyebilir (izin bilgisi/form/SDK başlatma); bu sürede kullanıcı derse girmiş
      // olabilir — göstermeden hemen önce durumu yeniden denetle (22 Ara'da bildirilen "ders sırasında banner" şüphesi).
      if (!(unit(RG_ADMOB.banner) && !premium() && allowedNow() && !overlay())) {
        if (state === 'shown') { state = 'hidden'; setH(0); await AD.hideBanner(); }
        return;
      }
      const m = navH() + (navH() ? 8 : 0); // alt menüyle banner arasında boşluk: yanlışlıkla reklama dokunulmasın
      if (state === 'shown' && m === margin) return;
      if (state === 'hidden' && m === margin) { root.style.setProperty('--rg-banner-off', m + 'px'); state = 'shown'; await AD.resumeBanner(); setH(lastH); return; }
      if (state !== 'none') { state = 'none'; setH(0); await AD.removeBanner(); }
      state = 'shown'; margin = m;
      root.style.setProperty('--rg-banner-off', m + 'px'); // sayfanın en altı (geri bildirim satırı dahil) banner'ın altında kalmasın
      await AD.showBanner({ adId: RG_ADMOB.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: m, npa: npa(), isTesting: !!RG_ADMOB.test });
    }
    function removeAll() { chain = chain.then(async () => { if (state !== 'none') { state = 'none'; setH(0); await AD.removeBanner(); } }).catch(adWarn('removeBanner')); }

    /* Ödüllü reklam: js/streak.js offerRewarded('streak_save') çağırır; reklam yüklenebildiyse {show} döner, show() sonuna kadar
       izlendiyse true verir. Ödül uygulama dışında değeri olmayan bir şeydir (seri koruması); izlemeyi kullanıcı kendisi seçer. */
    async function offerRewarded() {
      if (!unit(RG_ADMOB.rewarded) || premium()) return null;
      if (!(await init())) return null;
      try {
        await Promise.race([
          AD.prepareRewardVideoAd({ adId: RG_ADMOB.rewarded, npa: npa(), isTesting: !!RG_ADMOB.test }),
          new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 8000)),
        ]);
      } catch (e) { adWarn('rewarded.prepare')(e); return null; }
      return {
        show: () => new Promise(resolve => {
          let rewarded = false, done = false;
          const hs = [];
          // addListener bazı köprü sürümlerinde söz değil, doğrudan tutamaç döner: Promise.resolve ikisini de karşılar.
          // Burada bir hata atılırsa resolve hiç çağrılmaz, ödül (seri koruma) verilmez ve düğmeler kilitli kalır.
          const finish = v => {
            if (done) return; done = true;
            hs.forEach(h => { try { Promise.resolve(h).then(x => x && x.remove && x.remove()).catch(() => { }); } catch (e) { } });
            try { place(); } catch (e) { adWarn('banner')(e); }
            resolve(v);
          };
          hs.push(AD.addListener('onRewardedVideoAdReward', () => { rewarded = true; }));
          hs.push(AD.addListener('onRewardedVideoAdDismissed', () => setTimeout(() => finish(rewarded), 300)));
          hs.push(AD.addListener('onRewardedVideoAdFailedToShow', () => finish(false)));
          if (state === 'shown') { state = 'hidden'; setH(0); AD.hideBanner().catch(adWarn('hideBanner')); }
          AD.showRewardVideoAd().then(() => { rewarded = true; }).catch(e => { adWarn('rewarded.show')(e); finish(false); });
        }),
      };
    }
    /* Geçiş reklamı: doğal mola anında (bir ders/alıştırma bitip sonuç ekranından çıkılırken). Ders sırasında hiç gösterilmez. */
    const IST = { every: 2, gapMs: 5 * 60e3, firstAfterMs: 3 * 60e3, perDay: 4, minDone: 2 };
    const IST_DAY = 'rg-ad-ist-day';
    const today = () => new Date().toDateString();
    const istToday = () => { try { const d = JSON.parse(localStorage.getItem(IST_DAY) || '{}'); return d.d === today() ? d.n || 0 : 0; } catch (e) { return 0; } };
    const istCount = () => { try { localStorage.setItem(IST_DAY, JSON.stringify({ d: today(), n: istToday() + 1 })); } catch (e) { } };
    let lastIst = Date.now() - IST.gapMs + IST.firstAfterMs, finished = 0, istReady = false, istWant = false, istLoading = false;
    const istDue = n => n % IST.every === 0 && doneCount() >= IST.minDone && istToday() < IST.perDay && Date.now() - lastIst >= IST.gapMs;
    async function prepIst() {
      if (istReady || istLoading || !RG_ADMOB.interstitialOn || !unit(RG_ADMOB.interstitial) || premium()) return;
      istLoading = true;
      try { if (await init()) { await AD.prepareInterstitial({ adId: RG_ADMOB.interstitial, npa: npa(), isTesting: !!RG_ADMOB.test }); istReady = true; } }
      catch (e) { adWarn('interstitial.prepare')(e); } finally { istLoading = false; }
    }
    function maybeIst() {
      if (!istWant || !istReady || premium() || APP.sess || overlay() || !allowedNow()) return;
      if (window.RG_RATE_AT && Date.now() - window.RG_RATE_AT < 90e3) return; // az önce Play puan penceresi açıldı (js/rate.js): üstüne reklam yok
      istWant = false; istReady = false; lastIst = Date.now(); istCount();
      chain = chain.then(async () => {
        if (state === 'shown') { state = 'hidden'; setH(0); await AD.hideBanner(); }
        let end; const done = new Promise(r => { end = r; setTimeout(r, 120e3); });
        const hs = [AD.addListener('interstitialAdDismissed', () => end()), AD.addListener('interstitialAdFailedToShow', () => end())];
        await AD.showInterstitial().catch(e => { adWarn('interstitial.show')(e); end(); });
        await done;
        hs.forEach(h => Promise.resolve(h).then(x => x.remove()).catch(() => { }));
      }).catch(adWarn('interstitial')).then(() => setTimeout(place, 300));
    }
    window.addEventListener('rg-sess-start', () => { if (istDue(finished + 1)) prepIst(); }); // ders başladı: gerekirse reklamı önceden yükle
    window.addEventListener('rg-sess-done', () => { finished++; if (istDue(finished)) { istWant = true; prepIst(); setTimeout(maybeIst, 700); } });
    window.addEventListener('hashchange', () => setTimeout(maybeIst, 400));

    APP.ads = { offerRewarded };
    // Ayarlar → Reklam izinleri: Google'ın gizlilik seçenekleri formu (gerekliyse, ör. AB) ve Türkiye için kendi kutumuz
    APP.adsConsentReset = async () => {
      localStorage.removeItem(CONSENT_KEY); askConsent();
      try {
        const info = consent || await AD.requestConsentInfo();
        if (info && info.privacyOptionsRequirementStatus === 'REQUIRED') { await AD.showPrivacyOptionsForm(); ready = null; place(); }
      } catch (e) { adWarn('privacyOptions')(e); }
    };

    let started = false;
    function start() {
      if (started || premium()) return;
      started = true;
      askConsent();
      place();
      const view = document.getElementById('view');
      if (view) new MutationObserver(place).observe(view, { childList: true });
      new MutationObserver(place).observe(document.body, { childList: true, subtree: false });
      const modal = () => { const m = document.getElementById('modal'); if (m && !m.__rgAd) { m.__rgAd = 1; new MutationObserver(place).observe(m, { attributes: true, attributeFilter: ['hidden'] }); } };
      modal(); new MutationObserver(modal).observe(document.body, { childList: true });
      window.addEventListener('hashchange', place);
      window.addEventListener('resize', place);
    }
    window.addEventListener('rg-premium', e => { if (e.detail && e.detail.active) { removeAll(); } else start(); });
    if (APP.premium && APP.premium.loaded) start(); else setTimeout(start, 4000);
  }
})();
