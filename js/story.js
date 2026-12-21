/* Ronin Gakuen — Kitsune'nin Yolu (狐の道): N5'ten N1'e zorlaşan, isteğe bağlı hikâye kitabı.
   #stories: kitap dizini · #story-s01: bölüm okuyucu (furigana, cümle cümle çeviri, karakter sesleri, sözlükçe, sorular).
   Veri: data/story.js (story/build.py ile üretilir). İlerleme: A.S.story[id] = {p, d} */
(function () {
'use strict';
const A = window.APP, V = A.V || window.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ruby = s => esc(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
const plain = s => String(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '$1').replace(/\s+/g, '');
const today = () => new Date().toLocaleDateString('sv-SE');
const en = () => A.S.settings.ui === 'en';
const RANK = { N5: 0, N4: 1, N3: 2, N2: 3, N1: 4 };
const PARTS = () => [['N5', '入門', T('Kapıdan çıkış', 'Out of the gate')], ['N4', '稽古', T('Talim', 'Training')], ['N3', '修行', T('Sınanma yolculuğu', 'A journey of trials')], ['N2', '免許', T('Ustalık izni', 'Licence of mastery')], ['N1', '皆伝', T('Tam aktarım', 'Full transmission')]];
const CPM = { N5: 70, N4: 120, N3: 180, N2: 250, N1: 320 };
const who = (sp, id) => ({ k: ['コン', 'Kon'], s: ['黒金先生', 'Kurogane'], p: ['ポンタ', 'Ponta'], c: id >= 's16' ? ['雨守', 'Amamori'] : ['カラカサ', 'Karakasa'], y: ['ユキ', 'Yuki'], g: ['カゲ', 'Kage'], j: ['サルじい', 'Saru-jii'], o: ['ゴンベ', 'Gonbe'], u: ['ウサギ', T('Tavşan', 'Rabbit')], b: ['キツネばあさん', 'Kitsune-baba'], h: ['ハナ', 'Hana'], v: ['むらの人', T('Köylü', 'Villager')] })[sp] || null;
const COLOR = { k: '#e0663f', s: '#3d4f7a', p: '#a5743a', c: '#c0392b', y: '#3c8dbc', g: '#444', j: '#6b8e23', o: '#b03a2e', u: '#8e6bbf', b: '#9b2c6f', h: '#2fa38a', v: '#7a8699' };

let loading = null;
const load = () => (window.JD && JD.story) ? Promise.resolve() : (loading || (loading = new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = 'data/story.js'; s.onload = () => res(); s.onerror = () => { loading = null; rej(new Error('story')); }; document.head.appendChild(s);
})));
const CH = () => (window.JD && JD.story && JD.story.ch) || [];
const VO = () => (window.JD && JD.story && JD.story.voices) || {};
const st = () => (A.S.story = A.S.story || {});
// ---- öğrenmeyle açılma: bölümler, o seviyenin Yolculuk/ders ilerlemesine bağlı ----
const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const lvSt = L => (L === 'N5' ? A.lv && A.lv() : (A.S.lv && A.S.lv[L])) || {};
const placedRank = () => { const t = (A.S.tests || []).filter(x => x.type === 'placement' && x.level).slice(-1)[0]; return t && RANK[t.level] != null ? RANK[t.level] : -1; };
const mockOk = L => L === 'N5' ? !!(A.mockPassed && A.mockPassed()) : (lvSt(L).mock || []).some(m => (m.pct || 0) >= 60);
const levelPct = L => {
  let p = 0; const ps = A.pathStatus && A.pathStatus(L); if (ps && ps.total) p = ps.done / ps.total * 100;
  if (L === 'N5' && A.n5Progress) p = Math.max(p, A.n5Progress().pct);
  if (L !== 'N5' && A.levelProgress) { const lp = A.levelProgress(L); if (lp) p = Math.max(p, lp.pct); }
  return Math.round(p);
};
const levelPassed = L => placedRank() >= RANK[L] || mockOk(L) || levelPct(L) >= 100;
const NEED = [5, 25, 50, 75];
// Her bölüm, metnindeki dilbilgisinin öğretildiği derse bağlı (emir, 20 Ara; docs/denetim/kitsune-seviye.md).
// Bir seviyede sonraki bölüm öncekinden erken açılmaz. [seviye ekranındaki ders no, ders kimliği (N4–N1)]
const LES = { s01: ['11.3'], s02: ['11.3'], s03: ['11.3'], s04: ['11.3'], s05: ['8.1', 'n4g24'], s06: ['11.3', 'n4g36'], s07: ['11.3', 'n4g36'], s08: ['11.3', 'n4g36'],
  s09: ['11.4', 'n3g32'], s10: ['11.4', 'n3g32'], s11: ['11.4', 'n3g32'], s12: ['11.4', 'n3g32'], s13: ['6.3', 'n2g16'], s14: ['10.4', 'n2g30'], s15: ['10.4', 'n2g30'], s16: ['10.4', 'n2g30'],
  s17: ['2.2', 'n1g04'], s18: ['2.2', 'n1g04'], s19: ['2.2', 'n1g04'], s20: ['2.2', 'n1g04'] };
const lesOk = (L, x) => L === 'N5' ? !!(A.lessonPassed && A.lessonPassed(x[0])) : !!(((lvSt(L).les || {})[x[1]] || {}).p >= 80);
const firstStep = () => !!((A.lessonPassed && A.lessonPassed('1.1')) || (A.pathStatus && (A.pathStatus('N5') || {}).done > 0) || placedRank() >= 0);
// bölümün açılma koşulu: { ok, need, now, txt }
const gate = c => {
  const j = CH().filter(x => x.L === c.L).indexOf(c), need = NEED[j] || 0;
  if (st()[c.id] || levelPassed(c.L)) return { ok: true };
  // bölüm, metnindeki dilbilgisinin öğretildiği derse bağlı: o ders geçilince açılır
  const x = LES[c.id];
  if (x) { const lab = c.L === 'N5' ? x[0] : `${c.L} ${x[0]}`; return lesOk(c.L, x) ? { ok: true } : { ok: false, txt: T(`Ders ${lab} bitince açılır.`, `Opens when you finish lesson ${lab}.`) }; }
  const now = levelPct(c.L);
  if (now >= need) return { ok: true };
  return { ok: false, need, now, txt: T(`${c.L} ilerlemen %${need} olunca açılır (şu an %${now}).`, `Opens when your ${c.L} progress reaches ${need}% (now ${now}%).`) };
};
const isOpen = (c) => gate(c).ok;
const TEASE = {
  s01: ['Bir sabah dojo boş; duvarda tek bir not var.', 'One morning the dojo is empty; there is a single note on the wall.'],
  s02: ['Yağmurun adını unutan köye yağmur yağmıyor.', 'A village that forgot the word for rain gets no rain.'],
  s03: ['Samuray olmak isteyen bir tanuki hep çaydanlığa dönüşür.', 'A tanuki who wants to be a samurai keeps turning into a tea kettle.'],
  s04: ['Gökten geçen bir mürekkep lekesi "ışık" kelimesini yutar.', 'An ink blot crossing the sky swallows the word "light".'],
  s05: ['Sahibi gidince yürümeye başlayan evler.', 'Houses that start walking when their owners leave.'],
  s06: ['Huysuz bir maymun usta, üç gün boyunca yalnız çay demletir.', 'A grumpy monkey master makes Kon brew tea for three days.'],
  s07: ['Dokunduğu her şeyi donduran küçük bir kar kızı.', 'A little snow girl who freezes everything she touches.'],
  s08: ['Bilmeceyi bilmeyeni geçirmeyen bir oni ve dönen bir köprü.', 'An oni who lets no one pass without a riddle, and a turning bridge.'],
  s09: ['Hiç ulaştırılamamış mektupların postanesinde Kon\'un adı yazan bir zarf.', 'In a post office of undelivered letters, an envelope with Kon\'s name.'],
  s10: ['Kelimelerin satıldığı gece pazarında bir ad, bir sandviçe satılır.', 'At a night market of words, a name is sold for a sandwich.'],
  s11: ['Ağaçlarından mürekkep damlayan bir orman ve herkesin kendi korkusu.', 'A forest dripping ink, and everyone\'s own fear.'],
  s12: ['Kon gölgeyle tek başına yüzleşir.', 'Kon faces the shadow alone.'],
  s13: ['Bir kelime, zorla değil anılarla geri gelir.', 'A word comes back not by force, but through memories.'],
  s14: ['Aynalar Kurogane\'nin geçmişini gösterir.', 'The mirrors show Kurogane\'s past.'],
  s15: ['Unutulmaktan korkan biri bir söz alır.', 'Someone afraid of being forgotten accepts a promise.'],
  s16: ['Yenmek yerine anlamayı seçmek.', 'Choosing to understand instead of to defeat.'],
  s17: ['Kimsenin konuşmadığı, yalnız tabelaların "konuştuğu" bir başkent.', 'A capital where no one speaks and only the signs "talk".'],
  s18: ['Kon sonunda ustasını bulur.', 'At last Kon finds the master.'],
  s19: ['Gölgeyi durdurmanın bir bedeli var.', 'Stopping the shadow has a price.'],
  s20: ['Sevgiyle söylenmiş bir ad unutulur mu?', 'Can a name said with love be forgotten?']
};
const GRAM = {
  s01: ['Selamlaşma, です/ます, は・を・に', 'Greetings, です/ます, は・を・に'], s02: ['あります/います, renk ve hava kelimeleri', 'あります/います, colours and weather'],
  s03: ['Kendini tanıtma, sayılar ve sayaçlar (〜人・〜ひき・〜けん)', 'Self-introduction, numbers and counters (〜人・〜ひき・〜けん)'], s04: ['Geçmiş zaman 〜ました, い-sıfatlar (〜く なる)', 'Past tense 〜ました, い-adjectives (〜く なる)'],
  s05: ['て-biçimi, 〜てあげる, 〜てしまう', 'て-form, 〜てあげる, 〜てしまう'], s06: ['〜なさい, 〜たら, 〜ことに する', '〜なさい, 〜たら, 〜ことに する'],
  s07: ['〜ば〜ほど, 〜ように, 〜ても いい', '〜ば〜ほど, 〜ように, 〜ても いい'], s08: ['Koşul 〜ば, 〜なら, まるで〜ように', 'Conditional 〜ば, 〜なら, まるで〜ように'],
  s09: ['〜らしい, 〜ようだ, edilgen 〜られる, mektup dili', '〜らしい, 〜ようだ, passive 〜られる, letter style'], s10: ['Edilgen 〜られる, 〜ほど, 〜かもしれない', 'Passive 〜られる, 〜ほど, 〜かもしれない'],
  s11: ['Ettirgen-edilgen 〜させられる, 〜しかない, それぞれ', 'Causative-passive 〜させられる, 〜しかない, それぞれ'], s12: ['〜はずだ, 〜てしまう, 〜たがる', '〜はずだ, 〜てしまう, 〜たがる'],
  s13: ['〜にすぎない, 〜うちに, 〜わけでは ない', '〜にすぎない, 〜うちに, 〜わけでは ない'], s14: ['〜に違いない, 〜につれて, 〜ば〜ほど', '〜に違いない, 〜につれて, 〜ば〜ほど'],
  s15: ['〜て初めて, 〜ずにはいられない, 〜はずがない', '〜て初めて, 〜ずにはいられない, 〜はずがない'], s16: ['〜しか〜ない, 〜あまり, 〜ずにすむ', '〜しか〜ない, 〜あまり, 〜ずにすむ'],
  s17: ['Yazı dili: 〜ぬ, 〜ごとし, 〜にもかかわらず, 〜すら', 'Written style: 〜ぬ, 〜ごとし, 〜にもかかわらず, 〜すら'], s18: ['〜んとする, 〜限りにおいて, 〜もろともに, さながら', '〜んとする, 〜限りにおいて, 〜もろともに, さながら'],
  s19: ['〜ねばならぬ, 〜ざる, 〜や否や yerine 〜と同時に', '〜ねばならぬ, 〜ざる, 〜と同時に'], s20: ['〜ことなく, 〜得る, 〜に のみ, edebî anlatım', '〜ことなく, 〜得る, 〜に のみ, literary narration']
};
const tease = c => (TEASE[c.id] || ['', ''])[en() ? 1 : 0];
// ilerleme verisi için açık/çalışılmış seviyeleri yükle (N4+)
const needLevels = () => LEVELS.slice(1).filter(L => (A.S.lv && A.S.lv[L] && Object.keys(A.S.lv[L]).length) || placedRank() >= RANK[L] - 1 || (A.S.settings.level && RANK[A.S.settings.level] >= RANK[L]));
const loadLevels = () => Promise.all(needLevels().map(L => A.loadLevel ? A.loadLevel(L).catch(() => null) : null));
const chars = c => c.s.reduce((a, s) => a + plain(s[1]).length, 0);
const mins = c => Math.max(3, Math.round(chars(c) / CPM[c.L] + c.q.length * 0.7));
// 21 Ara: kuyruk sayısı artık rütbeye bağlı (tek omurga, js/titles.js), kendi %5/25/50/75 eşiğini tutmaz.
// 18 rütbe / 2 = 9 kuyruk. Bölümlerin açılma şartı (gate/LES, altta) değişmedi; yalnız GÖSTERİLEN sayaç buradan gelir.
const tailsNow = () => {
  if (A.unvan) { try { return Math.max(1, Math.min(9, Math.ceil((A.unvan().idx + 1) / 2))); } catch (e) { } }
  return CH().reduce((m, c) => st()[c.id] ? Math.max(m, c.tails) : m, 1); // A.unvan henüz yoksa eski hesap (yedek)
};
A.storyTails = () => CH().length ? tailsNow() : 0;
const ttl = c => en() ? c.t[1] : c.t[0];

// küçük, özgün tilki çizimi (tek renk mürekkep + kırmızı)
const FOX = `<svg class="sb-foxsvg" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 10 L24 22 L40 22 L54 10 L50 34 Q46 50 32 56 Q18 50 14 34 Z" fill="#e0663f"/><path d="M14 34 Q22 40 32 40 Q42 40 50 34 Q46 50 32 56 Q18 50 14 34 Z" fill="#fff6ee"/><path d="M13 13 L22 22 L17 26 Z M51 13 L42 22 L47 26 Z" fill="#7a2c12" opacity=".55"/><circle cx="24" cy="31" r="2.6" fill="#1d1d1f"/><circle cx="40" cy="31" r="2.6" fill="#1d1d1f"/><path d="M29 42 Q32 45 35 42" stroke="#1d1d1f" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="32" cy="39" r="2" fill="#1d1d1f"/><path d="M27 15 Q32 12 37 15" stroke="#c0392b" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`;
const openN = () => CH().length ? CH().filter(c => isOpen(c)).length : null;
A.storyBanner = (compact) => {
  const n = Object.keys(st()).length, o = openN();
  return `<div class="card storyban ${compact ? 'sb-compact' : ''}" role="group" aria-label="${T("Kitsune'nin Yolu", 'The Way of the Kitsune')}">${FOX}<span class="sb-t"><b>${T("Kitsune'nin Yolu", 'The Way of the Kitsune')} <span class="jp" lang="ja">狐の道</span></b>
   <span class="muted sm">${T('Japonca öğrendikçe yeni bölümlerini keşfet.', 'Discover new chapters as you learn Japanese.')}${compact ? '' : ' ' + T("Tek kuyruklu tilki Kon'un, kelimeleri yiyen bir gölgeye karşı yolculuğu; N5'ten N1'e Japonca.", "Kon the one-tailed fox's journey against a shadow that eats words, in Japanese from N5 to N1.")}</span>
   ${n ? `<span class="sb-prog sm">${T(`${n}/20 bölüm okundu`, `${n}/20 chapters read`)}</span>` : ''}</span>
   <span class="sb-act"><a class="btn sm pri" href="#stories">${T('Hikâyeyi keşfet', 'Explore the story')}</a>${compact ? `<button class="btn sm ghost sb-x" type="button" aria-label="${T('Gizle', 'Hide')}" title="${T('Bir hafta gizle', 'Hide for a week')}">✕</button>` : ''}</span></div>`;
};
// Bugün: küçük, kapatılabilir tanıtım (ders sırasında değil; ilk dersten sonra; kapatılırsa 7 gün görünmez)
const promoOk = () => { try { const h = +localStorage.getItem('rg-sbx') || 0; return Date.now() - h > 7 * 864e5; } catch (e) { return true; } };
document.addEventListener('click', e => { const x = e.target.closest && e.target.closest('.sb-x'); if (!x) return; try { localStorage.setItem('rg-sbx', String(Date.now())); } catch (er) { } const c = x.closest('.storyban'); if (c) c.remove(); });

V.hikaye = {
  html() {
    if (!CH().length) return `<p class="muted">${T('Hikâye yükleniyor…', 'Loading the story…')}</p>`;
    const list = CH(), next = list.find((c, i) => !st()[c.id] && isOpen(c));
    const tails = tailsNow();
    return `<section class="hero storyhero"><div><div class="lvl-tag">${T('İsteğe bağlı okuma kitabı', 'Optional reading book')} · 物語</div><h2>${T("Kitsune'nin Yolu", 'The Way of the Kitsune')} <span class="jp" lang="ja">狐の道</span></h2>
      <p class="lead">${T("Tek kuyruklu genç tilki Kon, kaybolan ustası Kurogane'yi ararken kelimeleri yiyen bir mürekkep gölgesiyle karşılaşır. Hikâye N5'te kısa, sade cümlelerle başlar; sen ilerledikçe dili de büyür.", 'Kon, a young one-tailed fox, sets out to find its vanished master Kurogane and meets an ink shadow that eats words. The story starts with short, simple N5 sentences and its language grows as you do.')}</p>
      ${next ? `<div class="row" style="margin-top:12px"><a class="btn pri" href="#story-${next.id}">${st()[list[0].id] ? T('Kaldığın yerden devam et', 'Continue reading') : T('Okumaya başla', 'Start reading')}: ${esc(ttl(next))}</a></div>` : ''}</div>
      <div class="sb-tails" aria-label="${T('Kon\'un kuyrukları', 'Kon\'s tails')}: ${tails}/9">${FOX}<span>${tails}/9 ${T('kuyruk', 'tails')}</span><div class="tailrow">${Array.from({ length: 9 }, (_, i) => `<i class="${i < tails ? 'on' : ''}"></i>`).join('')}</div>${A.unvan ? `<a class="sb-rank" href="#titles"><small class="muted">${T('Şu anki rütben', 'Your current rank')}: <b>${esc(A.unvan().name)}</b></small></a>` : ''}</div></section>
      <p class="muted sm">${T('Hikâye Japonca. Bölümler sen Japonca öğrendikçe açılır: her bölüm, o seviyedeki ilerlemene bağlı (Yolculuk ve dersler). Seviye tespitiyle ya da deneme sınavıyla geçtiğin seviyelerin bölümleri açıktır. Kelimeye dokununca okunuşu ve anlamı çıkar; çeviri yalnız istersen açılır.', 'The story is in Japanese. Chapters open as you learn: each one depends on your progress in that level (Journey and lessons). Chapters of levels you passed by placement or a practice exam are open. Tap a word for its reading and meaning; translations open only when you ask.')}</p>
      ${PARTS().map(([L, ja, name], pi) => `<h3 class="sb-part"><span class="pill">${L}</span> ${T(`${pi + 1}. kısım`, `Part ${pi + 1}`)} — ${esc(name)} <span class="jp muted" lang="ja">${ja}</span></h3>
      <div class="grid sbgrid">${list.map((c, i) => [c, i]).filter(([c]) => c.L === L).map(([c, i]) => {
        const r = st()[c.id], open = isOpen(c);
        return open ? `<a class="card sbc ${r ? 'done' : ''} ${c === next ? 'next' : ''}" href="#story-${c.id}"><span class="sbn">${i + 1}</span><b>${esc(ttl(c))}</b><span class="jp muted" lang="ja">${esc(c.t[2])}</span><span class="sb-tz">${esc(tease(c))}</span><span class="muted sm">~${mins(c)} ${T('dk', 'min')}${r ? ` · ✓ %${r.p}` : ''}</span></a>`
          : (g => `<div class="card sbc locked" aria-disabled="true"><span class="sbn">${i + 1}</span><b>🔒 ${esc(ttl(c))}</b><span class="sb-tz">${esc(tease(c))}</span><span class="sb-need">🎯 ${esc(g.txt)}</span>${g.need ? `<div class="bar sb-bar"><i style="width:${Math.min(100, Math.round(g.now / g.need * 100))}%"></i></div>` : ''}</div>`)(gate(c));
      }).join('')}</div>`).join('')}
      <p class="muted sm" style="margin-top:18px">${T('Özgün hikâye: Ronin Gakuen. Sesler VOICEVOX ile üretilmiştir (insan kaydı değildir): ', 'Original story by Ronin Gakuen. Voices generated with VOICEVOX (not human recordings): ')}VOICEVOX:No.7 · 春日部つむぎ · 青山龍星 · ずんだもん · 波音リツ · 冥鳴ひまり · 四国めたん · ちび式じい · 玄野武宏 · 中国うさぎ · もち子(cv 明日葉よもぎ) · 九州そら</p>`;
  },
  bind() { }
};

let run = 0;
const stopAll = () => { run++; A.stopSpeak && A.stopSpeak(); $$('.sline.playing').forEach(x => x.classList.remove('playing')); const b = $('#sb-all'); if (b) b.textContent = '▶ ' + T('Tümünü dinle', 'Listen to all'); };
async function playFrom(c, i0) {
  const my = ++run, b = $('#sb-all'); if (b) b.textContent = '⏹ ' + T('Durdur', 'Stop');
  for (let i = i0; i < c.s.length; i++) {
    if (my !== run) return;
    const el = document.getElementById('sl-' + i); $$('.sline.playing').forEach(x => x.classList.remove('playing'));
    if (el) { el.classList.add('playing'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    const ok = await A.speak(c.s[i][1], { voice: VO()[c.s[i][0]] });
    if (!ok || my !== run) break;
    await new Promise(r => setTimeout(r, 250));
  }
  if (my === run) stopAll();
}

V.hikayebolum = {
  html(id) {
    const list = CH(), i = list.findIndex(c => c.id === id), c = list[i];
    if (!c) return `<p>${T('Bölüm bulunamadı.', 'Chapter not found.')}</p><a class="btn" href="#stories">${T('Kitaba dön', 'Back to the book')}</a>`;
    if (!isOpen(c)) { const g = gate(c); return `<div class="crumbs"><a href="#stories">${T("Kitsune'nin Yolu", 'The Way of the Kitsune')}</a></div><div class="card"><h2>🔒 ${esc(ttl(c))}</h2><p>${esc(tease(c))}</p><p><b>🎯 ${esc(g.txt)}</b></p><div class="row"><a class="btn pri" href="#journey">${T("Yolculuk'a git", 'Go to the Journey')}</a><a class="btn" href="#stories">${T('Kitaba dön', 'Back to the book')}</a></div></div>`; }
    const part = PARTS().find(p => p[0] === c.L), r = st()[c.id];
    const fu = A.S.settings.furigana === false ? false : RANK[c.L] <= 2;
    const line = (s, k) => {
      const w = who(s[0], c.id), tr = en() ? s[3] : s[2];
      return `<div class="rxs sline ${w ? 'dlg' : ''}" id="sl-${k}" ${w ? `style="--sc:${COLOR[s[0]] || '#777'}"` : ''}>${w ? `<span class="swho" lang="ja">${esc(w[0])}<small lang="${en() ? 'en' : 'tr'}">${esc(w[1])}</small></span>` : ''}<div class="rxline"><span class="rxj">${ruby(s[1])}</span><span class="rxact"><button class="rxtb" data-i="${k}" aria-expanded="false" title="${T('Çeviri', 'Translation')}">${T('TR', 'EN')}</button><button class="btn sm" data-sv="${k}" aria-label="${T('Dinle', 'Listen')}">🔊</button></span></div><span class="rxtr" id="rxt-${k}" hidden lang="${en() ? 'en' : 'tr'}">${esc(tr)}</span></div>`;
    };
    return `<div class="crumbs"><a href="#stories">${T("Kitsune'nin Yolu", 'The Way of the Kitsune')}</a> › ${T(`${i + 1}. bölüm`, `Chapter ${i + 1}`)}</div>
    <div class="rxhead" style="--gc:#c0392b"><div class="rxg"><span class="rxicon" aria-hidden="true">🦊</span>${T(`${RANK[c.L] + 1}. kısım`, `Part ${RANK[c.L] + 1}`)} · ${esc(part[2])} <span class="jp" lang="ja">· ${part[1]}</span><span class="pill">${c.L}</span></div>
     <h2>${i + 1}. ${esc(ttl(c))} <span class="jp muted" lang="ja">${ruby(c.t[2])}</span></h2>
     <p class="muted sm">~${mins(c)} ${T('dk', 'min')} · ${c.s.length} ${T('cümle', 'sentences')} · ${chars(c)} ${T('karakter', 'chars')} · ${c.q.length} ${T('soru', 'questions')}${r ? ` · ${T('son sonuç', 'last')} %${r.p}` : ''}</p>
     <ol class="rxsteps"><li>${T('Önce çeviriye bakmadan oku', 'Read without the translation first')}</li><li>${T('Takıldığın kelimeye dokun; zor cümlede çeviri düğmesine bas', 'Tap a word you are stuck on; tap the translation button on hard sentences')}</li><li>${T('Sorularla kendini dene', 'Check yourself with the questions')}</li></ol></div>
    <div class="rxbar"><button class="btn sm pri" id="sb-all">▶ ${T('Tümünü dinle', 'Listen to all')}</button><button class="btn sm" id="rx-tr">${T('Tüm çevirileri göster', 'Show all translations')}</button><label class="btn sm rxfu"><input type="checkbox" id="rx-fu" ${fu ? 'checked' : ''}> ${T('Furigana', 'Furigana')}</label></div>
    <article class="paper storypaper ${fu ? '' : 'nofu'}" lang="ja" style="--gc:#c0392b"><div class="paper-h"><span aria-hidden="true">📖</span> 狐の道 · ${esc(c.t[2])}</div><div class="rxtext jp">${c.s.map(line).join('')}</div></article>
    ${GRAM[c.id] ? `<section class="card sb-gram"><h3>🧩 ${T('Bu bölümdeki dil bilgisi', 'Grammar in this chapter')}</h3><p class="jp" lang="ja">${esc(GRAM[c.id][en() ? 1 : 0])}</p><p class="muted sm">${T('Bu yapıların anlatımı ilgili seviyenin Dersler sayfasında.', 'These patterns are explained on the Lessons page of the level.')}</p></section>` : ''}
    <section class="card rxgl"><h3>📘 ${T('Anahtar kelimeler', 'Key words')} <span class="muted sm">${c.gl.length}</span></h3><div class="glgrid">${c.gl.map((g, k) => `<div class="glc"><span class="glw jp" lang="ja">${esc(g[0])}</span><span class="glr jp" lang="ja">${g[1] !== g[0] ? esc(g[1]) : ''}</span><span class="glm">${esc(en() ? g[3] : g[2])}</span><button class="btn sm sb-add" data-k="${k}">＋ ${T('Tekrara ekle', 'Add to review')}</button></div>`).join('')}</div></section>
    <section class="card rxqs" id="rx-q"><h3>❓ ${T('Sorular', 'Questions')} <span class="muted sm" id="rx-qn">0/${c.q.length}</span></h3>${c.q.map((q, k) => `<div class="rxq" data-k="${k}"><p class="jp" lang="ja"><span class="qn">${k + 1}</span> ${ruby(q[0])}</p><div class="opts">${shuf(q[2], c.id + k).map(o => `<button class="opt jp" lang="ja" data-o="${esc(o)}">${ruby(o)}</button>`).join('')}</div><p class="rxexp muted sm" hidden></p></div>`).join('')}
     <div class="rxres" id="rx-res" hidden></div></section>
    <div class="row">${i + 1 < list.length ? `<a class="btn pri" id="sb-next" href="#story-${list[i + 1].id}" ${r ? '' : 'hidden'}>${T('Sonraki bölüm', 'Next chapter')}: ${esc(ttl(list[i + 1]))} →</a>` : ''}<a class="btn" href="#stories">${T('Kitaba dön', 'Back to the book')}</a></div>`;
  },
  bind(id) {
    const list = CH(), i = list.findIndex(c => c.id === id), c = list[i]; if (!c || !isOpen(c)) return;
    $$('.rxtb').forEach(b => b.onclick = () => { const t = $('#rxt-' + b.dataset.i); t.hidden = !t.hidden; b.setAttribute('aria-expanded', String(!t.hidden)); b.classList.toggle('on', !t.hidden); });
    $$('[data-sv]').forEach(b => b.onclick = e => { e.stopPropagation(); stopAll(); const k = +b.dataset.sv; A.speak(c.s[k][1], { voice: VO()[c.s[k][0]] }); });
    const all = $('#sb-all'); if (all) all.onclick = () => { if (/⏹/.test(all.textContent)) stopAll(); else playFrom(c, 0); };
    const fu = $('#rx-fu'); if (fu) fu.onchange = () => $('.storypaper').classList.toggle('nofu', !fu.checked);
    const ta = $('#rx-tr'); if (ta) ta.onclick = () => { const show = $$('.rxtr').some(t => t.hidden); $$('.rxtr').forEach(t => t.hidden = !show); $$('.rxtb').forEach(b => { b.setAttribute('aria-expanded', String(show)); b.classList.toggle('on', show); }); ta.textContent = show ? T('Çevirileri gizle', 'Hide translations') : T('Tüm çevirileri göster', 'Show all translations'); };
    if (A.bindWordTips) A.bindWordTips($('.storypaper'), c.gl.map(g => [g[0], g[1], en() ? g[3] : g[2]]));
    $$('.sb-add').forEach(b => b.onclick = () => { const g = c.gl[+b.dataset.k]; const r = A.addToReview ? A.addToReview(g[0], g[1], en() ? g[3] : g[2]) : null; b.outerHTML = `<span class="muted sm">✓ ${r && r.already ? T('zaten listede', 'already in list') : T('eklendi', 'added')}</span>`; });
    const t0 = Date.now(), ans = {}, before = tailsNow();
    $$('.rxq').forEach(qd => {
      const k = +qd.dataset.k, q = c.q[k];
      qd.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        if (ans[k] !== undefined) return;
        const ok = b.dataset.o === q[1]; ans[k] = ok;
        qd.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.dataset.o === q[1]) o.classList.add('ok'); });
        if (!ok) b.classList.add('bad');
        qd.classList.add(ok ? 'right' : 'wrong'); $('#rx-qn').textContent = Object.keys(ans).length + '/' + c.q.length;
        const e = qd.querySelector('.rxexp'); e.hidden = false; e.innerHTML = (ok ? '✓ ' : '✗ ' + T('Doğru cevap: ', 'Answer: ') + `<span class="jp" lang="ja">${ruby(q[1])}</span> — `) + esc(en() ? q[4] : q[3]);
        A.sfx && A.sfx(ok ? 'ok' : 'bad');
        if (A.stat) try { A.stat('dokkai', ok); } catch (er) { }
        if (Object.keys(ans).length === c.q.length) {
          const p = Math.round(100 * Object.values(ans).filter(Boolean).length / c.q.length);
          const old = st()[c.id]; st()[c.id] = { p: old && old.p > p ? old.p : p, d: today(), n: ((old && old.n) || 0) + 1 };
          const m = (Date.now() - t0) / 60000; if (m >= 0.3) { A.S.rxSpeed = (A.S.rxSpeed || []).concat([{ L: c.L, cpm: Math.round(chars(c) / m), d: today() }]).slice(-60); }
          A.save();
          const after = tailsNow(), res = $('#rx-res'); res.hidden = false; res.classList.toggle('ok', p >= 80);
          res.innerHTML = (after > before ? `<p class="sb-reward">🦊 ${T(`Kon'un ${after}. kuyruğu çıktı!`, `Kon grew tail number ${after}!`)}</p>` : '') + esc(p >= 80 ? T(`%${p} — bölümü anladın. Kon seninle gurur duyuyor.`, `${p}% — you understood the chapter. Kon is proud of you.`) : T(`%${p} — çevirilere bakıp bölümü bir kez daha oku; bir sonraki bölüm yine de açıldı.`, `${p}% — check the translations and read it again; the next chapter is open anyway.`));
          const nx = $('#sb-next'); if (nx) nx.hidden = false;
          A.checkBadges && A.checkBadges();
        }
      });
    });
  }
};
function shuf(a, seed) { let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0; const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) | 0; const j = Math.abs(h) % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }

