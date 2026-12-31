/* Ronin Gakuen — Play'de puan isteği ve paylaşma
   PUAN İSTEĞİ (yalnız Android uygulaması; Google Play'in kendi "uygulama içi değerlendirme" penceresi, RGStore eklentisi):
   Rahatsız etmesin diye (emir, 16 Ara: "abartmadıkça, belirli şartlarla, can sıkıcı olmasın") yalnız şu şartların HEPSİ tutunca:
     - bir ders/alıştırma/sınav az önce BAŞARIYLA bitti ve kişi sonuç ekranında (iyi an; dersin ortasında asla)
     - en az 3 farklı günde çalışmış ve en az 5 oturum bitirmiş; uygulamayı ilk açalı en az 3 gün olmuş
     - son 10 dakikada geçiş reklamı gösterilmemiş (reklamla puan isteği üst üste gelmesin; 31 Ara: "o gün" yerine gevşetildi, emir onayı)
     - son istekten bu yana en az 120 gün geçmiş; toplamda en fazla 3 kez
   Google da bu pencereyi kendi kotasıyla sınırlar (çoğu zaman göstermez); uygulama sonucu bilemez ve sormaz.
   Önce "Bizi sever misin?" gibi bir ön soru sorulmaz (Play kuralı: yalnız memnunları puana yönlendirmek yasak).
   Kişi kendisi isterse: Ayarlar → Hakkında → "Uygulamayı değerlendir" Play sayfasını açar (her zaman).

   PAYLAŞMA: A.share({ text, url }) → Android'de telefonun paylaş menüsü (RGStore.share), tarayıcıda Web Share, o da yoksa panoya kopyalar.
   A.shareResult(): sonuç ekranındaki "Paylaş" (yalnız geçilen, ≥5 soruluk oturumdan sonra; js/engine.js). Kişisel veri, ad, puan
   tablosu gönderilmez; yalnız kişinin kendi seçtiği metin ve site adresi. Ayarlar ve Profil'de "Arkadaşına öner".

   DAVET (31 Ara): A.shareApp() giriş yapmış kullanıcıda bağlantıya kendi uid'ini ekler (?inv=). O bağlantıyla gelen biri
   ilk kez gerçekten çalışınca (worker/league.js sync) davet eden sunucuda 1 sayılır; ödül js/avatars.js 'tori' çerçevesi
   (A.inviteCount, js/league.js). Yalnız sayı; isim ya da kişisel veri paylaşılmaz. Misafir/çıkış durumunda düz site
   bağlantısı paylaşılır. Gelen tarafta kod önce localStorage'da (rg-inv) bekler.
   Android: uygulama Capacitor WebView'dir (TWA DEĞİL), tarayıcının depolamasını paylaşmaz. Bu yüzden kod yalnız
   tarayıcıdaki localStorage'da kalırsa ve kişi sonra Play'den kurup uygulamayı açarsa kaybolur. Bunu kapatmak için
   A.playStoreUrl() bekleyen kodu, kendi oluşturduğumuz Play bağlantılarına (appbanner.js, premium.js, bu dosyadaki
   STORE) referrer= olarak ekler; Play bunu kurulumla birlikte uygulamaya iletir, js/metrics.js playRef() okuyup aynı
   rg-inv anahtarına yazar — js/league.js'in geri kalanı değişmeden çalışır. Yine de kaybolur: kişi linke hiç
   dokunmadan Play'de doğrudan arayıp kurarsa, ya da üstümüzdeki bağlantı değil başka bir yoldan (reklam, arkadaşının
   ekran görüntüsü vb.) kurarsa — bunlar zaten izlenebilir bir paylaşımdan gelmiyor. */
