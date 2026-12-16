/* Ronin Gakuen — Android uygulaması köprüsü (Capacitor)
   Android uygulaması bu siteyi kendi WebView'ında açar (mobile/ klasörü). Sitedeki her güncelleme uygulamaya da hemen gelir;
   yerel taraf yalnız tarayıcının yapamadıklarını üstlenir. Bu dosya yalnız uygulamanın içinde çalışır, web sitesinde hiçbir şey yapmaz.
   - Durum ve gezinme çubuğu sitenin açık/koyu temasına uyar (RGSystem eklentisi, mobile/android/.../RGSystemPlugin.java)
   - Google ile giriş yerel hesap seçiciyle yapılır (Google, WebView içinde açılan giriş sayfasını engeller); js/account.js
     RG_NATIVE.googleSignIn() varsa onu kullanır ve gelen kimlik jetonuyla Firebase'e girer.
   - Reklamlar AdMob ile (js/ads.js), abonelikler Google Play Faturalandırma ile (js/premium.js) yapılır.
   - roningakuen.app bağlantıları uygulamada açılır. */
(() => {
  const C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform() || C.getPlatform() !== 'android') return;
  const P = C.Plugins || {};
  const N = window.RG_NATIVE = { android: true, plugins: P };
  document.documentElement.classList.add('native-app');

  // Google Cloud (Firebase projesi roningakuen) → API'ler ve Hizmetler → Kimlik bilgileri → "Web client (auto created by Google Service)"
  // Android OAuth istemcileri (paket adı + imza SHA-1'leri) aynı projede tanımlı olmalı; kimliği burada Web istemcisinin kimliği.
  const GOOGLE_WEB_CLIENT_ID = '291623320624-v7n5t15jp7hdtkj94a91hrc65r8f041s.apps.googleusercontent.com';

  /* ───────── durum / gezinme çubuğu ───────── */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  let lastBars = '';
  function bars(force) {
    const t = document.documentElement.getAttribute('data-theme');
    const dark = t === 'dark' || (t !== 'light' && mq.matches);
    const color = dark ? '#0E1320' : '#FFFFFF';
    if (!force && lastBars === color) return;
    lastBars = color;
    if (P.RGSystem) P.RGSystem.setBars({ dark, color }).catch(() => { });
  }
  new MutationObserver(() => bars()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  mq.addEventListener && mq.addEventListener('change', () => setTimeout(() => bars(true), 60));
  bars(true);

  /* ───────── açılış ekranı ───────── */
  const hideSplash = () => { if (P.SplashScreen) P.SplashScreen.hide().catch(() => { }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hideSplash, 150));
  else setTimeout(hideSplash, 150);

  /* ───────── Google ile giriş ─────────
     Önce alttan açılan hesap listesi (bottom sheet), olmazsa standart "Google ile oturum aç" penceresi denenir. Bazı telefonlarda
     ilk yöntem hesap seçilmeden "iptal edildi" diye hemen döner; bu kullanıcının kapatması değildir, ikinci yöntemle tekrar denenir.
     Kullanıcı pencereyi gerçekten kapattıysa "Google penceresi kapatıldı" görünür; başka bir hatada kısa nedeni gösterilir. */
  let gInit = null;
  const errText = e => String((e && (e.code || '')) + ' ' + (e && (e.message || e))).trim();
  N.googleSignIn = async () => {
    const SL = P.SocialLogin;
    if (!SL) throw Object.assign(new Error('no_native_login'), { code: 'auth/operation-not-supported-in-this-environment' });
    if (!gInit) gInit = SL.initialize({ google: { webClientId: GOOGLE_WEB_CLIENT_ID } }).catch(e => { gInit = null; throw e; });
    await gInit;
    const attempt = async style => {
      const t0 = Date.now();
      try { return { r: await SL.login({ provider: 'google', options: { style, filterByAuthorizedAccounts: false, autoSelectEnabled: false } }) }; }
      catch (e) { return { e, m: errText(e), ms: Date.now() - t0 }; }
    };
    const userClosed = a => /cancel/i.test(a.m) && a.ms > 2500;
    let a = await attempt('bottom');
    if (a.e && !userClosed(a)) {
      console.warn('[google] bottom:', a.m, a.ms + 'ms');
      a = await attempt('standard');
    }
    if (a.e) {
      console.warn('[google]', a.m, a.ms + 'ms');
      if (userClosed(a)) throw Object.assign(new Error('closed'), { code: 'auth/popup-closed-by-user' });
      // Kısa neden hata mesajında görünür ("Bir hata oluştu (google: ...)"), destek için işe yarar
      // Eski telefonlarda (Android 13 ve öncesi) Google girişi "Google Play Hizmetleri" üzerinden çalışır; o eskiyse
      // Credential Manager "no provider dependencies" der. Kullanıcıya ne yapacağını söyle (güncelle ya da e-postayla gir).
      const T = (tr, en) => (window.APP && window.APP.T ? window.APP.T(tr, en) : tr);
      if (/no provider dependencies|ProviderConfiguration|play services|GooglePlayServices|SERVICE_VERSION_UPDATE/i.test(a.m)) {
        throw Object.assign(new Error(a.m), { code: 'google: ' + T('telefondaki Google Play Hizmetleri eski. Play Store\'dan "Google Play Hizmetleri"ni güncelle ya da e-posta ile giriş yap', 'Google Play services on this phone is out of date. Update "Google Play services" in the Play Store, or sign in with email') });
      }
      const why = a.m.replace(/^.*?Google Sign-In (failed|cancelled)[: ]*/i, '').slice(0, 90) || 'unknown';
      throw Object.assign(new Error(a.m), { code: 'google: ' + why });
    }
    const res = (a.r && a.r.result) || {};
    if (!res.idToken) throw Object.assign(new Error('no_id_token'), { code: 'google: no id token' });
    return { idToken: res.idToken, accessToken: (res.accessToken && res.accessToken.token) || null };
  };

  /* ───────── uygulama hissi ─────────
     Sayfa yakınlaştırılmaz, dokununca mavi vurgu çıkmaz, kenarda esneme olmaz, düğme yazıları seçilmez.
     Giriş ekranı tek ekrana sığar: önce Google ile giriş ve "Hesap açmadan dene"; e-posta formu bir dokunuşla açılır. */
  const vp = document.querySelector('meta[name=viewport]');
  if (vp) vp.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
  const st = document.createElement('style');
  st.textContent = `html.native-app{-webkit-tap-highlight-color:transparent;overscroll-behavior:none}
html.native-app body{overscroll-behavior:none;-webkit-touch-callout:none}
html.native-app button,html.native-app .btn,html.native-app #nav,html.native-app header,html.native-app .seg{-webkit-user-select:none;user-select:none}
html.native-app .auth .lead{display:none}
html.native-app .auth .seal.big{width:52px;height:52px;font-size:30px;margin-top:0}
html.native-app .auth h2{margin:8px 0 14px}
html.native-app .auth:not(.rg-mail) .card>.seg,html.native-app .auth:not(.rg-mail) .card>form{display:none!important}
html.native-app .auth #rg-mail{width:100%}
html.native-app .auth.rg-mail #rg-mail{display:none}`;
  document.head.appendChild(st);
  const T = (tr, en) => (window.APP && window.APP.T ? window.APP.T(tr, en) : tr);
  function authUi() {
    const a = document.querySelector('#view .auth');
    if (!a || a.querySelector('#rg-mail')) return;
    const or = a.querySelector('.card > .or');
    if (!or) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn'; b.id = 'rg-mail';
    b.textContent = '\u2709 ' + T('E-posta ile giriş yap veya hesap oluştur', 'Sign in or sign up with email');
    b.addEventListener('click', () => { a.classList.add('rg-mail'); const i = a.querySelector('#in-id'); if (i) setTimeout(() => i.focus(), 50); });
    or.after(b);
  }
  const startAuthUi = () => { const v = document.getElementById('view'); if (v) { new MutationObserver(authUi).observe(v, { childList: true }); authUi(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startAuthUi); else startAuthUi();

  /* ───────── uygulama yaşam döngüsü ve bağlantılar ───────── */
  const App = P.App;
  function openLink(url) {
    let u;
    try { u = new URL(url); } catch (e) { return; }
    if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname && u.search === location.search) { if (u.hash !== location.hash) location.hash = u.hash; }
    else location.href = u.href;
  }
  if (App) {
    App.addListener('appUrlOpen', e => e && e.url && openLink(e.url));
    App.addListener('resume', () => bars(true));
    // Uygulama bir bağlantıyla açıldıysa (ör. e-postadaki şifre sıfırlama bağlantısı) o sayfaya git; oturumda bir kez
    if (!sessionStorage.getItem('rg-launch-url')) {
      sessionStorage.setItem('rg-launch-url', '1');
      App.getLaunchUrl().then(r => { if (r && r.url && r.url !== location.href) openLink(r.url); }).catch(() => { });
    }
  }
})();
