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

  /* ───────── Google ile giriş ───────── */
  let gInit = null;
  N.googleSignIn = async () => {
    const SL = P.SocialLogin;
    if (!SL) throw Object.assign(new Error('no_native_login'), { code: 'auth/operation-not-supported-in-this-environment' });
    if (!gInit) gInit = SL.initialize({ google: { webClientId: GOOGLE_WEB_CLIENT_ID } }).catch(e => { gInit = null; throw e; });
    await gInit;
    let r;
    try {
      r = await SL.login({ provider: 'google', options: {} });
    } catch (e) {
      const m = String((e && (e.code || '')) + ' ' + (e && (e.message || e)));
      if (/cancel/i.test(m)) throw Object.assign(new Error('closed'), { code: 'auth/popup-closed-by-user' });
      console.warn('[google]', m);
      throw Object.assign(new Error(m), { code: 'auth/internal-error' });
    }
    const res = (r && r.result) || {};
    if (!res.idToken) throw Object.assign(new Error('no_id_token'), { code: 'auth/internal-error' });
    return { idToken: res.idToken, accessToken: (res.accessToken && res.accessToken.token) || null };
  };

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
