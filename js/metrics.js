/* Ronin Gakuen — kimliksiz kullanım sayaçları (denetim kararı K16; sunucu tarafı worker/metrics.js)
   Ne için: yeni gelenlerin nerede bıraktığını görmek (açtı → tanıtım → ilk adım → ilk ders → ertesi gün geri geldi).
   Ne gönderilir: yalnız olay adı ve platform (web / Android), ör. { e: ['open', 'step1'], p: 'w' }.
   Günün ilk açılışında bir de nereden gelindiği: yalnız kaynak ADI (ör. 'google', 'discord', 'direct') ve varsa bağlantıdaki
   utm_campaign etiketi. Tam adres, sayfa, arama sözcüğü gönderilmez. Misafir mi hesaplı mı: günde bir 'guest' ya da 'acct'.
   Ne GÖNDERİLMEZ: kullanıcı ya da cihaz kimliği, e-posta, ilerleme, çerez. Sunucu IP'yi yazmaz; yalnız günlük toplamları artırır.
   Her olay bu cihazdan günde en fazla bir kez gider (bazıları ömür boyu bir kez); bu yüzden sayılar "kaç cihaz" demektir.
   Kapatma: Ayarlar → Gizlilik → "Kimliksiz kullanım istatistiği" (A.S.settings.noStats). Kapalıyken hiçbir şey gönderilmez.
   Geliştirici paneli → "Kullanım" sekmesi son 30 günü gösterir (js/devtools.js, yalnız geliştirici hesabı). */
