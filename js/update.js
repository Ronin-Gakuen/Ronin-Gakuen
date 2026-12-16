/* Ronin Gakuen — Android uygulaması güncelleme ekranı
   Yalnız Android uygulamasında çalışır; web sitesinde hiçbir şey yapmaz. Google Play'de daha yeni bir sürüm varsa
   uygulamanın kendi tasarımında bir pencere açılır ("Yeni sürüm hazır"), "Güncelle" Play'in güncelleme ekranını açar.
   En yeni sürümü kullananlar bu pencereyi hiç görmez.

   Yeni sürüm nasıl anlaşılır:
   1) 2.1.0 ve sonrası: uygulamanın içindeki RGUpdate eklentisi Google Play'e sorar (Play uygulama içi güncelleme).
      Play "bu kullanıcıya açılmış yeni sürüm var" demedikçe pencere çıkmaz (aşamalı yayında henüz sırası gelmeyene de çıkmaz).
   2) Eklentisi olmayan eski sürümler (2.0.2 ve öncesi) ve Play'den yüklenmemiş kopyalar: sitedeki /app-version.json
      dosyasındaki "latest" sayısı uygulamanın versionCode'undan büyükse pencere çıkar.
      → Yeni sürüm Play'de yayına çıktıktan SONRA app-version.json'daki "latest" yeni versionCode'a yükseltilmeli.
      "min": bundan eski sürümlerde pencere kapatılamaz (zorunlu güncelleme). Normalde 0.
   3) Eski TWA sürümleri (1.0.x, Chrome içinde açılan): versionCode'ları en çok 2'dir; "latest" daha büyükse pencere çıkar.

   "Daha sonra" deyince aynı sürüm için 2 gün sorulmaz. Önizleme / test: RG_UPDATE.preview() ya da RG_UPDATE.preview(true) (zorunlu). */
