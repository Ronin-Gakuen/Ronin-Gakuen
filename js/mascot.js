/* Ronin Gakuen maskotu: Kon, kırmızı alın bandı takan çırak tilki (özgün çizim, SVG).
   A.mascot(mood, size, opts): mood = 'happy' | 'cheer' | 'calm' | 'think' | 'sad' | 'sleep'
   Küçük boyda (< 60 px) ya da opts.head ile yalnız baş çizilir. */
(function () {
const A = window.APP;
const C = { line: '#2b2118', fur: '#ee7d36', furD: '#cf5f24', cream: '#fff5e8', band: '#cf3a30', bandD: '#9f2a23', robe: '#33416e', robeD: '#252f52', blush: '#f49a8f', tip: '#3a2a22', halo: '#fffaf2' };
A.mascotColors = C;
A.mascot = function (mood = 'happy', size = 96, opts = {}) {
  const K = Object.assign({}, C, opts.colors || {});
  const head = opts.head != null ? opts.head : size < 60;
  const m = ['happy', 'cheer', 'calm', 'think', 'sad', 'sleep'].includes(mood) ? mood : 'happy';
  const L = K.line;
  // --- parçalar ---
  const earL = 'M31 42 C26 30 24 17 27 6 C38 10 47 18 53 27 Z', earR = 'M97 42 C102 30 104 17 101 6 C90 10 81 18 75 27 Z';
  const earLi = 'M33 34 C31 26 30 18 31 13 C37 16 42 21 46 26 Z', earRi = 'M95 34 C97 26 98 18 97 13 C91 16 86 21 82 26 Z';
  const tipL = 'M27 6 C31 8 35 10 39 13 C35 14 31 16 28.5 19 C27 14 26.5 10 27 6 Z', tipR = 'M101 6 C97 8 93 10 89 13 C93 14 97 16 99.5 19 C101 14 101.5 10 101 6 Z';
  const headP = 'M64 20 C84 20 97 30 100 44 C102 52 105 58 111 64 C104 67 99 70 95 74 C88 83 77 88 64 88 C51 88 40 83 33 74 C29 70 24 67 17 64 C23 58 26 52 28 44 C31 30 44 20 64 20 Z';
  const mask = 'M17 64 C24 67 29 70 33 74 C40 83 51 88 64 88 C77 88 88 83 95 74 C99 70 104 67 111 64 C104 62 96 61 89 64 C82 67 74 66 68 62 C66 60.5 62 60.5 60 62 C54 66 46 67 39 64 C32 61 24 62 17 64 Z';
  const bridge = 'M57 45 C60 44 68 44 71 45 C70 53 67 60 64 62 C61 60 58 53 57 45 Z';
  const band = 'M30 37 C45 28 83 28 98 37 L99.5 44.5 C84 36 44 36 28.5 44.5 Z';
  const knot = '<path d="M97 35 C102 34 106 37 106 42 C105 47 100 48 97 46 Z" fill="' + K.band + '"/>';
  const tails = m === 'cheer'
    ? `<path d="M105 40 C112 36 118 32 123 26 C121 34 117 39 109 44 Z" fill="${K.band}"/><path d="M104 45 C111 47 117 49 123 47 C118 53 111 53 103 49 Z" fill="${K.bandD}"/>`
    : `<path d="M104 43 C109 47 113 53 115 60 C109 57 105 53 102 47 Z" fill="${K.band}"/><path d="M102 46 C104 53 105 59 103 66 C99 61 98 55 99 48 Z" fill="${K.bandD}"/>`;
  // gözler
  const dot = (x, y, dx = 0, dy = 0) => `<ellipse cx="${x + dx}" cy="${y + dy}" rx="5" ry="6.4" fill="${L}" stroke="none"/><circle cx="${x + dx + 1.8}" cy="${y + dy - 2.4}" r="1.9" fill="#fff" stroke="none"/>`;
  const eyes = {
    happy: `<path d="M43 59 Q49 51 55 59"/><path d="M73 59 Q79 51 85 59"/>`,
    cheer: `<path d="M42 60 Q49 49 56 60"/><path d="M72 60 Q79 49 86 60"/>`,
    calm: dot(49, 57) + dot(79, 57),
    think: dot(49, 57, 2, -1.5) + dot(79, 57, 2, -1.5) + `<path d="M74 47 Q80 44 86 47" stroke-width="2.6"/>`,
    sad: dot(49, 58) + dot(79, 58) + `<path d="M42 50 Q48 47 54 47" stroke-width="2.6"/><path d="M86 50 Q80 47 74 47" stroke-width="2.6"/>`,
    sleep: `<path d="M43 57 Q49 62 55 57"/><path d="M73 57 Q79 62 85 57"/>`
  }[m];
  const nose = `<path d="M59.5 67.5 Q64 65.5 68.5 67.5 Q67 72 64 72.5 Q61 72 59.5 67.5 Z" fill="${L}" stroke="none"/>`;
  const mouth = {
    happy: `<path d="M57 75 Q60.5 79 64 75.5 Q67.5 79 71 75"/>`,
    cheer: `<path d="M56 74.5 Q64 76 72 74.5 Q70 85 64 85 Q58 85 56 74.5 Z" fill="#8c2a22"/><path d="M59.5 81 Q64 78.5 68.5 81 Q66 84.5 64 84.5 Q62 84.5 59.5 81 Z" fill="#f08a80" stroke="none"/>`,
    calm: `<path d="M58 75 Q61 78 64 75.5 Q67 78 70 75"/>`,
    think: `<path d="M60 77 Q65 75.5 69 77"/>`,
    sad: `<path d="M58 76 Q61 78.5 64 76.5 Q67 78.5 70 76"/>`,
    sleep: `<ellipse cx="64" cy="77" rx="2.2" ry="1.8" fill="${L}" stroke="none"/>`
  }[m];
  const blush = `<ellipse cx="37" cy="71" rx="6" ry="3.4" fill="${K.blush}" stroke="none" opacity=".75"/><ellipse cx="91" cy="71" rx="6" ry="3.4" fill="${K.blush}" stroke="none" opacity=".75"/>`;
  // gövde
  const tail = 'M46 112 C26 116 10 102 11 84 C12 74 18 68 25 70 C21 80 24 98 46 101 Z';
  const tailTip = 'M11 84 C12 74 18 68 25 70 C23 74 22 78 22.5 82 C19 81 14 82 11 84 Z';
  const body = 'M45 84 C40 95 38 108 40 119 L88 119 C90 108 88 95 83 84 Z';
  const collar = `<path d="M52 85 L64 101 L76 85" fill="none" stroke="${K.cream}" stroke-width="4.5"/><path d="M52 85 L64 101 L76 85" fill="none"/>`;
  const obi = `<path d="M40.6 104 L87.4 104 L88 111 L40 111 Z" fill="${K.band}"/>`;
  const feet = `<ellipse cx="53" cy="120.5" rx="8" ry="4.5" fill="${K.tip}"/><ellipse cx="75" cy="120.5" rx="8" ry="4.5" fill="${K.tip}"/>`;
  const paw = (x, y) => `<circle cx="${x}" cy="${y}" r="5.6" fill="${K.fur}"/>`;
  const sleeve = (d) => `<path d="${d}" fill="${K.robe}"/>`;
  const arms = {
    down: sleeve('M46 88 C40 92 36 100 37 108 L46 109 C45 102 46 96 49 92 Z') + sleeve('M82 88 C88 92 92 100 91 108 L82 109 C83 102 82 96 79 92 Z') + paw(41, 110) + paw(87, 110),
    up: '',
    chin: sleeve('M46 88 C40 92 36 100 37 108 L46 109 C45 102 46 96 49 92 Z'),
    fist: sleeve('M46 88 C40 92 36 100 37 108 L46 109 C45 102 46 96 49 92 Z')
  };
  const front = {
    up: sleeve('M47 90 C38 90 28 86 23 77 L30 71 C34 79 41 83 49 83 Z') + sleeve('M81 90 C90 90 100 86 105 77 L98 71 C94 79 87 83 79 83 Z') + paw(24, 71) + paw(104, 71),
    chin: sleeve('M83 90 C90 97 86 103 78 102 C72 101 69 96 70 91 C73 93 76 92 77 89 Z') + `<path d="M65 84 C65 79 76 78 77 83 L77 88 C76 92 66 92 65 88 Z" fill="${K.fur}"/>`,
    fist: sleeve('M83 90 C95 94 106 92 110 84 L103 79 C100 84 93 86 84 84 Z') + `<path d="M102 70 C102 66 112 66 113 70 L113 79 C113 83 102 83 102 79 Z" fill="${K.fur}"/><path d="M102.5 73.5 L112.5 73.5 M102.5 77 L112.5 77" stroke-width="1.8"/>`
  };
  const armSet = { happy: 'down', calm: 'down', sleep: 'down', cheer: 'up', think: 'chin', sad: 'fist' }[m];
  // süs
  const star = (x, y, s, f) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" fill="${f}" stroke="none"/>`;
  const extra = {
    cheer: star(14, 30, 1, '#f2b53a') + star(116, 12, .8, '#f2b53a') + star(10, 54, .55, '#f2b53a'),
    sad: star(120, 62, .7, '#f2b53a') + star(97, 62, .45, '#f2b53a'),
    sleep: `<g fill="none" stroke="${K.halo}" stroke-width="7"><path d="M104 22 h8 l-8 9 h8"/><path d="M115 6 h6 l-6 7 h6"/></g><g fill="none" stroke="${L}" stroke-width="2.6"><path d="M104 22 h8 l-8 9 h8"/><path d="M115 6 h6 l-6 7 h6" stroke-width="2.2"/></g>`
  }[m] || '';
  const thinkDots = m === 'think' ? `<g fill="${K.cream}" stroke="${L}" stroke-width="2.2"><circle cx="106" cy="26" r="2.8"/><circle cx="113" cy="17" r="3.6"/></g>` : '';
  // ön katman (silüet): koyu temada okunur kalsın diye açık "çıkartma" kenarı
  const hg = (ds, t = '') => `<g${t} fill="${K.halo}" stroke="${K.halo}" stroke-width="7" stroke-linejoin="round">${ds.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  const tilt = m === 'sleep' ? ' transform="rotate(-7 64 86)"' : m === 'think' ? ' transform="rotate(5 64 86)"' : '';
  const headG = `<g${tilt}>
    <path d="${earL}" fill="${K.fur}"/><path d="${earR}" fill="${K.fur}"/>
    <path d="${earLi}" fill="${K.cream}" stroke="none"/><path d="${earRi}" fill="${K.cream}" stroke="none"/>
    <path d="${tipL}" fill="${K.tip}" stroke="none"/><path d="${tipR}" fill="${K.tip}" stroke="none"/>
    <path d="${earL}"/><path d="${earR}"/>
    ${tails}${knot}
    <path d="${headP}" fill="${K.fur}"/>
    <path d="${mask}" fill="${K.cream}" stroke="none"/>
    <path d="${headP}"/>
    <path d="${band}" fill="${K.band}"/>
    <g>${eyes}</g>${nose}${mouth}${blush}
  </g>`;
  const bodyG = head ? '' : `<path d="${tail}" fill="${K.fur}"/><path d="${tailTip}" fill="${K.cream}" stroke="none"/><path d="${tail}"/>
    ${feet}<path d="${body}" fill="${K.robe}"/>${obi}${collar}${arms[armSet]}`;
  const vb = head ? '10 -1 108 95' : '-2 -2 132 132';
  const halo = (head ? '' : hg([tail, body, 'M45 120 a8 4.5 0 0 0 16 0 a8 4.5 0 0 0 -16 0 Z', 'M67 120 a8 4.5 0 0 0 16 0 a8 4.5 0 0 0 -16 0 Z'])) + hg([earL, earR, headP], tilt);
  const label = { happy: 'Kon', cheer: 'Kon cheering', calm: 'Kon', think: 'Kon thinking', sad: 'Kon encouraging', sleep: 'Kon sleeping' }[m];
  return `<svg class="mascot mascot-${m}${head ? ' mascot-head' : ''}" width="${size}" height="${size}" viewBox="${vb}" role="img" aria-label="${label}">
  <g stroke="${L}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">
  ${halo}${bodyG}${headG}${head || !front[armSet] ? '' : (armSet === 'chin' ? '' : `<g stroke="${K.halo}" stroke-width="7" fill="${K.halo}">${front[armSet]}</g>`) + front[armSet]}
  ${thinkDots}${extra}
  </g></svg>`;
};
// Boyalı Kon çizimleri (img/kon/<mood>.webp, 256 px, şeffaf): büyük ve sakin yerlerde (Bugün odağı, gün sonu, tebrik).
// Kapsayıcı aria-hidden olduğu için alt boş. Küçük yerlerde (< 48 px) SVG baş kalır.
A.konArt = function (mood = 'happy', size = 96) {
  const m = ['happy', 'cheer', 'calm', 'think', 'sad', 'sleep'].includes(mood) ? mood : 'happy';
  if (size < 48) return A.mascot(m, size);
  return `<img class="mascot kon-art mascot-${m}" src="img/kon/${m}.webp" width="${size}" height="${size}" alt="" decoding="async" draggable="false">`;
};
})();
