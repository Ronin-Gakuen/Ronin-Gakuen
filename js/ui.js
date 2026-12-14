/* Ronin Gakuen — arayüz düzeni: masaüstünde yan menü, telefonda alt sekme çubuğu + "Daha fazla" sayfası,
   menü simgeleri, üst çubukta seri ve XP rozetleri, yazı boyutu ve hareket azaltma ayarları. */
(function () {
const A = window.APP, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const PRIMARY = ['bugun', 'yol', 'kanji', 'sinavlar'];
const pk = () => A.uiPack || {};

function decorateNav() {
  const nav = $('#nav'); if (!nav) return;
  A.applyUi && A.applyUi();
  $$('#nav a[data-h]').forEach(a => a.classList.toggle('prim', PRIMARY.includes(a.dataset.h)));
  let more = $('#navmore');
  if (!more) { more = document.createElement('button'); more.id = 'navmore'; more.type = 'button'; more.setAttribute('aria-expanded', 'false'); nav.appendChild(more); more.onclick = () => setOpen(!nav.classList.contains('open')); }
  nav.appendChild(more);
  more.innerHTML = `<span class="ni" aria-hidden="true"></span><span class="nl">${pk().more || T('Daha fazla', 'More')}</span>`;
}
function setOpen(on) { const nav = $('#nav'); nav.classList.toggle('open', on); const m = $('#navmore'); if (m) m.setAttribute('aria-expanded', String(on)); document.body.classList.toggle('sheet', on); }
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#nav a')) setOpen(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#nav.open')) setOpen(false); });
window.addEventListener('hashchange', () => setOpen(false));

// üst çubuk: seri ve XP
function stats() {
  const hd = document.querySelector('header'); if (!hd) return;
  let w = $('#hstats'); if (!w) { w = document.createElement('a'); w.id = 'hstats'; w.href = '#profile'; const s = $('#sync'); hd.insertBefore(w, s ? s.nextSibling : null); }
  let st = 0, x = { xp: 0, lvl: 1 }; try { st = A.streak(); x = A.xp(); } catch (e) { }
  w.innerHTML = `<span class="hs" title="${T('Günlük seri', 'Day streak')}"><b>🔥 ${st}</b><small>${T('gün', 'days')}</small></span><span class="hs" title="XP"><b>⭐ ${x.xp}</b><small>${T('Sv.', 'Lv.')} ${x.lvl}</small></span>${A.rank ? (r => `<span class="hs hs-rk" title="${T('Rütbe', 'Rank')}: ${r.name}"><b>${r.ic}</b><small>${r.name}</small></span>`)(A.rank(x)) : ''}`;
  w.setAttribute('aria-label', `${T('Seri', 'Streak')} ${st}, XP ${x.xp}`);
}
// görünüm ayarları
A.applyLook = () => applyLook(); A.downloadIcs = r => downloadIcs(r);
function applyLook() {
  const s = A.S.settings, r = document.documentElement;
  r.style.setProperty('--fs', ((s.fs || 100) / 100).toString());
  r.classList.toggle('calm', !!s.calm);
  r.classList.toggle('hc', !!s.hc);
}
A.applyLook = applyLook;

// rota sonrası: istatistikleri tazele
const r0 = A.route;
A.route = function () { const out = r0.apply(this, arguments); try { stats(); if ($$('#nav a[data-h]').some(a => !a.querySelector('.ni')) || ($('#navmore') && $('#navmore').nextElementSibling)) decorateNav(); } catch (e) { } return out; };

// Ayarlar: bölüm dizini + yeni kartlar (yazı boyutu, sakin mod, yüksek kontrast, veri)
if (V.ayarlar) {
  const h0 = V.ayarlar.html, b0 = V.ayarlar.bind;
  V.ayarlar.html = function (a) {
    const s = A.S.settings;
    const look = `<div class="card" id="set-look"><h3>${T('Okunabilirlik ve erişilebilirlik', 'Readability and accessibility')}</h3>
      <div class="row"><label>${T('Yazı boyutu', 'Text size')} <select id="st-fs">${[[90, T('Küçük', 'Small')], [100, T('Normal', 'Normal')], [115, T('Büyük', 'Large')], [130, T('Çok büyük', 'Extra large')]].map(([v, l]) => `<option value="${v}" ${(s.fs || 100) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <label class="chk"><input type="checkbox" id="st-calm" ${s.calm ? 'checked' : ''}> ${T('Hareketleri azalt (animasyon ve konfeti yok)', 'Reduce motion (no animations or confetti)')}</label>
      <div class="row"><button class="btn sm" id="st-keys">⌨ ${T('Klavye kısayolları', 'Keyboard shortcuts')}</button><span class="muted sm">${T('Her yerde ? tuşuyla da açılır.', 'Also opens with ? anywhere.')}</span></div>
      <label class="chk"><input type="checkbox" id="st-hc" ${s.hc ? 'checked' : ''}> ${T('Yüksek kontrast', 'High contrast')}</label></div>`;
    const data = `<div class="card" id="set-data"><h3>${T('Verilerim', 'My data')}</h3>
      <p class="muted sm">${T('İlerlemen yalnızca bu cihazın tarayıcısında saklanır. Cihaz değiştirmeden ya da tarayıcı verisini silmeden önce yedek dosyası indir.', 'Your progress is stored only in this browser. Download a backup before switching devices or clearing browser data.')}</p>
      <div class="row"><button class="btn ind" id="st-exp">⬇ ${T('Yedek dosyası indir', 'Download backup file')}</button><label class="btn" for="st-impf">⬆ ${T('Yedek dosyasından geri yükle', 'Restore from backup file')}</label><input type="file" id="st-impf" accept=".json,application/json" hidden></div>
      <details><summary class="sm">${T('Tüm ilerlemeyi sıfırla', 'Reset all progress')}</summary><p class="muted sm">${T('Bu işlem geri alınamaz. Önce yedek indirmen önerilir. Onaylamak için kutuya SIFIRLA yaz.', 'This cannot be undone. Download a backup first. Type RESET to confirm.')}</p>
      <div class="row"><input type="text" id="st-rst-t" style="max-width:200px" autocomplete="off" aria-label="${T('Onay', 'Confirm')}"><button class="btn" id="st-rst" disabled>${T('Sıfırla', 'Reset')}</button></div></details></div>`;
    const rm = s.remind || {};
    const DAYS = [['MO', T('Pzt', 'Mon')], ['TU', T('Sal', 'Tue')], ['WE', T('Çar', 'Wed')], ['TH', T('Per', 'Thu')], ['FR', T('Cum', 'Fri')], ['SA', T('Cmt', 'Sat')], ['SU', T('Paz', 'Sun')]];
    const rdays = rm.days || DAYS.map(d => d[0]);
    const remind = `<div class="card" id="set-remind"><h3>${T('Çalışma hatırlatması', 'Study reminder')}</h3>
      <p class="muted sm">${T('Kısa ve düzenli çalışmak, seyrek uzun oturumlardan daha etkilidir. Her gün aynı saatte bir hatırlatma kurmak alışkanlığı kolaylaştırır.', 'Short, regular sessions work better than rare long ones. A daily reminder helps build the habit.')}</p>
      <div class="row"><label>${T('Saat', 'Time')} <input type="time" id="rm-time" value="${rm.time || '19:00'}" style="max-width:130px"></label></div>
      <div class="row" role="group" aria-label="${T('Günler', 'Days')}">${DAYS.map(([k, l]) => `<label class="chk"><input type="checkbox" class="rm-day" value="${k}" ${rdays.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      <div class="row"><button class="btn ind" id="rm-ics">📅 ${T('Takvimime ekle (.ics dosyası)', 'Add to my calendar (.ics)')}</button></div>
      <p class="muted sm">${T('En güvenilir yol budur: dosyayı aç, telefonunun ya da bilgisayarının takvimi (Google Takvim, Apple Takvim, Outlook) seçtiğin günlerde hatırlatır. Uygulama kapalıyken de çalışır.', 'Most reliable: open the file and your calendar app reminds you on the chosen days, even when the app is closed.')}</p>
      <label class="chk"><input type="checkbox" id="rm-notif" ${rm.notif ? 'checked' : ''}> ${T('Uygulama açıkken, o gün henüz çalışmadıysam bildirim göster', 'While the app is open, notify me if I have not studied yet today')}</label>
      <p class="muted sm">${T('Tarayıcılar, sunucu olmadan kapalı bir uygulamaya bildirim gönderemez; bu seçenek yalnızca uygulama (ya da sekmesi) açıkken çalışır.', 'Browsers cannot notify a closed app without a server; this only works while the app or its tab is open.')}</p></div>`;
    const idx = `<nav class="setidx" aria-label="${T('Ayar bölümleri', 'Settings sections')}"><a href="#settings" data-to="set-gen">${T('Görünüm ve dil', 'Appearance')}</a><a href="#settings" data-to="set-look">${T('Okunabilirlik', 'Readability')}</a><a href="#settings" data-to="set-study">${T('Çalışma', 'Study')}</a><a href="#settings" data-to="set-audio">${T('Ses', 'Audio')}</a><a href="#settings" data-to="set-remind">${T('Hatırlatma', 'Reminder')}</a><a href="#settings" data-to="set-data">${T('Verilerim', 'My data')}</a></nav>`;
    let inner = h0.call(this, a);
    inner = inner.replace('<h2>Ayarlar</h2>', '');
    return `<h2>${(pk().nav && pk().nav.ayarlar) || T('Ayarlar', 'Settings')}</h2>${idx}<div class="setcols">${look}${inner}${remind}${data}</div>`;
  };
  V.ayarlar.bind = function (a) {
    b0 && b0.call(this, a);
    // bölüm kimlikleri (mevcut kartlara)
    $$('#view .card').forEach(c => { const h = (c.querySelector('h3') || {}).textContent || ''; if (/Görünüm|Appearance/.test(h)) c.id = 'set-gen'; else if (/Günlük çalışma/.test(h)) c.id = 'set-study'; else if (/^Ses$/.test(h.trim())) c.id = 'set-audio'; });
    { const g = document.getElementById('set-gen'), l = document.getElementById('set-look'); if (g && l) g.after(l); }
    $$('.setidx a').forEach(l => l.onclick = e => { e.preventDefault(); const t = document.getElementById(l.dataset.to); if (t) t.scrollIntoView({ behavior: A.S.settings.calm ? 'auto' : 'smooth', block: 'start' }); });
    const S = A.S.settings;
    $('#st-fs').onchange = e => { S.fs = +e.target.value; A.save(); applyLook(); };
    $('#st-calm').onchange = e => { S.calm = e.target.checked; if (S.calm) S.celebrate = S.celebrate; A.save(); applyLook(); };
    $('#st-keys').onclick = () => A.showKeys();
    $('#st-hc').onchange = e => { S.hc = e.target.checked; A.save(); applyLook(); };
    $('#st-exp').onclick = () => {
      const blob = new Blob([JSON.stringify(A.S)], { type: 'application/json' });
      const u = URL.createObjectURL(blob), l = document.createElement('a');
      l.href = u; l.download = `ronin-gakuen-yedek-${new Date().toLocaleDateString('sv-SE')}.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
      A.S.lastBackup = new Date().toLocaleDateString('sv-SE'); A.save();
    };
    $('#st-impf').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => { const o = JSON.parse(t); if (!o || !o.v || typeof o.items !== 'object') throw 0; if (!confirm(T('Bu yedek mevcut ilerlemenin yerine geçecek. Devam edilsin mi?', 'This backup will replace your current progress. Continue?'))) return; A.S = A.migrate(o); A.save(); A.toast(T('Yedek geri yüklendi', 'Backup restored')); setTimeout(() => location.reload(), 400); })
        .catch(() => A.toast(T('Bu dosya geçerli bir Ronin Gakuen yedeği değil', 'Not a valid backup file')));
    };
    const saveRm = () => { S.remind = Object.assign(S.remind || {}, { time: $('#rm-time').value || '19:00', days: $$('.rm-day').filter(x => x.checked).map(x => x.value) }); A.save(); };
    $('#rm-time').onchange = saveRm; $$('.rm-day').forEach(x => x.onchange = saveRm);
    $('#rm-ics').onclick = () => { saveRm(); const r = S.remind; if (!r.days.length) { A.toast(T('En az bir gün seç', 'Pick at least one day')); return; } downloadIcs(r); };
    $('#rm-notif').onchange = async e => {
      saveRm();
      if (e.target.checked) {
        if (!('Notification' in window)) { A.toast(T('Bu tarayıcı bildirimleri desteklemiyor', 'Notifications not supported')); e.target.checked = false; return; }
        const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
        if (p !== 'granted') { A.toast(T('Bildirim izni verilmedi', 'Permission not granted')); e.target.checked = false; S.remind.notif = false; A.save(); return; }
      }
      S.remind.notif = e.target.checked; A.save(); A.toast(T('Kaydedildi', 'Saved'));
    };
    const word = T('SIFIRLA', 'RESET');
    $('#st-rst-t').oninput = e => { $('#st-rst').disabled = e.target.value.trim().toUpperCase() !== word; };
    $('#st-rst').onclick = () => {
      if ($('#st-rst-t').value.trim().toUpperCase() !== word) return;
      const keep = { ui: S.ui, theme: S.theme, fs: S.fs };
      const K = (A.storeKey && A.storeKey()) || 'jpn-defter-v1';
      try { localStorage.setItem(K + '-onceki', localStorage.getItem(K) || ''); } catch (e) { }
      localStorage.setItem(K, JSON.stringify({ v: 2, settings: Object.assign({ minutes: 30, furigana: true, level: 'N5' }, keep), items: {}, log: {}, tests: [], lv: {} }));
      location.hash = '#today'; location.reload();
    };
  };
}

// yedek hatırlatması: 14 günden uzun süredir yedek alınmadıysa ve ilerleme varsa Bugün'de küçük not
if (V.bugun) {
  const h1 = V.bugun.html;
  V.bugun.html = function (a) {
    const S = A.S, n = Object.keys(S.items || {}).length, lb = S.lastBackup;
    const old = !lb || (Date.now() - new Date(lb).getTime()) > 14 * 864e5;
    const note = n >= 30 && old ? `<p class="notice sm">${T('İlerlemen yalnızca bu tarayıcıda. ', 'Your progress lives only in this browser. ')}<a href="#settings">${T('Ayarlar → Verilerim', 'Settings → My data')}</a>${T(' bölümünden yedek dosyası indirmeni öneririz.', ' — download a backup file.')}</p>` : '';
    return h1.call(this, a) + note;
  };
}

// takvim dosyası: seçilen günlerde, seçilen saatte tekrar eden hatırlatma (yerel saat)
function downloadIcs(r) {
  const [hh, mm] = (r.time || '19:00').split(':');
  // başlangıç: seçili günlerden ilk uygun gün (bazı takvimler DTSTART'ı ayrıca bir tekrar sayar)
  const KEYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']; const d = new Date(); for (let i = 0; i < 7 && !r.days.includes(KEYS[d.getDay()]); i++) d.setDate(d.getDate() + 1);
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const st = `${ymd}T${hh}${mm}00`;
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +hh, +mm + 15);
  const en = `${end.getFullYear()}${String(end.getMonth() + 1).padStart(2, '0')}${String(end.getDate()).padStart(2, '0')}T${String(end.getHours()).padStart(2, '0')}${String(end.getMinutes()).padStart(2, '0')}00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const url = location.href.split('#')[0];
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ronin Gakuen//TR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:ronin-gakuen-remind-${stamp}@ronin-gakuen`, `DTSTAMP:${stamp}`, `DTSTART:${st}`, `DTEND:${en}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${r.days.join(',')}`, `SUMMARY:${T('Japonca çalışma — Ronin Gakuen', 'Japanese study — Ronin Gakuen')}`,
    `DESCRIPTION:${T('Bugünün planı ve tekrarların seni bekliyor.', 'Your plan and reviews are waiting.')}\\n${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${T('Japonca çalışma zamanı', 'Time for Japanese')}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const b = new Blob([ics], { type: 'text/calendar' }), u = URL.createObjectURL(b), l = document.createElement('a');
  l.href = u; l.download = 'ronin-gakuen-hatirlatma.ics'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
}
// uygulama açıkken bildirim: seçili gün, saat geçti, bugün çalışma yok, bugün henüz bildirilmedi
function remindTick() {
  const r = A.S.settings.remind; if (!r || !r.notif || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date(), day = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][now.getDay()];
  const ymd = now.toLocaleDateString('sv-SE'), hm = now.toTimeString().slice(0, 5);
  if (!(r.days || []).includes(day) || hm < (r.time || '19:00') || r.last === ymd) return;
  const lg = (A.S.log || {})[ymd]; if (lg && ((lg.s || 0) > 60 || (lg.r || 0) > 0)) return;
  r.last = ymd; A.save();
  const title = T('Japonca çalışma zamanı', 'Time for Japanese'), body = T('Bugün henüz çalışmadın. 10 dakikalık kısa bir oturum bile serini korur.', 'You have not studied today. Even 10 minutes keeps your streak.');
  (navigator.serviceWorker && navigator.serviceWorker.ready ? navigator.serviceWorker.ready.then(g => g.showNotification(title, { body, icon: 'icon-192.png', tag: 'rg-remind' })) : Promise.reject()).catch(() => { try { new Notification(title, { body, icon: 'icon-192.png' }); } catch (e) { } });
}
A.remindTick = remindTick;
setInterval(remindTick, 60000); setTimeout(remindTick, 5000);

// ---- klavye kısayolları ----
const NAVKEYS = { b: 'bugun', p: 'program', d: 'dersler', h: 'kana', k: 'kanji', e: 'kelime', o: 'okuma', l: 'dinleme', s: 'sinavlar', i: 'ilerleme', ı: 'ilerleme', a: 'ayarlar', r: 'rehber' };
const typing = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
A.showKeys = () => {
  const nl = h => (pk().nav && pk().nav[h]) || h;
  const rows = [['1–4', T('Şık seç', 'Choose option')], ['0', T('Bilmiyorum', "I don't know")], ['Enter', T('Kontrol / sonraki soru', 'Check / next')], ['R', T('Sesi tekrar dinle', 'Replay audio')], ['Esc', T('Oturumdan çık (sınavda iki kez)', 'Leave session (twice in exams)')], [T('Boşluk', 'Space'), T('Kartı çevir', 'Flip card')], ['1 / 2', T('Kartta: bilmiyordum / biliyordum', 'Card: no / yes')]];
  const nav = Object.entries(NAVKEYS).filter(([k]) => k !== 'ı').map(([k, h]) => [k.toUpperCase(), nl(h)]);
  A.modal(`<h3>${T('Klavye kısayolları', 'Keyboard shortcuts')}</h3>
    <h4>${T('Soru ve kartlarda', 'In questions and cards')}</h4><table class="ktab">${rows.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}</table>
    <h4>${T('Sayfalar arasında (oturum dışında)', 'Pages (outside a session)')}</h4><table class="ktab">${nav.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}<tr><td><kbd>?</kbd></td><td>${T('Bu pencere', 'This window')}</td></tr></table>
    <p class="muted sm">${T('Telefonda: kartta sağa kaydır = biliyordum, sola kaydır = bilmiyordum; soruyu cevapladıktan sonra sola kaydır = sonraki soru.', 'On phones: swipe right = knew it, left = did not; after answering, swipe left = next.')}</p>`);
};
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
  const md = document.querySelector('#modal:not([hidden])');
  if (md) { if (e.key === 'Escape') { const c = md.querySelector('.mclose'); if (c) c.click(); } return; }
  if (document.querySelector('.celebrate, .tourbox, .tour')) return;
  if (e.key === '?') { e.preventDefault(); A.showKeys(); return; }
  if (A.sess) {
    if (e.key === '0') { const b = $('#s-idk'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
    else if (e.key === 'r' || e.key === 'R') { const b = $('#s-say') || $('#s-fb [data-say]'); if (b) { e.preventDefault(); b.click(); } }
    else if (e.key === 'Escape') { const b = $('#s-x'); if (b) { e.preventDefault(); b.click(); } }
    return;
  }
  if ($('#f-card')) return; // kart çalışmasının kendi tuşları var
  const h = NAVKEYS[e.key.toLocaleLowerCase('tr')] || NAVKEYS[e.key.toLowerCase()];
  if (h && e.key.length === 1) { e.preventDefault(); location.hash = A.enHash('#' + h); }
});
// ---- telefonda kaydırma ----
let tx = null, ty = null;
document.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
document.addEventListener('touchend', e => {
  if (tx === null) return; const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
  if (e.target.closest && e.target.closest('input, textarea, select, .opts, nav, .lvchips, table, .scroll')) return;
  const card = $('#f-card');
  if (card) { const g = $('#f-grade'); if (g && !g.hidden) { (dx > 0 ? $('#f-yes') : $('#f-no')).click(); } else card.click(); return; }
  if (A.sess && dx < 0) { const n = $('#s-next'); if (n && !n.hidden) n.click(); }
}, { passive: true });

applyLook(); decorateNav(); stats();
})();
