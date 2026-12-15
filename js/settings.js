/* Ronin Gakuen — sade Ayarlar sayfası.
   Önceki modüllerin (app.js, levels.js, motivation.js, ui.js) ayar kartlarının yerini alır; ayar anahtarları aynıdır.
   Sık kullanılanlar üstte, nadir kullanılanlar kapalı "Gelişmiş" bölümünde. */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, today } = A, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const sw = (id, on, label, hint) => `<label class="sw-row"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><input type="checkbox" class="sw" id="${id}" ${on ? 'checked' : ''}></label>`;
const row = (label, ctl, hint) => `<div class="set-row"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span>${ctl}</div>`;
const sel = (id, opts, cur, attr) => `<select id="${id}" ${attr || ''}>${opts.map(([v, l]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;

V.ayarlar = {
  html() {
    const s = A.S.settings, acc = A.account && A.account.user, prof = A.account && A.account.profile;
    const rm = s.remind || {}, DAYS = [['MO', T('Pzt', 'Mon')], ['TU', T('Sal', 'Tue')], ['WE', T('Çar', 'Wed')], ['TH', T('Per', 'Thu')], ['FR', T('Cum', 'Fri')], ['SA', T('Cmt', 'Sat')], ['SU', T('Paz', 'Sun')]];
    const rdays = rm.days || DAYS.map(d => d[0]);
    const langs = Object.entries((window.JD && JD.i18n) || { tr: { name: 'Türkçe' }, en: { name: 'English' } }).filter(([k]) => k === 'tr' || k === 'en').map(([k, p]) => [k, p.name]);
    const PLAN = A.PLAN || [];
    return `<h2>${T('Ayarlar', 'Settings')}</h2>
    <div class="card set">
      <h3>${T('Genel', 'General')}</h3>
      ${row(T('Dil', 'Language'), sel('st-ui', langs, s.ui || 'tr', 'data-noi18n'))}
      ${row(T('Tema', 'Theme'), sel('st-theme', [['auto', T('Sistem', 'System')], ['light', T('Açık', 'Light')], ['dark', T('Koyu', 'Dark')]], s.theme || 'auto'))}
      ${row(T('Yazı boyutu', 'Text size'), sel('st-fs', [[90, T('Küçük', 'Small')], [100, T('Normal', 'Normal')], [115, T('Büyük', 'Large')], [130, T('Çok büyük', 'Extra large')]], s.fs || 100))}
    </div>
    <div class="card set">
      <h3>${T('Çalışma', 'Study')}</h3>
      <div class="set-row col"><span><b>${T('Günlük hedef', 'Daily goal')}</b><small>${T('Günün programı bu süreye göre ayarlanır.', 'Today\'s plan is scaled to this time.')}</small></span>
        <div class="chips">${[15, 30, 45, 60, 90].map(m => `<label class="chip"><input type="radio" name="min" value="${m}" ${s.minutes === m ? 'checked' : ''}><span>${m} ${T('dk', 'min')}</span></label>`).join('')}</div></div>
      ${sw('furi', s.furigana, T('Furigana', 'Furigana'), T('Kanjilerin üstünde okunuşu göster', 'Show readings above kanji'))}
      ${row(T('Öğrenildi sayılması için', 'Counts as learned after'), sel('st-mg', [[5, T('5 doğru', '5 correct')], [10, T('10 doğru', '10 correct')], [20, T('20 doğru', '20 correct')]], A.masteryGoal ? A.masteryGoal() : 10), T('Yanlış cevap ilerlemeyi geri alır.', 'Wrong answers set progress back.'))}
    </div>
    <div class="card set">
      <h3>${T('Ses', 'Sound')}</h3>
      ${sw('slowdef', s.slow, T('Yavaş telaffuz', 'Slow pronunciation'), T('Japonca sesleri %70 hızda çal', 'Play Japanese audio at 70% speed'))}
      ${sw('st-sfx', s.sfx !== false, T('Efekt sesleri', 'Sound effects'), T('Doğru/yanlış cevapta kısa ton', 'Short tone on right/wrong answers'))}
      <div class="row"><button class="btn sm" data-say="こんにちは。にほんごの べんきょうを がんばりましょう。">🔊 ${T('Sesi dene', 'Test voice')}</button></div>
      <details class="set-more"><summary>${T('İnternetsiz ses paketleri', 'Offline audio packs')}</summary><p class="muted sm">${T('İndirilen paketler internet yokken de çalar.', 'Downloaded packs play without internet.')}</p><div id="packs" class="stack"><p class="muted sm">${T('Yükleniyor…', 'Loading…')}</p></div>
        <p class="muted sm">${esc(A.audioLabel ? A.audioLabel() : '')} · ${T('Ses kredisi', 'Voice credit')}: ${esc(A.AUDIO_CREDIT || '')}</p></details>
    </div>
    <div class="card set">
      <h3>${T('Hatırlatma', 'Reminder')}</h3>
      <div class="set-row col"><span><b>${T('Her gün çalışma hatırlatması', 'Daily study reminder')}</b><small>${T('Takvimine eklenir; uygulama kapalıyken de hatırlatır.', 'Added to your calendar; works even when the app is closed.')}</small></span>
        <div class="row"><input type="time" id="rm-time" value="${rm.time || '19:00'}" style="max-width:120px"><button class="btn sm ind" id="rm-ics">📅 ${T('Takvime ekle', 'Add to calendar')}</button></div>
        <div class="chips">${DAYS.map(([k, l]) => `<label class="chip"><input type="checkbox" class="rm-day" value="${k}" ${rdays.includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
      ${sw('rm-notif', rm.notif, T('Uygulama açıkken bildir', 'Notify while the app is open'), T('O gün henüz çalışmadıysan', 'If you haven\'t studied yet that day'))}
    </div>
    <div class="card set">
      <h3>${T('Hesap ve veriler', 'Account and data')}</h3>
      ${acc ? row(`☁️ ${esc((prof && prof.username) || '')}`, `<a class="btn sm" href="#account">${T('Hesabım', 'My account')}</a>`, T('İlerlemen hesabına kaydediliyor.', 'Your progress is saved to your account.'))
            : row(T('Misafir', 'Guest'), `<a class="btn sm pri" href="#login">${T('Giriş yap', 'Sign in')}</a>`, T('İlerlemen yalnızca bu tarayıcıda. Kaybetmemek için giriş yap ya da yedek al.', 'Progress is only in this browser. Sign in or back up so you don\'t lose it.'))}
      ${acc ? row(`🎌 ${T('Sıralama', 'Leaderboard')}`, `<a class="btn sm" href="#leaderboard">${T('Tercihler', 'Preferences')}</a>`, T('Katılım isteğe bağlı; ülke seçimi ve sıralamadan çıkma buradan.', 'Optional; choose a country or leave the leaderboard here.')) : ''}
      ${A.adsConsentAvailable && A.adsConsentAvailable() ? row(`📣 ${T('Reklam izinleri', 'Ad consent')}`, `<button class="btn sm" id="st-adc">${T('Değiştir', 'Change')}</button>`, T('Kişiselleştirilmiş reklam iznini yeniden seç. Premium\'da reklam ve izin penceresi yoktur.', 'Choose again whether ads may be personalised. Premium has no ads or consent prompts.')) : ''}
      <div class="row"><button class="btn sm" id="st-exp">⬇ ${T('Yedek indir', 'Download backup')}</button><label class="btn sm" for="st-impf">⬆ ${T('Yedekten yükle', 'Restore backup')}</label><input type="file" id="st-impf" accept=".json,application/json" hidden></div>
    </div>
    <details class="card set set-adv"><summary><b>${T('Gelişmiş', 'Advanced')}</b></summary>
      ${sw('st-cel', s.celebrate !== false, T('Kutlama ekranları', 'Celebration screens'), T('Yeni başarım kazanınca', 'When you earn a badge'))}
      ${sw('st-calm', s.calm, T('Hareketleri azalt', 'Reduce motion'), T('Animasyon ve konfeti yok', 'No animations or confetti'))}
      ${sw('st-hc', s.hc, T('Yüksek kontrast', 'High contrast'))}
      <div class="row"><button class="btn sm" id="st-keys">⌨ ${T('Klavye kısayolları', 'Keyboard shortcuts')}</button></div>
      <details class="set-more danger"><summary>${T('Tüm ilerlemeyi sıfırla', 'Reset all progress')}</summary><p class="muted sm">${T('Geri alınamaz. Önce yedek indir. Onay için SIFIRLA yaz.', 'Can\'t be undone. Download a backup first. Type RESET to confirm.')}</p>
        <div class="row"><input type="text" id="st-rst-t" style="max-width:180px" autocomplete="off" aria-label="${T('Onay', 'Confirm')}"><button class="btn sm" id="st-rst" disabled>${T('Sıfırla', 'Reset')}</button></div></details>
      <div class="row"><a class="btn sm" href="privacy.html#${T('tr', 'en')}" target="_blank" rel="noopener">🔒 ${T('Gizlilik politikası', 'Privacy policy')}</a><a class="btn sm" href="terms.html#${T('tr', 'en')}" target="_blank" rel="noopener">📄 ${T('Kullanım koşulları', 'Terms of use')}</a></div>
      <details class="set-more"><summary>${T('Kaynaklar ve lisanslar', 'Sources and licences')}</summary>
       <p class="muted sm">${T('Bu veriler açık lisanslıdır; lisansları kaynağın belirtilmesini istediği için hepsi burada tek yerde listelenir.', 'These datasets are openly licensed and their licences require attribution, so they are all listed here in one place.')}</p>
       <ul class="srclist sm">
        <li>${T('Kelime listeleri', 'Vocabulary lists')}: <a href="https://github.com/jamsinclair/open-anki-jlpt-decks" target="_blank" rel="noopener">Open Anki JLPT Decks</a> (MIT) · ${T('Jonathan Waller listelerine dayanır', 'based on Jonathan Waller lists')}</li>
        <li>${T('Kanji bilgisi ve okunuşlar', 'Kanji data and readings')}: <a href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project" target="_blank" rel="noopener">KANJIDIC2</a> (EDRDG, CC BY-SA 4.0)</li>
        <li>${T('Çizgi sırası ve kanji bileşenleri', 'Stroke order and kanji components')}: <a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener">KanjiVG</a> (Ulrich Apel, CC BY-SA 3.0)</li>
        <li>${T('N4–N1 örnek cümleler', 'N4–N1 example sentences')}: <a href="https://tatoeba.org/" target="_blank" rel="noopener">Tatoeba</a> (CC BY 2.0 FR)</li>
        <li>${T('Sesler', 'Voices')}: ${esc(A.AUDIO_CREDIT || 'VOICEVOX')}</li>
        <li>${T('Sınav yapısı ve geçme puanları', 'Exam structure and pass marks')}: <a href="https://www.jlpt.jp/" target="_blank" rel="noopener">jlpt.jp</a></li>
       </ul>
       <p class="muted sm">${T('Dersler, açıklamalar, okuma ve dinleme metinleri ile Türkçe çeviriler bu uygulama için özgün olarak yazıldı. JLPT resmî kelime/kanji listesi yayımlamaz; bu uygulama resmî JLPT materyali değildir.', 'Lessons, explanations, reading and listening texts and translations are original to this app. JLPT publishes no official word/kanji lists; this is not official JLPT material.')}</p>
      </details>
    </details>`;
  },
  bind() {
    { const ac = $('#st-adc'); if (ac) ac.onclick = () => { A.adsConsentReset && A.adsConsentReset(); }; }
    const S = A.S.settings, saved = () => A.toast(T('Kaydedildi', 'Saved'));
    $('#st-ui').onchange = e => { S.ui = e.target.value; try { localStorage.setItem('rg-ui', e.target.value); } catch (er) { } A.save(); location.reload(); };
    $('#st-theme').onchange = e => { S.theme = e.target.value; A.save(); A.applyTheme && A.applyTheme(); };
    $('#st-fs').onchange = e => { S.fs = +e.target.value; A.save(); A.applyLook && A.applyLook(); };
    $$('input[name=min]').forEach(r => r.onchange = () => { S.minutes = +r.value; A.save(); saved(); });
    $('#furi').onchange = e => { S.furigana = e.target.checked; A.save(); document.body.classList.toggle('nofuri', !e.target.checked); };
    $('#st-mg').onchange = e => { S.masteryGoal = +e.target.value; A.save(); saved(); };
    $('#slowdef').onchange = e => { S.slow = e.target.checked; A.save(); };
    $('#st-sfx').onchange = e => { S.sfx = e.target.checked; A.save(); if (e.target.checked && A.sfx) A.sfx('ok'); };
    const pk = $('.set details.set-more'); if (pk) pk.addEventListener('toggle', () => { if (pk.open && !pk.dataset.l) { pk.dataset.l = 1; A.renderPacks && A.renderPacks($('#packs')); } });
    const saveRm = () => { S.remind = Object.assign(S.remind || {}, { time: $('#rm-time').value || '19:00', days: $$('.rm-day').filter(x => x.checked).map(x => x.value) }); A.save(); };
    $('#rm-time').onchange = saveRm; $$('.rm-day').forEach(x => x.onchange = saveRm);
    $('#rm-ics').onclick = () => { saveRm(); if (!S.remind.days.length) { A.toast(T('En az bir gün seç', 'Pick at least one day')); return; } A.downloadIcs && A.downloadIcs(S.remind); };
    $('#rm-notif').onchange = async e => {
      saveRm();
      if (e.target.checked) {
        if (!('Notification' in window)) { A.toast(T('Bu tarayıcı bildirimleri desteklemiyor', 'Notifications not supported')); e.target.checked = false; return; }
        const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
        if (p !== 'granted') { A.toast(T('Bildirim izni verilmedi', 'Permission not granted')); e.target.checked = false; S.remind.notif = false; A.save(); return; }
      }
      S.remind.notif = e.target.checked; A.save(); saved();
    };
    $('#st-exp').onclick = () => {
      const blob = new Blob([JSON.stringify(A.S)], { type: 'application/json' }), u = URL.createObjectURL(blob), l = document.createElement('a');
      l.href = u; l.download = `ronin-gakuen-yedek-${new Date().toLocaleDateString('sv-SE')}.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
      A.S.lastBackup = new Date().toLocaleDateString('sv-SE'); A.save();
    };
    $('#st-impf').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => { const o = JSON.parse(t); if (!o || !o.v || typeof o.items !== 'object') throw 0; if (!confirm(T('Bu yedek mevcut ilerlemenin yerine geçecek. Devam edilsin mi?', 'This backup will replace your current progress. Continue?'))) return; A.S = A.migrate(o); A.save(); A.toast(T('Yedek geri yüklendi', 'Backup restored')); setTimeout(() => location.reload(), 400); })
        .catch(() => A.toast(T('Bu dosya geçerli bir Ronin Gakuen yedeği değil', 'Not a valid backup file')));
    };
    $('#st-cel').onchange = e => { S.celebrate = e.target.checked; A.save(); };
    $('#st-calm').onchange = e => { S.calm = e.target.checked; A.save(); A.applyLook && A.applyLook(); };
    $('#st-hc').onchange = e => { S.hc = e.target.checked; A.save(); A.applyLook && A.applyLook(); };
    const dg = $('#dgo'); if (dg) dg.onclick = () => { const lv = A.lv(); lv.cur = +$('#dsel').value; lv.days[lv.cur] = lv.days[lv.cur] || { start: today(), b: {} }; A.save(); A.toast(T('Program günü değişti', 'Plan day changed')); location.hash = '#today'; };
    $('#st-keys').onclick = () => A.showKeys && A.showKeys();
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
  }
};
})();