(function () {
  'use strict';
  const A = window.APP; if (!A) return;
  const KEY = 'rg-m', FIRST = 'rg-m-first';
  const ONCE = ['new', 'ret1', 'ret7', 'ret30', 'tour', 'step1', 'les1', 'signup', 'journey']; // ömür boyu bir kez
  const utcDay = t => new Date(t).toISOString().slice(0, 10);
  const off = () => !!(A.S && A.S.settings && A.S.settings.noStats);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  let q = [], timer = null;

  // Nereden geldi: sayfa yüklenir yüklenmez (adres değişmeden) bakılır. Yalnız bilinen adlar; gerisi 'other' (worker/metrics.js SOURCES).
  const SRC = [[/(^|\.)google\./, 'google'], [/(^|\.)bing\.com$/, 'bing'], [/(^|\.)yandex\./, 'yandex'], [/duckduckgo\.com$/, 'duckduckgo'],
    [/(^|\.)yahoo\./, 'yahoo'], [/ecosia\.org$/, 'ecosia'], [/search\.brave\.com$/, 'brave'], [/(chatgpt\.com|openai\.com)$/, 'chatgpt'],
    [/perplexity\.ai$/, 'perplexity'], [/gemini\.google\.com$/, 'gemini'], [/(youtube\.com|youtu\.be)$/, 'youtube'],
    [/(discord\.com|discord\.gg|discordapp\.com)$/, 'discord'], [/reddit\.com$/, 'reddit'], [/(^|\.)(x\.com|twitter\.com|t\.co)$/, 'x'],
    [/instagram\.com$/, 'instagram'], [/(facebook\.com|fb\.com|fb\.me)$/, 'facebook'], [/tiktok\.com$/, 'tiktok'], [/(linkedin\.com|lnkd\.in)$/, 'linkedin'],
    [/github\.com$/, 'github'], [/(t\.me|telegram\.org)$/, 'telegram'], [/whatsapp\.com$/, 'whatsapp'], [/pinterest\./, 'pinterest'],
    [/eksisozluk\.com$/, 'eksisozluk'], [/play\.google\.com$/, 'play']];
  const NAMES = ['direct', 'android', 'jlpt', 'other'].concat(SRC.map(x => x[1]));
  const arrival = (function () {
    try {
      const qs = new URLSearchParams(location.search), clean = v => (v || '').replace(/ı/g, 'i').replace(/İ/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[\s-]+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 24);
      const c = clean(qs.get('utm_campaign'));
      if (window.RG_NATIVE) return { s: 'android', c };
      const us = clean(qs.get('utm_source'));
      if (us) return { s: NAMES.includes(us) ? us : (SRC.find(x => x[0].test(us + '.com')) || [0, 'other'])[1], c };
      if (!document.referrer) return { s: 'direct', c };
      const r = new URL(document.referrer), h = r.hostname.replace(/^www\./, '');
      if (r.host === location.host) return { s: /^\/(en\/)?jlpt\//.test(r.pathname) ? 'jlpt' : 'direct', c };
      if (/(^|\.)roningakuen\.(app|com|workers\.dev)$/.test(h)) return { s: 'direct', c };
      if (/^android-app:/.test(document.referrer)) return { s: 'other', c };
      return { s: (SRC.find(x => x[0].test(h)) || [0, 'other'])[1], c };
    } catch (e) { return { s: 'other', c: '' }; }
  })();
  // Nasıl açtı: Android uygulaması, ana ekrana eklenmiş site (PWA) ya da tarayıcı ailesi; işletim sistemi ailesi. Yalnız bu adlar gider.
  const how = (function () {
    const ua = navigator.userAgent || '';
    const o = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios'
      : /CrOS/.test(ua) ? 'chromeos' : /Windows/.test(ua) ? 'windows' : /Macintosh|Mac OS X/.test(ua) ? 'mac' : /Linux/.test(ua) ? 'linux' : 'other';
    if (window.RG_NATIVE) return { v: 'app', o };
    let pwa = false; try { pwa = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { }
    if (pwa) return { v: 'pwa', o };
    const v = /SamsungBrowser/.test(ua) ? 'samsung' : /Edg(A|iOS)?\//.test(ua) ? 'edge' : /OPR\/|Opera/.test(ua) ? 'opera' : /YaBrowser/.test(ua) ? 'yandex'
      : /Firefox\/|FxiOS/.test(ua) ? 'firefox' : /Chrome\/|CriOS/.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'other';
    return { v, o };
  })();
  A.metricArrival = () => Object.assign({}, arrival, how);
  // Android: ilk kurulumda Play Install Referrer (uygulama hangi bağlantıdan kuruldu). Yalnız kaynak adı ve kampanya etiketi alınır.
  // 31 Ara: Capacitor WebView'in kendi depolaması tarayıcıyla paylaşılmadığı için (TWA değil), siteden paylaşılan bir
  // davet linkiyle Play'e giden biri uygulamayı kurup açtığında kod tarayıcıda kalırdı. Bunun yerine A.playStoreUrl()
  // (js/rate.js) Play bağlantısına referrer=…&inv=KOD ekler; Play bunu Install Referrer olarak uygulamaya iletir,
  // burada okunup aynı localStorage anahtarına (rg-inv) yazılır — js/league.js'in geri kalanı aynı kalır.
  function playRef() {
    const c = window.Capacitor, P = window.RG_NATIVE && c && c.Plugins && c.Plugins.RGStore;
    if (!P || !P.installRef || (c.isPluginAvailable && !c.isPluginAvailable('RGStore'))) return Promise.resolve();
    return Promise.race([P.installRef().then(r => {
      const qs = new URLSearchParams((r && r.referrer) || ''), us = (qs.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 24);
      const cp = (qs.get('utm_campaign') || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 24);
      if (us === 'google_play' || us === 'play' || (!us && r && r.referrer)) arrival.s = 'play';
      else if (us && us !== '(not set)' && us !== '_not_set_') arrival.s = NAMES.includes(us) ? us : 'other';
      if (cp && !/^_*not_set_*$/.test(cp)) arrival.c = cp;
      const inv = (qs.get('inv') || '').trim();
      if (/^[A-Za-z0-9_-]{16,40}$/.test(inv)) { try { if (!localStorage.getItem('rg-inv')) localStorage.setItem('rg-inv', inv); } catch (e) { } }
    }).catch(() => { }), new Promise(ok => setTimeout(ok, 2500))]);
  }

  function flush() {
    timer = null;
    if (!q.length || off()) { q = []; return; }
    const e = q.splice(0), o = { e, p: window.RG_NATIVE ? 'a' : 'w' };
    // kaynak yalnız günün ilk açılışı (ve ilk kez açılış) ile birlikte gider
    if (e.includes('open') || e.includes('new')) { o.s = arrival.s; o.v = how.v; o.o = how.o; if (arrival.c) o.c = arrival.c; }
    const body = JSON.stringify(o);
    try { fetch('/api/m', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => { }); } catch (e) { }
  }
  // A.metric('olay'): bu cihazda bugün (ya da hiç) gönderilmediyse kuyruğa al, birkaç saniye içinde toplu gönder
  A.metric = function (e) {
    if (off() || typeof e !== 'string') return;
    const m = load(), d = utcDay(Date.now());
    m.o = m.o || {};
    if (ONCE.includes(e)) { if (m.o[e]) return; m.o[e] = 1; }
    else { if (m.d !== d) { m.d = d; m.s = []; } if (m.s.includes(e)) return; m.s.push(e); }
    keep(m);
    if (!q.includes(e)) q.push(e);
    clearTimeout(timer); timer = setTimeout(flush, 3000);
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && q.length) { clearTimeout(timer); flush(); } });

  /* A.metricLesson(tür, seviye, id): bir dersi/okumayı/dinlemeyi İLK kez geçtiğinde, bu cihazdan ömür boyu bir kez gider.
     Gönderilen: yalnız tür+seviye+ders kimliği (ör. les/N4/n4g03); kullanıcı ya da cihaz kimliği yok.
     Sunucu (worker/metrics.js) bunu geçerli bir içerik kimliğiyse lf/{tür}-{seviye} belgesinde toplu sayaca ekler
     (geliştirici panelindeki "hangi derste bırakıyorlar" hunisi için). */
  const LF_KEY = 'rg-m-lf';
  A.metricLesson = function (t, lv, id) {
    if (off() || !t || !lv || !id) return;
    let seen; try { seen = JSON.parse(localStorage.getItem(LF_KEY) || '[]'); } catch (e) { seen = []; }
    const key = t + ':' + lv + ':' + id;
    if (seen.includes(key)) return;
    seen.push(key); if (seen.length > 400) seen = seen.slice(-400);
    try { localStorage.setItem(LF_KEY, JSON.stringify(seen)); } catch (e) { }
    const body = JSON.stringify({ p: window.RG_NATIVE ? 'a' : 'w', lid: { t, lv, id } });
    try { fetch('/api/m', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => { }); } catch (e) { }
  };

  // Açılış: günlük aktif + ilk açılış + geri gelme (1., 7–13., 30–59. gün)
  async function boot() {
    let first = +localStorage.getItem(FIRST) || 0;
    if (!first && window.RG_NATIVE) await playRef(); // ilk açılış: Play'den hangi bağlantıyla kurulduğunu bekle (en çok 2,5 sn)
    if (!first) {
      // Bu sürümden önce de kullanan biri "yeni" sayılmasın: reklam modülünün ilk açılış zamanı ya da kayıtlı ilerleme varsa onu al
      const old = +localStorage.getItem('rg-ad-first') || 0, td = new Date().toLocaleDateString('sv-SE'), hasLog = !!(A.S && A.S.log && Object.keys(A.S.log).some(k => k < td && (A.S.log[k].r || A.S.log[k].s))); // bugünden önce gerçek çalışma kaydı varsa eski kullanıcı (bugünün boş günlük kaydı sayılmaz)
      first = old && (Date.now() - old > 36e5 || hasLog) ? old : Date.now();
      try { localStorage.setItem(FIRST, String(first)); } catch (e) { }
      if (first >= Date.now() - 36e5 && !hasLog) A.metric('new');
      else { const m = load(); m.o = Object.assign(m.o || {}, { new: 1 }); keep(m); }
    }
    A.metric('open');
    const days = Math.round((Date.parse(utcDay(Date.now())) - Date.parse(utcDay(first))) / 864e5);
    if (days === 1) A.metric('ret1');
    if (days >= 7 && days <= 13) A.metric('ret7');
    if (days >= 30 && days <= 59) A.metric('ret30');
    // hesapla giriş yapmış cihaz (bir kez)
    // misafir mi hesaplı mı (günde bir; giriş bilgisi yüklenene kadar bekler)
    const acc = () => { const u = A.account && A.account.user; if (u && !u.isAnonymous) { A.metric('signup'); A.metric('acct'); } else A.metric('guest'); };
    setTimeout(acc, 8000); window.addEventListener('rg-auth-ok', () => setTimeout(acc, 2000));
  }
  /* Şu an aktif: sekme görünürken ve kişi son 5 dakikada dokunduysa/yazdıysa, 5 dakikalık dilim başına bir "buradayım" sinyali.
     Gönderilen: platform, uygulama/tarayıcı ailesi, misafir mi hesaplı mı, kaynak adı. Kimlik yok; sinyaller birbirine bağlanamaz. */
  const SLOT = 5 * 60e3;
  let lastAct = Date.now(), lastSlot = 0;
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(t => addEventListener(t, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  function live() {
    if (off() || document.visibilityState !== 'visible' || Date.now() - lastAct > SLOT) return;
    const slot = Math.floor(Date.now() / SLOT); if (slot === lastSlot) return; lastSlot = slot;
    const u = A.account && A.account.user;
    const o = { live: 1, p: window.RG_NATIVE ? 'a' : 'w', v: how.v, u: u && !u.isAnonymous ? 'h' : 'g', s: arrival.s };
    try { fetch('/api/m', { method: 'POST', body: JSON.stringify(o), keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => { }); } catch (e) { }
  }
  setTimeout(() => { live(); setInterval(live, 60e3); }, 9000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { lastAct = Date.now(); setTimeout(live, 1500); } });

  window.addEventListener('rg-sess-end', ev => {
    const d = ev.detail || {}; if (d.aborted) return;
    A.metric('study');
    if (d.defer) A.metric('mock');
  });
  if (document.readyState === 'complete') setTimeout(boot, 1500); else window.addEventListener('load', () => setTimeout(boot, 1500));
})();
