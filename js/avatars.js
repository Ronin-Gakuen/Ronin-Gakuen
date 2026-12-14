/* Ronin Gakuen — Kitsune'nin Yolu karakter avatarları (Faz 6).
   Yalnız hikâyede gerçekten geçen karakterler (data/story.js konuşmacıları). Çizimler bu proje için yapılmış özgün,
   basit SVG portrelerdir (dış kaynak yok, lisans sorunu yok).
   Açılma: karakterin ilk göründüğü bölüm okununca (A.S.story[bölüm] kaydı). Kon herkese açık (varsayılan).
   Kayıt: seçim A.S.prof.av alanında durur (eski kanji mühürleriyle aynı alan; giriş yapınca ilerlemeyle eşitlenir,
   misafirde cihazda kalır). Eski değerler (kitsune, tanuki …) aynen çalışmaya devam eder. */
(function () {
'use strict';
const A = window.APP;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const K = '#2b2118'; // çizgi rengi
const eyes = (y = 36, dx = 9, r = 2.6) => `<circle cx="${32 - dx}" cy="${y}" r="${r}" fill="${K}"/><circle cx="${32 + dx}" cy="${y}" r="${r}" fill="${K}"/>`;
const foxHead = (fur, inner, cheek, extra = '') => `
  <path d="M14 30 L12 10 L26 20 Z" fill="${fur}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M50 30 L52 10 L38 20 Z" fill="${fur}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M16 22 L15 14 L22 19 Z" fill="${inner}"/><path d="M48 22 L49 14 L42 19 Z" fill="${inner}"/>
  <path d="M12 32 Q14 20 32 19 Q50 20 52 32 Q52 46 32 54 Q12 46 12 32 Z" fill="${fur}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M18 38 Q24 48 32 50 Q40 48 46 38 Q40 42 32 42 Q24 42 18 38 Z" fill="${cheek}"/>
  ${extra}`;
// [id, bölüm (açan), arka plan rengi, ad TR, ad EN, japonca, svg gövdesi]
const CH = [
  ['c-kon', null, '#fbe3cf', 'Kon', 'Kon', 'コン', foxHead('#e8743b', '#fbe3cf', '#fff6ee',
    `${eyes(35)}<path d="M29 43 L32 46 L35 43 Z" fill="${K}"/><path d="M14 27 Q32 22 50 27" stroke="#d23a2b" stroke-width="4" fill="none"/>`)],
  ['c-kurogane', 's01', '#d9dce6', 'Kurogane Sensei', 'Kurogane Sensei', '黒金先生', foxHead('#2f3340', '#5b6070', '#8c92a3',
    `<path d="M21 35 h6 M37 35 h6" stroke="#f2c14e" stroke-width="2.6" stroke-linecap="round"/><path d="M29 43 L32 46 L35 43 Z" fill="#f2c14e"/><path d="M26 49 Q32 53 38 49" stroke="#d9dce6" stroke-width="2" fill="none"/>`)],
  ['c-karakasa', 's02', '#f3e1e7', 'Karakasa', 'Karakasa', 'カラカサ', `
    <path d="M8 34 Q32 4 56 34 Q50 30 44 34 Q38 30 32 34 Q26 30 20 34 Q14 30 8 34 Z" fill="#b8455e" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M32 9 V34 M20 34 Q26 16 32 9 M44 34 Q38 16 32 9" stroke="#e48aa0" stroke-width="1.5" fill="none"/>
    <circle cx="32" cy="26" r="6" fill="#fff" stroke="${K}" stroke-width="2"/><circle cx="32" cy="26" r="2.6" fill="${K}"/>
    <path d="M32 34 V56" stroke="#8a5a3c" stroke-width="3" stroke-linecap="round"/><path d="M27 37 Q32 46 37 37" fill="#e0525f" stroke="${K}" stroke-width="1.6"/>`],
  ['c-ponta', 's03', '#efe3d2', 'Ponta', 'Ponta', 'ポンタ', `
    <circle cx="17" cy="18" r="7" fill="#7a5a3a" stroke="${K}" stroke-width="2"/><circle cx="47" cy="18" r="7" fill="#7a5a3a" stroke="${K}" stroke-width="2"/>
    <ellipse cx="32" cy="36" rx="21" ry="19" fill="#9b7650" stroke="${K}" stroke-width="2"/>
    <path d="M15 34 Q22 27 29 34 Q22 41 15 34 Z M35 34 Q42 27 49 34 Q42 41 35 34 Z" fill="#4a3624"/>
    <circle cx="23" cy="34" r="2.4" fill="#fff"/><circle cx="41" cy="34" r="2.4" fill="#fff"/>
    <ellipse cx="32" cy="45" rx="9" ry="7" fill="#efe3d2"/><ellipse cx="32" cy="42" rx="3" ry="2.2" fill="${K}"/><path d="M29 47 Q32 49 35 47" stroke="${K}" stroke-width="1.6" fill="none"/>`],
  ['c-kage', 's04', '#e4e2ee', 'Kage', 'Kage', 'カゲ', `
    <path d="M12 52 Q8 30 18 18 Q32 4 46 18 Q56 30 52 52 Q47 46 42 52 Q37 46 32 52 Q27 46 22 52 Q17 46 12 52 Z" fill="#1d1b2a"/>
    <circle cx="44" cy="12" r="2" fill="#1d1b2a"/><circle cx="50" cy="20" r="1.4" fill="#1d1b2a"/>
    <ellipse cx="25" cy="32" rx="4" ry="5" fill="#fff"/><ellipse cx="39" cy="32" rx="4" ry="5" fill="#fff"/>
    <circle cx="26" cy="33" r="1.8" fill="#1d1b2a"/><circle cx="40" cy="33" r="1.8" fill="#1d1b2a"/>`],
  ['c-sarujii', 's06', '#eadfcf', 'Saru-jii', 'Saru-jii', 'サルじい', `
    <circle cx="12" cy="32" r="6" fill="#c98f8a" stroke="${K}" stroke-width="2"/><circle cx="52" cy="32" r="6" fill="#c98f8a" stroke="${K}" stroke-width="2"/>
    <circle cx="32" cy="30" r="19" fill="#8a6447" stroke="${K}" stroke-width="2"/>
    <path d="M20 30 Q20 20 32 22 Q44 20 44 30 Q44 42 32 44 Q20 42 20 30 Z" fill="#e8b4a8"/>
    <path d="M24 30 h5 M35 30 h5" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/><path d="M22 25 h8 M34 25 h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M30 35 h4" stroke="${K}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M22 40 Q24 56 32 58 Q40 56 42 40 Q37 44 32 44 Q27 44 22 40 Z" fill="#fafafa" stroke="${K}" stroke-width="1.6"/>`],
  ['c-yuki', 's07', '#e3eef7', 'Yuki', 'Yuki', 'ユキ', `
    <path d="M12 40 Q10 14 32 12 Q54 14 52 40 L52 54 L12 54 Z" fill="#1f2a44"/>
    <ellipse cx="32" cy="36" rx="15" ry="17" fill="#f4f7fb" stroke="${K}" stroke-width="1.8"/>
    <path d="M17 30 Q20 16 32 17 Q44 16 47 30 Q40 22 32 24 Q24 22 17 30 Z" fill="#1f2a44"/>
    <path d="M24 37 q3 -2.5 6 0 M34 37 q3 -2.5 6 0" stroke="${K}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M30 45 Q32 46.5 34 45" stroke="#c0596b" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <g stroke="#7cb6e8" stroke-width="1.6" stroke-linecap="round"><path d="M46 14 v10 M41 19 h10 M42.5 15.5 l7 7 M49.5 15.5 l-7 7"/></g>`],
  ['c-gonbe', 's08', '#f6dcd6', 'Gonbe', 'Gonbe', 'ゴンベ', `
    <path d="M20 20 L16 6 L27 16 Z M44 20 L48 6 L37 16 Z" fill="#f4e7c8" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M12 34 Q12 15 32 15 Q52 15 52 34 Q52 52 32 56 Q12 52 12 34 Z" fill="#d6453a" stroke="${K}" stroke-width="2"/>
    <path d="M17 24 Q32 18 47 24 Q40 20 32 21 Q24 20 17 24 Z" fill="#2b2118"/>
    <path d="M20 31 l9 3 M44 31 l-9 3" stroke="${K}" stroke-width="2.6" stroke-linecap="round"/>${eyes(37, 9, 2.4)}
    <path d="M22 46 Q32 52 42 46" stroke="${K}" stroke-width="2" fill="none"/><path d="M25 46.5 l2 4 2 -3 M39 46.5 l-2 4 -2 -3" fill="#fff" stroke="${K}" stroke-width="1.2"/>`],
  ['c-usagi', 's09', '#ece7f4', 'Usagi', 'Usagi', 'ウサギ', `
    <path d="M22 30 Q16 6 22 4 Q28 6 28 28 Z M42 30 Q48 6 42 4 Q36 6 36 28 Z" fill="#fbfbfd" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M23 26 Q20 10 22.5 8 Q25 10 25.5 26 Z M41 26 Q44 10 41.5 8 Q39 10 38.5 26 Z" fill="#f3b8c4"/>
    <ellipse cx="32" cy="40" rx="18" ry="15" fill="#fbfbfd" stroke="${K}" stroke-width="2"/>${eyes(39, 8, 2.4)}
    <path d="M30 45 L32 47 L34 45 Z" fill="#e48aa0"/><path d="M32 47 v2 M32 49 q-3 2 -5 0 M32 49 q3 2 5 0" stroke="${K}" stroke-width="1.4" fill="none"/>
    <circle cx="20" cy="45" r="3" fill="#f6cdd6"/><circle cx="44" cy="45" r="3" fill="#f6cdd6"/>`],
  ['c-kitsunebaba', 's10', '#ece6dc', 'Kitsune-baba', 'Kitsune-baba', 'キツネばあさん', foxHead('#c9b49a', '#efe6da', '#faf6f0',
    `<circle cx="23" cy="36" r="5" fill="none" stroke="${K}" stroke-width="1.6"/><circle cx="41" cy="36" r="5" fill="none" stroke="${K}" stroke-width="1.6"/><path d="M28 36 h8" stroke="${K}" stroke-width="1.6"/>${eyes(36, 9, 1.8)}<path d="M29 44 L32 47 L35 44 Z" fill="${K}"/><path d="M16 22 Q32 14 48 22 L46 26 Q32 19 18 26 Z" fill="#6b7d5c"/>`)]
];
const SVG = c => `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${c[6]}</svg>`;
const st = () => (A.S && A.S.story) || {};
const ch = id => CH.find(c => c[0] === id);
A.CHARS = CH;
A.charUnlocked = c => !c[1] || !!st()[c[1]];
A.charSvg = id => { const c = ch(id); return c ? SVG(c) : ''; };
A.charOf = id => ch(id) || null;
// karakter seçiliyse avatar SVG; değilse null (profile.js eski kanji mühürlerine düşer)
A.charAvatarHtml = (id, cls) => { const c = ch(id); if (!c) return null; return `<span class="pavatar pchar ${cls || ''}" style="--ac:${c[2]}" aria-hidden="true">${SVG(c)}</span>`; };
A.charName = c => T(c[3], c[4]);
// bölüm başlığı (kilitli karakterin ipucu için)
A.charHint = c => {
  if (!c[1]) return '';
  const n = parseInt(c[1].slice(1), 10), S = window.JD && JD.story && JD.story.ch, x = S && S.find(z => z.id === c[1]);
  return x ? T(`${n}. bölümü oku: ${x.t[0]}`, `Read chapter ${n}: ${x.t[1]}`) : T(`Hikâyenin ${n}. bölümüyle açılır`, `Unlocks with chapter ${n}`);
};
})();
