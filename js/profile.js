/* Ronin Gakuen — Profil (#profile): kişisel gelişim sayfası.
   Hesaplı ya da misafir herkes için çalışır; veriler cihazdaki ilerlemeden hesaplanır (hesapta bulutla eşitlenir).
   Avatar seçimi A.S.prof.av içinde tutulur (kişinin kendi ilerleme kaydı; herkese açık değildir). */
(function () {
'use strict';
const A = window.APP, V = A.V || window.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const today = () => new Date().toLocaleDateString('sv-SE');
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
// hazır avatarlar: kanji mührü + renk (fotoğraf yok; denetim gerektirmez)
const AV = [['kitsune', '狐', '#e0663f', 'Tilki', 'Fox'], ['tanuki', '狸', '#8a6a44', 'Tanuki', 'Tanuki'], ['samurai', '侍', '#3d4f7a', 'Samuray', 'Samurai'], ['sakura', '桜', '#d9628f', 'Sakura', 'Sakura'],
  ['tsuki', '月', '#6b6fb8', 'Ay', 'Moon'], ['yama', '山', '#4f8a5b', 'Dağ', 'Mountain'], ['nami', '波', '#2f7fa8', 'Dalga', 'Wave'], ['ryu', '竜', '#2fa38a', 'Ejderha', 'Dragon'],
  ['neko', '猫', '#a65f9c', 'Kedi', 'Cat'], ['tsuru', '鶴', '#c0392b', 'Turna', 'Crane'], ['take', '竹', '#5c8a2f', 'Bambu', 'Bamboo'], ['hi', '火', '#d35400', 'Ateş', 'Fire']];
const prof = () => (A.S.prof = A.S.prof || {});
const avOf = k => AV.find(a => a[0] === k) || AV[0];
// Avatar: seçili karakter ya da mühür (seçilmemişse Kon), üstüne çerçeve ve rozet (profil ayarı).
const sealHtml = (a, cls) => `<span class="pavatar ${cls || ''}" style="--ac:${a[2]}" lang="ja" aria-hidden="true">${a[1]}</span>`;
const baseAv = (id, cls) => (A.charAvatarHtml && A.charAvatarHtml(id || 'c-kon', cls)) || sealHtml(avOf(id), cls);
const deco = (h, f, b) => (A.avDeco ? A.avDeco(h, f, b) : h);
A.avatarHtml = (cls) => deco(baseAv(prof().av, cls), prof().avf, prof().avb);
// Avatar seçici: karakterler, ek karakterler, çerçeve, rozet, mühürler. Seçim anında kaydedilir; seçici açık kalır.
function pickHtml() {
  const p = prof(), cur = p.av || (A.CHARS ? 'c-kon' : 'kitsune');
  const lockS = (img, bg, h) => `<span class="pav-o lock" title="${esc(h)}"><span class="pavatar pchar" style="--ac:${bg}">${img}</span><small>🔒 ${esc(h)}</small></span>`;
  const btn = (id, inner, name) => `<button type="button" class="pav-o ${cur === id ? 'on' : ''}" data-av="${id}" aria-pressed="${cur === id}" title="${esc(name)}">${inner}<small>${esc(name)}</small></button>`;
  const chars = A.CHARS || [], story = chars.filter(c => c[0][0] === 'c'), extra = chars.filter(c => c[0][0] === 'x');
  const cgrid = L => `<div class="pavgrid pchars">${L.map(c => A.charUnlocked(c) ? btn(c[0], `<span class="pavatar pchar" style="--ac:${c[2]}">${A.charImg(c[0])}</span>`, A.charName(c)) : lockS(A.charImg(c[0]), '#d7d4cf', A.charHint(c))).join('')}</div>`;
  const chips = (L, key, val, show) => `<div class="pav-chips" role="radiogroup">${L.map(x => {
    const ok = !x[4] || A.avItemOk(key + ':' + x[0], x[4]), on = (val || '') === x[0], h = ok ? T(x[2], x[3]) : A.avItemHint(x[4]);
    return `<button type="button" class="pav-ch ${on ? 'on' : ''} ${ok ? '' : 'lock'}" ${ok ? `data-${key}="${x[0]}"` : 'disabled'} role="radio" aria-checked="${on}" title="${esc(h)}">${show(x)}<span>${ok ? esc(T(x[2], x[3])) : '🔒 ' + esc(h)}</span></button>`;
  }).join('')}</div>`;
  return `<div class="pav-prev">${A.avatarHtml('big')}<div><b>${T('Avatarını düzenle', 'Edit your avatar')}</b><p class="sm muted">${T('Karakterini seç, çerçeve ve rozetle süsle.', 'Pick a character and decorate it with a frame and badge.')}</p></div></div>
    ${A.CHARS ? `<b>${T("Kitsune'nin Yolu karakterleri", "Characters from The Way of the Kitsune")}</b><p class="sm muted">${T('Hikâyede tanıştığın karakterler, bölümlerini okudukça açılır.', 'Characters unlock as you read their chapters.')}</p>${cgrid(story)}
    ${extra.length ? `<b>${T('Yolculuk arkadaşları', 'Travel companions')}</b><p class="sm muted">${T('Seri ve seviye hedeflerinle açılır; bir kez açılan kalır.', 'Unlock with streak and level goals; once unlocked they stay.')}</p>${cgrid(extra)}` : ''}` : ''}
    <b>${T('Çerçeve', 'Frame')}</b>${chips(A.AV_FRAMES || [], 'avf', p.avf, x => `<i class="pav-dot" style="--fr:${x[1] || 'transparent'}"></i>`)}
    <b>${T('Rozet', 'Badge')}</b>${chips(A.AV_BADGES || [], 'avb', p.avb, x => `<i class="pav-emo" aria-hidden="true">${x[1] || '∅'}</i>`)}
    <details class="pav-seals"><summary><b>${T('Mühürler', 'Seals')}</b> <span class="sm muted">${T('kanji avatarlar', 'kanji avatars')}</span></summary><div class="pavgrid">${AV.map(a => btn(a[0], `<span class="pavatar" style="--ac:${a[2]}" lang="ja">${a[1]}</span>`, T(a[3], a[4]))).join('')}</div></details>
    <p class="sm muted">${T('Avatar ilerleme kaydında tutulur: giriş yaptıysan cihazların arasında eşitlenir, misafirsen bu cihazda kalır.', 'The avatar is saved with your progress: synced across devices when signed in, kept on this device as a guest.')}</p>
    <p class="sm muted pav-credit">${T('Karakter portreleri bu uygulama için özel olarak hazırlandı.', 'Character portraits were made especially for this app.')}</p>`;
}
// Herkese açık avatar (pub/{uid}.av): "kimlik" ya da "kimlik.çerçeve.rozet" (ör. "c-ponta.ind.tea", "c-kon..sak").
// Yalnız bilinen kimlikler yayınlanır ve çizilir; ham metin asla HTML'e girmez. Firestore kuralı aynı listeyi denetler.
const avIds = () => [...(A.CHARS || []).map(c => c[0]), ...AV.map(a => a[0])];
const frOk = f => !f || !!(A.avFrameOf && A.avFrameOf(f));
const bdOk = b => !b || !!(A.avBadgeOf && A.avBadgeOf(b));
A.pubAvId = () => {
  const p = prof(), id = p.av || DEF_AV();
  if (!id || !avIds().includes(id)) return '';
  const loc = (k, x) => !!(A.avLocalOnly && A.avLocalOnly(k, x));
  const f = frOk(p.avf) && !loc('f', p.avf) ? (p.avf || '') : '', b = bdOk(p.avb) && !loc('b', p.avb) ? (p.avb || '') : '';
  return f || b ? `${id}.${f}.${b}` : id;
};
// Avatar seçmemiş (ya da eski sürümden kalma, av alanı olmayan) kullanıcılar uygulamadaki varsayılan avatarla gösterilir.
const DEF_AV = () => (A.CHARS ? 'c-kon' : 'kitsune');
A.pubAvHtml = (v, cls) => {
  let [id, f = '', b = ''] = (typeof v === 'string' && v.length <= 40 ? v : '').split('.');
  if (!avIds().includes(id) || !frOk(f) || !bdOk(b)) { id = DEF_AV(); f = ''; b = ''; }
  if (!avIds().includes(id)) return '';
  const inner = deco((A.charAvatarHtml && A.charAvatarHtml(id, '')) || sealHtml(avOf(id), ''), f, b);
  return `<span class="av hasav ${cls || ''}" aria-hidden="true">${inner}</span>`;
};

const actDays = () => Object.keys(A.S.log || {}).filter(d => A.S.log[d] && (A.S.log[d].r || A.S.log[d].s >= 60)).sort();
function longest(days) { let best = 0, run = 0, prev = null; for (const d of days) { run = prev && A.addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; } return best; }
const dayXp = L => L ? (L.c || 0) * 2 + ((L.r || 0) - (L.c || 0)) + Math.floor((L.s || 0) / 60) : 0;
const weekXp = () => [...Array(7)].reduce((a, _, i) => a + dayXp((A.S.log || {})[A.addDays(today(), -i)]), 0);
function counts() {
  const S = A.S, items = Object.keys(S.items || {});
  const kanji = items.filter(id => id.startsWith('kj:') && A.isLearned(id)).length;
  const words = items.filter(id => A.ITEM[id] && A.ITEM[id].kind === 'word' && A.isLearned(id)).length;
  const les = Object.values(((S.lv || {}).N5 || {}).les || {}).filter(x => x && x.pass).length + ['N4', 'N3', 'N2', 'N1'].reduce((a, L) => a + Object.values(((S.lv || {})[L] || {}).les || {}).filter(x => x && x.p >= 80).length, 0);
  const mins = Math.round(Object.values(S.log || {}).reduce((a, L) => a + (L.s || 0), 0) / 60);
  return { kanji, words, les, mins, answers: Object.values(S.log || {}).reduce((a, L) => a + (L.r || 0), 0) };
}
const lvPct = L => { try { if (L === 'N5') return A.n5Progress().pct; const p = A.levelProgress && A.levelProgress(L); if (p) return p.pct; const ps = A.pathStatus && A.pathStatus(L); return ps ? Math.round(ps.done / ps.total * 100) : null; } catch (e) { return null; } };
// son 16 haftanın çalışma ısı haritası
function heat() {
  const end = today(), start = A.addDays(end, -16 * 7 + 1), cells = [];
  const dow = (new Date(start + 'T12:00:00').getDay() + 6) % 7; // Pazartesi=0
  for (let i = 0; i < dow; i++) cells.push('<i class="ph-x"></i>');
  for (let d = start; d <= end; d = A.addDays(d, 1)) { const L = (A.S.log || {})[d], m = L ? Math.round((L.s || 0) / 60) : 0, lv = !L || (!L.r && m < 1) ? 0 : m < 10 ? 1 : m < 20 ? 2 : m < 40 ? 3 : 4; cells.push(`<i class="ph${lv}" title="${d}: ${m} ${T('dk', 'min')}"></i>`); }
  return `<div class="pheat" role="img" aria-label="${T('Son 16 haftanın çalışma günleri', 'Study days in the last 16 weeks')}">${cells.join('')}</div><div class="pheat-k sm muted">${T('Az', 'Less')} <i class="ph1"></i><i class="ph2"></i><i class="ph3"></i><i class="ph4"></i> ${T('Çok', 'More')}</div>`;
}

V.profil = {
  html() {
    const x = A.xp(), rk = A.rank ? A.rank(x) : null, c = counts(), days = actDays(), st = A.streak(), lg = longest(days);
    const acc = A.account && A.account.user, name = (A.account && A.account.profile && A.account.profile.username) || '';
    const bd = A.badges ? A.badges() : [], got = bd.filter(b => b.ok), next = bd.filter(b => !b.ok && b.prog > 0).sort((a, b) => b.prog - a.prog).slice(0, 3);
    const lvp = Math.round((x.xp - x.cur) / Math.max(1, x.nxt - x.cur) * 100), act = A.activeLevel ? A.activeLevel() : 'N5';
    const tails = (() => { try { const S = A.S.story || {}; return Object.keys(S).length; } catch (e) { return 0; } })();
    const pub = acc && !(A.S.settings && A.S.settings.lbHide);
    return `<section class="phero2"><button class="pav-btn" id="pav" type="button" aria-label="${T('Avatarı değiştir', 'Change avatar')}">${A.avatarHtml('xl')}<span class="pav-edit" aria-hidden="true">✎</span></button>
      <div class="pid"><h2>${acc && name ? '@' + esc(name) : T('Misafir öğrenci', 'Guest learner')}</h2>
       <div class="ptags">${rk && A.unvanPill ? A.unvanPill(rk) : ''}<span class="pill red">JLPT ${act}</span>${A.leagueLevel ? `<a class="pill" href="#leaderboard" title="${T('Sıralama ligi (seviye yeterliliğine göre)', 'Leaderboard league (by level proficiency)')}">🎌 ${A.leagueLevel()} ${T('ligi', 'league')}</a>` : ''}</div>
       ${rk && rk.next && rk.next.reqs ? `<p class="sm muted">${T('Sonraki unvan', 'Next title')}: <b>${esc(rk.next.name)}</b> — ${rk.next.reqs.map(q => `${q.done ? '✓' : '○'} ${esc(q.label)}`).join(' · ')} · <a href="#titles">${T('unvanlar', 'titles')}</a></p>` : ''}
       ${acc ? '' : `<p class="sm muted">${T('İlerlemen bu cihazda saklanıyor. Hesap açarsan telefon ve bilgisayar arasında eşitlenir ve sıralamaya katılabilirsin.', 'Your progress is stored on this device. With an account it syncs across devices and you can join the leaderboard.')} <a href="#login">${T('Hesap aç', 'Create account')}</a></p>`}</div></section>
     <div id="pavpick" class="card pavpick" hidden>${pickHtml()}</div>
     <div class="pstats">
      <div class="pst fire"><b>🔥 ${st}</b><span>${T('günlük seri', 'day streak')}</span><small>${T('en uzun', 'longest')}: ${lg}</small></div>
      ${A.readiness ? (() => { const L = A.leagueLevel(), r = A.readiness(L); return `<a class="pst" href="#readiness"><b>🎓 ${L}</b><span>${T('seviye yeterliliği', 'level proficiency')}</span><small>${r.passed ? '✓' : '%' + r.pct}${r.weak.length && !r.passed ? ' · ' + T('eksik', 'gap') + ': ' + esc(r.weak[0].label) : ''}</small></a>`; })() : ''}
      <div class="pst"><b lang="ja">語 ${c.words}</b><span>${T('öğrenilen kelime', 'words learned')}</span></div>
      <div class="pst"><b lang="ja">漢 ${c.kanji}</b><span>${T('öğrenilen kanji', 'kanji learned')}</span></div>
      <div class="pst"><b>📘 ${c.les}</b><span>${T('tamamlanan ders', 'lessons completed')}</span></div>
      <div class="pst"><b>⏱ ${c.mins >= 60 ? Math.floor(c.mins / 60) + T(' sa', ' h') : c.mins + T(' dk', ' min')}</b><span>${T('toplam çalışma', 'total study')}</span><small>${days.length} ${T('gün', 'days')}</small></div>
      ${A.ryo ? `<a class="pst ryo" href="#ryo" title="${T('Ryo: yeni ders, okuma, dinleme ve sınavları ilk kez bitirince, günlük hedefte, seri kilometre taşlarında ve başarımlarda (günde en fazla 25, haftada 120) kazanılan uygulama içi para. Gerçek parayla satılmaz. Kaçırılan bir günde serini korumak için harcanır.', 'Ryo: in-app coins from first-time lessons, readings, listening and tests, your daily goal, streak milestones and achievements (max 25 a day, 120 a week). Never sold for money. Spend them to keep your streak when you miss a day.')}"><b>🪙 ${A.ryo()}</b><span>ryo</span><small>${T(`seri koruma ${A.RYO_FREEZE} ryo`, `streak save ${A.RYO_FREEZE} ryo`)}</small></a>` : ''}
     </div>
     <div class="prgrid">
      <section class="card"><h3>${T('Çalışma takvimi', 'Study calendar')}</h3>${heat()}</section>
      <section class="card"><h3>${T('JLPT yolculuğu', 'JLPT journey')}</h3><ul class="plv">${LEVELS.map(L => { const p = lvPct(L); return `<li class="${L === act ? 'on' : ''}"><span class="pill">${L}</span><div class="bar"><i style="width:${p || 0}%"></i></div><b>${p == null ? '—' : '%' + p}</b></li>`; }).join('')}</ul>
       <p class="sm"><a href="#stories">🦊 ${T("Kitsune'nin Yolu", 'The Way of the Kitsune')}</a> · ${T(`${tails}/20 bölüm okundu`, `${tails}/20 chapters read`)}</p></section>
     </div>
     <section class="card"><div class="row between"><h3>${T('Rozetler', 'Badges')} <span class="muted sm">${got.length}/${bd.length}</span></h3><a class="btn sm" href="#progress">${T('Ayrıntılı ilerleme', 'Detailed progress')}</a></div>
      ${got.length ? `<div class="pbadges">${got.map(b => `<span class="pbd" title="${esc(b.desc)}"><i>${esc(b.icon)}${b.tier ? `<sup>${b.tier}</sup>` : ''}</i><small>${esc(b.name)}</small></span>`).join('')}</div>` : `<p class="muted sm">${T('İlk rozetin ilk cevabında gelir. 🌱', 'Your first badge comes with your first answer. 🌱')}</p>`}
      ${next.length ? `<h4 class="sm">${T('Yaklaşanlar', 'Up next')}</h4><ul class="pnext">${next.map(b => `<li><span>${esc(b.icon)} ${esc(b.name)} <small class="muted">${esc(b.desc)}</small></span><div class="bar"><i style="width:${Math.round(b.prog * 100)}%"></i></div></li>`).join('')}</ul>` : ''}</section>
     <section class="card pprivacy"><h3>🔒 ${T('Gizlilik', 'Privacy')}</h3><p class="sm">${acc ? (A.S.settings.pv === 'f' ? T('Profilin yalnız arkadaşlarına açık; diğerleri yalnız kullanıcı adını ve avatarını görür.', 'Your profile is visible to friends only; others see just your username and avatar.') : T('Profilini hesabı olan herkes görebilir: kullanıcı adın, avatarın, serin ve çalışma günlerin.', 'Everyone with an account can see your profile: username, avatar, streak and study days.')) + ' ' + (A.S.settings.lbHide ? T('Genel sıralamada gizlisin.', 'You are hidden on the leaderboard.') : T('Genel sıralamada adın ve puanın görünür.', 'Your name and points show on the leaderboard.')) + ' ' + T('E-postan ve ayrıntılı ilerlemen görünmez.', 'Your email and detailed progress are never shown.') : T('Misafir modunda hiçbir bilgin başkalarına görünmez.', 'In guest mode nothing about you is visible to others.')} <a href="#settings">${T('Değiştir: Ayarlar → Gizlilik', 'Change: Settings → Privacy')}</a> · <a href="privacy.html#${T('tr', 'en')}" target="_blank" rel="noopener">${T('Gizlilik politikası', 'Privacy policy')}</a></p></section>`;
  },
  bind() {
    const b = $('#pav'), pk = $('#pavpick');
    if (b && pk) b.onclick = () => { pk.hidden = !pk.hidden; };
    const wire = () => {
      const set = (k, v) => {
        prof()[k] = v; A.save();
        const op = pk.querySelector('details.pav-seals'), was = op && op.open;
        pk.innerHTML = pickHtml();
        if (was) pk.querySelector('details.pav-seals').open = true;
        const hb = $('#pav'); if (hb) hb.innerHTML = A.avatarHtml('xl') + '<span class="pav-edit" aria-hidden="true">✎</span>';
        wire(); document.dispatchEvent(new Event('rg-avatar'));
      };
      pk.querySelectorAll('[data-av]').forEach(o => o.onclick = () => set('av', o.dataset.av));
      pk.querySelectorAll('[data-avf]').forEach(o => o.onclick = () => set('avf', o.dataset.avf));
      pk.querySelectorAll('[data-avb]').forEach(o => o.onclick = () => set('avb', o.dataset.avb));
    };
    if (pk) wire();
  }
};
// menüye ekle (İlerleme'nin önüne) ve üst çubuktaki istatistiklere tıklayınca profile git
function addNav() {
  const nav = document.getElementById('nav'); if (!nav || nav.querySelector('a[data-h="profil"]')) return;
  const a = document.createElement('a'); a.href = '#profile'; a.dataset.h = 'profil'; a.textContent = T('Profil', 'Profile');
  const ref = nav.querySelector('a[data-h="ilerleme"]'); if (ref) nav.insertBefore(a, ref); else nav.appendChild(a);
}
addNav(); setTimeout(addNav, 0);
const r0 = A.route;
A.route = function () {
  const h = A.rt((location.hash || '').slice(1));
  if (h !== 'profil') return r0.apply(this, arguments);
  if (A.sess) return;
  A.stopSpeak && A.stopSpeak(); addNav();
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'profil'));
  $('#view').innerHTML = V.profil.html(); V.profil.bind(); window.scrollTo(0, 0);
};
// Başka bir kullanıcının profili (#u-ad): arkadaşlar/sıralamadan açılır. Yalnız herkese açık özet (pub/{uid}) kullanılır:
// kullanıcı adı, avatar, seri ve son 60 çalışma günü gösterilir (pub belgesindeki XP alanları 15 Ara'dan beri gösterilmez).
function heatDays(set, weeks) {
  const end = today(), start = A.addDays(end, -weeks * 7 + 1), cells = [];
  const dow = (new Date(start + 'T12:00:00').getDay() + 6) % 7;
  for (let i = 0; i < dow; i++) cells.push('<i class="ph-x"></i>');
  for (let d = start; d <= end; d = A.addDays(d, 1)) cells.push(`<i class="${set.has(d) ? 'ph3' : 'ph0'}" title="${d}"></i>`);
  return `<div class="pheat" role="img" aria-label="${T(`Son ${weeks} haftanın çalışma günleri`, `Study days in the last ${weeks} weeks`)}">${cells.join('')}</div>`;
}
const uprofNew = {
  html() {
    const go = A.account && A.account.user;
    if (!go) return `<h2>${T('Profil', 'Profile')}</h2><div class="card"><p>${T('Başkalarının profilini görmek için giriş yapman gerekiyor.', 'Sign in to see other learners\' profiles.')}</p><a class="btn pri" href="#login">${T('Giriş yap', 'Sign in')}</a></div>`;
    return `<div class="crumbs"><a href="#social">${T('Arkadaşlar', 'Friends')}</a></div><div id="up-body"><p class="muted">${T('Yükleniyor…', 'Loading…')}</p></div>`;
  },
  async bind(name) {
    const me = A.account && A.account.user, So = A.social, z = $('#up-body');
    if (!me || !z || !So) return;
    try {
      const uid = await So.uidOf(name), P = uid && await So.pub(uid);
      if (!P || !P.u) { z.innerHTML = `<div class="card"><p>${T('Bu kullanıcı bulunamadı.', 'User not found.')}</p></div>`; return; }
      const self = uid === me.uid;
      const [myF, myR, hisF, hisR] = await Promise.all([So.following(me.uid), So.followers(me.uid), So.following(uid), So.followers(uid)]);
      const iFollow = myF.includes(uid), followsMe = myR.includes(uid), friends = iFollow && followsMe;
      const mine = (await So.pub(me.uid)) || So.snapshot();
      const fs = friends ? So.friendStreak(mine.d, P.d) : 0;
      const days = new Set(P.d || []), myDays = new Set(mine.d || []);
      const d30 = [...days].filter(d => d > A.addDays(today(), -30)).length;
      const both = [...days].filter(d => myDays.has(d) && d > A.addDays(today(), -30)).length;
      const locked = !!P.pv && !self && !friends; // profil "yalnız arkadaşlarım": arkadaş olmayan yalnız ad ve avatarı görür (Ayarlar → Gizlilik)
      const tags = `${self ? `<span class="pill">${T('sen', 'you')}</span>` : ''}${friends ? `<span class="pill green">${T('arkadaş', 'friend')}</span>` : followsMe ? `<span class="pill">${T('seni takip ediyor', 'follows you')}</span>` : ''}`;
      z.innerHTML = `<section class="phero2">${A.pubAvHtml(P.av, 'xl') || `<span class="av xl" aria-hidden="true">${esc(P.u[0].toUpperCase())}</span>`}
        <div class="pid"><h2>@${esc(P.u)}</h2><div class="ptags">${tags}</div>
         ${self ? `<p class="sm"><a href="#profile">${T('Kendi ayrıntılı profilini aç', 'Open your detailed profile')}</a></p>` : `<div class="row" style="margin-top:8px">${iFollow ? `<button class="btn" id="up-unf">${T('Takibi bırak', 'Unfollow')}</button>` : `<button class="btn pri" id="up-fol">${followsMe ? T('Geri takip et', 'Follow back') : T('Takip et', 'Follow')}</button>`}${followsMe ? `<button class="btn" id="up-rmf">${T('Takipçiyi kaldır', 'Remove follower')}</button>` : ''}</div>`}</div></section>
       ${locked ? `<section class="card"><p>🔒 ${T('Bu kullanıcı profilini yalnız arkadaşlarına gösteriyor. Birbirinizi takip ederseniz serisini ve çalışma günlerini görebilirsin.', 'This learner shows their profile to friends only. If you follow each other you can see their streak and study days.')}</p></section>` : `<div class="pstats">
        <div class="pst fire"><b>🔥 ${P.st || 0}</b><span>${T('günlük seri', 'day streak')}</span></div>
        ${friends ? `<div class="pst"><b>🤝🔥 ${fs}</b><span>${T('dostluk serisi', 'friend streak')}</span></div>` : `<div class="pst"><b>📅 ${d30}</b><span>${T('son 30 günde çalıştı', 'study days, last 30')}</span></div>`}
        <div class="pst"><b>${hisR.length}</b><span>${T('takipçi', 'followers')}</span></div>
        <div class="pst"><b>${hisF.length}</b><span>${T('takip', 'following')}</span></div>
        ${self ? '' : `<div class="pst"><b>👥 ${both}</b><span>${T('son 30 günde birlikte çalıştığınız gün', 'days you both studied, last 30')}</span></div>`}
       </div>
       <section class="card"><h3>${T('Çalışma takvimi', 'Study calendar')}</h3>${heatDays(days, 9)}<p class="sm muted">${T('Son çalışma günleri (en fazla 60 gün gösterilir).', 'Recent study days (up to 60 days shown).')}</p></section>
       <p class="sm muted">🔒 ${T('Burada yalnız kullanıcı adı, avatar, seri ve çalışma günleri görünür. E-posta ve ayrıntılı ilerleme görünmez.', 'Only username, avatar, streak and study days are shown here. Email and detailed progress stay private.')}</p>`}
       ${self ? '' : `<p class="sm muted"><button type="button" class="btn sm ghost" id="up-rep">⚑ ${T('Bu kullanıcıyı bildir', 'Report this user')}</button> ${T('Uygunsuz kullanıcı adı ya da avatar için.', 'For an inappropriate username or avatar.')}</p>`}`;
      const rep = $('#up-rep'); if (rep) rep.onclick = () => A.feedback && A.feedback.report ? A.feedback.report('@' + P.u + ': ') : (location.hash = '#report');
      const act = (sel, fn, msg) => { const b = $(sel); if (b) b.onclick = async () => { b.disabled = true; try { await fn(uid); A.toast(msg); A.route(); } catch (e) { b.disabled = false; A.toast(T('İşlem yapılamadı; bağlantını kontrol et.', "Couldn't do that; check your connection.")); } }; };
      act('#up-fol', So.follow, T('Takip edildi', 'Following')); act('#up-unf', So.unfollow, T('Takip bırakıldı', 'Unfollowed')); act('#up-rmf', So.removeFollower, T('Takipçi kaldırıldı', 'Follower removed'));
    } catch (e) { z.innerHTML = `<div class="card"><p class="fb show">${T('Profil yüklenemedi; bağlantını kontrol et.', "Couldn't load the profile; check your connection.")}</p></div>`; }
  }
};
// hesap modülü V.uprof'u sonradan tanımlıyor; yeni sürüm (A.social.pub varsa) onun yerine geçer
{ let orig = V.uprof; Object.defineProperty(V, 'uprof', { configurable: true, enumerable: true, get: () => (A.social && A.social.pub ? uprofNew : orig), set: v => { orig = v; } }); }

