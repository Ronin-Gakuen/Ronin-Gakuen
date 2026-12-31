/* Ronin Gakuen — geliştirici paneline ek sekmeler: "Hata ayıklama" ve "Güvenlik"
   Panelin kendisi js/account.js içinde (#developer, yalnız geliştirici hesabı). Bu dosya APP.devExt listesine sekme ekler;
   account.js sekmeleri çizerken bu listeyi de okur. Sekmeler yalnız geliştirici hesabıyla açılır (account.js isAdmin);
   asıl veri koruması yine Firestore kurallarındadır, bu dosya kimseye yeni bir yetki vermez.

   Hata ayıklama: js/debuglog.js'in bu cihazda tuttuğu kayıt (hatalar, uyarılar, başarısız istekler), başarım ölçümleri,
     yerel depolama, ekranda hata gösterme anahtarı, otomatik hata bildirimini deneme.
   Güvenlik: HTTP güvenlik başlıkları, App Check durumu, canlı kural denemeleri (izinsiz okuma/yazma REDDEDİLMELİ),
     sunucu (Worker) uç noktalarının yetkisiz isteği reddettiği, elle yapılacak işler listesi. */
(function () {
  'use strict';
  const A = window.APP;
  if (!A) return;
  const T = (tr, en) => (A.T ? A.T(tr, en) : tr);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const D = () => window.RG_DEBUG || { log: [], perf: {}, counts: {}, add() { }, clear() { }, overlay() { }, overlayOn: () => false };
  const time = t => new Date(t).toLocaleTimeString(A.S && A.S.settings && A.S.settings.ui === 'en' ? 'en-GB' : 'tr-TR');
  const kb = n => (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
  const download = (name, text, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  const copy = async text => {
    try { await navigator.clipboard.writeText(text); A.toast && A.toast(T('Panoya kopyalandı', 'Copied to clipboard')); }
    catch { download('ronin-debug.txt', text, 'text/plain'); }
  };
  const LV = () => ({ error: ['⛔', T('Hata', 'Error')], warn: ['⚠️', T('Uyarı', 'Warning')], net: ['🌐', T('Ağ', 'Network')], info: ['ℹ️', T('Bilgi', 'Info')] });
  const ext = A.devExt || (A.devExt = []);
  const reg = def => { const i = ext.findIndex(x => x.id === def.id); if (i >= 0) ext[i] = def; else ext.push(def); };

  /* ───────────── Hata ayıklama ───────────── */
  let filt = 'all';
  function debugText() {
    const d = D(), L = LV();
    return d.log.map(e => `${new Date(e.t).toISOString()} ${(L[e.lv] || [e.lv])[0]} ${e.lv}${e.prev ? ' (önceki sayfa)' : ''} #${e.page} ${e.msg}${e.x ? '\n    ' + e.x.replace(/\n/g, '\n    ') : ''}`).join('\n');
  }
  function envInfo() {
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    const u = A.account && A.account.user;
    return {
      adres: location.href.replace(/([?&](oobCode|apiKey)=)[^&#]+/g, '$1…'),
      ua: navigator.userAgent,
      dil: navigator.language, arayuz: A.S && A.S.settings && A.S.settings.ui,
      ekran: `${screen.width}×${screen.height} @${devicePixelRatio} · ${innerWidth}×${innerHeight}`,
      yerel: !!window.RG_NATIVE, pwa: matchMedia('(display-mode: standalone)').matches,
      cevrimici: navigator.onLine,
      baglanti: navigator.connection ? `${navigator.connection.effectiveType || ''} ${navigator.connection.downlink || ''}Mb/s rtt ${navigator.connection.rtt || ''}` : '',
      oturum: u ? (u.isAnonymous ? 'anonim' : 'giriş yapılmış') : 'misafir',
      yukleme_ms: nav ? Math.round(nav.loadEventEnd || nav.domContentLoadedEventEnd) : null,
      yuklenemeyen: (window.RG_BAD || []).slice(0, 20)
    };
  }
  async function debugTab(pane) {
    const d = D(), L = LV(), p = d.perf || {};
    const nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    const res = performance.getEntriesByType ? performance.getEntriesByType('resource') : [];
    const big = res.filter(r => r.transferSize).sort((a, b) => b.transferSize - a.transferSize).slice(0, 6);
    const slow = res.slice().sort((a, b) => b.duration - a.duration).slice(0, 6);
    const mem = performance.memory;
    let ls = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls.push([k, (localStorage.getItem(k) || '').length]); } } catch { }
    ls.sort((a, b) => b[1] - a[1]);
    const lsTotal = ls.reduce((s, x) => s + x[0].length + x[1], 0) * 2; // UTF-16
    let est = null;
    try { est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch { }
    const ms = v => (v == null ? '—' : Math.round(v) + ' ms');
    const rate = (v, good, poor) => (v == null || !v ? '' : v <= good ? ' ✅' : v <= poor ? ' 🟡' : ' 🔴');
    const lcp = p.lcp || 0, cls = Math.round((p.cls || 0) * 1000) / 1000;
    pane.innerHTML = `
      <div class="grid soc-stats">
        <div><b>${d.counts.error || 0}</b><small>${T('hata (bu sayfa açılışı)', 'errors (this page load)')}</small></div>
        <div><b>${d.counts.warn || 0}</b><small>${T('uyarı', 'warnings')}</small></div>
        <div><b>${d.counts.net || 0}</b><small>${T('başarısız istek', 'failed requests')}</small></div>
        <div><b>${(window.RG_BAD || []).length}</b><small>${T('yüklenemeyen dosya', 'files that failed to load')}</small></div>
      </div>
      <div class="card"><div class="row">
        <label>${T('Göster', 'Show')} <select id="dg-f">${[['all', T('Tümü', 'All')], ...Object.entries(L).map(([k, v]) => [k, v[0] + ' ' + v[1]])].map(([k, v]) => `<option value="${k}" ${filt === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
        <button class="btn sm" id="dg-copy">📋 ${T('Kopyala', 'Copy')}</button>
        <button class="btn sm" id="dg-dl">⬇ ${T('Rapor indir', 'Download report')}</button>
        <button class="btn sm" id="dg-clear">🧹 ${T('Temizle', 'Clear')}</button>
      </div>
      <div id="dg-list" class="dg-list"></div>
      <p class="muted sm">${T('Kayıt yalnız bu cihazda, bellekte tutulur ve hiçbir yere gönderilmez. "Önceki sayfa" işaretli satırlar, bu sekmede sayfa yenilenmeden önce olanlardır.', 'The log is kept only in memory on this device and is never sent anywhere. Lines marked "previous page" happened before the last reload in this tab.')}</p></div>
      <div class="grid dv-grid">
        <div class="card"><h3>${T('Araçlar', 'Tools')}</h3>
          <label class="row"><input type="checkbox" id="dg-ov" ${d.overlayOn() ? 'checked' : ''}> ${T('Hataları ekranda göster (bu cihaz)', 'Show errors on screen (this device)')}</label>
          <p class="muted sm">${T('Android uygulamasında konsol olmadığı için telefonda test ederken aç. Yalnız bu cihazı etkiler.', 'Turn on while testing on the phone, where the Android app has no console. Affects this device only.')}</p>
          <div class="row">
            <button class="btn sm" id="dg-throw">💥 ${T('Deneme hatası üret', 'Throw a test error')}</button>
            <button class="btn sm" id="dg-env">📋 ${T('Cihaz bilgisini kopyala', 'Copy device info')}</button>
          </div>
          <p class="muted sm">${T('Deneme hatası, otomatik hata bildiriminin çalıştığını sınar: birkaç saniye sonra "Otomatik hatalar" sekmesinde görünmeli.', 'The test error checks automatic error reporting: it should appear under "Automatic errors" within a few seconds.')}</p>
          <form id="dg-go" class="row"><input type="text" id="dg-route" placeholder="#lesson-1-1" style="max-width:180px"><button class="btn sm" type="submit">→ ${T('Sayfaya git', 'Go to page')}</button></form>
        </div>
        <div class="card"><h3>${T('Başarım (bu açılış)', 'Performance (this load)')}</h3><ul class="sm">
          <li>${T('Sunucu yanıtı (TTFB)', 'Server response (TTFB)')}: <b>${nav ? ms(nav.responseStart) : '—'}</b>${nav ? rate(nav.responseStart, 800, 1800) : ''}</li>
          <li>${T('Sayfa hazır (DOMContentLoaded)', 'Page ready (DOMContentLoaded)')}: <b>${nav ? ms(nav.domContentLoadedEventEnd) : '—'}</b></li>
          <li>${T('Tam yükleme', 'Fully loaded')}: <b>${nav && nav.loadEventEnd ? ms(nav.loadEventEnd) : '—'}</b></li>
          <li>${T('En büyük içerik (LCP)', 'Largest content (LCP)')}: <b>${lcp ? ms(lcp) : '—'}</b>${rate(lcp, 2500, 4000)}</li>
          <li>${T('Kayma (CLS)', 'Layout shift (CLS)')}: <b>${cls}</b>${cls <= 0.1 ? ' ✅' : cls <= 0.25 ? ' 🟡' : ' 🔴'}</li>
          <li>${T('Uzun görev (>50 ms)', 'Long tasks (>50 ms)')}: <b>${p.longTasks || 0}</b>${p.longest ? ` · ${T('en uzun', 'longest')} ${p.longest} ms` : ''}</li>
          <li>${T('İndirilen dosya', 'Files fetched')}: <b>${res.length}</b> · ${kb(res.reduce((s, r) => s + (r.transferSize || 0), 0))}</li>
          ${mem ? `<li>${T('JS belleği', 'JS heap')}: <b>${Math.round(mem.usedJSHeapSize / 1048576)} MB</b> / ${Math.round(mem.jsHeapSizeLimit / 1048576)} MB</li>` : ''}
        </ul>
        ${big.length ? `<details><summary class="sm">${T('En büyük dosyalar', 'Largest files')}</summary><ol class="sm">${big.map(r => `<li>${esc(r.name.replace(location.origin, ''))} · ${kb(r.transferSize)}</li>`).join('')}</ol></details>` : ''}
        ${slow.length ? `<details><summary class="sm">${T('En yavaş istekler', 'Slowest requests')}</summary><ol class="sm">${slow.map(r => `<li>${esc(r.name.replace(location.origin, '').slice(0, 90))} · ${ms(r.duration)}</li>`).join('')}</ol></details>` : ''}
        </div>
        <div class="card"><h3>${T('Yerel depolama', 'Local storage')}</h3><ul class="sm">
          <li>localStorage: <b>${kb(lsTotal)}</b> · ${ls.length} ${T('anahtar', 'keys')} ${lsTotal > 4e6 ? '🔴' : lsTotal > 2.5e6 ? '🟡' : '✅'}</li>
          ${est ? `<li>${T('Tarayıcı depolaması', 'Browser storage')}: ${Math.round(est.usage / 1048576)} / ${Math.round(est.quota / 1048576)} MB</li>` : ''}
        </ul>
        <details><summary class="sm">${T('En büyük anahtarlar', 'Largest keys')}</summary><ol class="sm">${ls.slice(0, 10).map(([k, n]) => `<li><code>${esc(k)}</code> · ${kb(n * 2)}</li>`).join('')}</ol></details>
        <div class="row"><button class="btn sm" id="dg-state">⬇ ${T('Bu cihazdaki ilerlemeyi indir', 'Download progress on this device')}</button></div>
        <p class="muted sm">${T('Yedek dosyası yalnız senin cihazına iner; içinde e-posta ya da şifre yoktur.', 'The backup downloads only to your device; it holds no email or password.')}</p>
        </div>
      </div>`;
    const draw = () => {
      const rows = d.log.filter(e => filt === 'all' || e.lv === filt).slice(-150).reverse();
      $('#dg-list').innerHTML = rows.length ? rows.map(e => `<div class="dg-row dg-${esc(e.lv)}${e.prev ? ' dg-prev' : ''}"><span class="dg-t">${esc(time(e.t))}</span> ${(L[e.lv] || ['•'])[0]} <span class="muted sm">#${esc(e.page)}</span> <span class="dg-m">${esc(e.msg)}</span>${e.prev ? ` <span class="pill">${T('önceki sayfa', 'previous page')}</span>` : ''}${e.x ? `<details><summary class="sm">${T('Ayrıntı', 'Details')}</summary><pre class="sm">${esc(e.x)}</pre></details>` : ''}</div>`).join('')
        : `<p class="muted">${T('Kayıt yok. 🎉', 'Nothing logged. 🎉')}</p>`;
    };
    draw();
    $('#dg-f').onchange = e => { filt = e.target.value; draw(); };
    $('#dg-copy').onclick = () => copy(debugText() || '—');
    $('#dg-dl').onclick = () => download(`ronin-debug-${new Date().toISOString().slice(0, 16).replace(/:/g, '')}.json`,
      JSON.stringify({ ortam: envInfo(), basarim: d.perf, kayit: d.log }, null, 1), 'application/json');
    $('#dg-clear').onclick = () => { d.clear(); debugTab(pane); };
    $('#dg-ov').onchange = e => { d.overlay(e.target.checked); A.toast && A.toast(e.target.checked ? T('Hatalar ekranda gösterilecek', 'Errors will be shown on screen') : T('Kapatıldı', 'Turned off')); };
    $('#dg-throw').onclick = () => { setTimeout(() => { throw new Error('RG test hatası ' + new Date().toISOString()); }, 0); A.toast && A.toast(T('Deneme hatası üretildi', 'Test error thrown')); setTimeout(() => debugTab(pane), 300); };
    $('#dg-env').onclick = () => copy(JSON.stringify(envInfo(), null, 1));
    $('#dg-go').onsubmit = e => { e.preventDefault(); const v = $('#dg-route').value.trim(); if (v) location.hash = v[0] === '#' ? v : '#' + v; };
    $('#dg-state').onclick = () => download(`ronin-ilerleme-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(A.S || {}, null, 1), 'application/json');
  }

  /* ───────────── Güvenlik ───────────── */
  const HDR = [
    ['content-security-policy', v => /frame-ancestors 'none'/.test(v), "frame-ancestors 'none'"],
    ['x-frame-options', v => /deny/i.test(v), 'DENY'],
    ['x-content-type-options', v => /nosniff/i.test(v), 'nosniff'],
    ['referrer-policy', v => !!v, 'strict-origin-when-cross-origin'],
    ['permissions-policy', v => /camera=\(\)/.test(v), 'camera=(), geolocation=()…'],
    ['cross-origin-opener-policy', v => /same-origin/.test(v), 'same-origin-allow-popups']
  ];
  // Canlı kural denemeleri: her biri REDDEDİLMELİ. Hepsi zararsız: başarılı olsa bile yalnız deneme belgesi oluşur.
  // (Var olan bir kullanıcı adını değiştirme gibi geri alınması zor denemeler bilerek yok.)
  const PROBES = () => {
    const st = A.account && A.account.store, u = A.account && A.account.user, me = u && u.uid;
    const other = 'zzcanary' + 'x'.repeat(20);
    return [
      [T("Başkasının ilerlemesini okuma", "Reading someone else's progress"), () => st.get('progress/' + other)],
      [T("Başkasının profilini okuma", "Reading someone else's profile"), () => st.get('profiles/' + other)],
      [T("Başkasının Premium kaydını okuma", "Reading someone else's Premium record"), () => st.get('premium/' + other)],
      [T("Kendine Premium yazma", "Granting yourself Premium"), () => st.set('premium/' + me, { until: new Date(Date.now() + 864e5), src: 'canary' })],
      [T("Sıralama verisini doğrudan okuma", "Reading league data directly"), () => st.get('lg/' + me)],
      [T("Satın alma kodlarını okuma", "Reading purchase tokens"), () => st.get('playTokens/' + other)],
      [T("Başkası adına bildirim yazma", "Writing a report as someone else"), () => st.set('reports/' + other + '_1', { uid: other, u: '', kind: 'diger', text: 'canary', page: '', ui: 'tr', ua: '', t: Date.now(), err: '', st: 'new', title: '', where: '', el: '' })],
      [T("Bozuk cihaz kimliğiyle anlık kullanım yazma", "Writing presence with a malformed device ID"), () => st.set('presence/BAD-ID', { t: Date.now() })],
      [T("Başkasının ilerlemesine yazma", "Writing someone else's progress"), () => st.set('progress/' + other, { state: '{}', upd: Date.now(), v: 2 })]
    ];
  };
  const API_PROBES = () => [
    [T('Sıralama API: oturumsuz istek', 'League API: request without sign-in'), '/api/lg/me', { method: 'GET' }, s => s === 401 || s === 403 || s === 503],
    [T('Premium bildirimi: gizli parolasız', 'Premium notification: no secret'), '/api/play/rtdn', { method: 'POST', body: '{}' }, s => s === 403],
    [T('Premium doğrulama: oturumsuz', 'Premium verify: without sign-in'), '/api/play/verify', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } }, s => s === 401 || s === 503],
    [T('Misafir geri bildirimi: GET kapalı', 'Guest feedback: GET refused'), '/api/feedback', { method: 'GET' }, s => s === 405],
    [T('Bilinmeyen API adresi', 'Unknown API path'), '/api/yok-boyle-bir-sey', { method: 'GET' }, s => s === 404]
  ];
  const denied = e => /permission|insufficient|denied/i.test((e && (e.code || e.message)) || '');
  async function securityTab(pane) {
    const cfg = window.RG_FIREBASE || {};
    const u = A.account && A.account.user;
    const local = /^(localhost|127\.)/.test(location.hostname);
    const checks = [
      [location.protocol === 'https:' || local, T('Bağlantı HTTPS', 'Connection is HTTPS'), location.protocol],
      // CSP 16 Ara 2026'dan beri <meta> değil sunucu başlığı (_headers): aşağıda sayfanın kendi yanıtından okunur
      [null, T('İçerik güvenlik politikası (CSP) sayfada', 'Content Security Policy (CSP) on the page'), '', 'sc-csp'],
      [null, T("CSP'de unsafe-eval yok", 'No unsafe-eval in CSP'), '', 'sc-eval'],
      [!!cfg.appCheckSiteKey, T('App Check (bot koruması) açık', 'App Check (bot protection) on'), cfg.appCheckSiteKey ? '' : T('site anahtarı firebase-config.js\'e eklenmemiş', 'site key not added to firebase-config.js')],
      [!cfg.emulator, T('Gerçek Firebase sunucusu (emülatör değil)', 'Real Firebase backend (not the emulator)'), ''],
      [!!(u && (u.emailVerified || (u.providerData || []).some(p => p.providerId === 'google.com'))), T('Geliştirici hesabı doğrulanmış (Google ya da doğrulanmış e-posta)', 'Developer account verified (Google or verified email)'), u ? (u.providerData || []).map(p => p.providerId).join(', ') : ''],
      [!(window.RG_TEST_STORE), T('Deneme veri deposu kapalı', 'Test data store off'), '']
    ];
    pane.innerHTML = `
      <div class="grid dv-grid">
        <div class="card"><h3>${T('Bu sayfa', 'This page')}</h3><ul class="sm dv-health">${checks.map(([ok, label, note, id]) => `<li${id ? ` id="${id}"` : ''}><span>${ok === null ? '⏳' : ok ? '✅' : '⚠️'}</span> ${esc(label)}<span class="muted">${note ? ` — ${esc(note)}` : ''}</span></li>`).join('')}</ul></div>
        <div class="card"><h3>${T('Sunucu güvenlik başlıkları', 'Server security headers')}</h3><ul class="sm dv-health" id="sc-h"><li class="muted">${T('Denetleniyor…', 'Checking…')}</li></ul></div>
      </div>
      <div class="card"><h3>${T('Canlı kural denemesi', 'Live rules test')}</h3>
        <p class="sm muted">${T('Her satır, kuralların engellemesi gereken bir işi gerçekten dener. Hepsi "reddedildi ✅" olmalı. Denemeler zararsızdır; okuma kotasından birkaç okuma harcar.', 'Each line really attempts something the rules must block. All should read "denied ✅". The attempts are harmless and use a few reads of the quota.')}</p>
        <div class="row"><button class="btn sm pri" id="sc-run">▶ ${T('Denemeyi başlat', 'Run the test')}</button></div>
        <ul class="sm dv-health" id="sc-r"></ul></div>
      <div class="card"><h3>${T('Elle yapılacaklar', 'Manual to-dos')}</h3><ul class="sm">
        <li>${cfg.appCheckSiteKey ? '✅' : '⬜'} ${T('Firebase App Check (reCAPTCHA Enterprise) site anahtarını al ve firebase-config.js\'e ekle; sonra Firestore ve Authentication için "zorunlu" yap.', 'Get the Firebase App Check (reCAPTCHA Enterprise) site key and add it to firebase-config.js; then enforce it for Firestore and Authentication.')}</li>
        <li>⬜ ${T('Google, Firebase, Cloudflare, Play Console, GitHub ve Resend hesaplarında iki adımlı doğrulama açık olsun.', 'Two-step verification on Google, Firebase, Cloudflare, Play Console, GitHub and Resend accounts.')}</li>
        <li>⬜ ${T('Firebase → Authentication → Settings: "Email enumeration protection" açık; yetkili alan adlarında yalnız kendi alan adların olsun.', 'Firebase → Authentication → Settings: "Email enumeration protection" on; only your own domains in authorized domains.')}</li>
        <li>⬜ ${T('Google Cloud → API anahtarları: tarayıcı anahtarını roningakuen.app ve workers.dev adresleriyle (HTTP referrer) sınırla.', 'Google Cloud → API keys: restrict the browser key to roningakuen.app and workers.dev (HTTP referrers).')}</li>
        <li>⬜ ${T('Firebase konsolunda yayındaki kurallar ile depodaki firestore.rules aynı mı? Her kural değişikliğinden sonra karşılaştır.', 'Do the published rules in the Firebase console match firestore.rules in the repo? Compare after every rules change.')}</li>
        <li>⬜ ${T('Firebase → Kullanım ve faturalama: bütçe uyarısı kur (Spark planında kota aşımı hizmeti durdurur).', 'Firebase → Usage and billing: set a budget alert (on Spark, exceeding quota stops the service).')}</li>
      </ul></div>`;
    // App Check jetonu bu cihazda alınabiliyor mu (reCAPTCHA Enterprise)
    (async () => {
      const ul = $('.dv-health'); if (!ul || !window.RG_APPCHECK_TOKEN) return;
      const li = document.createElement('li'); li.className = 'muted'; li.textContent = T('App Check jetonu alınıyor…', 'Getting an App Check token…'); ul.appendChild(li);
      const tok = await window.RG_APPCHECK_TOKEN();
      li.className = ''; li.textContent = (tok ? '✅ ' : '⚠️ ') + T('App Check jetonu bu cihazda ', 'App Check token on this device ') + (tok ? T('alındı', 'obtained') : T('alınamadı (reklam engelleyici ya da yerel sunucu olabilir)', 'not obtained (ad blocker or local server?)'));
    })();
    // CSP: sayfanın kendi adresi önbelleksiz istenir, Content-Security-Policy başlığı (+ varsa eski <meta>) okunur
    (async () => {
      const set = (id, ok, note) => { const li = $('#' + id); if (!li) return; li.firstChild.textContent = ok ? '✅' : '⚠️'; li.lastChild.textContent = note ? ' — ' + note : ''; };
      const meta = (document.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || '';
      let hdr = '';
      try { hdr = (await fetch(location.pathname + '?csp=' + Date.now(), { cache: 'no-store' })).headers.get('content-security-policy') || ''; } catch (e) {}
      const pol = [hdr, meta].filter(Boolean).join(', ');
      const has = /default-src|script-src/.test(pol);
      set('sc-csp', has, has ? (hdr ? T('sunucu başlığı', 'server header') : '<meta>') : (local ? T('yerel sunucuda başlık yok; yayındaki sitede bak', 'no header on a local server; check the live site') : T('bulunamadı', 'not found')));
      set('sc-eval', has && !/unsafe-eval/.test(pol), has ? '' : T('CSP yok', 'no CSP'));
    })();
    // Başlıklar: aynı kaynaktan bir istek, yanıt başlıkları okunur (servis çalışanını atlamak için önbelleksiz)
    (async () => {
      const box = $('#sc-h'); if (!box) return;
      try {
        const r = await fetch('/robots.txt?hdr=' + Date.now(), { cache: 'no-store' });
        box.innerHTML = HDR.map(([h, ok, want]) => { const v = r.headers.get(h) || ''; return `<li>${v && ok(v) ? '✅' : '⚠️'} <code>${esc(h)}</code> <span class="muted">— ${esc(v ? v.slice(0, 80) : T('yok', 'missing') + ' (' + want + ')')}</span></li>`; }).join('')
          + (local ? `<li class="muted">${T('Yerel sunucuda başlıklar eksik görünür; yayındaki sitede bak.', 'Headers look missing on a local server; check the live site.')}</li>` : '');
      } catch (e) { box.innerHTML = `<li>⚠️ ${esc(e.message)}</li>`; }
    })();
    $('#sc-run').onclick = async () => {
      const out = $('#sc-r'), btn = $('#sc-run');
      btn.disabled = true; out.innerHTML = '';
      const line = html => { const li = document.createElement('li'); li.innerHTML = html; out.appendChild(li); };
      let bad = 0;
      if (!(A.account && A.account.store && A.account.user)) line(`⚠️ ${T('Firestore denemesi için giriş yapılmış olmalı.', 'Sign in to run the Firestore test.')}`);
      else for (const [label, fn] of PROBES()) {
        try { await fn(); bad++; line(`🔴 <b>${esc(label)}</b> — ${T('İZİN VERİLDİ! Kural açığı: hemen bildir.', 'ALLOWED! Rules gap: report it now.')}`); D().add('error', 'Güvenlik denemesi izin verildi: ' + label); }
        catch (e) { line(denied(e) ? `✅ ${esc(label)} — ${T('reddedildi', 'denied')}` : `⚠️ ${esc(label)} — <span class="muted">${esc((e && (e.code || e.message)) || e)}</span>`); }
      }
      for (const [label, path, init, ok] of API_PROBES()) {
        try {
          const r = await fetch(path, init);
          const good = ok(r.status); if (!good) bad++;
          line(`${good ? '✅' : '🔴'} ${esc(label)} — HTTP ${r.status}`);
        } catch (e) { line(`⚠️ ${esc(label)} — ${esc(e.message)}`); }
      }
      if (local) line(`<span class="muted">${T('Yerel deneme sunucusunda yalnız /api/lg/* vardır; diğer API sonuçları yayındaki sitede anlamlıdır.', 'The local test server only serves /api/lg/*; other API results are meaningful on the live site.')}</span>`);
      line(`<b>${bad ? '🔴 ' + bad + ' ' + T('sorun bulundu', 'problems found') : '✅ ' + T('Açık bulunmadı', 'No gaps found')}</b> <span class="muted">${esc(time(Date.now()))}</span>`);
      btn.disabled = false;
    };
  }

  /* ───────────── Kullanım (kimliksiz sayaçlar, worker/metrics.js) ───────────── */
  const EV = () => [['open', T('Açan cihaz', 'Devices opened')], ['new', T('Yeni cihaz', 'New devices')],
    ['guest', T('Misafir (hesapsız) açan', 'Opened as guest (no account)')], ['acct', T('Hesapla açan', 'Opened signed in')], ['tour', T('Turu bitirdi', 'Finished tour')],
    ['step1', T('İlk adım (あ satırı)', 'First step (あ row)')], ['les1', T('Ders 1.1 geçti', 'Passed lesson 1.1')], ['study', T('Çalıştı', 'Studied')],
    ['ret1', T('Ertesi gün döndü', 'Back next day')], ['ret7', T('7. gün döndü', 'Back day 7–13')], ['ret30', T('30. gün döndü', 'Back day 30–59')],
    ['mock', T('Deneme bitirdi', 'Finished mock')], ['signup', T('Hesap açtı/girdi (ilk kez)', 'Signed in (first time)')], ['remind', T('Hatırlatma açtı', 'Turned on reminders')],
    ['notif', T('Bildirimden açtı', 'Opened from notification')], ['rate_ask', T('Puan isteği', 'Rating prompt')], ['share', T('Paylaştı', 'Shared')],
    ['journey', T('Yolculuğu açtı (ilk kez)', 'Opened Journey (first time)')]];
  async function usageTab(pane, force) {
    pane.innerHTML = `<p class="muted sm">${T('Yükleniyor…', 'Loading…')}</p>`;
    const u = A.account && A.account.user;
    if (!u || u.isAnonymous) { pane.innerHTML = `<p>${T('Giriş yapmalısın.', 'Sign in first.')}</p>`; return; }
    let d, lv = null, fn = null, hrs = null, act = null;
    try {
      const H = { Authorization: 'Bearer ' + await u.getIdToken() };
      const [r, rl, rf, rh, ra] = await Promise.all([
        fetch('/api/m?n=30', { headers: H }), fetch('/api/m?live=1', { headers: H }).catch(() => null),
        fetch('/api/m?funnel=1', { headers: H }).catch(() => null), fetch('/api/m?hours=1', { headers: H }).catch(() => null),
        fetch('/api/m?active=1', { headers: H }).catch(() => null)
      ]);
      if (!r.ok) throw new Error(r.status + ' ' + ((await r.json().catch(() => ({}))).error || ''));
      d = await r.json();
      if (rl && rl.ok) lv = await rl.json().catch(() => null);
      if (rf && rf.ok) fn = await rf.json().catch(() => null);
      if (rh && rh.ok) hrs = await rh.json().catch(() => null);
      if (ra && ra.ok) act = await ra.json().catch(() => null);
    } catch (e) { pane.innerHTML = `<p>${T('Sayaçlar okunamadı', 'Could not read counters')}: ${esc(e.message || e)}</p>`; return; }
    const v = (c, k) => (c[k + '_w'] || 0) + (c[k + '_a'] || 0);
    const tot = k => d.days.reduce((x, y) => x + v(y.c, k), 0);
    const n = tot('new');
    pane.innerHTML = liveHtml(lv) + overviewHtml(d, act, tot, n) + `<p class="muted sm">${T('Kimliksiz günlük sayaçlar (UTC günleri). Her sayı "o gün bunu yapan cihaz"; kişi ya da cihaz kimliği yok. W = web, A = Android.', 'Anonymous daily counters (UTC days). Each number is "devices that did this that day"; no person or device ID. W = web, A = Android.')}</p>
     <details><summary><h4 style="display:inline">${T('📉 Ders tamamlama hunisi (nerede bırakıyorlar?)', '📉 Lesson completion funnel (where do they drop off?)')}</h4></summary>${funnelHtml(fn)}</details>
     <details><summary><h4 style="display:inline">${T('🕒 Saatlik aktiflik (son zamanlar, yerel saatin)', '🕒 Activity by hour (recent, your local time)')}</h4></summary>${hoursHtml(hrs)}</details>
     <details><summary><h4 style="display:inline">${T('📋 Ayrıntılı günlük veri', '📋 Detailed daily data')}</h4></summary>
      <h4>${T('Son 30 gün: yeni gelenler nerede bırakıyor?', 'Last 30 days: where do newcomers drop off?')}</h4>
      <table class="atable"><thead><tr><th>${T('Adım', 'Step')}</th><th class="num">${T('Cihaz', 'Devices')}</th><th class="num">${T('Yenilere oranı', 'Of new')}</th></tr></thead><tbody>
       ${['new', 'tour', 'step1', 'les1', 'journey', 'ret1', 'ret7'].map(k => `<tr><td>${esc((EV().find(x => x[0] === k) || [k, k])[1])}</td><td class="num">${tot(k)}</td><td class="num">${pct(tot(k), n)}</td></tr>`).join('')}</tbody></table>
      <p class="muted sm">${T('Oranlar kaba: son günlerde gelenlerin "geri gelme" günü henüz gelmemiş olabilir.', 'Rough ratios: the most recent newcomers may not have reached their return day yet.')}</p>
      ${sourcesHtml(d)}
      <h4>${T('Gün gün', 'Day by day')}</h4>
      <div class="scroll"><table class="atable"><thead><tr><th>${T('Gün', 'Day')}</th>${EV().map(([k, l]) => `<th class="num" title="${esc(l)}">${esc(k)}</th>`).join('')}</tr></thead><tbody>
       ${d.days.map(x => `<tr><td>${esc(x.d.slice(5))}</td>${EV().map(([k]) => `<td class="num" title="W ${x.c[k + '_w'] || 0} · A ${x.c[k + '_a'] || 0}">${v(x.c, k) || ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <details><summary>${T('Sütunlar', 'Columns')}</summary><ul class="sm">${EV().map(([k, l]) => `<li><code>${k}</code>: ${esc(l)}</li>`).join('')}</ul></details>
     </details>`;
    const rb = pane.querySelector('#dv-live-r'); if (rb) rb.onclick = () => usageTab(pane, true);
  }

  /* ───────────── Genel özet (üstte her zaman görünen birkaç sayı) ───────────── */
  function overviewHtml(d, act, tot, n) {
    const open30 = tot('open'), study30 = tot('study');
    const stat = (big, small, title) => `<div title="${esc(title || '')}"><b>${big}</b><small>${esc(small)}</small></div>`;
    return `<div class="grid soc-stats" style="margin-bottom:10px">
      ${stat(act ? act.d7 : '–', T('hesap · 7 gün aktif', 'accounts · active 7d'))}
      ${stat(act ? act.d30 : '–', T('hesap · 30 gün aktif', 'accounts · active 30d'))}
      ${stat(open30, T('cihaz-gün · 30g açılış', 'device-days · 30d opens'))}
      ${stat(study30, T('cihaz-gün · 30g çalıştı', 'device-days · 30d studied'))}
      ${stat(n, T('yeni cihaz · 30g', 'new devices · 30d'))}
     </div>
     <p class="muted sm">${T('"Aktif hesap" yalnız toplam sayıdır; kimin aktif olduğu burada görünmez (bkz. aşağıdaki not).', '"Active accounts" is a total only; who is active is not shown here (see note below).')}</p>`;
  }

  /* ───────────── Ders tamamlama hunisi (worker/metrics.js funnelSummary) ───────────── */
  const LVL_NAME = { N5: 'N5', N4: 'N4', N3: 'N3', N2: 'N2', N1: 'N1' };
  function funnelHtml(fn) {
    if (!fn || !fn.order) return `<p class="muted sm">${T('Veri okunamadı.', 'Could not read data.')}</p>`;
    const levels = Object.keys(fn.order).filter(lv => (fn.order[lv] || []).length);
    if (!levels.length) return `<p class="muted sm">${T('Henüz veri yok.', 'No data yet.')}</p>`;
    const rows = (ids, vals, base) => ids.map((id, i) => `<tr><td><code>${esc(id)}</code></td><td class="num">${vals[i]}</td><td class="num">${pct(vals[i], base)}</td><td style="width:40%"><div style="background:var(--rg-red);opacity:.75;border-radius:3px;height:10px;width:${base ? Math.max(2, Math.round(vals[i] / base * 100)) : 0}%"></div></td></tr>`).join('');
    const out = levels.map(lv => {
      const ids = fn.order[lv], c = (fn.lv && fn.lv[lv]) || {};
      const vals = ids.map(id => c['c_' + String(id).replace(/[^a-zA-Z0-9]/g, '_').slice(0, 40)] || 0);
      const base = vals[0] || Math.max(1, ...vals);
      if (!vals.some(x => x)) return '';
      // basit varsayılan: düşüşün olduğu yere kadar + bir ders fazlası göster; gerisi "tümünü göster" ile açılır
      let cut = vals.length; for (let i = vals.length - 1; i >= 0; i--) if (vals[i]) { cut = Math.min(vals.length, i + 2); break; }
      const head = `<table class="atable"><thead><tr><th>${T('Ders', 'Lesson')}</th><th class="num">${T('Tamamlayan cihaz', 'Devices completed')}</th><th class="num">${T('1. derse oranı', 'Of lesson 1')}</th><th></th></tr></thead><tbody>`;
      return `<h4 style="margin-bottom:4px">${esc(LVL_NAME[lv] || lv)}</h4>
       <div class="scroll">${head}${rows(ids.slice(0, cut), vals.slice(0, cut), base)}</tbody></table></div>
       ${cut < ids.length ? `<details><summary class="sm">${T('Tümünü göster', 'Show all')} (${ids.length} ${T('ders', 'lessons')})</summary><div class="scroll">${head}${rows(ids, vals, base)}</tbody></table></div></details>` : ''}`;
    }).join('');
    if (!out.trim()) return `<p class="muted sm">${T('Henüz veri yok (bu özellik yeni; ders geçildikçe dolar).', 'No data yet (this feature is new; fills in as lessons are passed).')}</p>`;
    return out + `<p class="muted sm">${T('Bir dersi İLK kez geçen cihaz sayısı, ömür boyu toplam (günlük değil). Kişi/cihaz kimliği tutulmaz; aynı kişi iki cihazdan geçerse iki kez sayılır.', 'Devices that passed a lesson for the FIRST time, lifetime total (not daily). No person/device ID is kept; the same person on two devices counts twice.')}</p>`;
  }

  /* ───────────── Saatlik aktiflik (worker/metrics.js hourSummary, ömür boyu toplam, mh/all) ───────────── */
  function hoursHtml(hrs) {
    const h = (hrs && hrs.h) || {};
    const offMin = -new Date().getTimezoneOffset(); // bu cihazın yerel saat farkı (dk); yalnız grafiği kaydırmak için
    const vals = Array.from({ length: 24 }, (_, localH) => {
      const utcH = ((localH - Math.round(offMin / 60)) % 24 + 24) % 24;
      return h['h_' + String(utcH).padStart(2, '0')] || 0;
    });
    const tot = vals.reduce((a, b) => a + b, 0);
    if (!tot) return `<p class="muted sm">${T('Henüz veri yok (bu özellik yeni).', 'No data yet (this feature is new).')}</p>`;
    const mx = Math.max(1, ...vals);
    return `<div title="${T('Saat başına "buradayım" sinyali sayısı, ömür boyu toplam', 'Count of "I\'m here" signals per hour, lifetime total')}" style="display:flex;align-items:flex-end;gap:3px;height:70px;margin:6px 0">
      ${vals.map((x, hh) => `<span title="${hh}:00 · ${x}" style="flex:1;background:var(--rg-red);opacity:.75;border-radius:2px;height:${Math.max(2, Math.round(x / mx * 70))}px"></span>`).join('')}
     </div>
     <div style="display:flex;gap:3px"><span style="flex:1;text-align:center" class="muted sm">0</span><span style="flex:1;text-align:center" class="muted sm">6</span><span style="flex:1;text-align:center" class="muted sm">12</span><span style="flex:1;text-align:center" class="muted sm">18</span><span style="flex:1;text-align:center" class="muted sm">23</span></div>
     <p class="muted sm">${T('Her sütun bir saat dilimi (senin cihazının yerel saatine çevrilmiş). Kimlik yok; yalnız o saatte aktif olan cihaz sayısı, ömür boyu toplam.', 'Each bar is an hour (converted to your device\'s local time). No identity; only the count of devices active in that hour, lifetime total.')}</p>`;
  }

  const SRCL = () => ({ direct: T('Doğrudan (adres, yer imi, ana ekran)', 'Direct (typed, bookmark, home screen)'), android: T('Android uygulaması', 'Android app'),
    jlpt: T('Sitedeki JLPT sayfaları (çoğu Google aramasından)', 'Site JLPT pages (mostly from Google search)'), google: 'Google', bing: 'Bing', yandex: 'Yandex',
    duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo', ecosia: 'Ecosia', brave: 'Brave', chatgpt: 'ChatGPT', perplexity: 'Perplexity', gemini: 'Gemini', youtube: 'YouTube',
    discord: 'Discord', reddit: 'Reddit', x: 'X / Twitter', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', github: 'GitHub',
    telegram: 'Telegram', whatsapp: 'WhatsApp', pinterest: 'Pinterest', eksisozluk: 'Ekşi Sözlük', play: 'Google Play', other: T('Başka site', 'Other site') });
  const VIAL = () => ({ app: T('Android uygulaması (Google Play)', 'Android app (Google Play)'), pwa: T('Ana ekrana eklenmiş site', 'Site added to home screen'),
    chrome: 'Chrome', safari: 'Safari', samsung: 'Samsung Internet', firefox: 'Firefox', edge: 'Edge', opera: 'Opera', yandex: 'Yandex Browser', other: T('Diğer tarayıcı', 'Other browser') });
  const OSL = { android: 'Android', ios: 'iPhone/iPad', windows: 'Windows', mac: 'Mac', linux: 'Linux', chromeos: 'ChromeOS', other: '?' };
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
  // Şu an aktif: 5 dakikalık dilimler (worker/metrics.js liveSummary). Dilim yeni başladıysa (ilk 90 sn) bir öncekini göster.
  function liveHtml(lv) {
    if (!lv || !lv.live) return '';
    const L = lv.live, age = lv.now - L[0].t, cur = age < 90e3 ? L[1] : L[0], c = cur.c, n = c.n || 0, VL = VIAL(), SL = SRCL();
    const part = (pre, names) => Object.keys(c).filter(k => k.startsWith(pre)).sort((a, b) => c[b] - c[a]).map(k => `${esc(names[k.slice(pre.length)] || k.slice(pre.length))} <b>${c[k]}</b>`).join(' · ') || '–';
    const hm = t => new Date(t).toLocaleTimeString(A.S && A.S.settings && A.S.settings.ui === 'en' ? 'en-GB' : 'tr-TR', { hour: '2-digit', minute: '2-digit' });
    const mx = Math.max(1, ...L.map(x => x.c.n || 0));
    return `<section class="card" style="padding:14px;margin-bottom:14px">
      <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><h4 style="margin:0">🟢 ${T('Şu an aktif', 'Active now')}</h4>
       <b style="font-size:2rem;line-height:1">${n}</b><span class="muted sm">${T('cihaz', 'devices')} · ${hm(cur.t)}–${hm(cur.t + 5 * 60e3)}</span>
       <button class="btn sm" id="dv-live-r" style="margin-left:auto">↻ ${T('Yenile', 'Refresh')}</button></div>
      <p class="sm" style="margin:8px 0 2px">${T('Nereden', 'Via')}: ${part('via_', VL)}</p>
      <p class="sm" style="margin:2px 0">${T('Hesap', 'Account')}: ${part('u_', { g: T('misafir', 'guest'), h: T('hesaplı', 'signed in') })}</p>
      <p class="sm" style="margin:2px 0">${T('Kaynak', 'Source')}: ${part('src_', SL)}</p>
      <div title="${T('Son 1 saat, 5 dakikalık dilimler', 'Last hour, 5-minute slots')}" style="display:flex;align-items:flex-end;gap:3px;height:36px;margin-top:8px">${L.slice().reverse().map(x => `<span title="${hm(x.t)}: ${x.c.n || 0}" style="flex:1;background:var(--rg-red);opacity:.75;border-radius:2px;height:${Math.max(2, Math.round((x.c.n || 0) / mx * 36))}px"></span>`).join('')}</div>
      <p class="muted sm" style="margin:6px 0 0">${T('Son 5 dakikada uygulamayı ya da siteyi açık tutup kullanan cihaz sayısı. Kimlik yok: kim olduğu bilinmez, yalnız sayı.', 'Devices that had the app or site open and in use in the last 5 minutes. No identity: only a number.')}</p></section>`;
  }
  function sourcesHtml(d) {
    const sum = pre => { const o = {}; d.days.forEach(x => Object.keys(x.c).forEach(k => { if (k.startsWith(pre)) { const s = k.slice(pre.length); o[s] = (o[s] || 0) + x.c[k]; } })); return o; };
    const vis = sum('src_'), nw = sum('nsrc_'), keys = [...new Set([...Object.keys(vis), ...Object.keys(nw)])].sort((a, b) => (nw[b] || 0) - (nw[a] || 0) || (vis[b] || 0) - (vis[a] || 0));
    const L = SRCL(), g = d.days.reduce((x, y) => x + (y.c.guest_w || 0) + (y.c.guest_a || 0), 0), a = d.days.reduce((x, y) => x + (y.c.acct_w || 0) + (y.c.acct_a || 0), 0);
    const camp = {}; d.days.forEach(x => Object.entries(x.k || {}).forEach(([k, v]) => { const n = k.slice(2), t = k[0]; camp[n] = camp[n] || { n: 0, o: 0 }; camp[n][t] = (camp[n][t] || 0) + v; }));
    const ck = Object.keys(camp).sort((x, y) => camp[y].n - camp[x].n || camp[y].o - camp[x].o).slice(0, 30);
    const via = sum('via_'), nvia = sum('nvia_'), os = sum('os_'), VL = VIAL();
    const vk = Object.keys(via).concat(Object.keys(nvia)).filter((x, i, a) => a.indexOf(x) === i).sort((x, y) => (via[y] || 0) - (via[x] || 0));
    const ok = Object.keys(os).sort((x, y) => os[y] - os[x]), ot = ok.reduce((x, k) => x + os[k], 0);
    return `<h4>${T('Nasıl açıyorlar? (son 30 gün)', 'How do they open it? (last 30 days)')}</h4>
     ${vk.length ? `<table class="atable"><thead><tr><th>${T('Uygulama / tarayıcı', 'App / browser')}</th><th class="num">${T('Yeni cihaz', 'New devices')}</th><th class="num">${T('Günlük ziyaret', 'Daily visits')}</th></tr></thead><tbody>
      ${vk.map(k => `<tr><td>${esc(VL[k] || k)}</td><td class="num">${nvia[k] || 0}</td><td class="num">${via[k] || 0}</td></tr>`).join('')}</tbody></table>
      <p class="muted sm">${T('İşletim sistemi', 'Operating system')}: ${ok.map(k => `${esc(OSL[k] || k)} ${pct(os[k], ot)}`).join(' · ')}</p>`
      : `<p class="muted sm">${T('Henüz veri yok (bu özellik yeni).', 'No data yet (this feature is new).')}</p>`}
     <h4>${T('Misafir mi, hesaplı mı? (son 30 gün, cihaz-gün)', 'Guest or signed in? (last 30 days, device-days)')}</h4>
     <table class="atable"><tbody><tr><td>${T('Hesap açmadan kullanan', 'Using without an account')}</td><td class="num">${g}</td><td class="num">${pct(g, g + a)}</td></tr>
      <tr><td>${T('Hesapla kullanan', 'Using with an account')}</td><td class="num">${a}</td><td class="num">${pct(a, g + a)}</td></tr></tbody></table>
     <p class="muted sm">${T('Her gün o gün açan cihazlar sayılır; aynı kişi 5 gün geldiyse 5 kez sayılır. Kişi listesi yok, olamaz: kimlik tutulmuyor.', 'Each day counts the devices that opened that day; someone who came on 5 days counts 5 times. There is no list of people: no identity is kept.')}</p>
     <h4>${T('Nereden geliyorlar? (son 30 gün)', 'Where do they come from? (last 30 days)')}</h4>
     ${keys.length ? `<table class="atable"><thead><tr><th>${T('Kaynak', 'Source')}</th><th class="num">${T('Yeni cihaz', 'New devices')}</th><th class="num">${T('Günlük ziyaret', 'Daily visits')}</th></tr></thead><tbody>
      ${keys.map(k => `<tr><td>${esc(L[k] || k)}</td><td class="num">${nw[k] || 0}</td><td class="num">${vis[k] || 0}</td></tr>`).join('')}</tbody></table>`
      : `<p class="muted sm">${T('Henüz kaynak bilgisi yok (bu özellik yeni).', 'No source data yet (this feature is new).')}</p>`}
     <p class="muted sm">${T('Kaynak, o günün ilk açılışında tarayıcının söylediği önceki sitedir (yalnız adı). Paylaştığın bağlantıya ?utm_source=instagram&utm_campaign=kis gibi bir etiket eklersen aşağıda ayrıca görünür. Android uygulamasında kaynak, Play\'in kurulum bilgisinden gelir: "Google Play" = Play\'de arayıp ya da göz atıp kuranlar; bağlantına etiket koyduysan o görünür (uygulamanın 2.2.0 sürümünden itibaren).', 'Source is the previous site the browser reports on the first open of the day (name only). Add ?utm_source=instagram&utm_campaign=winter to links you share to see them below. In the Android app the source comes from the Play install referrer: "Google Play" = found by searching or browsing Play; your tagged links show their tag (from app version 2.2.0).')}</p>
     ${ck.length ? `<h4>${T('Kampanya etiketleri (utm_campaign)', 'Campaign tags (utm_campaign)')}</h4><table class="atable"><thead><tr><th>${T('Etiket', 'Tag')}</th><th class="num">${T('Yeni cihaz', 'New devices')}</th><th class="num">${T('Günlük ziyaret', 'Daily visits')}</th></tr></thead><tbody>
      ${ck.map(k => `<tr><td><code>${esc(k)}</code></td><td class="num">${camp[k].n || 0}</td><td class="num">${camp[k].o || 0}</td></tr>`).join('')}</tbody></table>` : ''}`;
  }

  /* ───────────── Eski üyelere ücretsiz Premium (tek seferlik, 31 Ara 2026 kararı) ───────────── */
  async function premiumGrantTab(pane) {
    pane.innerHTML = `
      <div class="card">
        <h3>${T('Mevcut üyelere ücretsiz Premium', 'Free Premium for existing members')}</h3>
        <p class="sm">${T('31 Aralık 2026 12:05\'ten (İstanbul) ÖNCE kullanıcı adı seçmiş ya da ilerleme kaydetmiş her hesaba süresiz, ücretsiz Premium verir — bu tarihten sonra açılan hesaplar hiç dahil olmaz. Daha önce verilmiş ya da zaten aktif Premium\'u olan hesaplar atlanır. Birden fazla kez çalıştırmak güvenlidir (yeni hiçbir şey eklemez).', 'Grants permanent, free Premium to every account that chose a username or saved progress BEFORE 31 Dec 2026 12:05 (Istanbul) — accounts opened after that are never included. Accounts that already have it, or already have active Premium, are skipped. Safe to run more than once (adds nothing new).')}</p>
        <div class="row"><button class="btn sm pri" id="pg-run">🎁 ${T('Şimdi ver', 'Grant now')}</button></div>
        <div id="pg-out" class="sm" style="margin-top:8px"></div>
      </div>`;
    $('#pg-run').onclick = async () => {
      if (!confirm(T('Kayıtlı herkese süresiz ücretsiz Premium verilsin mi? Bu işlem geri alınmaz (elle kaldırmak gerekir).', 'Grant everyone registered so far permanent free Premium? This cannot be undone automatically (would need manual removal).'))) return;
      const btn = $('#pg-run'), out = $('#pg-out');
      btn.disabled = true; out.textContent = T('Çalışıyor…', 'Working…');
      try {
        const u = A.account && A.account.user;
        const r = await fetch('/api/admin/grant-legacy-premium', { method: 'POST', headers: { Authorization: 'Bearer ' + await u.getIdToken() } });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || r.status);
        out.innerHTML = `✅ ${T('Tamamlandı', 'Done')}: ${d.scanned} ${T('hesap (kesim tarihinden önce) tarandı', 'accounts (before cutoff) scanned')}, <b>${d.granted}</b> ${T('yeni Premium verildi', 'newly granted Premium')}, ${d.skipped} ${T('atlandı (zaten vardı)', 'skipped (already had it)')}${d.afterCutoff ? `, ${d.afterCutoff} ${T('kesim tarihinden sonra açıldığı için hiç sayılmadı', "not counted at all, opened after the cutoff")}` : ''}.`;
      } catch (e) { out.textContent = '⚠️ ' + (e.message || e); }
      btn.disabled = false;
    };

    pane.insertAdjacentHTML('beforeend', `
      <div class="card" style="margin-top:12px">
        <h3>${T('Gerçek satın alma testi (yalnız bu hesap)', 'Real purchase test (this account only)')}</h3>
        <p class="sm">${T('PURCHASES_OPEN kapalıyken bile, yalnız geliştirici hesabı buradan gerçek Google Play satın alma ekranını açabilir — başka hiç kimse etkilenmez. Uygulamayı Play\'de yayınlayan Google hesabıyla satın alma denersen Google bunu otomatik ücretsiz test satın alması sayar (ayrıca bir "lisans test hesabı" eklemen gerekmez). Android uygulamasında, o hesapla giriş yapmış olarak aç.', 'Even while PURCHASES_OPEN is off, only the developer account can open the real Google Play purchase screen from here — no one else is affected. Buying with the same Google account that published the app on Play is automatically treated by Google as a free test purchase (no separate "license tester" entry needed). Open this from inside the Android app, signed in as that account.')}</p>
        <p class="sm">⚠️ ${T('Bu hesapta zaten "eski üyelere Premium" ile verilmiş, süresiz bir kayıt varsa, aşağıdaki satın alma onu MASKELER: sunucu, daha uzun süreli olan eski kaydı korur ve satın almanın gerçekten Premium\'u güncellediğini göremezsin. Testten önce aşağıdaki düğmeyle o kaydı kaldır.', 'If this account already has the permanent record from "free Premium for existing members", a purchase below will be MASKED by it: the server keeps the longer-lived old record, so you can\'t see that the purchase actually updates Premium. Remove that record with the button below before testing.')}</p>
        <div class="row"><button class="btn sm ghost" id="pg-reset-grant">🔄 ${T('Test için: bu hesaptaki ücretsiz kaydı kaldır', 'For testing: remove the free record on this account')}</button></div>
        <div id="pg-reset-out" class="sm" style="margin:4px 0 10px"></div>
        <div class="row">
          <button class="btn sm" data-buy="premium_monthly">${T('Aylık satın al (test)', 'Buy monthly (test)')}</button>
          <button class="btn sm" data-buy="premium_yearly">${T('Yıllık satın al (test)', 'Buy yearly (test)')}</button>
          <button class="btn sm ghost" id="pg-restore">${T('Satın alımları geri yükle', 'Restore purchases')}</button>
        </div>
        <div id="pg-buy-out" class="sm" style="margin-top:8px"></div>
      </div>`);
    $('#pg-reset-grant').onclick = async () => {
      if (!confirm(T('Bu hesaptaki ücretsiz Premium kaydı kaldırılsın mı? (yalnız "eski üyelere verilen" türdeyse kaldırılır; gerçek bir satın alman varsa dokunulmaz)', 'Remove the free Premium record on this account? (only removed if it is the "given to existing members" kind; a real purchase is left untouched)'))) return;
      const btn = $('#pg-reset-grant'), out = $('#pg-reset-out');
      btn.disabled = true; out.textContent = T('Çalışıyor…', 'Working…');
      try {
        const u = A.account && A.account.user;
        const r = await fetch('/api/admin/reset-my-grant', { method: 'POST', headers: { Authorization: 'Bearer ' + await u.getIdToken() } });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || r.status);
        out.textContent = d.removed ? `✅ ${T('Kaldırıldı. Şimdi aşağıdan test satın alması yapabilirsin.', 'Removed. You can now run a test purchase below.')}` : (d.reason === 'not_a_grant' ? `ℹ️ ${T('Bu hesapta "verilmiş" türde bir kayıt yok (gerçek bir aboneliğin olabilir) — dokunulmadı.', 'No "granted" record on this account (you may have a real subscription) — left untouched.')}` : `ℹ️ ${T('Bu hesapta zaten Premium kaydı yok.', 'This account has no Premium record at all.')}`);
        if (A.premium) A.premium.refresh();
      } catch (e) { out.textContent = '⚠️ ' + (e.message || e); }
      btn.disabled = false;
    };
    const buyOut = $('#pg-buy-out');
    pane.querySelectorAll('button[data-buy]').forEach(b => b.onclick = async () => {
      pane.querySelectorAll('button[data-buy], #pg-restore').forEach(x => x.disabled = true);
      buyOut.textContent = T('Google Play açılıyor…', 'Opening Google Play…');
      try {
        const on = await A.premium.buy(b.dataset.buy);
        buyOut.textContent = on ? `✅ ${T('Satın alma doğrulandı, Premium açık.', 'Purchase verified, Premium is active.')}` : `⚠️ ${T('Doğrulandı ama Premium hâlâ kapalı görünüyor — kontrol et.', 'Verified but Premium still shows off — check it.')}`;
      } catch (e) { buyOut.textContent = '⚠️ ' + ((e && e.code) || (e && e.message) || e); }
      pane.querySelectorAll('button[data-buy], #pg-restore').forEach(x => x.disabled = false);
    });
    $('#pg-restore').onclick = async () => {
      pane.querySelectorAll('button[data-buy], #pg-restore').forEach(x => x.disabled = true);
      buyOut.textContent = T('Kontrol ediliyor…', 'Checking…');
      try {
        const on = await A.premium.restore();
        buyOut.textContent = on ? `✅ ${T('Etkin bir satın alma bulundu ve doğrulandı.', 'An active purchase was found and verified.')}` : T('Bu Google hesabında etkin bir abonelik bulunamadı.', 'No active subscription found on this Google account.');
      } catch (e) { buyOut.textContent = '⚠️ ' + ((e && e.code) || (e && e.message) || e); }
      pane.querySelectorAll('button[data-buy], #pg-restore').forEach(x => x.disabled = false);
    };

    pane.insertAdjacentHTML('beforeend', `
      <div class="card" style="margin-top:12px">
        <h3>${T('Başarısız satın alma doğrulamaları', 'Failed purchase verifications')}</h3>
        <p class="sm">${T('Google ücret aldığı hâlde sunucumuzun Premium\'u açamadığı durumlar (hesap, ürün, zaman, neden). Tam satın alma kodu saklanmaz, yalnız geri döndürülemez kısa bir özeti.', 'Cases where Google charged but our server could not turn Premium on (account, product, time, reason). The full purchase code is never stored, only a short irreversible hash of it.')}</p>
        <div class="row"><button class="btn sm ghost" id="vf-load">${T('Listeyi getir', 'Load list')}</button></div>
        <div id="vf-out" class="sm" style="margin-top:8px"></div>
      </div>`);
    $('#vf-load').onclick = async () => {
      const btn = $('#vf-load'), out = $('#vf-out');
      btn.disabled = true; out.textContent = T('Yükleniyor…', 'Loading…');
      try {
        const u = A.account && A.account.user;
        const r = await fetch('/api/admin/verify-fails', { headers: { Authorization: 'Bearer ' + await u.getIdToken() } });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || r.status);
        const fails = d.fails || [];
        out.innerHTML = fails.length ? `<table class="tbl"><tr><th>${T('Hesap', 'Account')}</th><th>${T('Ürün', 'Product')}</th><th>${T('Zaman', 'Time')}</th><th>${T('Neden', 'Reason')}</th></tr>` +
          fails.map(f => `<tr><td>${esc(f.uid || '')}</td><td>${esc(f.product || '—')}</td><td>${esc(new Date(f.t).toLocaleString())}</td><td>${esc(f.reason || '')}</td></tr>`).join('') + `</table>` :
          `✅ ${T('Hiç başarısız doğrulama kaydı yok.', 'No failed verifications on record.')}`;
      } catch (e) { out.textContent = '⚠️ ' + (e.message || e); }
      btn.disabled = false;
    };

    pane.insertAdjacentHTML('beforeend', `
      <div class="card" style="margin-top:12px">
        <h3>${T('Bu hesapta Premium\'u aç/kapat', 'Toggle Premium on this account')}</h3>
        <p class="sm">${T('Kendi ana hesabını geçici olarak Premium OLMAYAN bir kullanıcı gibi görmek için (reklamlar dahil her şeyi görmek). Tekrar basınca süresiz hediyeni aynen geri getirir. Gerçek bir Play aboneliğin varsa bu düğme hiçbir şey yapmaz, ona dokunmaz.', 'To temporarily see your own main account as a non-Premium user would (ads included). Pressing again restores your unlimited gift exactly as it was. If you have a real Play subscription, this button does nothing to it.')}</p>
        <div class="row"><button class="btn sm ghost" id="pg-toggle-self">🔀 ${T('Aç/kapat', 'Toggle')}</button></div>
        <div id="pg-toggle-out" class="sm" style="margin-top:8px"></div>
      </div>`);
    $('#pg-toggle-self').onclick = async () => {
      if (!confirm(T('Bu hesapta Premium açılsın/kapatılsın mı?', 'Toggle Premium on this account?'))) return;
      const btn = $('#pg-toggle-self'), out = $('#pg-toggle-out');
      btn.disabled = true; out.textContent = T('Çalışıyor…', 'Working…');
      try {
        const u = A.account && A.account.user;
        const r = await fetch('/api/admin/toggle-my-premium', { method: 'POST', headers: { Authorization: 'Bearer ' + await u.getIdToken() } });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error === 'real_subscription' ? T('Bu hesapta gerçek bir Play aboneliği var, dokunulmadı.', 'This account has a real Play subscription — left untouched.') : (d.error || r.status));
        if (A.premium) await A.premium.refresh();
        out.textContent = d.active ? `✅ ${T('Premium tekrar açıldı (süresiz hediyen geri geldi).', "Premium is on again (your unlimited gift is back).")}` : `✅ ${T('Premium bu hesapta kapatıldı — artık normal (ücretsiz) kullanıcı gibi görünür, reklam dahil.', "Premium is off on this account now — it looks like a free user's, ads included.")}`;
      } catch (e) { out.textContent = '⚠️ ' + (e.message || e); }
      btn.disabled = false;
    };
  }

  reg({ id: 'kullanim', label: () => '📈 ' + T('Analiz', 'Analytics'), run: usageTab });
  reg({ id: 'eski-premium', label: () => '🎁 ' + T('Eski üyelere Premium', 'Legacy Premium'), run: premiumGrantTab });
  reg({ id: 'hata-ayiklama', label: () => '🐞 ' + T('Hata ayıklama', 'Debugging'), run: debugTab });
  reg({ id: 'guvenlik', label: () => '🛡 ' + T('Güvenlik', 'Security'), run: securityTab });
})();
