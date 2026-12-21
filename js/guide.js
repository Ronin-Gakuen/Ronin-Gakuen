/* Ronin Gakuen — Rehber: uygulamanın kullanım kılavuzu (#guide; 2026-12-15 talimatı, bölüm 7).
   İlk kez açan biri her özelliği buradan öğrenebilsin. Yalnız uygulamada GERÇEKTEN olanı anlatır:
   ayrı güncellemeyle gelen sayfalar (Unvanlar, Sıralama) yalnız o dosyalar yüklüyse anlatılır.
   Tanıtım turu (A.showTour) ve eski çalışma önerisi kartları (A.guideTips) js/kanjiguide.js'de. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $$ = s => [...document.querySelectorAll(s)];
const go = (href, t) => `<a class="btn sm" href="${href}">${t} →</a>`;

function sections() {
  const titles = !!A.titleCard, league = !!A.lgSync;
  return [
    ['basla', '始', T('İlk adım', 'First steps'), `
      <p>${T('Hiç Japonca bilmiyorsan <b>N5</b> ile ve hiragana–katakana ile başla. Biraz biliyorsan önce <b>Seviye tespiti</b>ni yap (5–20 dk): hangi seviyeden devam edeceğini söyler.', 'If you know no Japanese, start with <b>N5</b> and hiragana–katakana. If you know some, take the <b>Placement test</b> first (5–20 min): it tells you which level to continue from.')}</p>
      <p>${T('Sonra her gün <b>Bugün</b> sayfasını aç ve oradaki ilk işi yap. Ne çalışacağını düşünmene gerek yok; sıradaki adımı uygulama seçer.', 'Then open <b>Today</b> every day and do the first task there. You do not need to plan; the app picks the next step.')}</p>
      <div class="row">${go('#today', T('Bugün', 'Today'))}${go('#placement', T('Seviye tespiti', 'Placement test'))}${go('#kana', 'Kana')}</div>`],
    ['gezinme', '道', T('Menüde yolunu bulmak', 'Finding your way'), `
      <p>${T('Uygulama yedi ana bölümden oluşur:', 'The app has seven main areas:')}</p>
      <ul class="rh-list">
        <li><b>${T('Bugün', 'Today')}</b>: ${T('günün planı, bekleyen tekrarlar ve sıradaki adım.', 'today\'s plan, due reviews and the next step.')}</li>
        <li><b>${T('Yolculuk', 'Journey')}</b>: ${T('seviyenin adım adım öğrenme yolu ve Kitsune\'nin Yolu hikâye kitabı.', 'the step-by-step learning path of your level, and The Way of the Kitsune story book.')}</li>
        <li><b>${T('Öğren', 'Learn')}</b>: ${T('Program, Dersler, Kana, Kanji, Kelime, Okuma, Dinleme.', 'Plan, Lessons, Kana, Kanji, Vocabulary, Reading, Listening.')}</li>
        <li><b>${T('Sınavlar', 'Exams')}</b>: ${T('haftalık sınavlar, deneme sınavı, seviye ve kana tespiti.', 'weekly exams, mock exam, placement and kana check.')}</li>
        <li><b>${T('Topluluk', 'Community')}</b>: ${T('arkadaşlar', 'friends')}${league ? T(', sıralama', ', leaderboard') : ''} ${T('ve Discord.', 'and Discord.')}</li>
        <li><b>${T('Profil', 'Profile')}</b>: ${T('profilin, ilerleme', 'your profile, progress')}${titles ? T(', unvanlar', ', titles') : ''} ${T('ve başarımlar.', 'and achievements.')}</li>
        <li><b>${T('Ayarlar', 'Settings')}</b>: ${T('hesap, görünüm, ses, bildirim, erişilebilirlik ve dil.', 'account, appearance, sound, notifications, accessibility and language.')}</li>
      </ul>
      <p>${T('Bir bölümün alt sayfaları, sayfanın üstündeki yuvarlak düğmelerde (masaüstünde soldaki menüde) durur.', 'An area\'s pages are in the round buttons at the top of the page (in the left menu on desktop).')}</p>`],
    ['ekran', '画', T('Telefon, tablet ve bilgisayarda', 'On phone, tablet and computer'), `
      <div class="rh-dev">
        <div><b>📱 ${T('Telefon', 'Phone')}</b><p>${T('Altta beş düğme: Bugün, Yolculuk, Öğren, Sınavlar ve <b>Daha fazla</b>. Profil, Topluluk, Ayarlar, Rehber ve Premium "Daha fazla"nın içinde.', 'Five buttons at the bottom: Today, Journey, Learn, Exams and <b>More</b>. Profile, Community, Settings, Guide and Premium are inside "More".')}</p></div>
        <div><b>📟 ${T('Tablet', 'Tablet')}</b><p>${T('Yedi ana bölüm üstte yan yana; sayfalar iki sütun kullanır.', 'The seven areas sit side by side at the top; pages use two columns.')}</p></div>
        <div><b>💻 ${T('Bilgisayar', 'Computer')}</b><p>${T('Solda menü; bölüm adının yanındaki ok alt sayfaları açar. En alttaki "Menüyü daralt" menüyü simgelere indirir. Sorularda klavye kısayolları çalışır.', 'A menu on the left; the arrow next to an area opens its pages. "Collapse menu" at the bottom shrinks it to icons. Keyboard shortcuts work in quizzes.')}</p></div>
      </div>
      <p>${T('Soru çözerken menü telefonda gizlenir ki dikkatin dağılmasın; bitince geri gelir.', 'On phones the menu hides while you answer questions, and comes back when you finish.')}</p>`],
    ['jlpt', '級', T('JLPT seviyeleri', 'JLPT levels'), `
      <p>${T('JLPT (Japonca Yeterlilik Sınavı) beş seviyedir: <b>N5</b> en kolay, <b>N1</b> en zor. Uygulama beşini de içerir.', 'The JLPT (Japanese-Language Proficiency Test) has five levels: <b>N5</b> is the easiest, <b>N1</b> the hardest. The app covers all five.')}</p>
      <p>${T('Çalıştığın seviyeyi üst çubuktaki <b>N5 ▾</b> düğmesinden ya da Ayarlar → Öğrenme tercihleri\'nden değiştirirsin; Bugün, Öğren ve Sınavlar o seviyeye geçer. Diğer seviyelerdeki ilerlemen silinmez.', 'Change your level with the <b>N5 ▾</b> button in the top bar or Settings → Learning; Today, Learn and Exams switch to it. Progress on other levels is kept.')}</p>
      <p>${T('Her seviyenin kelime, kanji ve dil bilgisi listesini tek sayfada görmek (ya da yazdırmak) istersen:', 'To see (or print) every level\'s vocabulary, kanji and grammar list on one page:')} <a href="${T('/jlpt/', '/en/jlpt/')}">${T('JLPT listeleri', 'JLPT lists')}</a></p>
      <p class="muted sm">${T('Buradaki sınavlar ve seviye değerlendirmeleri uygulamanın kendi ölçüsüdür; resmî JLPT sonucu değildir.', 'Exams and level checks here are the app\'s own; they are not official JLPT results.')}</p>`],
    ['yolculuk', '旅', T("Yolculuk ve Kitsune'nin Yolu: fark ne?", "Journey vs. The Way of the Kitsune: what is the difference?"), `
      <div class="rh-dev">
        <div><b>⛩ ${T('Yolculuk (öğrenme yolu)', 'Journey (learning path)')}</b><p>${T('Seçili seviyenin <b>ana müfredatı</b>: üniteler sırayla dersleri, kelime ve kanjileri, okuma ve dinlemeyi ve ünite sınavlarını gösterir. İlerlemen burada ölçülür.', 'The <b>main curriculum</b> of your level: units show lessons, words and kanji, reading, listening and unit exams in order. This is where your progress is measured.')}</p></div>
        <div><b>🦊 ${T("Kitsune'nin Yolu", "The Way of the Kitsune")}</b><p>${T('<b>İsteğe bağlı bir hikâye kitabı</b>. Bölümler N5\'ten N1\'e zorlaşır ve o seviyede ilerledikçe açılır. Furigana, cümle cümle çeviri, karakter sesleri ve sorular vardır. Müfredatın yerine geçmez; okuma keyfi ve pekiştirme içindir.', 'An <b>optional story book</b>. Chapters get harder from N5 to N1 and open as you progress in that level. It has furigana, sentence translations, character voices and questions. It does not replace the curriculum; it is for reading practice and fun.')}</p></div>
      </div>
      <div class="row">${go('#journey', T('Yolculuk', 'Journey'))}${go('#stories', T("Kitsune'nin Yolu", "The Way of the Kitsune"))}</div>`],
    ['araclar', '具', T('Öğrenme araçları', 'Learning tools'), `
      <ul class="rh-list">
        <li><b>${T('Program', 'Plan')}</b>: ${T('gün gün çalışma planı. N5\'te 12 hafta; diğer seviyelerin de kendi programı var.', 'a day-by-day plan. N5 has 12 weeks; other levels have their own plan.')}</li>
        <li><b>${T('Dersler', 'Lessons')}</b>: ${T('dil bilgisi konusu, örnek cümleler ve sonunda mini sınav.', 'a grammar topic, example sentences and a mini quiz at the end.')}</li>
        <li><b>Kana</b>: ${T('hiragana ve katakana tabloları, alıştırma ve kana tespiti.', 'hiragana and katakana charts, drills and the kana check.')}</li>
        <li><b>Kanji</b>: ${T('çizgi sırası animasyonu, okunuşlar, radikaller, yazma alıştırması ve "Kendini dene" sınavları.', 'stroke-order animation, readings, radicals, writing practice and "Test yourself" quizzes.')}</li>
        <li><b>${T('Kelime', 'Vocabulary')}</b>: ${T('kartlar ve farklı alıştırma türleriyle yeni kelime ve tekrar.', 'cards and several exercise types for new words and review.')}</li>
        <li><b>${T('Okuma', 'Reading')}</b>: ${T('kısa metinler; kanjili bir sözcüğe dokununca anlamı çıkar; çeviri ve sorular.', 'short texts; tap a kanji word to see its meaning; translation and questions.')}</li>
        <li><b>${T('Dinleme', 'Listening')}</b>: ${T('dikte, anlama, cevap seçme ve gölge okuma (duyduğunu tekrar etme).', 'dictation, comprehension, choosing a reply and shadowing.')}</li>
      </ul>
      <p>${T('Hepsi aynı ilerlemeye yazar. <b>Öğren</b> sayfası her aracın ne kadarını bitirdiğini gösterir.', 'All of them feed the same progress. The <b>Learn</b> page shows how much of each you have done.')}</p>
      <div class="row">${go('#learn', T('Öğren', 'Learn'))}</div>`],
    ['tekrar', '復', T('Tekrar sistemi', 'Spaced repetition'), `
      <p>${T('Öğrendiğin her kelime ve kanji, unutmaya başlayacağın zamanda yeniden sorulur. Doğru bildikçe aralık uzar, yanlışta kısalır ve ilerleme biraz geri gider.', 'Every word and kanji you learn comes back just as you are about to forget it. The gap grows when you are right and shrinks when you are wrong, and progress drops a little.')}</p>
      <p>${T('Bir öğe, farklı günlerde belirli sayıda doğru cevaplanınca <b>öğrenildi (%100)</b> olur. Bu sayıyı Ayarlar → Öğrenme tercihleri\'nden (5, 10 ya da 20) seçersin. Bekleyen tekrarlar Bugün sayfasında en üstte durur.', 'An item becomes <b>learned (100%)</b> after a set number of correct answers on different days. Pick that number (5, 10 or 20) in Settings → Learning. Due reviews sit at the top of Today.')}</p>`],
    ['sinav', '試', T('Sınavlar', 'Exams'), `
      <ul class="rh-list">
        <li><b>${T('Mini sınavlar', 'Mini quizzes')}</b>: ${T('her dersin sonunda.', 'at the end of each lesson.')}</li>
        <li><b>${T('Haftalık sınavlar', 'Weekly exams')}</b> (N5): ${T('o haftanın kelime, kanji, dil bilgisi, okuma ve dinlemesi; geçmek için toplam eşik ve her alanda en az %50.', 'that week\'s vocabulary, kanji, grammar, reading and listening; you need the total pass mark and at least 50% in each area.')}</li>
        <li><b>${T('Deneme sınavı', 'Mock exam')}</b>: ${T('JLPT yapısında bölümler; istersen süreli. Sonunda bölüm bölüm sonuç ve yanlışların açıklaması.', 'JLPT-style sections, optionally timed. At the end, results by section and explanations of mistakes.')}</li>
        <li><b>${T('Seviye tespiti', 'Placement test')}</b>: ${T('N5\'ten başlayıp bildikçe zorlaşır ve tahmini seviyeni söyler.', 'starts at N5, gets harder as you answer correctly and estimates your level.')}</li>
        <li><b>${T('Kana tespiti', 'Kana check')}</b>: ${T('bilmediğin hiragana/katakanayı bulur.', 'finds the hiragana/katakana you do not know.')}</li>
      </ul>
      <div class="row">${go('#exams', T('Sınavlar', 'Exams'))}</div>`],
    ['profil', '己', T('Profil, başarımlar ve topluluk', 'Profile, achievements and community'), `
      <ul class="rh-list">
        <li><b>${T('Profil', 'Profile')}</b>: ${T('avatarın, serin ve özetin. Profilini kimlerin görebileceğini profil sayfasındaki gizlilik bölümünden seçersin.', 'your avatar, streak and summary. Choose who can see it in the privacy part of the profile page.')}</li>
        <li><b>${T('İlerleme', 'Progress')}</b>: ${T('seviyelerdeki ilerlemen, çalışma geçmişin ve verilerin (yedek).', 'your progress per level, study history and data (backup).')}</li>
        ${titles ? `<li><b>${T('Unvanlar', 'Titles')}</b>: ${T('öğrenme yolculuğundaki kimliğin; seviye yeterliliği ve gerçek çalışma günleriyle kazanılır.', 'your identity on the learning path, earned with level proficiency and real study days.')}</li>` : ''}
        <li><b>${T('Başarımlar', 'Achievements')}</b>: ${T('ilk ders, seri, kanji sayısı gibi belirli işlerin ödülü. Başarımlar sayfası en yakın olanları ilerleme çubuğuyla gösterir.', 'rewards for milestones such as a first lesson, a streak or a kanji count. The Achievements page shows the closest ones with a progress bar.')}</li>
        <li><b>${T('Arkadaşlar', 'Friends')}</b>: ${T('kullanıcı adıyla arkadaş ekleme ve birlikte seri. Hesap gerekir.', 'add friends by username and keep a streak together. Needs an account.')}</li>
        ${league ? `<li><b>${T('Sıralama', 'Leaderboard')}</b>: ${T('haftalık ve tüm zamanlar sıralaması. Sıralamada görünmek istemezsen orada kapatabilirsin.', 'weekly and all-time boards. You can turn off appearing there.')}</li>` : ''}
        <li><b>Discord</b>: ${T('Topluluk → Discord sayfasında sunucu bağlantısı.', 'the server link on Community → Discord.')}</li>
      </ul>
      <div class="row">${go('#profile', T('Profil', 'Profile'))}${go('#achievements', T('Başarımlar', 'Achievements'))}${go('#social', T('Topluluk', 'Community'))}</div>`],
    ['misafir', '客', T('Misafir olarak kullanmak', 'Using it as a guest'), `
      <p>${T('Hesap açmadan bütün dersleri, alıştırmaları ve sınavları kullanabilirsin. İlerlemen yalnız bu tarayıcıda saklanır; tarayıcı verisini silersen kaybolur.', 'Without an account you can use every lesson, exercise and exam. Your progress stays only in this browser; clearing browser data deletes it.')}</p>
      <p>${T('Korumak için Ayarlar → Hesap\'tan <b>yedek indir</b> ya da sonra <b>giriş yap</b>: giriş yaparken bu cihazdaki ilerlemeyi hesabına aktarmak isteyip istemediğin sorulur. Arkadaşlar ve herkese açık profil hesap ister. Geri bildirimi misafir olarak da gönderebilirsin.', 'To keep it, <b>download a backup</b> in Settings → Account, or <b>sign in</b> later: you will be asked whether to move this device\'s progress to your account. Friends and a public profile need an account. You can send feedback as a guest too.')}</p>
      <div class="row">${go('#settings', T('Ayarlar', 'Settings'))}${go('#login', T('Giriş yap', 'Sign in'))}</div>`],
    ['yardim', '助', T('Kolaylıklar ve yardım', 'Helpers and help'), `
      <ul class="rh-list">
        <li><b>Furigana</b>: ${T('kanjilerin üstündeki okunuş; üst çubuktaki <ruby>字<rt>じ</rt></ruby> düğmesi her sayfada açıp kapatır.', 'the reading above kanji; the <ruby>字<rt>じ</rt></ruby> button in the top bar toggles it on any page.')}</li>
        <li><b>${T('Ses', 'Audio')}</b>: ${T('🔊 düğmeleri Japoncayı okur. Ayarlar → Ses\'te yavaş telaffuz ve internetsiz ses paketleri var.', '🔊 buttons read Japanese aloud. Settings → Sound has slow speech and offline audio packs.')}</li>
        <li><b>${T('Erişilebilirlik', 'Accessibility')}</b>: ${T('Ayarlar\'da yazı boyutu, yüksek kontrast ve hareketleri azaltma.', 'text size, high contrast and reduced motion in Settings.')}</li>
        <li><b>${T('Geri bildirim', 'Feedback')}</b>: ${T('hata ya da öneri için telefonda sayfanın altındaki, bilgisayarda sağ alttaki 💬 düğmesi. Hangi sayfada olduğun kendiliğinden eklenir.', 'for a bug or idea use the button at the bottom of the page on phones, or 💬 at the bottom right on computers. The page you are on is added automatically.')}</li>
      </ul>`]
  ];
}

V.rehber = {
  html() {
    const S = sections();
    return `<div class="pg pg-set2 pg-guide2">
    <section class="hero"><div><div class="lvl-tag">案内 · ${T('Rehber', 'Guide')}</div><h2>${T('Ronin Gakuen nasıl kullanılır?', 'How to use Ronin Gakuen')}</h2>
      <p class="lead">${T('Uygulamanın bütün bölümleri tek sayfada. Kaybolursan buraya dön; her bölümden ilgili sayfaya gidebilirsin.', 'Every part of the app on one page. If you get lost, come back here; each section links to the right page.')}</p>
      <div class="row hero-acts"><button class="btn pri" id="rh-tour">${T('Kısa tanıtım turu', 'Short tour')}</button><a class="btn" href="#today">${T('Bugün\'e git', 'Go to Today')}</a></div></div></section>
    <div class="st-wrap"><nav class="st-idx" aria-label="${T('Rehber bölümleri', 'Guide sections')}"><ul>${S.map(([k, ic, t]) => `<li><button type="button" data-st="${k}"><span class="jp" lang="ja" aria-hidden="true">${ic}</span>${t}</button></li>`).join('')}</ul></nav>
    <div class="st-body">${S.map(([k, ic, t, body]) => `<section class="card st-sec rh-sec" id="set-${k}" aria-labelledby="rh-${k}"><h3 id="rh-${k}"><span class="st-ic jp" lang="ja" aria-hidden="true">${ic}</span>${t}</h3>${body}</section>`).join('')}
    ${A.guideTips ? `<div class="rh-tips">${A.guideTips()}</div>` : ''}</div></div></div>`;
  },
  bind() {
    const t = document.getElementById('rh-tour'); if (t) t.onclick = () => A.showTour && A.showTour(0);
    const calm = () => (A.S.settings && A.S.settings.calm) || matchMedia('(prefers-reduced-motion: reduce)').matches;
    $$('.st-idx button').forEach(b => b.onclick = () => { const s = document.getElementById('set-' + b.dataset.st); if (s) { s.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); s.setAttribute('tabindex', '-1'); s.focus({ preventScroll: true }); } });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) $$('.st-idx button').forEach(b => b.classList.toggle('on', 'set-' + b.dataset.st === x.target.id)); }), { rootMargin: '-20% 0px -70% 0px' });
      $$('.rh-sec').forEach(x => io.observe(x));
    }
  }
};
// Uygulama ilk rotayı bu dosya yüklenmeden çizebilir: doğrudan #guide ile açıldıysa yeniden çiz
const again = () => { try { if (A.rt((location.hash || '').slice(1)) === 'rehber' && !document.querySelector('#view .pg-guide2') && !A.sess) A.route(); } catch (e) { } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(again, 0)); else setTimeout(again, 0);
})();
