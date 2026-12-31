/* Ronin Gakuen — Premium durumu ve Google Play aboneliği
   - Premium bilgisi Firestore'daki premium/{uid} belgesinden okunur. Bu belgeyi yalnız sunucu (worker/index.js) yazar.
   - Premium'da <html> öğesine "premium" sınıfı eklenir ve "rg-premium" olayı yayınlanır (reklamlar bunu dinler).
   - Android uygulamasında satın alma Google Play ile yapılır: yerel uygulamada (Capacitor, js/native.js) Google Play Faturalandırma
     eklentisiyle (NativePurchases), eski TWA sürümünde Digital Goods API + Payment Request API ile. Her iki yolda da satın alma
     sunucuda (/api/play/verify) Google'a sorularak doğrulanır ve onaylanır (acknowledge); doğrulanmayan satın alma Premium açmaz.
   Yerel önbellek yalnız görünüm içindir (sayfa açılırken reklam yanıp sönmesin); asıl karar her açılışta Firestore'dan gelir. */
(() => {
  const APP = window.APP || (window.APP = {});
  const PLAY = 'https://play.google.com/billing';
  const CACHE_KEY = 'rg-premium';
  // Geliştirici hesabı, PURCHASES_OPEN kapalıyken bile gerçek bir satın alma deneyebilsin diye (uygulamayı Play'de
  // yayınlayan hesapla satın alma Google tarafından otomatik ücretsiz test satın alması sayılır). Herkes için açık
  // olan PURCHASES_OPEN'dan ayrı.
  const ADMIN_UID = 'JEGpF8dDk0VwgDY1hMz3KvbKKEi1';
  const st = { active: false, until: 0, uid: null, loaded: false, at: 0, src: '' };

  function apply() {
    const on = !!(st.uid && st.until > Date.now());
    const changed = on !== st.active;
    st.active = on;
    document.documentElement.classList.toggle('premium', on);
    const firstLoaded = st.loaded && !st.told;
    if (firstLoaded) st.told = true;
    if (changed || firstLoaded) window.dispatchEvent(new CustomEvent('rg-premium', { detail: { active: on, until: st.until } }));
  }

  // Açılışta: son bilinen durum (yalnız aynı hesap için)
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (c && c.uid && c.until > Date.now()) { st.uid = c.uid; st.until = c.until; st.src = c.src || ''; apply(); }
  } catch (e) { }

  const user = () => APP.account && APP.account.user;

  async function refresh() {
    const u = user();
    st.at = Date.now();
    if (!u) {
      st.uid = null; st.until = 0; st.loaded = true;
      localStorage.removeItem(CACHE_KEY);
      apply();
      return st.active;
    }
    try {
      const d = await APP.account.store.get('premium/' + u.uid);
      const t = d && d.until && (typeof d.until.toMillis === 'function' ? d.until.toMillis() : Date.parse(d.until));
      st.uid = u.uid; st.until = t || 0; st.src = (d && d.src) || ''; st.loaded = true;
      if (st.until > Date.now()) localStorage.setItem(CACHE_KEY, JSON.stringify({ uid: u.uid, until: st.until, src: st.src }));
      else localStorage.removeItem(CACHE_KEY);
    } catch (e) {
      // çevrimdışı ya da geçici hata: son bilinen durum kalır
      st.loaded = true;
    }
    apply();
    // Premium süresi dolduğunda sayfa açık kalsa bile kapanır
    if (st.active) setTimeout(apply, Math.min(st.until - Date.now() + 1000, 2147483000));
    return st.active;
  }

  /* ───────── Google Play (yalnız Play'den kurulan Android uygulamasında) ───────── */
  // Yerel uygulama: Google Play Faturalandırma eklentisi. Abonelik ürünlerinin her temel planı (base plan) ayrı bir kayıt olarak gelir.
  function nativeService(NP) {
    let cache = {};
    const plain = p => !p.offerId; // indirimsiz/denemesiz temel plan kaydı
    return {
      native: true,
      async getDetails(skus) {
        const { products } = await NP.getProducts({ productIdentifiers: skus, productType: 'subs' });
        const out = [];
        for (const sku of skus) {
          const list = (products || []).filter(p => (p.planIdentifier || p.identifier) === sku);
          const base = list.find(plain) || list[0];
          if (!base) continue;
          const trial = list.find(p => !plain(p) && p.introductoryPrice && +p.introductoryPrice.price === 0);
          cache[sku] = trial || base;
          out.push({ itemId: sku, price: { value: String(base.price), currency: base.currencyCode }, priceString: base.priceString, freeTrialPeriod: trial ? 'trial' : '' });
        }
        return out;
      },
      async purchase(sku) {
        if (!cache[sku]) await this.getDetails([sku]);
        const p = cache[sku];
        if (!p) throw Object.assign(new Error('no_product'), { code: 'no_product' });
        let t;
        try {
          // Onaylama (acknowledge) sunucuda doğrulamadan sonra yapılır; doğrulanamazsa Google 3 gün içinde iade eder
          t = await NP.purchaseProduct({ productIdentifier: sku, planIdentifier: p.identifier, offerToken: p.offerToken, productType: 'subs', autoAcknowledgePurchases: false });
        } catch (e) {
          if (/cancel/i.test(String((e && e.code) || '') + ' ' + String((e && e.message) || e))) throw Object.assign(new Error('cancel'), { name: 'AbortError' });
          throw e;
        }
        if (!t || !t.purchaseToken) throw Object.assign(new Error('invalid_purchase'), { code: 'invalid_purchase' });
        return t.purchaseToken;
      },
      async listPurchases() {
        const { purchases } = await NP.getPurchases({ productType: 'subs' });
        return (purchases || []).filter(p => p.purchaseToken).map(p => ({ purchaseToken: p.purchaseToken }));
      },
    };
  }
  let dgs;
  async function playService() {
    // Yalnız BAŞARILI sonuç önbelleğe alınır: ilk denemede (ör. uygulama henüz açılırken Play Faturalandırma
    // servisi hazır olmadan) başarısız olursa dgs null kalır ve bir sonraki #premium ziyaretinde tekrar denenir;
    // aksi halde geçici bir ilk hata, sayfa yeniden açılana kadar satın alma ekranını hep gizlerdi.
    if (dgs) return dgs;
    dgs = null;
    const NP = window.RG_NATIVE && window.RG_NATIVE.plugins && window.RG_NATIVE.plugins.NativePurchases;
    if (NP) {
      try { const r = await NP.isBillingSupported(); if (r && r.isBillingSupported) dgs = nativeService(NP); } catch (e) { dgs = null; }
    } else if ('getDigitalGoodsService' in window) {
      try { dgs = await window.getDigitalGoodsService(PLAY); } catch (e) { dgs = null; }
    }
    return dgs;
  }
  async function verifyOnServer(purchaseToken) {
    const u = user();
    if (!u) throw Object.assign(new Error('login'), { code: 'login' });
    const r = await fetch('/api/play/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await u.getIdToken() },
      body: JSON.stringify({ purchaseToken }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || 'server'), { code: j.error || 'server' });
    return j;
  }
  // Fiyatlar Play'den gelir (ülkeye göre TL vb.)
  async function details(skus) {
    const s = await playService();
    return s ? s.getDetails(skus) : [];
  }
  async function buy(sku) {
    const u0 = user();
    if (!PURCHASES_OPEN && !(u0 && u0.uid === ADMIN_UID)) throw Object.assign(new Error('paused'), { code: 'paused' });
    if (!user()) throw Object.assign(new Error('login'), { code: 'login' });
    const svc = await playService();
    if (!svc) throw Object.assign(new Error('no_play'), { code: 'no_play' });
    if (svc.native) {
      await verifyOnServer(await svc.purchase(sku));
      return refresh();
    }
    const req = new PaymentRequest([{ supportedMethods: PLAY, data: { sku } }],
      { total: { label: 'Total', amount: { currency: 'USD', value: '0' } } }); // tutarı Play belirler, bu alan yok sayılır
    const res = await req.show();
    try {
      await verifyOnServer(res.details.purchaseToken);
      await res.complete('success');
    } catch (e) {
      await res.complete('fail').catch(() => { });
      throw e;
    }
    return refresh();
  }
  // Premium bekleme listesi: hesaba bağlı olduğu için her cihazda (web, Android uygulaması) aynı durumu gösterir
  async function waitlistJoin() {
    const u = user();
    if (!u) throw Object.assign(new Error('login'), { code: 'login' });
    const r = await fetch('/api/premium/waitlist', { method: 'POST', headers: { Authorization: 'Bearer ' + await u.getIdToken() } });
    if (!r.ok) throw new Error('server');
    return r.json();
  }
  async function waitlistStatus() {
    const u = user();
    if (!u) return { joined: false };
    const r = await fetch('/api/premium/waitlist', { headers: { Authorization: 'Bearer ' + await u.getIdToken() } });
    if (!r.ok) return { joined: false };
    return r.json();
  }
  async function waitlistLeave() {
    const u = user();
    if (!u) return;
    await fetch('/api/premium/waitlist', { method: 'DELETE', headers: { Authorization: 'Bearer ' + await u.getIdToken() } });
  }
  // "Çıkınca haberdar et" diyen hesaba, satış açılınca hangi cihazdan girerse girsin bir kez bildir
  // (pmNotify'ın hesaba bağlı/çok cihazlı karşılığı). st.loaded/refresh() zaten çağrıldıktan sonra çalışır.
  async function notifyWaitlistIfOpen() {
    if (!PURCHASES_OPEN || !user()) return;
    try {
      const s = await waitlistStatus();
      if (s.joined) {
        if (APP.toast) APP.toast(T('🎉 Premium satın alma artık açık!', '🎉 Buying Premium is now open!'));
        await waitlistLeave();
      }
    } catch (e) { }
  }
  // Satın alımları geri yükle: başka cihazda/hesapta alınmışsa ya da doğrulama yarıda kaldıysa
  async function restore() {
    const s = await playService();
    if (!s || !user()) return st.active;
    const list = await s.listPurchases();
    for (const p of list) { try { await verifyOnServer(p.purchaseToken); } catch (e) { } }
    return refresh();
  }

  APP.premium = {
    get active() { return st.active; },
    get until() { return st.until; },
    get loaded() { return st.loaded; },
    refresh, details, buy, restore,
    playAvailable: async () => !!(await playService()),
  };

  /* ───────── Premium sayfası (#premium) ─────────
     Ücretsiz sürümdeki hiçbir ders ya da özellik Premium'a kilitlenmez; Premium reklamları kaldırır ve uygulamayı destekler. */
  const PLANS = [
    { sku: 'premium_monthly', tr: 'Aylık', en: 'Monthly', per: ['ay', 'month'], per2: ['her ay', 'every month'] },
    { sku: 'premium_yearly', tr: 'Yıllık', en: 'Yearly', best: true, per: ['yıl', 'year'], per2: ['her yıl', 'every year'] },
  ];
  const PLAY_PACKAGE = 'app.roningakuen.twa'; // wrangler.jsonc PLAY_PACKAGE ile aynı olmalı
  const PLAY_LISTED = true;                  // Android uygulaması Play'de yayınlanınca true yap (web'de mağaza bağlantısı çıkar)
  // Satış sayfası altyapısı (5. aşama, 21 Ara): satın alma açılana kadar #premium tam satış sayfası yerine tek bir
  // "çıkınca haberdar et" kaydı gösterir. TEK ANAHTAR: resmî çıkışta bunu true yap, PURCHASES_OPEN'ı da aç — sayfa
  // o anda aşağıdaki tam Premium içeriğine (karşılaştırma, planlar, satın alma) döner, başka değişiklik gerekmez.
  const SALES_PAGE_OPEN = true;
  // Yeni Premium satın alma geçici olarak kapalı (abonelikler Play'de henüz hazır değil). Mevcut Premium hakları etkilenmez:
  // Premium durumu Firestore'dan okunmaya, reklamlar Premium'da gizlenmeye ve "Satın alımları geri yükle" çalışmaya devam eder.
  const PURCHASES_OPEN = true;
  // 16 Ara (emir'in kararı): resmî çıkışa kadar Premium'un öğrenme özellikleri (deneme sınavı raporu, zayıf nokta testi,
  // kendi desten + Anki'ye aktarma, kurucu çerçeve/rozet) HERKESE açık. Reklamsızlık ve otomatik seri koruma yalnız gerçek
  // Premium'da kalır. Çıkışta false yapılınca bu özellikler APP.perk() üzerinden yalnız Premium'a kalır.
  const PREVIEW_ALL = false;
  // Satın alma kapalıyken başka sayfalar (seri penceresi, reklam şeridi) Premium'a yönlendirmesin diye
  APP.buyOpen = () => PURCHASES_OPEN;
  APP.perk = () => PREVIEW_ALL || st.active;
  APP.perkPreview = () => PREVIEW_ALL && !st.active;
  // Premium özelliği olan sayfaların başına konan küçük etiket
  APP.perkTag = () => `<span class="pill" title="${T('Premium özelliği; resmî çıkışa kadar herkese açık', 'Premium feature; open to everyone until the official launch')}">Premium${PREVIEW_ALL && !st.active ? ' · ' + T('şimdilik herkese açık', 'free for now') : ''}</span>`;
  const T = (tr, en) => (APP.T ? APP.T(tr, en) : tr);
  const esc = x => (APP.esc ? APP.esc(String(x)) : String(x).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'));
  const fmtDate = t => new Date(t).toLocaleDateString(T('tr-TR', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' });
  const fmtPrice = (p, d) => { if (d && d.priceString) return d.priceString; try { return new Intl.NumberFormat(T('tr-TR', 'en-US'), { style: 'currency', currency: p.currency }).format(+p.value); } catch (e) { return p.value + ' ' + p.currency; } };
  const ERR = {
    paused: ['Premium satın alma şu an geçici olarak kapalı.', 'Buying Premium is temporarily unavailable.'],
    login: ['Önce giriş yapmalısın: Premium hesabına bağlanır.', 'Please sign in first: Premium is tied to your account.'],
    owned_by_other_account: ['Bu satın alma başka bir Ronin Gakuen hesabına bağlı. O hesapla giriş yap.', 'This purchase belongs to another Ronin Gakuen account. Sign in with that account.'],
    invalid_purchase: ['Satın alma doğrulanamadı. Biraz sonra "Satın alımları geri yükle"yi dene.', 'The purchase could not be verified. Try "Restore purchases" in a moment.'],
    already_owned: ['Bu Google hesabında zaten etkin bir abonelik var; durumun yenileniyor.', 'This Google account already has an active subscription; refreshing your status.'],
  };
  // Play Faturalandırma'nın "zaten sahipsin" hatası genelde ekran eski kaldığında (ör. başka cihazda yeni alınmış,
  // Firestore henüz yetişmemiş) görülür — kullanıcıya hata göstermek yerine sessizce geri yükleyip durumu tazele.
  const isAlreadyOwned = e => /already.?owned|item_already_owned/i.test(String((e && e.code) || '') + ' ' + String((e && e.message) || e));
  const errText = e => {
    if (e && (e.name === 'AbortError')) return '';
    const m = ERR[e && e.code];
    return m ? T(m[0], m[1]) : T('Bir sorun oldu, ödeme alındıysa "Satın alımları geri yükle" ile Premium açılır.', 'Something went wrong. If you were charged, "Restore purchases" will turn Premium on.');
  };

  // Çizgi ikonlar (menüdeki ikon setiyle aynı çizim dili; emoji her cihazda farklı göründüğü için kullanılmaz)
  const PI = {
    noads: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12M8.5 10.5h4M8.5 13.5h7"/>',
    streak: '<path d="M12 3.5c3 3 5.5 5.6 5.5 9.5a5.5 5.5 0 0 1-11 0c0-2.2 1-3.8 2.5-5.2.3 1.7 1.2 2.7 2.3 3.2-.4-2.8.2-5.2.7-7.5z"/>',
    support: '<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>',
    devices: '<rect x="3" y="5" width="13" height="10" rx="1.5"/><path d="M6.5 18.5h6"/><rect x="17" y="9" width="4.5" height="10" rx="1"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
    report: '<path d="M4 20h16"/><path d="M7 20v-7M12.5 20V6M18 20v-10"/>',
    decks: '<rect x="4.5" y="10" width="13" height="9" rx="1.5"/><path d="M7.5 10V7.5A1.5 1.5 0 0 1 9 6h9a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 1-1.5 1.5h-1"/>'
  };
  const pic = (k, n = 26) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:var(--red,#d23a2b)">${PI[k]}</svg>`;
  // waitlistHtml (satış kapalıyken) ve fullPremiumHtml (satış açıkken) AYNI avantaj kartlarını gösterir — tek
  // kaynak burada, ikisi de bunu kullanır (ayrı iki liste birbirinden kopup senkron kalmasın diye).
  function premiumPerksGrid() {
    const perks = [
      ['noads', T('Reklamsız öğrenme', 'Learn without ads'), T('Hiçbir sayfada reklam görmezsin.', 'No ads on any page.')],
      ['streak', T('Seri koruma', 'Streak protection'), T('Bir gün kaçırırsan serin kendiliğinden korunur, reklam izlemen gerekmez.', 'Miss a day and your streak is kept automatically, no ads needed.')],
      ['report', T('Ayrıntılı ilerleme raporu', 'Detailed progress report'), T('<a href="#progress">Haftalık trend, 13 haftalık çalışma grafiği ve seviye seviye hazırlık durumun</a>, deneme sınavı raporuna ek olarak.', '<a href="#progress">Weekly trend, a 13-week study chart and your readiness per level</a>, on top of the mock exam report.')],
      ['decks', T("60'a kadar deste", 'Up to 60 decks'), T("<a href=\"#decks\">Kendi kelime destelerin</a> ücretsizde 5 ile sınırlı; Premium'da 60'a kadar kurup Anki'ye aktarabilirsin.", '<a href="#decks">Your own word decks</a> are capped at 5 on the free plan; with Premium, build up to 60 and export to Anki.')],
      ['support', T('Ronin Gakuen\'e destek', 'Support Ronin Gakuen'), T('Her cihazda (web dahil) geçerli; yeni dersler, sesler ve özellikler senin desteğinle gelir.', 'Works on every device, including the web; new lessons, audio and features are funded by your support.')],
    ];
    return `<div class="grid2" style="margin:16px 0">${perks.map(p => `<div class="card"><div>${pic(p[0])}</div><b>${p[1]}</b><p class="muted" style="margin:4px 0 0">${p[2]}</p></div>`).join('')}</div>`;
  }
  // Ücretsiz / Premium karşılaştırması. 16 Ara (2): "Yakında" yazan öğrenme özellikleri yapıldı (js/perks.js);
  // resmî çıkışa kadar herkese açık oldukları için Ücretsiz sütununda da "çıkışa kadar" yazar.
  function compareHtml() {
    const ok = '✓', no = '—', pre = PREVIEW_ALL ? `<span class="pill">${T('Çıkışa kadar ✓', 'Until launch ✓')}</span>` : no;
    const a = (href, t) => `<a href="${href}">${t}</a>`;
    const rows = [
      [T('Tüm dersler, kana, kanji, kelime, okuma, dinleme', 'All lessons, kana, kanji, vocabulary, reading, listening'), ok, ok],
      [T('Haftalık sınavlar ve deneme sınavları', 'Weekly quizzes and mock exams'), ok, ok],
      [T('Reklamsız', 'No ads'), no, ok],
      [T('Seri koruma', 'Streak protection'), T('Reklam ya da ryo ile', 'With an ad or ryo'), T('Otomatik', 'Automatic')],
      [a('#mock-exam', T('Deneme sınavı ayrıntılı raporu (bölüm bölüm sonuç, öneriler, gelişim)', 'Detailed mock exam report (per-part results, advice, progress)')), pre, ok],
      [a('#weak-spots', T('Zayıf noktalarından özel test (deneme yanlışları dahil)', 'Custom drills from your weak spots (incl. mock exam mistakes)')), pre, ok],
      [a('#decks', T('Kendi kelime destelerin ve Anki\'ye aktarma', 'Your own word decks and Anki export')), T('5 deste', '5 decks'), T('60 deste', '60 decks')],
      [T('Kurucu öğrenci çerçevesi ve rozeti (avatar)', 'Founding learner frame and badge (avatar)'), pre, ok],
      [a('#progress', T('Ayrıntılı ilerleme raporu (haftalık trend, seviye hazırlık, 13 haftalık grafik)', 'Detailed progress report (weekly trend, level readiness, 13-week chart)')), pre, ok],
    ];
    return `<div class="card" style="margin:0 0 16px"><h3 style="margin:0 0 8px">${T('Ücretsiz ve Premium', 'Free and Premium')}</h3><div class="scroll"><table class="jtable" style="width:100%">
<thead><tr><th></th><th>${T('Ücretsiz', 'Free')}</th><th>Premium</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td style="text-align:center">${r[1]}</td><td style="text-align:center">${r[2]}</td></tr>`).join('')}</tbody></table></div>
<p class="muted sm" style="margin:8px 0 0">${PREVIEW_ALL ? T('Uygulama resmî olarak çıkana kadar Premium\'un öğrenme özellikleri herkese açık: dene, beğenmediğin yeri bize yaz. Bu sürede kurucu öğrenci çerçevesi ve rozetini açanlar onları kalıcı olarak saklar.', 'Until the official launch, Premium\'s learning features are open to everyone: try them and tell us what to improve. Anyone who unlocks the founding learner frame and badge in this period keeps them for good.') : ''}</p></div>`;
  }
  // Satış sayfası henüz kapalıyken (SALES_PAGE_OPEN = false): kısa tanıtım + "çıkınca haberdar et" kaydı.
  // Öğrenme özellikleri zaten herkese açık olduğu için (PREVIEW_ALL) burada satış baskısı yapılmaz.
  function waitlistHtml() {
    const u = user();
    const perksGrid = premiumPerksGrid();
    // Zaten Premium'u olan (satın almış ya da verilmiş) hesaba satış/bekleme listesi değil, durum kartı gösterilir;
    // aldığı avantazları hatırlatan aynı kartlar yine de gösterilir (sayfa boş kalmasın — js/layout.js'in "premium"
    // sayfa tarifi h2/p/promo üçlüsünü bekler, yalnız h2 ile .pg-main boş kalıyordu).
    if (st.active) return `<h2>Ronin Gakuen Premium</h2>
<p>${T('Premium zaten açık, teşekkürler! 🦊', "You're already Premium, thank you! 🦊")}</p>
${perksGrid}
<div id="pm-box" class="card">${activeCardHtml()}</div>`;
    let h = `<h2>Ronin Gakuen Premium</h2>
<p>${T('Premium çok yakında geliyor: reklamsız öğrenme, otomatik seri koruma ve uygulamaya destek. Şu an için <b>öğrenme özellikleri zaten herkese ücretsiz açık</b> (<a href="#weak-spots">zayıf nokta testi</a>, deneme sınavı raporu, kendi desten) — dene, görüşünü <a href="#feedback">bize yaz</a>.', 'Premium is coming very soon: ad-free learning, automatic streak protection and support for the app. For now, <b>the learning features are already free for everyone</b> (<a href="#weak-spots">weak-spot drills</a>, mock exam reports, your own decks) — try them and <a href="#feedback">tell us what you think</a>.')}</p>
${webAppPromoHtml()}
${perksGrid}
<div id="pm-box" class="card">`;
    if (!u) {
      h += `<p>${T('Premium hesabına bağlanır. Çıkınca haberdar olmak için önce giriş yap ya da ücretsiz hesap aç.', 'Premium is tied to your account. Sign in or create a free account first to get notified at launch.')}</p>
<a class="btn pri" href="#login">${T('Giriş yap', 'Sign in')}</a>`;
    } else {
      h += `<div id="pm-wl"><p class="muted">${T('Yükleniyor…', 'Loading…')}</p></div>`;
    }
    h += `<p id="pm-msg" class="muted" role="status" style="margin-top:10px"></p></div>`;
    return h;
  }
  async function waitlistBind() {
    const box = document.getElementById('pm-wl');
    if (!box) return;
    const msg = t => { const m = document.getElementById('pm-msg'); if (m) m.textContent = t || ''; };
    const render = joined => {
      box.innerHTML = joined
        ? `<p><b>✓ ${T('Kaydedildin', "You're on the list")}</b><br><span class="muted">${T('Premium açılınca bu hesaba bildirim göndereceğiz.', "We'll notify this account when Premium launches.")}</span></p>`
        : `<button class="btn pri" id="pm-wl-btn">${T('Çıkınca haberdar et', 'Notify me at launch')}</button>`;
      const b = document.getElementById('pm-wl-btn');
      if (b) b.onclick = async () => {
        b.disabled = true; msg(T('Kaydediliyor…', 'Saving…'));
        try { await waitlistJoin(); render(true); msg(''); if (APP.toast) APP.toast(T('Kaydoldun, teşekkürler! 🦊', "You're on the list, thanks! 🦊")); }
        catch (e) { msg(T('Bir sorun oldu, tekrar dene.', 'Something went wrong, try again.')); b.disabled = false; }
      };
    };
    render(false);
    try { const s = await waitlistStatus(); render(!!s.joined); } catch (e) { }
  }

  // Tarayıcıdan gelen (uygulama içinde olmayan) kullanıcıyı Android uygulamasına yönlendiren kart. Web satışı planlanmıyor;
  // Play'de yayına girince (PLAY_LISTED = true) görünür, o zamana kadar hiçbir şey değişmez.
  // Önizleme (yayına girmeden denemek için), konsolda: localStorage.setItem('rg-promo-preview','1') sonra #premium'u yenile.
  function webAppPromoHtml() {
    let preview = false;
    try { preview = localStorage.getItem('rg-promo-preview') === '1'; } catch (e) { }
    // Zaten Premium'u olana "satın al" kartı anlamsız; satın alma herkese kapalıyken de (PURCHASES_OPEN=false)
    // uygulamaya yönlendirmek yanıltıcı olur (orada da aynı "şu an kapalı" ekranını görürler) — PURCHASES_OPEN
    // açılınca bu kart otomatik görünür, başka bir değişiklik gerekmez. Önizleme bayrağı ikisini de atlar.
    if (window.RG_NATIVE || st.active || (!preview && (!PLAY_LISTED || !PURCHASES_OPEN))) return '';
    const art = APP.konArt ? APP.konArt('cheer', 72) : (APP.mascot ? APP.mascot('cheer', 64) : '');
    return `<a id="pm-promo" class="card fill row" href="${APP.playStoreUrl ? APP.playStoreUrl(PLAY_PACKAGE) : 'https://play.google.com/store/apps/details?id=' + PLAY_PACKAGE}" target="_blank" rel="noopener" style="gap:14px;align-items:center;flex-wrap:nowrap;text-decoration:none;color:inherit;margin:0 0 16px">
${art}<span style="flex:1"><b>${T('Premium\'u Android uygulamamızdan satın al', 'Get Premium in our Android app')}</b><br>
<span class="muted">${T('Aynı hesapla giriş yap, Google Play üzerinden abone ol; Premium\'un her yerde (web dahil) açık olur.', 'Sign in with the same account and subscribe through Google Play; Premium then works everywhere, including the web.')}</span></span>
<span class="btn pri sm" style="pointer-events:none;white-space:nowrap">${T('Play\'de aç', 'Open in Play')}</span></a>`;
  }
  // Premium açıkken gösterilen kart: hediye/verilen Premium'da (src 'grant') ne süresi gerçek bir aboneliğe
  // bağlı ne de Google Play'de yönetilecek bir şey var, bu yüzden "Aboneliği yönet" ve bitiş tarihi yalnız
  // gerçek bir Play aboneliğinde (src 'play') gösterilir.
  function activeCardHtml() {
    const h = `<p><b>✓ ${T('Premium açık', 'Premium is active')}</b><br><span class="muted">${st.src === 'play' ? T('Geçerlilik', 'Valid until') + ': ' + esc(fmtDate(st.until)) : T('Süresiz', 'No end date')}</span></p>`;
    if (st.src !== 'play') return h;
    return h + `<p class="muted">${T('Aboneliğini Google Play → Abonelikler bölümünden yönetebilir ya da iptal edebilirsin. İptal edersen ödediğin süre sonuna kadar Premium sürer.', 'Manage or cancel your subscription in Google Play → Subscriptions. If you cancel, Premium lasts until the end of the period you paid for.')}</p>
<a class="btn" href="https://play.google.com/store/account/subscriptions?package=${PLAY_PACKAGE}" target="_blank" rel="noopener">${T('Aboneliği yönet', 'Manage subscription')}</a>`;
  }
  function fullPremiumHtml() {
    const u = user();
    let h = `<h2>Ronin Gakuen Premium</h2>
<p>${T('Tüm dersler, alıştırmalar ve sınavlar <b>ücretsiz kalır</b>. Premium reklamları kaldırır ve uygulamanın gelişmesine destek olur.', 'All lessons, exercises and exams <b>stay free</b>. Premium removes ads and supports the app\'s development.')}</p>
${webAppPromoHtml()}
${premiumPerksGrid()}
${compareHtml()}
<div id="pm-box" class="card">`;
    if (st.active) {
      h += activeCardHtml();
    } else if (!u && PURCHASES_OPEN) {
      h += `<p>${T('Premium hesabına bağlanır. Önce giriş yap ya da ücretsiz hesap aç.', 'Premium is tied to your account. Sign in or create a free account first.')}</p>
<a class="btn pri" href="#login">${T('Giriş yap', 'Sign in')}</a>`;
    } else {
      h += `<div id="pm-plans"><p class="muted">${T('Yükleniyor…', 'Loading…')}</p></div>`;
    }
    h += `<p id="pm-msg" class="muted" role="status" style="margin-top:10px"></p></div>
<p class="muted" style="margin-top:14px">${T('Abonelik seçtiğin süre sonunda kendiliğinden yenilenir; istediğin zaman iptal edebilirsin. Ödeme ve iadeler Google Play koşullarına tabidir.', 'Subscriptions renew automatically at the end of each period; cancel any time. Payments and refunds follow Google Play\'s terms.')}
 <a href="terms.html">${T('Kullanım koşulları', 'Terms')}</a> · <a href="privacy.html">${T('Gizlilik', 'Privacy')}</a></p>`;
    return h;
  }
  function premiumHtml() { return SALES_PAGE_OPEN ? fullPremiumHtml() : waitlistHtml(); }

  async function fullPremiumBind() {
    const box = document.getElementById('pm-plans');
    if (!box) return;
    if (!PURCHASES_OPEN) {
      const notifyOn = !!(APP.S && APP.S.settings && APP.S.settings.pmNotify);
      box.innerHTML = `<p>${T('Premium satın alma şu an geçici olarak kapalı, çok yakında açılacak. Bu sürede tüm dersler ücretsiz olarak açık. Daha önce Premium aldıysan hakkın aynen geçerli.', 'Buying Premium is temporarily unavailable and will open soon. All lessons stay free in the meantime. If you already have Premium, it stays active.')}</p>
<p style="margin-top:10px"><button class="btn sm ${notifyOn ? '' : 'pri'}" id="pm-notify">${notifyOn ? T('✓ Satışa açılınca haber verilecek', '✓ We will let you know when it opens') : T('🔔 Satışa açılınca haber ver', '🔔 Notify me when it opens')}</button></p>`
        + (window.RG_NATIVE ? `<p style="margin-top:12px"><button class="btn sm ghost" id="pm-restore">${T('Satın alımları geri yükle', 'Restore purchases')}</button></p>` : '');
      const nb = document.getElementById('pm-notify');
      if (nb) nb.onclick = () => {
        const s = APP.S.settings; s.pmNotify = !s.pmNotify; if (APP.save) APP.save();
        if (APP.toast) APP.toast(s.pmNotify ? T('Tamam, satışa açılınca haber vereceğiz.', "Done, we'll let you know when it opens.") : T('Kaldırıldı.', 'Removed.'));
        premiumBind();
      };
      const r = document.getElementById('pm-restore');
      if (r) r.onclick = async e => {
        const m = document.getElementById('pm-msg');
        e.target.disabled = true; if (m) m.textContent = T('Kontrol ediliyor…', 'Checking…');
        try { const on = await restore(); if (m) m.textContent = on ? '' : T('Bu Google hesabında etkin bir abonelik bulunamadı.', 'No active subscription found on this Google account.'); if (on && APP.route) APP.route(); }
        catch (err) { if (m) m.textContent = errText(err); }
        e.target.disabled = false;
      };
      return;
    }
    const msg = t => { const m = document.getElementById('pm-msg'); if (m) m.textContent = t || ''; };
    if (!(await playService())) {
      box.innerHTML = window.RG_NATIVE
        ? `<p>${T('Google Play şu an kullanılamıyor. Play Store\'un güncel olduğundan ve Google hesabınla giriş yaptığından emin ol, sonra tekrar dene.', 'Google Play is not available right now. Make sure the Play Store is up to date and signed in, then try again.')}</p>`
        : PLAY_LISTED
        ? `<p>${T('Premium\'u Android uygulamamızdan alabilirsin. Aldıktan sonra aynı hesapla burada da reklamsız kullanırsın.', 'You can get Premium in our Android app. After that, it works here too with the same account.')}</p>
<a class="btn pri" href="${APP.playStoreUrl ? APP.playStoreUrl(PLAY_PACKAGE) : 'https://play.google.com/store/apps/details?id=' + PLAY_PACKAGE}" target="_blank" rel="noopener">${T('Google Play\'de aç', 'Open in Google Play')}</a>`
        : `<p>${T('Premium yakında Android uygulamamızla birlikte geliyor. Aldığında aynı hesapla burada da geçerli olacak.', 'Premium is coming soon with our Android app. Once you get it, it will work here too with the same account.')}</p>`;
      return;
    }
    let det = [];
    try { det = await details(PLANS.map(p => p.sku)); } catch (e) { }
    const byId = Object.fromEntries(det.map(d => [d.itemId, d]));
    const plans = PLANS.filter(p => byId[p.sku]);
    if (!plans.length) { box.innerHTML = `<p>${T('Fiyatlar şu an yüklenemedi. Biraz sonra tekrar dene.', 'Prices could not be loaded right now. Please try again later.')}</p>`; return; }
    // Otomatik yenileme bilgisi (Google Play abonelik politikası, 6502 s. Kanun / Mesafeli Sözleşmeler Yönetmeliği):
    // fiyat + dönem, kendiliğinden yenilendiği, nasıl iptal edileceği ve deneme bitince ücret alınacağı düğmenin hemen yanında, açıkça yazılır.
    const anyTrial = plans.some(p => byId[p.sku].freeTrialPeriod);
    box.innerHTML = `<div class="grid2">${plans.map(p => {
      const d = byId[p.sku], pr = esc(fmtPrice(d.price, d)), per = T(p.per[0], p.per[1]);
      const line = d.freeTrialPeriod
        ? T(`Ücretsiz denemeyle başlar. Deneme bitince ${pr} / ${per} alınır ve ${p.per2[0]} kendiliğinden yenilenir.`, `Starts with a free trial. When it ends you are charged ${pr} / ${per}, renewing automatically ${p.per2[1]}.`)
        : T(`${pr} / ${per}. ${p.per2[0][0].toUpperCase() + p.per2[0].slice(1)} kendiliğinden yenilenir.`, `${pr} / ${per}. Renews automatically ${p.per2[1]}.`);
      return `<div class="card" style="text-align:center">${p.best ? `<span class="pill">${T('En avantajlı', 'Best value')}</span>` : ''}
<h3 style="margin:8px 0 4px">${T(p.tr, p.en)}</h3><div style="font-size:24px;font-weight:700">${pr} <span class="muted" style="font-size:14px;font-weight:400">/ ${esc(per)}</span></div>
<p class="sm" style="margin:6px 0 10px">${line}</p><button class="btn pri" data-sku="${esc(p.sku)}">${T('Abone ol', 'Subscribe')}</button></div>`;
    }).join('')}</div>
<div class="card" id="pm-terms" style="margin-top:12px"><p class="sm" style="margin:0"><b>${T('Otomatik yenileme', 'Auto-renewal')}:</b> ${T(
  'Abonelik, iptal edilmedikçe seçtiğin dönemin (ay ya da yıl) sonunda aynı fiyattan kendiliğinden yenilenir ve ücret Google Play hesabına bağlı ödeme yönteminden alınır.' + (anyTrial ? ' Ücretsiz deneme bitmeden iptal edersen hiç ücret alınmaz.' : '') + ' İstediğin zaman Google Play → Ödemeler ve abonelikler → Abonelikler bölümünden iptal edebilirsin; iptal edersen ödediğin dönemin sonuna kadar Premium sürer, sonraki dönem için ücret alınmaz. Fiyat değişirse Google Play seni önceden bilgilendirir.',
  'Unless cancelled, the subscription renews automatically at the same price at the end of each period (month or year) and is charged to the payment method on your Google Play account.' + (anyTrial ? ' Cancel before the free trial ends and you are not charged at all.' : '') + ' Cancel any time in Google Play → Payments & subscriptions → Subscriptions; Premium lasts until the end of the period you paid for and you are not charged again. If the price changes, Google Play tells you in advance.')}
 <a href="https://play.google.com/store/account/subscriptions" target="_blank" rel="noopener">${T('Abonelikleri yönet', 'Manage subscriptions')}</a> · <a href="terms.html#${T('tr', 'en')}" target="_blank" rel="noopener">${T('Kullanım koşulları', 'Terms')}</a> · <a href="privacy.html#${T('tr', 'en')}" target="_blank" rel="noopener">${T('Gizlilik', 'Privacy')}</a></p></div>
<p style="margin-top:12px"><button class="btn sm ghost" id="pm-restore">${T('Satın alımları geri yükle', 'Restore purchases')}</button></p>`;
    box.querySelectorAll('button[data-sku]').forEach(b => b.onclick = async () => {
      box.querySelectorAll('button').forEach(x => x.disabled = true); msg(T('Google Play açılıyor…', 'Opening Google Play…'));
      try { await buy(b.dataset.sku); msg(''); APP.route && APP.route(); if (APP.toast) APP.toast(T('Premium açıldı, teşekkürler! 🎉', 'Premium is on, thank you! 🎉')); }
      catch (e) {
        if (isAlreadyOwned(e)) { msg(errText(Object.assign(new Error(), { code: 'already_owned' }))); await restore(); APP.route && APP.route(); return; }
        msg(errText(e)); box.querySelectorAll('button').forEach(x => x.disabled = false);
      }
    });
    document.getElementById('pm-restore').onclick = async e => {
      e.target.disabled = true; msg(T('Kontrol ediliyor…', 'Checking…'));
      try { const on = await restore(); msg(on ? '' : T('Bu Google hesabında etkin bir abonelik bulunamadı.', 'No active subscription found on this Google account.')); if (on && APP.route) APP.route(); }
      catch (err) { msg(errText(err)); }
      e.target.disabled = false;
    };
  }
  function premiumBind() { return SALES_PAGE_OPEN ? fullPremiumBind() : waitlistBind(); }

  if (APP.V) {
    APP.V.premium = { html: premiumHtml, bind: () => { premiumBind(); } };
    // Hesabım sayfasının başına Premium kartı
    const acc = APP.V.hesap;
    if (acc && !acc.__pm) {
      const orig = acc.html;
      acc.html = function () {
        const base = orig.apply(this, arguments);
        if (!user()) return base;
        const card = `<a class="card" href="#premium" style="display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit;margin:12px 0">
${pic('star', 28)}<span><b>${st.active ? T('Premium açık', 'Premium is active') : 'Ronin Gakuen Premium'}</b><br>
<span class="muted">${st.active ? T('Geçerlilik', 'Valid until') + ': ' + esc(fmtDate(st.until)) : T('Reklamsız öğren, uygulamaya destek ol', 'Learn without ads and support the app')}</span></span></a>`;
        return base.replace(/(<\/h2>)/, '$1' + card);
      };
      acc.__pm = true;
    }
  }
  // Premium durumu değişince açık olan Premium / Hesabım sayfası yenilensin
  window.addEventListener('rg-premium', () => {
    const h = APP.rt ? APP.rt((location.hash || '').slice(1)) : '';
    if ((h === 'premium' || h === 'hesap') && APP.route && !APP.sess) APP.route();
  });

  // Satın alma onaylanmadan (sunucuya /api/play/verify hiç gitmeden) uygulama kapanır/çökerse ya da telefon
  // değişir/yeniden kurulursa: Google Play Faturalandırma satın almayı kendi tarafında zaten tutar, bu yüzden
  // günde bir kez sessizce "geri yükle" denenir — kullanıcının #premium'a gidip düğmeye basması gerekmez.
  async function dailyAutoRestore() {
    const key = 'rg-play-restore';
    if (user() && localStorage.getItem(key) !== new Date().toISOString().slice(0, 10) && await playService()) {
      localStorage.setItem(key, new Date().toISOString().slice(0, 10));
      restore().catch(() => { });
    }
  }
  window.addEventListener('rg-user', () => {
    // giriş/çıkıştan hemen sonra
    setTimeout(async () => { await refresh(); dailyAutoRestore(); notifyWaitlistIfOpen(); }, 0);
  });
  // Android uygulaması ön plana her gelişinde de dene (yalnız günde ilk seferinde gerçekten çalışır, bkz. yukarı);
  // böylece yarıda kalmış bir satın alma aynı gün içinde de, kullanıcı uygulamaya geri döner dönmez düzelebilir.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && window.RG_NATIVE) dailyAutoRestore(); });
  window.addEventListener('rg-auth-ready', () => { if (!user()) refresh(); });
  // Premium satın alma açılınca, "haber ver" diyen kişiye bir kez bildir
  setTimeout(() => {
    try {
      const s = APP.S && APP.S.settings;
      if (PURCHASES_OPEN && s && s.pmNotify) { s.pmNotify = false; if (APP.save) APP.save(); if (APP.toast) APP.toast(T('🎉 Premium satın alma artık açık!', '🎉 Buying Premium is now open!')); }
    } catch (e) { }
  }, 1500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && user() && st.loaded && Date.now() - st.at > 600000) refresh(); }); // en sık 10 dk'da bir
})();