// rota
const r0 = A.route;
A.route = function () {
  if (A.sess) return;
  const h = decodeURIComponent(A.rt((location.hash || '').slice(1)));
  const m = h.match(/^hikaye(?:-(s\d\d))?$/);
  if (!m) { stopAll(); return r0.apply(this, arguments); }
  stopAll();
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'okuma'));
  const draw = () => {
    const v = m[1] ? V.hikayebolum : V.hikaye;
    $('#view').innerHTML = v.html(m[1]); A.bindSay && A.bindSay($('#view')); v.bind(m[1]);
    document.body.classList.toggle('nofuri', A.S.settings.furigana === false);
  };
  if (CH().length && !needLevels().some(L => !(window.JD.lv && JD.lv[L]))) draw();
  else { $('#view').innerHTML = `<p class="muted">${T('Hikâye yükleniyor…', 'Loading the story…')}</p>`; load().then(loadLevels).then(draw).catch(() => { $('#view').innerHTML = `<div class="card"><p>${T('Hikâye yüklenemedi. Bağlantını kontrol edip sayfayı yenile.', 'The story could not be loaded. Check your connection and reload.')}</p><a class="btn" href="#reading">${T('Okuma', 'Reading')}</a></div>`; }); }
  window.scrollTo(0, 0);
};
// Bugün sayfalarına kompakt kart (ilk adımdan sonra)
const addPromo = h => { try { if (!promoOk() || !firstStep()) return h; const j = h.indexOf('class="card ptoday"'); if (j < 0) return h + A.storyBanner(true); const e = h.indexOf('</a>', j); return e > 0 ? h.slice(0, e + 4) + A.storyBanner(true) + h.slice(e + 4) : h; } catch (er) { return h; } };
const wrapToday = () => { if (V.bugun) { const hb = V.bugun.html; V.bugun.html = function (a) { return addPromo(hb.call(this, a)); }; } if (A.lvViews && A.lvViews.today) { const t0 = A.lvViews.today; A.lvViews.today = L => addPromo(t0(L)); } const h = A.rt(location.hash.slice(1)); if (!h || h === 'bugun' || /^lv-n\d-bugun$/.test(h)) { try { A.route(); } catch (e) { } } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapToday); else setTimeout(wrapToday, 0);
// Okuma sayfalarına kitap kartı
if (V.okuma) { const h0 = V.okuma.html; V.okuma.html = function (a) { const h = h0.call(this, a); return h.replace(/(<\/section>)/, '$1' + A.storyBanner()); }; }
const LV = A.lvViews;
if (LV && LV.oku) { const h1 = LV.oku; LV.oku = (L, a) => { const h = h1(L, a); const j = h.indexOf('</section>'); return j > 0 ? h.slice(0, j + 10) + A.storyBanner() + h.slice(j + 10) : A.storyBanner() + h; }; }
})();