// üst çubuktaki isim (userchip): giriş yapılmışsa küçük menü aç — Profil, Hesabım, Çıkış yap
let um = null;
const umClose = () => { if (um) { um.remove(); um = null; const c = $('#userchip'); if (c) c.setAttribute('aria-expanded', 'false'); } };
const umOpen = chip => {
  umClose();
  um = document.createElement('div'); um.id = 'usermenu'; um.className = 'usermenu'; um.setAttribute('role', 'menu');
  um.innerHTML = `<a role="menuitem" href="#profile"><span aria-hidden="true">👤</span>${T('Profil', 'Profile')}</a>
   <a role="menuitem" href="#account"><span aria-hidden="true">⚙️</span>${T('Hesabım', 'My account')}</a>
   <button role="menuitem" type="button" class="um-lo"><span aria-hidden="true">🚪</span>${T('Çıkış yap', 'Sign out')}</button>`;
  document.body.appendChild(um);
  const r = chip.getBoundingClientRect();
  um.style.top = Math.round(r.bottom + 6) + 'px';
  um.style.left = Math.round(Math.min(Math.max(8, r.left), window.innerWidth - um.offsetWidth - 8)) + 'px';
  chip.setAttribute('aria-expanded', 'true');
  um.querySelectorAll('a').forEach(a => a.addEventListener('click', umClose));
  um.querySelector('.um-lo').onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    try { await A.accountOps.logout(); umClose(); }
    catch (err) { b.disabled = false; A.toast && A.toast(T('Çıkış yapılamadı. Tekrar dene.', 'Could not sign out. Try again.')); }
  };
  (um.querySelector('a') || um).focus();
};
document.addEventListener('click', e => {
  const chip = e.target.closest && e.target.closest('#userchip');
  if (chip) {
    if (!(A.account && A.account.user) || !A.accountOps) return; // misafir: "Giriş yap" bağlantısı olduğu gibi çalışsın
    e.preventDefault(); um ? umClose() : umOpen(chip); return;
  }
  if (um && !um.contains(e.target)) umClose();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && um) { umClose(); const c = $('#userchip'); c && c.focus(); } });
['hashchange', 'resize'].forEach(ev => window.addEventListener(ev, umClose));
window.addEventListener('scroll', umClose, { passive: true });
(() => { const c = $('#userchip'); if (c) { c.setAttribute('aria-haspopup', 'menu'); c.setAttribute('aria-expanded', 'false'); } })();
})();
