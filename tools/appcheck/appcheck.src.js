/* Ronin Gakuen — Firebase App Check eklentisi (firebase 13.4.0, js/account.js ile aynı sürüm)
   Kaynak: tools/appcheck/appcheck.src.js · derleme: tools/appcheck içinde npm i && npm run build
   firebase-config.js içinde appCheckSiteKey (reCAPTCHA Enterprise site anahtarı) varsa, account.js Firebase
   uygulamasını kurar kurmaz window.RG_APPCHECK(app) çağrılır ve App Check bu uygulamaya bağlanır.
   Anahtar yoksa hiçbir şey yapmaz. window.RG_APPCHECK_TOKEN() sunucuya gönderilecek jetonu verir. */
import { _components } from '@firebase/app';
import { initializeAppCheck, getToken, ReCaptchaEnterpriseProvider, ReCaptchaV3Provider } from '@firebase/app-check';

const cfg = window.RG_FIREBASE || {};
if (cfg.appCheckSiteKey) {
  window.RG_APPCHECK = function (app) {
    try {
      // account.js kendi Firebase kopyasını taşıdığı için App Check bileşenleri o uygulamanın kabına elle eklenir
      for (const name of ['app-check', 'app-check-internal']) {
        const c = _components.get(name);
        if (c && !app.container.getProvider(name).isComponentSet()) app.container.addComponent(c);
      }
      if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') self.FIREBASE_APPCHECK_DEBUG_TOKEN = cfg.appCheckDebugToken || true;
      const Provider = cfg.appCheckV3 ? ReCaptchaV3Provider : ReCaptchaEnterpriseProvider;
      const ac = initializeAppCheck(app, { provider: new Provider(cfg.appCheckSiteKey), isTokenAutoRefreshEnabled: true });
      // Worker uç noktaları (/api/auth-email, /api/feedback) için: geçerli App Check jetonu ya da '' (alınamazsa istek yine gider;
      // sunucu APPCHECK_ENFORCE açık değilse jetonsuz isteği de kabul eder)
      window.RG_APPCHECK_TOKEN = () => Promise.race([getToken(ac, false).then(r => r.token), new Promise(r => setTimeout(r, 4000, ''))]).catch(() => ''); // en çok 4 sn bekler
    } catch (e) { console.warn('[app-check]', e); }
  };
}
