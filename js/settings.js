/* Ronin Gakuen — Ayarlar sayfası (10 kategori: Hesap, Görünüm, Öğrenme tercihleri, Ses, Bildirimler, Gizlilik,
   Erişilebilirlik, Dil, Reklam ve gizlilik tercihleri, Hakkında).
   Önceki modüllerin (app.js, levels.js, motivation.js, ui.js) ayar kartlarının yerini alır; ayar anahtarları ve denetim kimlikleri aynıdır. */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, today } = A, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const sw = (id, on, label, hint) => `<label class="sw-row"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><input type="checkbox" class="sw" id="${id}" ${on ? 'checked' : ''}></label>`;
const row = (label, ctl, hint) => `<div class="set-row"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span>${ctl}</div>`;
const sel = (id, opts, cur, attr) => `<select id="${id}" ${attr || ''}>${opts.map(([v, l]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;

// Ayarlar 10 kategoride (2026-12-15 talimatı, bölüm 6). Her denetim gerçekten bir şeyi değiştirir; başka sayfada yaşayan
// ayarlar (profil görünürlüğü, sıralamada görünme, hesap silme) kopyalanmaz, oraya bağlantı verilir.
const CATS = () => [
  ['hesap', '👤', T('Hesap', 'Account')], ['veriler', '💾', T('Verilerim', 'My data')], ['gorunum', '🎨', T('Görünüm', 'Appearance')], ['ogrenme', '📚', T('Öğrenme tercihleri', 'Learning')],
  ['ses', '🔊', T('Ses', 'Sound')], ['bildirim', '🔔', T('Bildirimler', 'Notifications')], ['gizlilik', '🔒', T('Gizlilik', 'Privacy')],
  ['erisim', '♿', T('Erişilebilirlik', 'Accessibility')], ['dil', '🌐', T('Dil', 'Language')], ['reklam', '📢', T('Reklam ve gizlilik tercihleri', 'Ads and privacy choices')],
  ['hakkinda', 'ℹ️', T('Hakkında', 'About')]
];
const inTR = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Istanbul'; } catch (e) { return false; } })();
const sec = (id, body, lead) => { const c = CATS().find(x => x[0] === id); return `<section class="card set st-sec" id="set-${id}" aria-labelledby="seth-${id}"><h3 id="seth-${id}"><span class="st-ic" aria-hidden="true">${c[1]}</span>${c[2]}</h3>${lead ? `<p class="muted sm st-lead">${lead}</p>` : ''}${body}</section>`; };
// hatırlatıcı açıklaması: nerede çalıştığını dürüstçe söyler (js/remind.js)
const RM_HINT = () => { const m = A.remindMode ? A.remindMode() : 'web';
  return m === 'app' ? T('Telefonuna bildirim gelir; uygulama kapalıyken ve internetsiz de. Varsayılan kapalı.', 'Notifications on your phone, even when the app is closed or offline. Off by default.')
    : m === 'app-old' ? T('Bildirimler için uygulamayı Google Play\'den güncelle.', 'Update the app from Google Play to get notifications.')
    : m === 'web' ? T('Bu sekme açıkken bildirim gelir. Kapalıyken de hatırlatma için Android uygulamasını kullan ya da takvimine ekle.', 'You get a notification while this tab is open. For reminders when it is closed, use the Android app or add it to your calendar.')
    : T('Bu tarayıcı bildirim desteklemiyor; takvimine ekleyebilirsin.', 'This browser does not support notifications; add it to your calendar instead.'); };
const link = (href, label, hint, ext) => `<a class="set-row st-link" href="${href}" ${ext ? 'target="_blank" rel="noopener"' : ''}><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><span class="st-go" aria-hidden="true">›</span></a>`;

V.ayarlar = {
  html() {
    const s = A.S.settings, acc = A.account && A.account.user, prof = A.account && A.account.profile;
    const rm = s.remind || {}, DAYS = [['MO', T('Pzt', 'Mon')], ['TU', T('Sal', 'Tue')], ['WE', T('Çar', 'Wed')], ['TH', T('Per', 'Thu')], ['FR', T('Cum', 'Fri')], ['SA', T('Cmt', 'Sat')], ['SU', T('Paz', 'Sun')]];
    const rdays = rm.days || DAYS.map(d => d[0]);
    const langs = Object.entries((window.JD && JD.i18n) || { tr: { name: 'Türkçe' }, en: { name: 'English' } }).filter(([k]) => k === 'tr' || k === 'en').map(([k, p]) => [k, p.name]);
    const premium = document.documentElement.classList.contains('premium');
    const consent = (() => { try { return localStorage.getItem('rg-ad-consent') || ''; } catch (e) { return ''; } })();
    const lastB = A.S.lastBackup;
    const L = A.activeLevel ? A.activeLevel() : 'N5';
    const nav = `<nav class="st-idx" aria-label="${T('Ayar kategorileri', 'Settings categories')}"><ul>${CATS().map(([k, ic, t]) => `<li><button type="button" data-st="${k}"><span aria-hidden="true">${ic}</span>${t}</button></li>`).join('')}</ul></nav>`;
    return `<div class="pg pg-set2">
    <section class="hero st-hero"><div><div class="lvl-tag">設定 · ${T('Ayarlar', 'Settings')}</div><h2>${T('Ayarlar', 'Settings')}</h2>
      <p class="lead">${T('Değişiklikler hemen uygulanır ve bu cihazda saklanır; giriş yaptıysan hesabına da eşitlenir.', 'Changes apply immediately and are saved on this device; if you are signed in they also sync to your account.')}</p></div></section>
    <div class="st-wrap">${nav}<div class="st-body">
    ${sec('hesap', `${acc ? row(`☁️ ${esc((prof && prof.username) || T('Hesabın', 'Your account'))}`, `<a class="btn sm" href="#account">${T('Hesabım', 'My account')}</a>`, T('İlerlemen hesabına kaydediliyor. Şifre, e-posta ve hesap silme Hesabım sayfasında.', 'Your progress is saved to your account. Password, email and account deletion are on the My account page.'))
            : row(T('Misafir olarak kullanıyorsun', 'You are using it as a guest'), `<a class="btn sm pri" href="#login">${T('Giriş yap', 'Sign in')}</a>`, T('İlerlemen yalnızca bu tarayıcıda. Kaybetmemek için giriş yap ya da yedek al.', 'Progress is only in this browser. Sign in or back up so you don\'t lose it.'))}`)}
    ${sec('veriler', `<div class="set-row col"><span><b>${T('Yedek', 'Backup')}</b><small>${lastB ? T(`Son yedek: ${esc(lastB)}`, `Last backup: ${esc(lastB)}`) : T('Henüz yedek almadın.', 'No backup yet.')} ${T('Yedek, tüm ilerlemeni tek bir dosyada saklar.', 'A backup keeps all your progress in one file.')}</small></span>
        <div class="row"><button class="btn sm" id="st-exp">⬇ ${T('Yedek indir', 'Download backup')}</button><label class="btn sm" for="st-impf" tabindex="0" role="button">⬆ ${T('Yedekten yükle', 'Restore backup')}</label><input type="file" id="st-impf" accept=".json,application/json" hidden></div></div>
      <div class="set-row col st-wipe"><span><b>${T('Tüm ilerlememi sil', 'Delete all my progress')}</b><small>${acc
          ? T('Öğrendiğin kelime ve kanjiler, dersler, sınav sonuçları, seri ve çalışma geçmişi silinir. Hesabındaki kayıt da silinir; diğer cihazlarında da sıfırlanır. <b>Geri getirilemez.</b>', 'Your learned words and kanji, lessons, exam results, streak and study history are deleted. The copy in your account is deleted too, so your other devices reset as well. <b>This cannot be undone.</b>')
          : T('Öğrendiğin kelime ve kanjiler, dersler, sınav sonuçları, seri ve çalışma geçmişi bu cihazdan silinir. <b>Geri getirilemez.</b>', 'Your learned words and kanji, lessons, exam results, streak and study history are deleted from this device. <b>This cannot be undone.</b>')}</small></span>
        <div class="row"><button class="btn sm danger" id="st-wipe">🗑 ${T('İlerlemeyi sil…', 'Delete progress…')}</button></div></div>`, T('Yedek dosyası tüm ilerlemeni saklar; silmeden ya da cihaz değiştirmeden önce indir.', 'A backup file keeps all your progress; download one before deleting or switching devices.'))}
    ${sec('gorunum', `${row(T('Tema', 'Theme'), sel('st-theme', [['auto', T('Sistem', 'System')], ['light', T('Açık', 'Light')], ['dark', T('Koyu', 'Dark')]], s.theme || 'auto'))}
      ${row(T('Yazı boyutu', 'Text size'), sel('st-fs', [[90, T('Küçük', 'Small')], [100, T('Normal', 'Normal')], [115, T('Büyük', 'Large')], [130, T('Çok büyük', 'Extra large')]], s.fs || 100), T('Tüm uygulamadaki yazıları büyütür.', 'Scales text across the app.'))}
      ${sw('st-cel', s.celebrate !== false, T('Kutlama ekranları', 'Celebration screens'), T('Yeni başarım ya da unvan kazanınca', 'When you earn a badge or title'))}`)}
    ${sec('ogrenme', `${row(T('Hedefim', 'My goal'), sel('st-goal', [['both', T('İkisi de: JLPT + doğal Japonca', 'Both: JLPT + natural Japanese')], ['jlpt', T('JLPT sınavı', 'The JLPT exam')], ['natural', T('Doğal Japonca (sınavsız)', 'Natural Japanese (no exam)')]], s.goal || 'both'), T('Doğal Japonca: günlük hayatta en sık kullanılan kelimeler. Bugün sayfasındaki öneriler buna göre değişir; JLPT dersleri her zaman açık kalır.', 'Natural Japanese: the words used most in daily life. Today\'s suggestions follow this; JLPT lessons always stay available.'))}
      ${row(T('Çalıştığın seviye', 'Your level'), sel('st-lv', ['N5', 'N4', 'N3', 'N2', 'N1'].map(x => [x, 'JLPT ' + x]), L), T('Bugün, Öğren ve Sınavlar bu seviyeyi gösterir. Üst çubuktaki seviye düğmesiyle de değişir.', 'Today, Learn and Exams follow this level. The level button in the top bar changes it too.'))}
      <div class="set-row col"><span><b>${T('Günlük hedef', 'Daily goal')}</b><small>${T('Günün programı bu süreye göre ayarlanır.', 'Today\'s plan is scaled to this time.')}</small></span>
        <div class="chips">${[15, 30, 45, 60, 90].map(m => `<label class="chip"><input type="radio" name="min" value="${m}" ${s.minutes === m ? 'checked' : ''}><span>${m} ${T('dk', 'min')}</span></label>`).join('')}</div></div>
      ${row(T('Günlük tekrar hedefi', 'Daily review goal'), sel('st-rg', [[10, '10'], [20, '20'], [30, '30'], [50, '50'], [100, '100']], s.reviewGoal || 30), T('Kelime sayfasındaki günlük tekrar sayacı bu hedefe göre dolar.', 'The daily review counter on the Vocabulary page fills toward this goal.'))}
      ${row(T('Öğrenildi sayılması için', 'Counts as learned after'), sel('st-mg', [[5, T('5 doğru', '5 correct')], [10, T('10 doğru', '10 correct')], [20, T('20 doğru', '20 correct')]], A.masteryGoal ? A.masteryGoal() : 10), T('Yanlış cevap ilerlemeyi geri alır.', 'Wrong answers set progress back.'))}
      ${row(T('Kana testi', 'Kana quiz'), sel('st-km', [['type', T('Okunuşu yaz (romaji)', 'Type the reading (romaji)')], ['mc', T('Şıklardan seç', 'Multiple choice')]], s.kanaMode || 'type'))}
      ${sw('furi', s.furigana, T('Furigana', 'Furigana'), T('Kanjilerin üstünde okunuşu göster. Üst çubuktaki 字 düğmesiyle her sayfada açıp kapatabilirsin.', 'Show readings above kanji. The 字 button in the top bar toggles it on any page.'))}`)}
    ${sec('ses', `${sw('slowdef', s.slow, T('Yavaş telaffuz', 'Slow pronunciation'), T('Japonca sesleri %70 hızda çal', 'Play Japanese audio at 70% speed'))}
      ${sw('st-sfx', s.sfx !== false, T('Efekt sesleri', 'Sound effects'), T('Doğru/yanlış cevapta kısa ton', 'Short tone on right/wrong answers'))}
      <div class="row"><button class="btn sm" data-say="こんにちは。にほんごの べんきょうを がんばりましょう。">🔊 ${T('Sesi dene', 'Test voice')}</button></div>
      <details class="set-more st-packs"><summary>${T('İnternetsiz ses paketleri', 'Offline audio packs')}</summary><p class="muted sm">${T('İndirilen paketler internet yokken de çalar.', 'Downloaded packs play without internet.')}</p><div id="packs" class="stack"><p class="muted sm">${T('Yükleniyor…', 'Loading…')}</p></div>
        <p class="muted sm">${esc(A.audioLabel ? A.audioLabel() : '')} · ${T('Ses kredisi', 'Voice credit')}: ${esc(A.AUDIO_CREDIT || '')}</p></details>`)}
    ${sec('bildirim', `${sw('rm-on', !!(rm.on || (rm.on == null && rm.notif)), T('Çalışma hatırlatıcıları', 'Study reminders'), RM_HINT())}
      <div class="rm-opts" ${rm.on || (rm.on == null && rm.notif) ? '' : 'data-off'}>
      <div class="set-row col"><span><b>${T('Ne zaman?', 'When?')}</b><small>${T('Seçtiğin günlerde bu saatte. O gün zaten çalıştıysan gelmez.', 'On the days you pick, at this time. Skipped if you already studied that day.')}</small></span>
        <div class="row"><input type="time" id="rm-time" value="${rm.time || '19:00'}" style="max-width:120px" aria-label="${T('Saat', 'Time')}"><button class="btn sm ghost" id="rm-test">🔔 ${T('Deneme bildirimi', 'Test notification')}</button></div>
        ${(() => { const h = A.remindHabit && A.remindHabit(); return h && h !== (rm.time || '19:00') ? `<p class="muted sm rm-hab">${T(`Genelde bu saatlerde çalışıyorsun; hatırlatma ${h} olursa tam zamanında gelir.`, `You usually study around then; a reminder at ${h} would arrive just in time.`)} <button class="btn sm ghost" id="rm-hab" data-t="${h}">${T(`${h} yap`, `Use ${h}`)}</button></p>` : ''; })()}
        <div class="chips">${DAYS.map(([k, l]) => `<label class="chip"><input type="checkbox" class="rm-day" value="${k}" ${rdays.includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
      ${sw('rm-rev', rm.rev !== false, T('Tekrar zamanı gelince söyle', 'Tell me when reviews are due'), T('Unutmak üzere olduğun kartlar birikince mesajda sayısını gösterir: en etkili tekrar anı.', 'When cards you are about to forget pile up, the message shows how many: the best moment to review.'))}
      ${sw('rm-stk', rm.stk !== false, T('Serimi koru', 'Protect my streak'), T('Serin 3 gün ve üstündeyse ve o gün çalışmadıysan akşam bir kez hatırlatır.', 'If your streak is 3+ days and you have not studied that day, one reminder in the evening.'))}
      ${sw('rm-fst', rm.fst !== false, T('Dostluk serilerim', 'My friend streaks'), T('Arkadaşınla 2+ günlük serin varsa "Serimi koru" uyarısına eklenir. Kaç arkadaşın olursa olsun tek bildirim gelir.', 'Friend streaks of 2+ days join the "Protect my streak" alert. One notification however many friends you have.'))}
      </div>
      <p class="muted sm">${T('Senin saatine göre günde genelde 1–2 bildirim, en fazla 3. Seçtiğin saatte bir hatırlatma; o gün hâlâ çalışmadıysan birkaç saat sonra kısa bir ikinci hatırlatma. Üçüncü bildirim yalnız akşam seri uyarısıdır: serin ya da dostluk serin bitmek üzereyse "yenile" der. Çalışınca o günün kalan bildirimleri gelmez. Mesaj sıradaki dersini ya da biriken tekrarlarını söyler, dokununca oraya gider. Ara verirsen seyrekleşir: önce iki günde bir, sonra üç günde bir; iki hafta çalışmazsan ya da uygulamayı bir hafta açmazsan durur.', 'Usually 1–2 notifications a day in your local time, at most 3. One reminder at your chosen time; if you still have not studied, a short second one a few hours later. The third can only be the evening streak alert, when your streak or a friend streak is about to end. Once you study, the rest of that day is skipped. It names your next lesson or due reviews and opens it when tapped. If you take a break it backs off: every other day, then every third day; it stops after two weeks without study or a week without opening the app.')}</p>
      <details class="set-more"><summary>${T('Takvimine ekle', 'Add to your calendar')}</summary><p class="muted sm">${T('Telefonunun ya da bilgisayarının takvimine tekrar eden bir etkinlik ekler; tarayıcı kapalıyken de hatırlatır.', 'Adds a repeating event to your phone or computer calendar; reminds you even when the browser is closed.')}</p>
        <div class="row"><button class="btn sm ind" id="rm-ics">📅 ${T('Takvime ekle', 'Add to calendar')}</button></div></details>`)}
    ${sec('gizlilik', `${acc && prof && prof.username ? `<div class="set-row col"><span><b>${T('Profilimi kimler görebilir', 'Who can see my profile')}</b><small>${T('Profilinde serin, çalışma günlerin ve takipçilerin görünür. "Yalnız arkadaşlarım" seçersen diğerleri yalnız kullanıcı adını ve avatarını görür (arkadaş: birbirinizi takip ediyorsanız). E-postan ve ayrıntılı ilerlemen hiç görünmez.', 'Your profile shows your streak, study days and followers. With "Only my friends", others see just your username and avatar (friends: you follow each other). Your email and detailed progress are never shown.')}${A._noPv && s.pv === 'f' ? ' ' + T('⚠ Bu seçenek sunucuda henüz etkin değil; kısa süre içinde uygulanacak.', '⚠ Not active on the server yet; it will apply soon.') : ''}</small></span>
        ${sel('st-pv', [['all', T('Hesabı olan herkes', 'Everyone with an account')], ['f', T('Yalnız arkadaşlarım', 'Only my friends')]], s.pv === 'f' ? 'f' : 'all', 'style="width:100%;max-width:360px"')}</div>
      ${sw('st-lb', !s.lbHide, T('Genel sıralamada görün', 'Show me on the leaderboard'), T('Kapalıysa adın ve puanın genel sıralamada başkalarına gösterilmez. Puanların yine sayılır; arkadaş listen ve dostluk serilerin etkilenmez.', 'When off, your name and points are not shown to others on the overall leaderboard. Your points still count; friends and friend streaks are not affected.'))}`
        : `<p class="muted sm">${acc ? T('Profil ve sıralama ayarları için önce bir kullanıcı adı seç.', 'Choose a username first to set profile and leaderboard privacy.') + ` <a href="#account">${T('Hesabım', 'My account')}</a>` : T('Misafirken profilin yok ve sıralamada görünmezsin: hiçbir bilgin başkalarına gösterilmez. Profil ve sıralama için hesap gerekir.', 'As a guest you have no profile and are not on the leaderboard: nothing about you is shown to others. Profile and leaderboard need an account.')}</p>`}
      ${acc ? link('#account', T('Hesabımı sil', 'Delete my account'), T('Hesabım sayfasında, onaylı', 'On the My account page, with confirmation')) : ''}
      ${sw('st-stats', !s.noStats, T('Kimliksiz kullanım istatistiği', 'Anonymous usage counts'), T('Yalnız "bugün bir ders bitti" gibi olay adları gider; kimliğin, cihazın, ilerlemen gönderilmez. Hangi adımda zorlanıldığını görüp uygulamayı iyileştirmemize yarar.', 'Only event names like "a lesson was finished today" are sent; no identity, device ID or progress. It shows us where people get stuck so we can improve the app.'))}
      ${link('privacy.html#' + T('tr', 'en'), T('Gizlilik politikası ve aydınlatma metni', 'Privacy policy'), T('Hangi verinin nerede saklandığı', 'What data is stored where'), true)}
      <p class="muted sm">${acc ? T('İlerlemen bu cihazda ve hesabında (Firebase) saklanır.', 'Your progress is stored on this device and in your account (Firebase).') : T('Misafirken ilerlemen yalnız bu tarayıcıda saklanır; sunucuya gönderilmez.', 'As a guest your progress stays in this browser only; it is not sent to a server.')}</p>`)}
    ${sec('erisim', `${sw('st-hc', s.hc, T('Yüksek kontrast', 'High contrast'), T('Gri yazıları koyulaştırır, bağlantıların altını çizer', 'Darker grey text, underlined links'))}
      ${sw('st-calm', s.calm, T('Hareketleri azalt', 'Reduce motion'), T('Animasyon ve konfeti yok. Cihazında "hareketi azalt" açıksa zaten azaltılır.', 'No animations or confetti. Already reduced if your device asks for less motion.'))}
      <div class="set-row"><span><b>${T('Klavye kısayolları', 'Keyboard shortcuts')}</b><small>${T('Sorularda 1–4 ile şık seçme, Enter ile devam', 'Pick answers with 1–4, continue with Enter')}</small></span><button class="btn sm" id="st-keys">⌨ ${T('Göster', 'Show')}</button></div>
      <p class="muted sm">${T('Yazı boyutu Görünüm\'de, furigana Öğrenme tercihleri\'nde.', 'Text size is under Appearance, furigana under Learning.')}</p>`)}
    ${sec('dil', `${row(T('Arayüz dili', 'App language'), sel('st-ui', langs, s.ui || 'tr', 'data-noi18n'), T('Değiştirince sayfa yenilenir.', 'The page reloads when you change it.'))}
      <p class="muted sm">${T('Japonca içerik her dilde aynıdır; açıklamalar ve çeviriler seçtiğin dilde gösterilir.', 'Japanese content is the same in every language; explanations and translations follow your choice.')}</p>`)}
    ${sec('reklam', premium ? `<p>${T('Premium üyesin: reklam gösterilmiyor ve reklam kodu yüklenmiyor.', 'You are Premium: no ads are shown and no ad code is loaded.')}</p>`
      : `${A.adsConsentAvailable ? (A.adsConsentAvailable() ? row(T('Reklam izinleri', 'Ad consent'), `<button class="btn sm" id="st-adc">${T('Yeniden seç', 'Choose again')}</button>`, T('Kişiselleştirilmiş reklam iznini yeniden seçersin; izin penceresi tekrar açılır.', 'Choose again whether ads may be personalised; the consent window opens again.')) : `<p class="muted sm">${T('Bu cihazda değiştirilecek bir reklam izni yok.', 'There is no ad consent to change on this device.')}</p>`)
        : inTR ? `<div class="set-row col"><span><b>${T('Kişiselleştirilmiş reklam', 'Personalized ads')}</b><small id="st-adc-now">${consent === 'yes' ? T('Şu an: izin verdin.', 'Now: allowed.') : consent === 'no' ? T('Şu an: kişiselleştirilmemiş reklam.', 'Now: non-personalized ads.') : T('Şu an: seçim yapılmadı (kişiselleştirilmemiş reklam).', 'Now: no choice yet (non-personalized ads).')}</small></span>
        <div class="row" role="group" aria-label="${T('Kişiselleştirilmiş reklam', 'Personalized ads')}"><button class="btn sm ${consent === 'no' || !consent ? 'on' : ''}" data-adc="no" aria-pressed="${consent !== 'yes'}">${T('Kişiselleştirme', 'Don\'t personalize')}</button><button class="btn sm ${consent === 'yes' ? 'on' : ''}" data-adc="yes" aria-pressed="${consent === 'yes'}">${T('İzin ver', 'Allow')}</button></div></div>
        <p class="muted sm">${T('Seçimin bir sonraki sayfa yüklemesinde tam uygulanır. İzin vermesen de reklam görürsün, ama ilgi alanına göre seçilmez.', 'Your choice fully applies on the next page load. Without permission you still see ads, but not interest-based ones.')}</p>`
        : `<p class="muted sm">${T('Bulunduğun bölgede reklam izni Google\'ın kendi onay penceresiyle sorulur (Avrupa ve İngiltere\'de); orada verdiğin seçim geçerlidir.', 'In your region ad consent is asked by Google\'s own consent window (in Europe and the UK); the choice you make there applies.')}</p>`}
        <p class="muted sm">${T('Reklamlar yalnız sakin sayfaların en altında görünür; ders, alıştırma ve sınav sırasında görünmez.', 'Ads only appear at the bottom of calm pages, never during lessons, practice or exams.')}</p>
        ${link('#premium', T('Reklamsız kullanım: Premium', 'Ad-free: Premium'))}`)}
    ${sec('hakkinda', `<p class="muted sm">Ronin Gakuen · 浪人学園 · ${T('JLPT N5\'ten N1\'e Japonca', 'Japanese from JLPT N5 to N1')}</p>
      ${link('#guide', T('Rehber: uygulama nasıl kullanılır', 'Guide: how to use the app'))}
      <button type="button" class="set-row st-link" data-feedback><span><b>${T('Geri bildirim gönder', 'Send feedback')}</b><small>${T('Hata, öneri, içerik yanlışı', 'Bug, idea, content error')}</small></span><span class="st-go" aria-hidden="true">›</span></button>
      ${link('#community', T('Topluluk', 'Community'), 'Discord')}
      ${A.shareApp ? `<button type="button" class="set-row st-link" id="st-share"><span><b>${T('Arkadaşına öner', 'Tell a friend')}</b><small>${A.account && A.account.user ? T('Bağlantınla katılan bir arkadaşın ilk dersi senin için özel bir çerçeve açar', 'A friend who joins with your link and takes their first lesson unlocks a special frame for you') : T('Uygulamanın bağlantısını paylaş', 'Share a link to the app')}</small></span><span class="st-go" aria-hidden="true">›</span></button>` : ''}
      ${A.rateOpen ? `<button type="button" class="set-row st-link" id="st-rate"><span><b>${T('Uygulamayı değerlendir', 'Rate the app')}</b><small>${T('Google Play\'de yıldız ve yorum: yeni öğrencilerin bizi bulmasına yardım eder', 'Stars and a review on Google Play help new learners find us')}</small></span><span class="st-go" aria-hidden="true">›</span></button>` : ''}
      ${link('terms.html#' + T('tr', 'en'), T('Kullanım koşulları', 'Terms of use'), '', true)}
      ${link('contact.html#' + T('tr', 'en'), T('İletişim, künye ve şikâyet', 'Contact, legal notice and complaints'), '', true)}
      <details class="set-more"><summary>${T('Kaynaklar ve lisanslar', 'Sources and licences')}</summary>
       <p class="muted sm">${T('Bu veriler açık lisanslıdır; lisansları kaynağın belirtilmesini istediği için hepsi burada tek yerde listelenir.', 'These datasets are openly licensed and their licences require attribution, so they are all listed here in one place.')}</p>
       <ul class="srclist sm">
        <li>${T('Kelime listeleri', 'Vocabulary lists')}: <a href="https://github.com/jamsinclair/open-anki-jlpt-decks" target="_blank" rel="noopener">Open Anki JLPT Decks</a> (MIT) · ${T('Jonathan Waller listelerine dayanır', 'based on Jonathan Waller lists')}</li>
        <li>${T('Kanji bilgisi ve okunuşlar', 'Kanji data and readings')}: <a href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project" target="_blank" rel="noopener">KANJIDIC2</a> (EDRDG, CC BY-SA 4.0)</li>
        <li>${T('Çizgi sırası ve kanji bileşenleri', 'Stroke order and kanji components')}: <a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener">KanjiVG</a> (Ulrich Apel, CC BY-SA 3.0)</li>
        <li>${T('Genel sözlük (destelerde arama)', 'General dictionary (deck search)')}: <a href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project" target="_blank" rel="noopener">JMdict</a> (EDRDG, CC BY-SA 4.0) · ${T('sıklık sırası', 'frequency ranks')}: <a href="https://github.com/stkhat/langle" target="_blank" rel="noopener">Langle</a>, <a href="https://github.com/hermitdave/FrequencyWords" target="_blank" rel="noopener">FrequencyWords</a> (CC BY-SA 4.0), Leipzig Corpora (CC BY 4.0), Tatoeba · ${T('veri dosyaları da CC BY-SA 4.0', 'data files are CC BY-SA 4.0 too')}</li>
        <li>${T('N4–N1 örnek cümleler', 'N4–N1 example sentences')}: <a href="https://tatoeba.org/" target="_blank" rel="noopener">Tatoeba</a> (CC BY 2.0 FR)</li>
        <li>${T('Sesler', 'Voices')}: ${esc(A.AUDIO_CREDIT || 'VOICEVOX')}</li>
        <li>${T('Sınav yapısı ve geçme puanları', 'Exam structure and pass marks')}: <a href="https://www.jlpt.jp/" target="_blank" rel="noopener">jlpt.jp</a></li>
       </ul>
       <p class="muted sm">${T('Dersler, açıklamalar, okuma ve dinleme metinleri ile Türkçe çeviriler bu uygulama için özgün olarak yazıldı. JLPT resmî kelime/kanji listesi yayımlamaz; bu uygulama resmî JLPT materyali değildir.', 'Lessons, explanations, reading and listening texts and translations are original to this app. JLPT publishes no official word/kanji lists; this is not official JLPT material.')}</p>
      </details>`)}
    </div></div></div>`;
  },
  bind() {
    const S = A.S.settings, saved = () => A.toast(T('Kaydedildi', 'Saved'));
    $('#st-ui').onchange = e => { S.ui = e.target.value; try { localStorage.setItem('rg-ui', e.target.value); } catch (er) { } A.save(); location.reload(); };
    $('#st-theme').onchange = e => { S.theme = e.target.value; A.save(); A.applyTheme && A.applyTheme(); };
    $('#st-fs').onchange = e => { S.fs = +e.target.value; A.save(); A.applyLook && A.applyLook(); };
    $$('input[name=min]').forEach(r => r.onchange = () => { S.minutes = +r.value; A.save(); saved(); });
    $('#furi').onchange = e => { S.furigana = e.target.checked; A.save(); document.body.classList.toggle('nofuri', !e.target.checked); };
    $('#st-mg').onchange = e => { S.masteryGoal = +e.target.value; A.save(); saved(); };
    $('#slowdef').onchange = e => { S.slow = e.target.checked; A.save(); };
    $('#st-sfx').onchange = e => { S.sfx = e.target.checked; A.save(); if (e.target.checked && A.sfx) A.sfx('ok'); };
    const pk = $('.st-packs'); if (pk) pk.addEventListener('toggle', () => { if (pk.open && !pk.dataset.l) { pk.dataset.l = 1; A.renderPacks && A.renderPacks($('#packs')); } });
    const saveRm = () => { S.remind = Object.assign(S.remind || {}, { time: $('#rm-time').value || '19:00', days: $$('.rm-day').filter(x => x.checked).map(x => x.value) }); A.save(); };
    $('#rm-ics').onclick = () => { saveRm(); if (!S.remind.days.length) { A.toast(T('En az bir gün seç', 'Pick at least one day')); return; } A.downloadIcs && A.downloadIcs(S.remind); };
    const rmSync = () => A.remindSet && A.remindSet({});
    $('#rm-time').onchange = () => { saveRm(); rmSync(); saved(); };
    { const hb = $('#rm-hab'); if (hb) hb.onclick = () => { $('#rm-time').value = hb.dataset.t; saveRm(); rmSync(); saved(); hb.parentElement.remove(); }; } $$('.rm-day').forEach(x => x.onchange = () => { saveRm(); rmSync(); });
    $('#rm-rev').onchange = e => { A.remindSet && A.remindSet({ rev: e.target.checked }); };
    $('#rm-stk').onchange = e => { A.remindSet && A.remindSet({ stk: e.target.checked }); };
    $('#rm-fst').onchange = e => { A.remindSet && A.remindSet({ fst: e.target.checked }); };
    $('#rm-test').onclick = async () => { if (!(A.remindTest && await A.remindTest())) A.toast(T('Bildirim gönderilemedi: izin yok ya da desteklenmiyor', 'Could not send: no permission or not supported')); };
    $('#rm-on').onchange = async e => {
      saveRm(); const on = e.target.checked;
      const ok = A.remindSet ? await A.remindSet({ on }) : false;
      if (!ok) e.target.checked = !!(S.remind && S.remind.on);
      const o = $('.rm-opts'); if (o) o.toggleAttribute('data-off', !e.target.checked);
      if (ok) A.toast(on ? T(`Hatırlatıcı açık: ${S.remind.time}`, `Reminders on: ${S.remind.time}`) : T('Hatırlatıcılar kapalı. Bildirim gelmeyecek.', 'Reminders off. No notifications.'));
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
    $('#st-lv').onchange = e => { if (A.setLevel) A.setLevel(e.target.value); };
    $('#st-rg').onchange = e => { S.reviewGoal = +e.target.value; A.save(); saved(); };
    $('#st-goal').onchange = e => { S.goal = e.target.value; A.save(); saved(); };
    $('#st-km').onchange = e => { S.kanaMode = e.target.value; A.save(); saved(); };
    { const ac = $('#st-adc'); if (ac) ac.onclick = () => { A.adsConsentReset && A.adsConsentReset(); }; }
    { const b = $('#st-share'); if (b) b.onclick = () => A.shareApp(); }
    { const b = $('#st-rate'); if (b) b.onclick = () => A.rateOpen(); }
    { const b = $('#st-stats'); if (b) b.onchange = e => { S.noStats = !e.target.checked; A.save(); A.toast(S.noStats ? T('Kapalı: bu cihazdan hiçbir sayaç gönderilmiyor', 'Off: no counts are sent from this device') : T('Açık: yalnız kimliksiz sayaçlar gider', 'On: only anonymous counts are sent')); }; }
    // profil görünürlüğü ve sıralamada görünme: herkese açık özet (pub) hemen yeniden yayımlanır
    const pubNow = async (msg, el) => { if (el) el.disabled = true; try { if (A.social && A.social.publish) await A.social.publish(true); A.toast(msg); } catch (e) { A.toast(T('Kaydedildi; bağlantı gelince iletilecek', 'Saved; it will be sent when you are online')); } if (el) el.disabled = false; };
    { const b = $('#st-pv'); if (b) b.onchange = e => { S.pv = e.target.value === 'f' ? 'f' : ''; A.save(); pubNow(S.pv ? T('Profilin artık yalnız arkadaşlarına açık', 'Your profile is now visible to friends only') : T('Profilin hesabı olan herkese açık', 'Your profile is visible to everyone with an account'), b); }; }
    { const b = $('#st-lb'); if (b) b.onchange = e => { S.lbHide = !e.target.checked; A.save(); pubNow(S.lbHide ? T('Sıralamada artık gizlisin', 'You are now hidden on the leaderboard') : T('Sıralamada görünüyorsun', 'You are visible on the leaderboard'), b); }; }
    $$('[data-adc]').forEach(b => b.onclick = () => {
      const v = b.dataset.adc; try { localStorage.setItem('rg-ad-consent', v); } catch (er) { }
      if (window.adsbygoogle) window.adsbygoogle.requestNonPersonalizedAds = v === 'yes' ? 0 : 1;
      $$('[data-adc]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      const n = $('#st-adc-now'); if (n) n.textContent = v === 'yes' ? T('Şu an: izin verdin.', 'Now: allowed.') : T('Şu an: kişiselleştirilmemiş reklam.', 'Now: non-personalized ads.');
      saved();
    });
    const lab = $('label[for=st-impf]'); if (lab) lab.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#st-impf').click(); } };
    // kategori dizini: bölüme kaydır (adres değişmez; geri tuşu sayfadan çıkar)
    $$('.st-idx button').forEach(a => a.onclick = e => { const t = document.getElementById('set-' + a.dataset.st); if (t) { t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches || S.calm ? 'auto' : 'smooth', block: 'start' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { $$('.st-idx button').forEach(a => a.classList.toggle('on', 'set-' + a.dataset.st === x.target.id)); } }), { rootMargin: '-20% 0px -70% 0px' });
      $$('.st-sec').forEach(x => io.observe(x));
    }
    $('#st-cel').onchange = e => { S.celebrate = e.target.checked; A.save(); };
    $('#st-calm').onchange = e => { S.calm = e.target.checked; A.save(); A.applyLook && A.applyLook(); };
    $('#st-hc').onchange = e => { S.hc = e.target.checked; A.save(); A.applyLook && A.applyLook(); };
    const dg = $('#dgo'); if (dg) dg.onclick = () => { const lv = A.lv(); lv.cur = +$('#dsel').value; lv.days[lv.cur] = lv.days[lv.cur] || { start: today(), b: {} }; A.save(); A.toast(T('Program günü değişti', 'Plan day changed')); location.hash = '#today'; };
    $('#st-keys').onclick = () => A.showKeys && A.showKeys();
    // tüm ilerlemeyi silme: ayrı onay penceresi, "anlıyorum" kutusu + SİL yazma; giriş yapmışsa hesaptaki kayıt da silinir
    $('#st-wipe').onclick = () => {
      const signed = !!(A.account && A.account.user), word = T('SİL', 'DELETE');
      const ok = v => String(v || '').trim().toLocaleUpperCase('tr').replace(/I/g, 'İ') === word.replace(/I/g, 'İ'); // "sil", "SIL", "SİL" hepsi geçer
      A.modal(`<div class="st-wipe-m"><h3>⚠️ ${T('Tüm ilerlemen kalıcı olarak silinecek', 'All your progress will be permanently deleted')}</h3>
        <p>${T('Şunlar silinir:', 'This deletes:')}</p>
        <ul class="sm"><li>${T('öğrendiğin kelime ve kanjiler, tekrar takvimi', 'learned words and kanji, review schedule')}</li><li>${T('geçtiğin dersler ve sınav sonuçları', 'passed lessons and exam results')}</li><li>${T('serin ve çalışma geçmişin', 'your streak and study history')}</li></ul>
        <p class="st-wipe-warn"><b>${T('Bu işlem geri alınamaz.', 'This cannot be undone.')}</b> ${signed ? T('Hesabındaki kayıt da silinir; diğer cihazların da sıfırlanır. Hesabın silinmez.', 'The copy in your account is deleted too and your other devices reset. Your account itself is not deleted.') : T('Silinen ilerleme geri getirilemez; ancak önceden indirdiğin bir yedek dosyasıyla geri yüklenebilir.', 'Deleted progress cannot be recovered, except from a backup file you downloaded beforehand.')}</p>
        <div class="row"><button class="btn sm" id="wp-exp">⬇ ${T('Önce yedek indir', 'Download a backup first')}</button></div>
        <label class="chk"><input type="checkbox" id="wp-ack"> ${T('Bunun geri alınamayacağını anlıyorum.', 'I understand this cannot be undone.')}</label>
        <label class="st-wipe-type"><span>${T(`Onaylamak için <b>${word}</b> yaz`, `Type <b>${word}</b> to confirm`)}</span><input type="text" id="wp-t" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
        <div class="row st-wipe-act"><button class="btn" id="wp-no">${T('Vazgeç', 'Cancel')}</button><button class="btn danger-solid" id="wp-go" disabled>🗑 ${T('Kalıcı olarak sil', 'Delete permanently')}</button></div></div>`);
      const m = document.getElementById('modal'), q = s => m.querySelector(s);
      const upd = () => { q('#wp-go').disabled = !(q('#wp-ack').checked && ok(q('#wp-t').value)); };
      q('#wp-ack').onchange = upd; q('#wp-t').oninput = upd;
      q('#wp-exp').onclick = () => $('#st-exp').click();
      q('#wp-no').onclick = () => q('.mclose').click();
      q('#wp-no').focus();
      q('#wp-go').onclick = async () => {
        if (q('#wp-go').disabled) return;
        q('#wp-go').disabled = true;
        const K = (A.storeKey && A.storeKey()) || 'jpn-defter-v1';
        try { localStorage.setItem(K + '-onceki', localStorage.getItem(K) || ''); } catch (e) { }
        // bellekteki durum da boşaltılır ve A.save() yeni zaman damgası verir: sayfa kapanırken eski ilerleme geri yazılamaz,
        // açılışta buluttaki eski kopya geri gelmez, giriş yapmışsa boş durum hesaba da yazılır
        A.S = A.migrate({ v: 2, settings: Object.assign({ minutes: 30, furigana: true, level: 'N5', levelAt: Date.now() }, { ui: S.ui, theme: S.theme, fs: S.fs }), items: {}, log: {}, tests: [], lv: {} });
        A.save(); try { await A.flushNow(); } catch (e) { }
        location.hash = '#today'; location.reload();
      };
    };
  }
};
})();
