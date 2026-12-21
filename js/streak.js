/* Ronin Gakuen — seri koruma
   Dün çalışılmadıysa seri "tehlikede" olur (js/core.js A.streakPending) ve bugün bitene kadar bozulmaz:
   - Premium: seri kendiliğinden korunur.
   - Ücretsiz: çalışarak kazanılan ryo harcanarak (js/core.js A.ryo) ya da kısa bir ödüllü reklam izlenerek korunabilir
     (reklam yoksa bu seçenek görünmez); Premium'a da geçilebilir.
   - "Seriyi bırak" ya da hiçbir şey yapmamak: ertesi gün seri sıfırlanır.
   Yalnız bir gün kaçırılınca kurtarılabilir; iki gün üst üste kaçırılan seri kurtarılamaz. */
(() => {
  const A = window.APP;
  if (!A || !A.streakPending) return;
  const T = (tr, en) => (A.T ? A.T(tr, en) : tr);
  const refresh = () => { if (!A.sess && A.route) A.route(); };

  const style = document.createElement('style');
  style.textContent = `#rg-streak{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);padding:16px}
#rg-streak .box{background:var(--bg,#fff);color:inherit;border-radius:16px;max-width:420px;width:100%;padding:22px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.3)}
#rg-streak .fire{font-size:46px;line-height:1}#rg-streak h3{margin:8px 0 6px}
#rg-streak .acts{display:flex;flex-direction:column;gap:8px;margin-top:16px}
#rg-streak .acts .btn{width:100%;justify-content:center}
body.rg-adbreak #rg-streak{visibility:hidden}`;
  document.head.appendChild(style);

  /* 18 Ara 2026: ödüllü reklam hatası (js/ads.js finish) yüzünden reklamı izleyip serisi korunmayan kullanıcıya,
     emir'in onayıyla o günün koruması bir kez verilir. Gün zaten çalışılmış ya da korunmuşsa dokunulmaz. */
  const GIFT = { '3TLdi2Ci9vcfe1I9aQg5sThXixn1': '2026-12-17' };
  function gift() {
    const u = A.account && A.account.user, day = u && GIFT[u.uid];
    if (!day || !A.S || (A.S.frz && ['ad', 'pm', 'ry'].includes(A.S.frz[day]))) return;
    const L = A.S.log && A.S.log[day];
    if (L && (L.r || L.s >= 60)) return;
    A.streakFreeze(day, 'ad'); refresh();
    if (A.toast) A.toast(T(`🔥 Serin geri verildi: ${A.streak()} gün. Yaşanan sorun için özür dileriz.`, `🔥 Your streak is back: ${A.streak()} days. Sorry for the trouble.`));
  }

  /* 20 Ara 2026 (emir: bilgisayarda pencere çıktı, telefonda çıkmadı): kontrol yalnız açılıştan birkaç saniye sonra bir kez
     yapılıyordu. Telefonda oturum ve bulut ilerlemesi daha geç geldiği için o anda cihazdaki eski kopyaya bakılıyor, seri
     "tehlikede" görünmüyor ve sonra bir daha bakılmıyordu. Artık:
     - giriş yapmış kullanıcıda bulut ilerlemesi okunana kadar karar verilmez (eski kopyayla seri bozulup buluta yazılmasın);
     - her sayfa geçişinde ve bulut güncellenince yeniden bakılır;
     - reklam hazırlığı takılırsa pencere en geç 10 sn sonra reklamsız açılır;
     - "Sonra karar ver" denirse Bugün sayfasında küçük bir uyarı kartı kalır. */
  const t0 = Date.now();
  function ready() {
    if (!window.RG_AUTH_OK) return false;
    const u = A.account && A.account.user;
    return !u || !!A.remoteLoaded || Date.now() - t0 > 30000; // bulut hiç gelmezse (çevrimdışı) 30 sn sonra cihazdakiyle devam
  }
  const onToday = () => { const h = (location.hash || '#today').slice(1); return (A.rt ? A.rt(h) : h) === 'bugun'; };
  function info() {
    if (!ready() || (A.premium && A.premium.active)) return null;
    const day = A.streakPending();
    if (!day) return null;
    const n = A.streak();
    return n >= 2 ? { day, n } : null;
  }
  function card() {
    const v = document.getElementById('view'), old = document.getElementById('rg-streak-card');
    const p = !A.sess && onToday() && v ? info() : null;
    if (!p) { if (old) old.remove(); return; }
    if (old && old.parentNode === v) return;
    if (old) old.remove();
    const c = document.createElement('div');
    c.id = 'rg-streak-card'; c.className = 'card';
    c.setAttribute('role', 'status');
    c.style.cssText = 'display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-left:4px solid var(--rg-red,#c0392b);margin-bottom:12px';
    c.innerHTML = `<span style="font-size:28px;line-height:1">🔥</span><div style="flex:1;min-width:180px"><b>${T(`${p.n} günlük serin tehlikede`, `Your ${p.n}-day streak is at risk`)}</b><br><span class="sm muted">${T('Dün çalışmadın. Bugün karar vermezsen yarın sıfırlanır.', 'You missed yesterday. Decide today or it resets tomorrow.')}</span></div><button class="btn pri sm" type="button">${T('Serini koru', 'Keep it')}</button>`;
    c.querySelector('button').addEventListener('click', () => { sessionStorage.removeItem('rg-streak-asked-' + p.day); check(); });
    v.prepend(c);
  }

  let busy = false;
  async function check() {
    try { gift(); } catch (e) { }
    try { card(); } catch (e) { }
    if (!ready() || busy || document.getElementById('rg-streak') || document.body.classList.contains('authscreen') || A.sess) return;
    const day = A.streakPending();
    if (!day) return;
    const n = A.streak();
    if (n < 2) { A.streakFreeze(day, 'no'); refresh(); return; } // 1 günlük seri için sormaya değmez
    if (A.premium && A.premium.active) {
      A.streakFreeze(day, 'pm'); refresh();
      if (A.toast) A.toast(T(`⭐ Premium ${n} günlük serini korudu`, `⭐ Premium kept your ${n}-day streak`));
      return;
    }
    // Aynı gün için kapatılan pencere bu oturumda tekrar açılmaz (seri gün sonuna kadar korunur, yine sorulur)
    const seenKey = 'rg-streak-asked-' + day;
    if (sessionStorage.getItem(seenKey)) return;
    busy = true;
    let ad = null;
    try {
      ad = A.ads && A.ads.offerRewarded ? await Promise.race([A.ads.offerRewarded('streak_save'), new Promise(r => setTimeout(() => r(null), 10000))]) : null;
    } catch (e) { ad = null; }
    busy = false;
    if (A.streakPending() !== day || document.getElementById('rg-streak')) return;
    sessionStorage.setItem(seenKey, '1');
    show(day, n, ad);
  }

  const canRyo = () => !!A.ryo && A.ryo() >= A.RYO_FREEZE;
  function ryoBtn() {
    if (!A.ryo) return '';
    const have = A.ryo(), cost = A.RYO_FREEZE;
    if (have >= cost) return `<button class="btn pri" data-a="ry">🪙 ${T(`${cost} ryo harca, serini koru`, `Spend ${cost} ryo to keep it`)} <small>(${T('bakiye', 'balance')}: ${have})</small></button>`;
    return `<p class="sm muted">🪙 ${T(`Ryo ile korumak için ${cost} ryo gerekir, sende ${have} var. Ryo; yeni dersleri, okumaları ve sınavları ilk kez bitirince ve günlük hedefte kazanılır.`, `Keeping it with ryo costs ${cost}; you have ${have}. Ryo come from first-time lessons, readings, tests and your daily goal.`)}</p>`;
  }
  function show(day, n, ad) {
    if (A.sfx) A.sfx('streak');
    const d = document.createElement('div');
    d.id = 'rg-streak';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div class="box"><div class="fire">🔥</div>
<h3>${T(`${n} günlük serin tehlikede!`, `Your ${n}-day streak is at risk!`)}</h3>
<p class="muted">${T('Dün çalışmadın. Serini korumak için bir seçenek seç; seçmezsen yarın sıfırlanır.', 'You missed yesterday. Pick an option to keep your streak, or it resets tomorrow.')}</p>
<div class="acts">
${ryoBtn()}
${ad ? `<button class="btn ${canRyo() ? '' : 'pri'}" data-a="ad">▶️ ${T('Kısa bir reklam izle, serini koru', 'Watch a short ad to keep it')}</button>` : ''}
${APP.buyOpen && !APP.buyOpen() ? '' : `<a class="btn ${ad || canRyo() ? '' : 'pri'}" href="#premium" data-a="pm">⭐ ${T('Premium: serin hep korunsun, reklam olmasın', 'Premium: always protected, no ads')}</a>`}
<button class="btn ghost" data-a="no">${T('Seriyi bırak', 'Let it go')}</button>
<button class="btn sm ghost" data-a="later">${T('Sonra karar ver', 'Decide later')}</button>
</div><p class="muted" id="rg-streak-msg" role="status"></p></div>`;
    const close = () => { d.remove(); try { card(); } catch (e) { } };
    const msg = t => { const m = d.querySelector('#rg-streak-msg'); if (m) m.textContent = t; };
    d.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]');
      if (!b) { if (e.target === d) close(); return; }
      const a = b.dataset.a;
      if (a === 'pm' || a === 'later') { close(); return; }
      if (a === 'no') { A.streakFreeze(day, 'no'); close(); refresh(); return; }
      if (a === 'ry') {
        if (A.ryoSpend(A.RYO_FREEZE)) {
          A.streakFreeze(day, 'ry'); close(); refresh();
          if (A.toast) A.toast(T(`🔥 Serin korundu: ${A.streak()} gün · kalan ${A.ryo()} ryo`, `🔥 Streak kept: ${A.streak()} days · ${A.ryo()} ryo left`));
        } else msg(T('Yeterli ryo yok.', 'Not enough ryo.'));
        return;
      }
      if (a === 'ad' && ad) {
        d.querySelectorAll('button').forEach(x => x.disabled = true);
        let ok = false;
        try { ok = await ad.show(); } catch (err) { ok = false; }
        if (ok) {
          A.streakFreeze(day, 'ad'); close(); refresh();
          if (A.toast) A.toast(T(`🔥 Serin korundu: ${A.streak()} gün`, `🔥 Streak kept: ${A.streak()} days`));
        } else {
          msg(T('Reklam sonuna kadar izlenmedi, seri korunmadı.', 'The ad was not watched to the end, so the streak was not kept.'));
          b.remove(); // aynı reklam tekrar gösterilemez; yeni teklif bir sonraki açılışta
          d.querySelectorAll('button').forEach(x => x.disabled = false);
        }
      }
    });
    document.body.appendChild(d);
    const first = d.querySelector('.btn'); if (first) first.focus();
  }

  // Premium durumu belli olunca (ya da en fazla 5 sn sonra) ve uygulamaya geri dönüldüğünde kontrol et
  let started = false;
  const start = () => { if (started) return; started = true; setTimeout(check, 800); };
  window.addEventListener('rg-premium', e => {
    const m = document.getElementById('rg-streak');
    if (m && e.detail && e.detail.active) m.remove(); // Premium sonradan anlaşıldıysa pencereyi kapat, seriyi kendiliğinden koru
    if (started) check(); else start();
  });
  setTimeout(start, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && started) check(); });
  window.addEventListener('rg-auth-ok', () => { if (started) check(); });
  // Her sayfa çizildikten sonra (bulut yüklenince, diğer cihazdan dönünce, seri korununca da A.route çağrılır)
  let rt = null;
  const r0 = A.route;
  A.route = function () { const o = r0.apply(this, arguments); clearTimeout(rt); rt = setTimeout(() => { if (started) check(); else try { card(); } catch (e) { } }, 300); return o; };
  A.streakCheck = check;
})();
