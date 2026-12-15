/* Ronin Gakuen — Discord topluluğu (Faz 7).
   Bağlantı: Ronin Kitsune sunucusunun süresiz davet bağlantısı (Discord çalışmasında doğrulandı, #welcome kanalına açılır).
   Açılır pencere yok: topluluk kendi sayfasında (#community), menüde, Arkadaşlar / Profil / Rehber sayfalarının altında
   küçük bir kart olarak durur. Kart yalnız bağlantıdır; hiçbir veri gönderilmez. */
(function () {
'use strict';
const A = window.APP, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const INVITE = 'https://discord.gg/twDwBMMAqx';
A.DISCORD_INVITE = INVITE;
// Discord logosu yerine nötr bir konuşma simgesi (marka logosu kullanılmaz)
const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
const PERKS = () => [
  ['字', T('Günün kanjisi, kelimesi ve cümlesi', 'Kanji, word and sentence of the day'), T('Her sabah otomatik paylaşılır; pazar günleri haftalık quiz.', 'Posted every morning; a weekly quiz on Sundays.')],
  ['問', T('Soru sor, yardım al', 'Ask questions, get help'), T('Seviye etiketli (N5–N1) yardım forumu.', 'Help forum tagged by level (N5–N1).')],
  ['友', T('Çalışma arkadaşı bul', 'Find study partners'), T('Birlikte çalışma, sesli dojo odası, dil değişimi.', 'Study together, voice dojo, language exchange.')],
  ['TR', T('Türkçe ve İngilizce kanallar', 'Turkish and English channels'), T('Kendi dilinde sohbet ve kaynaklar.', 'Chat and resources in your language.')],
  ['祭', T('Etkinlikler ve kültür', 'Events and culture'), T('Haftalık görevler, anime, müzik, Japon kültürü sohbetleri.', 'Weekly challenges, anime, music and culture chats.')]
];
const joinBtn = (cls) => `<a class="btn ${cls || 'pri'} cm-join" href="${INVITE}" target="_blank" rel="noopener noreferrer">${ICON}<span>${T("Discord'a katıl", 'Join on Discord')}</span></a>`;
// küçük kart: diğer sayfaların altına
A.communityCard = () => `<section class="card cm-card" aria-label="${T('Topluluk', 'Community')}">
  <div class="cm-kon">${A.mascot ? A.mascot('cheer', 56) : ''}</div>
  <div class="cm-body"><b>${T('Ronin Kitsune topluluğu', 'Ronin Kitsune community')}</b>
   <p>${T('Japonca öğrenen diğer öğrencilerle tanış, takıldığın yeri sor, günün kanjisine katıl.', 'Meet other learners, ask where you are stuck, join the kanji of the day.')}</p>
   <div class="cm-acts">${joinBtn('sm pri')}<a class="btn sm ghost" href="#community">${T('Neler var?', "What's there?")}</a></div></div></section>`;
// tam sayfa
V.community = {
  html() {
    return `<section class="cm-hero">
     <div class="cm-hero-t"><div class="lvl-tag">Discord · ${T('ücretsiz', 'free')}</div><h2>${T('Ronin Kitsune topluluğu', 'Ronin Kitsune community')}</h2>
      <p class="lead">${T('Japonca tek başına öğrenilmez. Ronin Gakuen öğrencilerinin buluştuğu Discord sunucusunda soru sorabilir, çalışma arkadaşı bulabilir ve her gün küçük bir adımla motivasyonunu koruyabilirsin.', "Japanese isn't learned alone. On the Discord server where Ronin Gakuen learners meet, you can ask questions, find study partners and keep your motivation with a small step every day.")}</p>
      <div class="cm-acts">${joinBtn('pri')}</div></div>
     <div class="cm-hero-kon">${A.mascot ? A.mascot('cheer', 112) : ''}<span class="cm-bubble">${T('Gel, birlikte çalışalım!', "Come, let's study together!")}</span></div></section>
    <ul class="cm-perks">${PERKS().map(([k, t, d]) => `<li><span class="cm-seal jp" aria-hidden="true">${k}</span><span><b>${t}</b><small>${d}</small></span></li>`).join('')}</ul>
    <div class="card fill cm-note"><p class="sm">${T('Discord ayrı bir uygulamadır; katılmak için Discord hesabı gerekir. Ronin Gakuen hesabınla bağlantılı değildir ve uygulamadan Discord\'a hiçbir bilgi gönderilmez. Sunucu kurallarına uymayan davranışları sunucudaki moderatörlere bildirebilirsin.', 'Discord is a separate app and needs a Discord account. It is not linked to your Ronin Gakuen account and the app sends nothing to Discord. You can report rule-breaking behaviour to the server moderators.')}</p></div>`;
  }
};
// Arkadaşlar, Profil ve Rehber sayfalarının sonuna kart
const addTo = name => { const v = V[name]; if (!v || v._cm) return; const h0 = v.html; v.html = function (a) { const h = h0.call(this, a); return typeof h === 'string' ? h + A.communityCard() : h; }; v._cm = true; };
const wrapAll = () => ['sosyal', 'profil', 'rehber'].forEach(addTo);
wrapAll();
// sayfa doğrudan #community ile açıldıysa: ilk yönlendirme bu dosya yüklenmeden yapılmış olabilir
if (A.rt && A.rt((location.hash || '').slice(1)) === 'community' && A.route) { try { A.route(); } catch (e) { } }
// hesap modülü Arkadaşlar görünümünü sonradan tanımlayabilir
window.addEventListener('rg-auth-ready', wrapAll);
window.addEventListener('hashchange', wrapAll, true);
})();