(() => {
  const PKG = 'app.roningakuen.twa';
  const STORE_URL = 'https://play.google.com/store/apps/details?id=' + PKG;
  const SNOOZE_KEY = 'rg-upd-snooze';
  const SNOOZE_MS = 2 * 24 * 3600 * 1000;

  const C = window.Capacitor;
  const isNative = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform() && C.getPlatform() === 'android');
  // Eski TWA sürümü: uygulama siteyi Chrome'da "android-app://paket" yönlendirmesiyle açar (yalnız ilk açılışta görünür, oturumda saklanır)
  let isTwa = false;
  try {
    if (String(document.referrer).indexOf('android-app://' + PKG) === 0) sessionStorage.setItem('rg-twa', '1');
    isTwa = !isNative && sessionStorage.getItem('rg-twa') === '1';
  } catch (e) { }
  const P = (C && C.Plugins) || {};

  const T = (tr, en) => (window.APP && window.APP.T ? window.APP.T(tr, en) : tr);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const style = () => {
    if (document.getElementById('rg-upd-css')) return;
    const st = document.createElement('style');
    st.id = 'rg-upd-css';
    st.textContent = `#modal .mbox.rg-upd{text-align:center}
@media (min-width:600px){#modal .mbox.rg-upd{max-width:420px}}
#modal .rg-upd .rg-upd-art{position:relative;width:112px;height:112px;margin:4px auto 6px;display:grid;place-items:center;border-radius:50%;background:var(--rg-red-soft)}
#modal .rg-upd .rg-upd-art .mascot{display:block}
#modal .rg-upd .rg-upd-badge{position:absolute;right:-2px;bottom:6px;min-width:34px;height:34px;padding:0 8px;border-radius:var(--rg-r-pill);background:var(--rg-red);color:var(--rg-on-red);font-weight:700;font-size:var(--rg-fs-sm);display:grid;place-items:center;box-shadow:var(--rg-sh-2);border:3px solid var(--rg-surface)}
#modal .rg-upd h3{margin:8px 0 6px;font-size:var(--rg-fs-xl)}
#modal .rg-upd .rg-upd-lead{margin:0 auto 14px;color:var(--rg-ink-2);max-width:32ch;line-height:1.5}
#modal .rg-upd ul{list-style:none;margin:0 0 16px;padding:12px 14px;border-radius:var(--rg-r-md);background:var(--rg-paper);border:1px solid var(--rg-line);text-align:left;display:grid;gap:8px;font-size:var(--rg-fs-md)}
#modal .rg-upd li{display:flex;gap:10px;align-items:flex-start;color:var(--rg-ink-2)}
#modal .rg-upd li b{flex:0 0 22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;background:var(--rg-ok-soft);color:var(--rg-ok)}
#modal .rg-upd .rg-upd-acts{display:grid;gap:8px}
#modal .rg-upd .rg-upd-acts .btn{width:100%;justify-content:center;min-height:48px}
#modal .rg-upd .rg-upd-ver{margin:12px 0 0;font-size:var(--rg-fs-xs);color:var(--rg-mute)}
#modal .rg-upd.force .mclose{display:none}`;
    document.head.appendChild(st);
  };

  // Ekranda başka bir pencere var mı (#modal, tanıtım turu #tour, kutlamalar ve aria-modal olan her şey)
  function busy() {
    const m = document.getElementById('modal');
    if (m && !m.hidden) return true;
    return [...document.querySelectorAll('[aria-modal="true"], .celebrate')].some(el => !el.closest('#modal') && el.getClientRects().length > 0);
  }

  let shown = false;
  function show(o) {
    const A = window.APP;
    if (!A || typeof A.modal !== 'function') return false;
    if (!o.preview && busy()) return false; // başka bir pencere (tanıtım turu, kutlama, açık pencere) var; sonra tekrar denenir
    style();
    const force = !!o.force;
    const art = (typeof A.mascot === 'function' ? A.mascot('cheer', 92) : '') + '<span class="rg-upd-badge" aria-hidden="true">↑</span>';
    A.modal(`<div class="rg-upd-art">${art}</div>
<h3>${force ? T('Güncelleme gerekiyor', 'Update required') : T('Yeni sürüm hazır!', 'A new version is ready!')}</h3>
<p class="rg-upd-lead">${force
      ? T('Bu sürüm artık desteklenmiyor. Devam etmek için Ronin Gakuen\'i Google Play\'den güncelle.', 'This version is no longer supported. Update Ronin Gakuen from Google Play to continue.')
      : T('Ronin Gakuen\'in yeni sürümü Google Play\'de. Bir dakikadan kısa sürer.', 'A new version of Ronin Gakuen is on Google Play. It takes less than a minute.')}</p>
<ul>
<li><b aria-hidden="true">✓</b><span>${T('İlerlemen, serin ve hesabın olduğu gibi kalır', 'Your progress, streak and account stay as they are')}</span></li>
<li><b aria-hidden="true">✓</b><span>${T('Yeni özellikler ve hata düzeltmeleri', 'New features and bug fixes')}</span></li>
</ul>
<div class="rg-upd-acts">
<button class="btn pri" type="button" data-upd="go">${T('Şimdi güncelle', 'Update now')}</button>
${force ? '' : `<button class="btn" type="button" data-upd="later">${T('Daha sonra', 'Later')}</button>`}
</div>
${o.currentName ? `<p class="rg-upd-ver">${T('Yüklü sürüm', 'Installed version')}: ${esc(o.currentName)}</p>` : ''}`);
    const m = document.getElementById('modal');
    const box = m && m.querySelector('.mbox');
    if (!box) return false;
    box.classList.add('rg-upd');
    box.setAttribute('aria-labelledby', 'rg-upd-h');
    const h = box.querySelector('h3'); if (h) h.id = 'rg-upd-h';
    const close = () => { m.hidden = true; m.innerHTML = ''; };
    const snooze = () => { if (o.code) try { localStorage.setItem(SNOOZE_KEY, JSON.stringify({ code: o.code, until: Date.now() + SNOOZE_MS })); } catch (e) { } };
    if (force) {
      box.classList.add('force');
      const bg = m.querySelector('.mbg'); if (bg) bg.onclick = null;
    } else {
      // kapatmak (✕, arka plan) da "daha sonra" sayılır
      const bg = m.querySelector('.mbg'); if (bg) bg.onclick = () => { snooze(); close(); };
      const x = m.querySelector('.mclose'); if (x) x.onclick = () => { snooze(); close(); };
      const l = box.querySelector('[data-upd="later"]'); if (l) l.onclick = () => { snooze(); close(); };
    }
    const go = box.querySelector('[data-upd="go"]');
    go.onclick = async () => {
      if (o.preview) { close(); return; }
      go.disabled = true;
      try {
        if (P.RGUpdate) await P.RGUpdate.start();
        else location.href = STORE_URL; // uygulama bu bağlantıyı Play Store'da açar
      } catch (e) { location.href = STORE_URL; }
      setTimeout(() => { go.disabled = false; }, 1500);
      if (!force) close();
    };
    setTimeout(() => { try { go.focus(); } catch (e) { } }, 50); // klavye/ekran okuyucu odağı pencereye gelsin
    shown = true;
    return true;
  }

  function snoozed(code) {
    try {
      const s = JSON.parse(localStorage.getItem(SNOOZE_KEY) || 'null');
      return !!(s && s.code >= code && s.until > Date.now());
    } catch (e) { return false; }
  }

  async function current() {
    try { if (P.RGSystem && P.RGSystem.info) { const r = await P.RGSystem.info(); if (r && r.versionCode) return { code: +r.versionCode, name: r.versionName || '' }; } } catch (e) { }
    try { if (P.App && P.App.getInfo) { const r = await P.App.getInfo(); if (r && r.build) return { code: +r.build, name: r.version || '' }; } } catch (e) { }
    return null;
  }

  async function manifest() {
    try {
      const r = await fetch('/app-version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return null;
      const j = await r.json();
      const a = j && j.android;
      return a && +a.latest > 0 ? { latest: +a.latest, min: +a.min || 0 } : null;
    } catch (e) { return null; }
  }

  // Ne gösterileceğine karar verir: null = gösterme, yoksa {code, force, currentName}
  async function decide() {
    if (isTwa) {
      const m = await manifest();
      return m && m.latest > 2 ? { code: m.latest, force: m.min > 2, currentName: '' } : null;
    }
    const cur = await current();
    if (!cur) return null;
    const m = await manifest();
    const force = !!(m && m.min > cur.code);
    if (P.RGUpdate) {
      try {
        const r = await P.RGUpdate.check();
        if (r && r.inProgress) { P.RGUpdate.start().catch(() => { }); return null; } // yarıda kalan güncellemeyi sürdür
        if (r && r.available && +r.availableVersionCode > cur.code) return { code: +r.availableVersionCode, force, currentName: cur.name };
        // Play "yeni sürüm yok" diyorsa gösterme (aşamalı yayında sırası gelmemiş olabilir); yalnız zorunlu güncellemede göster
        return force ? { code: m.min, force: true, currentName: cur.name } : null;
      } catch (e) { /* Play'den yüklenmemiş (ör. test kopyası) → app-version.json */ }
    }
    if (m && m.latest > cur.code) return { code: m.latest, force, currentName: cur.name };
    return null;
  }

  async function run() {
    if (shown) return;
    const d = await decide();
    if (!d || (!d.force && snoozed(d.code))) return;
    // Uygulama açılıp ilk ekran yerleşince göster; başka bir pencere açıksa kapanmasını bekle
    let tries = 0;
    const attempt = () => { if (shown || show(d)) return; if (++tries < 40) setTimeout(attempt, 3000); };
    attempt();
  }

  window.RG_UPDATE = {
    preview: force => show({ force: !!force, preview: true, currentName: '2.0.2' }),
    check: decide
  };

  if (!isNative && !isTwa) return; // web sitesi: hiçbir şey yapma
  const start = () => setTimeout(run, 2500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // Uygulama uzun süre arka planda kaldıysa öne gelince bir kez daha bak
  if (P.App && P.App.addListener) {
    let last = Date.now();
    P.App.addListener('resume', () => { if (!shown && Date.now() - last > 6 * 3600 * 1000) { last = Date.now(); run(); } });
  }
})();
