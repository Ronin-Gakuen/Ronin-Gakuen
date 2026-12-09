/* Ronin Gakuen maskotu: "Kitsu" — alın bandı takmış küçük bir tilki (özgün çizim, SVG).
   A.mascot(mood, size): mood = 'happy' | 'cheer' | 'calm' | 'think' */
(function () {
const A = window.APP;
A.mascot = function (mood = 'happy', size = 96) {
  const eyes = {
    happy: '<path d="M38 56 q6 -7 12 0" /><path d="M70 56 q6 -7 12 0" />',
    cheer: '<path d="M38 57 q6 -9 12 0" /><path d="M70 57 q6 -9 12 0" />',
    calm: '<circle cx="44" cy="56" r="3.6" fill="#2b2118" stroke="none"/><circle cx="76" cy="56" r="3.6" fill="#2b2118" stroke="none"/>',
    think: '<circle cx="45" cy="55" r="3.6" fill="#2b2118" stroke="none"/><circle cx="77" cy="55" r="3.6" fill="#2b2118" stroke="none"/><path d="M84 44 l6 -3" />'
  }[mood] || '';
  const mouth = mood === 'cheer' ? '<path d="M53 72 q7 9 14 0 z" fill="#b8433a" stroke="#2b2118"/>' : mood === 'think' ? '<path d="M55 73 h10" />' : '<path d="M53 71 q7 6 14 0" />';
  const extra = mood === 'cheer' ? '<g fill="#f2b53a" stroke="none"><path d="M10 24 l3 -8 3 8 8 3 -8 3 -3 8 -3 -8 -8 -3z"/><path d="M104 14 l2 -6 2 6 6 2 -6 2 -2 6 -2 -6 -6 -2z"/></g>' : '';
  return `<svg class="mascot" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="Kitsu">
  ${extra}
  <g stroke="#2b2118" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">
    <path d="M22 50 L18 12 L48 32 Z" fill="#e8743b"/><path d="M98 50 L102 12 L72 32 Z" fill="#e8743b"/>
    <path d="M25 40 L23 22 L38 32 Z" fill="#fbe3cf" stroke="none"/><path d="M95 40 L97 22 L82 32 Z" fill="#fbe3cf" stroke="none"/>
    <path d="M60 24 C30 24 16 44 16 66 C16 90 36 104 60 104 C84 104 104 90 104 66 C104 44 90 24 60 24 Z" fill="#e8743b"/>
    <path d="M60 104 C44 104 30 96 26 82 C36 88 48 84 60 76 C72 84 84 88 94 82 C90 96 76 104 60 104 Z" fill="#fff7ef"/>
    <path d="M20 44 C40 36 80 36 100 44 L100 52 C80 44 40 44 20 52 Z" fill="#c83c35"/>
    <path d="M100 46 l12 -6 M100 50 l13 4" stroke="#c83c35" stroke-width="4"/>
    <g stroke="#2b2118" stroke-width="3">${eyes}</g>
    <ellipse cx="60" cy="66" rx="4.5" ry="3.4" fill="#2b2118" stroke="none"/>
    ${mouth}
    <ellipse cx="34" cy="70" rx="6" ry="3.5" fill="#f4a3a0" stroke="none" opacity=".7"/><ellipse cx="86" cy="70" rx="6" ry="3.5" fill="#f4a3a0" stroke="none" opacity=".7"/>
  </g></svg>`;
};
})();
