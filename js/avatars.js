/* Ronin Gakuen — avatarlar (Faz 6c).
   Karakter portreleri: img/av/*.webp. ChatGPT (OpenAI, ücretsiz sürüm) görsel üretimiyle bu proje için üretildi (15 Ara 2026);
   OpenAI kullanım koşullarına göre çıktının hakları kullanıcıya devredilir. (17 Ara: emir isteğiyle arayüzde yapay zekâ adı geçmez; kaynak bilgisi bu yorumda kalır.)
   - Hikâye karakterleri (c-*): karakterin ilk göründüğü bölüm okununca açılır (A.S.story[bölüm]); Kon herkese açık.
   - Ek karakterler (x-*): henüz hikâyesi yok; seri / seviye hedefiyle açılır. Bir kez açılan kilitlenmez (prof.unl).
   - Kişiselleştirme: çerçeve rengi (prof.avf) ve köşe rozeti (prof.avb); bir kısmı seri / seviye / hikâye ile açılır.
   Kayıt: A.S.prof.av / avf / avb / unl (ilerlemeyle eşitlenir, misafirde cihazda kalır). Eski kanji mühürleri profile.js'te. */
(function () {
'use strict';
const A = window.APP;
const T = (a, b) => (A.T ? A.T(a, b) : a);
// [id, açılma, arka plan, ad TR, ad EN, japonca]
// açılma: null (herkese açık) | 'sXX' (hikâye bölümü) | ['st', gün] (seri) | ['lv', seviye]
const CH = [
  ['c-kon', null, '#f6d9c6', 'Kon', 'Kon', 'コン'],
  ['c-kurogane', 's01', '#d9dce6', 'Kurogane Sensei', 'Kurogane Sensei', '黒金先生'],
  ['c-karakasa', 's02', '#f6dbe3', 'Karakasa', 'Karakasa', 'カラカサ'],
  ['c-ponta', 's03', '#dfe6cf', 'Ponta', 'Ponta', 'ポンタ'],
  ['c-kage', 's04', '#e9d3d6', 'Kage', 'Kage', 'カゲ'],
  ['c-hana', 's05', '#dfe6cf', 'Hana', 'Hana', 'ハナ'],
  ['c-sarujii', 's06', '#dfe6cf', 'Saru-jii', 'Saru-jii', 'サルじい'],
  ['c-yuki', 's07', '#dbe5f2', 'Yuki', 'Yuki', 'ユキ'],
  ['c-gonbe', 's08', '#dfe6cf', 'Gonbe', 'Gonbe', 'ゴンベ'],
  ['c-usagi', 's09', '#dbe0f0', 'Usagi', 'Usagi', 'ウサギ'],
  ['c-kitsunebaba', 's10', '#f6dbe3', 'Kitsune-baba', 'Kitsune-baba', 'キツネばあさん'],
  ['x-kuro', ['st', 7], '#f0d3cf', 'Kuro', 'Kuro', 'クロ'],
  ['x-taro', ['lv', 5], '#dfe6cf', 'Tarō', 'Tarō', 'タロウ'],
  ['x-mochi', ['st', 30], '#f6dbe3', 'Mochi', 'Mochi', 'モチ'],
  ['x-karasu', ['lv', 15], '#d9dce6', 'Karasu', 'Karasu', 'カラス']
];
// Çerçeveler: [id, renk, TR, EN, açılma]
const FR = [
  ['', '', 'Yok', 'None', null],
  ['ver', '#d23a2b', 'Kırmızı', 'Vermilion', null],
  ['ind', '#3b4c8a', 'Çivit', 'Indigo', null],
  ['sak', '#e58fa6', 'Sakura', 'Sakura', null],
  ['moss', '#5c8a4f', 'Yosun', 'Moss', null],
  ['ink', '#2b2118', 'Mürekkep', 'Ink', null],
  ['gold', '#d4a017', 'Altın', 'Gold', ['lv', 10]],
  ['jade', '#2fa38a', 'Yeşim', 'Jade', ['st', 14]],
  // 16 Ara: Premium destekçi / kurucu öğrenci çerçevesi. Resmî çıkışa kadar herkese açık (APP.perk); açan kalıcı saklar.
  ['kur', '#8c1d18', 'Kurucu öğrenci', 'Founding learner', ['pm']],
  // 31 Ara: arkadaş daveti. Davet bağlantısıyla katılan bir arkadaş ilk kez gerçekten çalışınca sunucu sayar (worker/league.js, lg.invN).
  ['tori', '#c1440e', 'Torii', 'Torii', ['inv', 1]]
];
// Rozetler: [id, emoji, TR, EN, açılma]
const BD = [
  ['', '', 'Yok', 'None', null],
  ['sak', '🌸', 'Sakura', 'Sakura', null],
  ['star', '⭐', 'Yıldız', 'Star', null],
  ['tea', '🍵', 'Çay', 'Tea', null],
  ['lan', '🏮', 'Fener', 'Lantern', null],
  ['book', '📚', 'Kitap', 'Books', null],
  ['ong', '🍙', 'Onigiri', 'Onigiri', null],
  ['fire', '🔥', 'Seri ateşi', 'Streak flame', ['st', 7]],
  ['crown', '👑', 'Taç', 'Crown', ['lv', 10]],
  ['fox', '🦊', 'Kitsune', 'Kitsune', 's10'],
  ['kur', '🏯', 'Kurucu öğrenci', 'Founding learner', ['pm']]
];
// Herkese açık profilde (pub/{uid}.av) henüz gösterilemeyenler. 16 Ara 2026: 'kur' çerçeve/rozet kuralı yayınlandı, liste boş.
// Yeni bir kimlik eklenip kural henüz yayınlanmadıysa buraya yazılır.
const LOCAL_ONLY = { f: [], b: [] };
A.avLocalOnly = (k, id) => !!id && (LOCAL_ONLY[k] || []).includes(id);
const S = () => A.S || {};
const prof = () => (S().prof = S().prof || {});
const st = () => S().story || {};
const ch = id => CH.find(c => c[0] === id);
const safe = f => { try { return f(); } catch (e) { return 0; } };
// Koşul sağlanıyor mu? (seri ve seviye anlık; açılan öğe prof.unl'e yazılır, seri bozulsa da kilitlenmez)
const LV2TI = n => (n >= 15 ? 8 : n >= 10 ? 5 : 1); // eski seviye koşulu → rütbe sırası (Çırak II, Ashigaru III, Samuray III)
const meets = u => {
  if (!u) return true;
  if (typeof u === 'string') return !!st()[u];
  if (u[0] === 'st') return safe(() => A.streak()) >= u[1];
  // 15 Ara: eski XP seviyesi koşulu Unvan'a bağlandı (5 → Piyade, 10 → Samuray, 15 → Ronin). Önceden açılanlar prof.unl'de kalır.
  if (u[0] === 'lv') return safe(() => A.unvan ? A.unvan().idx : 0) >= LV2TI(u[1]);
  if (u[0] === 'pm') return safe(() => (A.perk ? A.perk() : false) ? 1 : 0) === 1;
  if (u[0] === 'inv') return safe(() => A.inviteCount ? A.inviteCount() : 0) >= u[1];
  return false;
};
const unl = () => (Array.isArray(prof().unl) ? prof().unl : []);
const okItem = (key, u) => {
  if (!u || unl().includes(key)) return true;
  if (!meets(u)) return false;
  if (typeof u !== 'string') { const p = prof(); p.unl = unl().concat(key); if (A.save) A.save(); }
  return true;
};
const hint = u => {
  if (!u) return '';
  if (typeof u === 'string') {
    const n = parseInt(u.slice(1), 10), X = window.JD && JD.story && JD.story.ch, x = X && X.find(z => z.id === u);
    return x ? T(`${n}. bölümü oku: ${x.t[0]}`, `Read chapter ${n}: ${x.t[1]}`) : T(`Hikâyenin ${n}. bölümüyle açılır`, `Unlocks with chapter ${n}`);
  }
  if (u[0] === 'st') return T(`${u[1]} günlük seriyle açılır`, `Unlocks with a ${u[1]}-day streak`);
  if (u[0] === 'pm') return T('Premium ile açılır', 'Unlocks with Premium');
  if (u[0] === 'lv') { const t = (A.UNVAN || [])[LV2TI(u[1])]; return t ? T(`${t.tr} unvanıyla açılır`, `Unlocks with the ${t.en} title`) : ''; }
  if (u[0] === 'inv') return T('Davet bağlantınla katılan bir arkadaş ilk kez çalışınca açılır', "Unlocks when a friend who joined with your invite link studies for the first time");
  return '';
};
const fr = id => (id ? FR.find(f => f[0] === id) : null);
const bd = id => (id ? BD.find(b => b[0] === id) : null);

A.CHARS = CH; A.AV_FRAMES = FR; A.AV_BADGES = BD;
A.charUnlocked = c => okItem(c[0], c[1]);
A.charOf = id => ch(id) || null;
A.charName = c => T(c[3], c[4]);
A.charHint = c => hint(c[1]);
A.avItemOk = (key, u) => okItem(key, u);
A.avItemHint = u => hint(u);
A.charImg = id => (ch(id) ? `<img src="img/av/${id}.webp" alt="" width="112" height="112" loading="lazy" decoding="async" draggable="false">` : '');
A.charSvg = A.charImg; // eski ad (profile.js uyumluluğu)
// Çerçeve ve rozet ekle: kimlik listede yoksa hiçbir şey eklenmez (ham değer asla HTML'e girmez).
// Kilitli bir öğe kayıtlıysa (ör. başka cihazdan) yine gösterilir; seçici yalnız açılanları sunar.
A.avDeco = (html, f, b) => {
  const x = fr(f), y = bd(b);
  let h = html;
  if (x) h = h.replace('class="pavatar', 'class="pavatar hasfr').replace('style="', `style="--fr:${x[1]};`);
  if (y) h = h.replace(/<\/span>$/, `<i class="avb" aria-hidden="true">${y[1]}</i></span>`);
  return h;
};
A.avFrameOf = f => fr(f); A.avBadgeOf = b => bd(b);
// 16 Ara 2026 (karar 11): önizleme döneminde uygulamayı açan herkes kurucu çerçeve ve rozetini kalıcı alır (seçiciyi açmasa da).
// Buluttan yükleme A.S'yi değiştirebildiği için birkaç kez bakılır; zaten açıksa hiçbir şey yazılmaz.
const grantFounder = () => { if (!A.S || !A.perkPreview || !A.perkPreview()) return; if (!unl().includes('f:kur')) okItem('f:kur', ['pm']); if (!unl().includes('b:kur')) okItem('b:kur', ['pm']); };
[3000, 15000, 60000].forEach(t => setTimeout(() => safe(grantFounder), t));
// Karakter seçiliyse portre; değilse null (profile.js eski kanji mühürlerine düşer)
A.charAvatarHtml = (id, cls) => { const c = ch(id); if (!c) return null; return `<span class="pavatar pchar ${cls || ''}" style="--ac:${c[2]}" aria-hidden="true">${A.charImg(id)}</span>`; };
})();