(function () {
  'use strict';
  const A = window.APP; if (!A) return;
  const T = (tr, en) => (A.T ? A.T(tr, en) : tr);
  const SITE = 'https://roningakuen.app/';
  const STORE = 'https://play.google.com/store/apps/details?id=app.roningakuen.twa';
  const KEY = 'rg-rate';
  const RULE = { minDays: 3, minSess: 5, minAgeDays: 3, gapDays: 120, maxAsks: 3, delayMs: 1600 };
  const C = () => window.Capacitor;
  const plug = () => { const c = C(); return window.RG_NATIVE && c && c.Plugins && c.Plugins.RGStore && (!c.isPluginAvailable || c.isPluginAvailable('RGStore')) ? c.Plugins.RGStore : null; };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  const day = () => new Date().toLocaleDateString('sv-SE');
  const IST_GAP_MS = 10 * 60e3; // js/ads.js geçiş reklamı gösterince window.RG_IST_AT'ı damgalar
  const adRecent = () => !!(window.RG_IST_AT && Date.now() - window.RG_IST_AT < IST_GAP_MS);

  /* ---------- davet kodu: ?inv=<uid> varsa sakla, adres çubuğundan temizle (js/league.js ilk eşitlemede gönderir) ---------- */
  (function captureInvite() {
    try {
      const p = new URLSearchParams(location.search).get('inv');
      if (p && /^[A-Za-z0-9_-]{16,40}$/.test(p) && !localStorage.getItem('rg-inv')) localStorage.setItem('rg-inv', p);
      if (p) history.replaceState(null, '', location.pathname + location.hash);
    } catch (e) { }
  })();
  // Giriş yapmış kullanıcının kendi davet bağlantısı; misafir/çıkış durumunda düz site bağlantısı
  A.inviteLink = () => { const u = A.account && A.account.user; return u ? SITE + '?inv=' + encodeURIComponent(u.uid) : SITE; };
  // Play Store bağlantısı: bu cihazda bekleyen bir davet kodu varsa referrer= ile eklenir (bkz. yukarıdaki not).
  // appbanner.js ve premium.js'teki "uygulamayı aç/kur" bağlantıları da bunu kullanır.
  A.playStoreUrl = (pkg) => {
    const base = 'https://play.google.com/store/apps/details?id=' + (pkg || 'app.roningakuen.twa');
    let inv = ''; try { inv = localStorage.getItem('rg-inv') || ''; } catch (e) { }
    return /^[A-Za-z0-9_-]{16,40}$/.test(inv) ? base + '&referrer=' + encodeURIComponent('utm_source=web&inv=' + inv) : base;
  };

  // Şartlar (test için dışarı açık: A.rateWhy() neden sorulmadığını söyler)
  function why(o, now) {
    o = o || load(); now = now || Date.now();
    const first = +localStorage.getItem('rg-m-first') || +localStorage.getItem('rg-ad-first') || now;
    if (!plug()) return 'no-plugin';
    if ((o.n || 0) >= RULE.maxAsks) return 'max-asks';
    if (o.at && now - o.at < RULE.gapDays * 864e5) return 'too-soon';
    if ((o.days || []).length < RULE.minDays) return 'few-days';
    if ((o.sess || 0) < RULE.minSess) return 'few-sessions';
    if (now - first < RULE.minAgeDays * 864e5) return 'new-install';
    if (adRecent()) return 'ad-recent';
    return '';
  }
  A.rateWhy = () => why() || 'ok';

  async function ask() {
    const P = plug(); if (!P) return;
    // hâlâ sonuç ekranında mı? (kişi hemen çıktıysa sorma; reklamla çakışmasın diye işaret bırak)
    if (A.sess || !document.querySelector('#view .sess #e-done') || document.querySelector('#modal:not([hidden]), [aria-modal="true"], body > .celebrate')) return;
    const o = load(); if (why(o)) return;
    o.n = (o.n || 0) + 1; o.at = Date.now(); keep(o);
    window.RG_RATE_AT = Date.now();
    if (A.metric) A.metric('rate_ask');
    try { await P.review(); } catch (e) { console.warn('[rate]', e && (e.message || e)); }
  }
  window.addEventListener('rg-sess-end', ev => {
    const d = ev.detail || {}; if (d.aborted) return;
    const o = load(); o.sess = (o.sess || 0) + 1;
    const t = day(); o.days = (o.days || []).filter(x => x !== t).concat(t).slice(-10);
    keep(o);
    if (d.pass && (d.n || 0) >= 5 && !why(o)) setTimeout(ask, RULE.delayMs);
  });

  // Play sayfasını aç (kişi kendisi istediğinde): uygulamada Play Store uygulaması, tarayıcıda Play sayfası
  A.rateOpen = () => {
    const c = C(), U = c && c.Plugins && c.Plugins.RGUpdate;
    if (window.RG_NATIVE && U && U.openStore) { U.openStore().catch(() => window.open(STORE, '_blank', 'noopener')); return; }
    window.open(A.playStoreUrl(), '_blank', 'noopener');
  };

  /* ---------- paylaşma ---------- */
  A.share = async ({ text, url } = {}) => {
    url = url || SITE; text = text || '';
    if (A.metric) A.metric('share');
    const P = plug();
    if (P && P.share) { try { await P.share({ text: text ? text + '\n' + url : url, title: 'Ronin Gakuen' }); return true; } catch (e) { console.warn('[share]', e && (e.message || e)); } }
    if (navigator.share && !window.RG_NATIVE) { try { await navigator.share({ title: 'Ronin Gakuen', text, url }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; } }
    try { await navigator.clipboard.writeText(text ? text + ' ' + url : url); A.toast && A.toast(T('Bağlantı panoya kopyalandı; istediğin yere yapıştırabilirsin', 'Link copied; paste it anywhere')); return true; }
    catch (e) { A.toast && A.toast(url); return false; }
  };
  A.shareResult = ({ title, pct, mode } = {}) => {
    const t = String(title || '').slice(0, 80);
    const text = mode && mode !== 'practice'
      ? T(`Ronin Gakuen'de "${t}" sınavını %${pct} ile geçtim 🦊 Japonca öğrenmek için ücretsiz:`, `I passed "${t}" with ${pct}% on Ronin Gakuen 🦊 Learn Japanese for free:`)
      : T(`Ronin Gakuen'de "${t}" bitti, %${pct} doğru 🦊 Japonca öğrenmek için ücretsiz:`, `Just finished "${t}" on Ronin Gakuen, ${pct}% correct 🦊 Learn Japanese for free:`);
    return A.share({ text });
  };
  A.shareApp = () => A.share({
    text: T('Japonca öğrenmek için ücretsiz bir okul buldum: hiraganadan JLPT N1\'e dersler, tekrar ve deneme sınavları 🦊', 'I found a free Japanese school: lessons from hiragana to JLPT N1, reviews and practice tests 🦊'),
    url: A.inviteLink ? A.inviteLink() : undefined
  });
})();
