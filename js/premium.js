/* Ronin Gakuen — Premium durumu ve Google Play aboneliği
   - Premium bilgisi Firestore'daki premium/{uid} belgesinden okunur. Bu belgeyi yalnız sunucu (worker/index.js) yazar.
   - Premium'da <html> öğesine "premium" sınıfı eklenir ve "rg-premium" olayı yayınlanır (reklamlar bunu dinler).
   - Android uygulamasında (Play'den kurulan TWA) satın alma Google Play ile yapılır (Digital Goods API + Payment Request API).
   Yerel önbellek yalnız görünüm içindir (sayfa açılırken reklam yanıp sönmesin); asıl karar her açılışta Firestore'dan gelir. */
(() => {
  const APP = window.APP || (window.APP = {});
  const PLAY = 'https://play.google.com/billing';
  const CACHE_KEY = 'rg-premium';
  const st = { active: false, until: 0, uid: null, loaded: false, at: 0 };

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
    if (c && c.uid && c.until > Date.now()) { st.uid = c.uid; st.until = c.until; apply(); }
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
      st.uid = u.uid; st.until = t || 0; st.loaded = true;
      if (st.until > Date.now()) localStorage.setItem(CACHE_KEY, JSON.stringify({ uid: u.uid, until: st.until }));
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
  let dgs;
  async function playService() {
    if (dgs !== undefined) return dgs;
    dgs = null;
    if ('getDigitalGoodsService' in window) {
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
    if (!user()) throw Object.assign(new Error('login'), { code: 'login' });
    if (!(await playService())) throw Object.assign(new Error('no_play'), { code: 'no_play' });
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

  window.addEventListener('rg-user', () => {
    // giriş/çıkıştan hemen sonra; Android uygulamasında günde bir kez satın alımları da kontrol et
    setTimeout(async () => {
      await refresh();
      const key = 'rg-play-restore';
      if (user() && localStorage.getItem(key) !== new Date().toISOString().slice(0, 10) && await playService()) {
        localStorage.setItem(key, new Date().toISOString().slice(0, 10));
        restore().catch(() => { });
      }
    }, 0);
  });
  window.addEventListener('rg-auth-ready', () => { if (!user()) refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && user() && st.loaded && Date.now() - st.at > 600000) refresh(); }); // en sık 10 dk'da bir
})();
