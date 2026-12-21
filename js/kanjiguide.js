/* Ronin Gakuen — kanji okuma rehberi (on'yomi / kun'yomi), radikal sistemi ve başlangıç rehberi
   Veriler: data/onkun.js (N5–N3 kelimeleri, KANJIDIC okunuşlarına göre otomatik sınıflandırıldı; belirsizler çıkarıldı),
            data/radicals.js (KanjiVG bileşen/radikal bilgisi + elle yazılmış Türkçe açıklamalar). */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, ITEM, today } = A, V = A.V;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
let dataP = null;
const load = () => dataP || (dataP = Promise.all(['data/onkun.js', 'data/radicals.js', 'data/radcomp.js'].map(src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); })).concat(window.RG_L10N ? [RG_L10N.load('radicals'), RG_L10N.load('onkun')] : [])).then(() => { if ((A.S.settings.ui || 'tr') !== 'tr' && window.JD.radicals) { JD.radicals.forEach(r => { if (r.me) r.m = r.me; }); if (JD.kmeanEn) Object.assign(JD.kmean, JD.kmeanEn); if (window.RG_L10N) { RG_L10N.apply('radicals', JD); RG_L10N.apply('onkun', JD); } } }));
A.loadKanjiGuide = () => load();
// kanji sayfalarına 'Parçalar ve anlam' kutusu
A.fillKanjiParts = (el, ch) => { if (!el) return; load().then(() => { const a = A.kanjiAnalysis(ch); if (!a) return; const P = JD.radcomp[ch], rd = P.find(x => x[1] === 'r'), r = rd && JD.radicals.find(x => x.r === rd[0] || x.v.includes(rd[0])); el.innerHTML = `<h3>${T('Parçalar ve anlam', 'Parts and meaning')}</h3>${a}${r ? `<p class="sm"><a href="#radical-${encodeURIComponent(r.r)}">${T(`${r.r} radikali birleşik kanjilerde nasıl çalışır? →`, `How the ${r.r} radical works in compounds →`)}</a></p>` : ''}`; }).catch(() => { }); };
const lazy = (v) => ({ html(a) { return `<p class="muted">${T('Yükleniyor…', 'Loading…')}</p>`; }, bind(a) { const want = location.hash; load().then(() => { if (location.hash !== want) return; $('#view').innerHTML = v.html(a); A.bindSay($('#view')); v.bind && v.bind(a); document.body.classList.toggle('nofuri', A.S.settings.furigana === false); }); } });
const LVL = ['N5', 'N4', 'N3', 'N2', 'N1'];
const upTo = L => LVL.slice(0, LVL.indexOf(L) + 1);

/* ================= ON'YOMI / KUN'YOMI ================= */
const OK = {
  html() {
    const ex = (w, r, note) => `<tr><td class="jp" style="font-size:20px">${A.fmt(`{${w}|${r}}`)}</td><td>${note}</td><td>${A.sayBtn(r)}</td></tr>`;
    return `<div class="crumbs"><a href="#kanji">Kanji</a></div>
    <h2>${T("Kanji nasıl okunur? On'yomi ve kun'yomi", "How to read kanji: on'yomi & kun'yomi")}</h2>
    <p class="lead">${T('Bir kanjinin anlamını bilmek (ör. 山 = dağ) okumak için yetmez: aynı kanji kelimeye göre farklı okunur. Bu rehber hangi okunuşun ne zaman kullanıldığını adım adım anlatır.', 'Knowing what a kanji means (e.g. 山 = mountain) is not enough to read it: the same kanji is read differently depending on the word. This guide explains step by step which reading is used when.')}</p>
    <nav class="toc">${(A.S.settings.ui && A.S.settings.ui !== 'tr' ? ['Two readings', 'Rule 1', 'Rule 2', 'Mixed', 'Sound changes', 'Special readings', 'Numbers', 'Strategy', 'Practice'] : ['İki okunuş', 'Kural 1', 'Kural 2', 'Karışık', 'Ses değişimleri', 'Özel okunuşlar', 'Sayılar', 'Strateji', 'Alıştırma']).map((t, k) => `<a href="#kanji-readings" data-jump="ok${k + 1}">${k + 1}. ${t}</a>`).join('')}</nav>
    <section id="ok1" class="lsec"><h3>1. ${T('Neden iki okunuş var?', 'Why are there two readings?')}</h3>
     ${T(`<p>Kanjiler MS 5–6. yüzyıllarda Çin'den geldi. Japonlar her kanjiyi iki şekilde okumaya başladı:</p>
     <ul><li><b>On'yomi (音読み, "ses okunuşu")</b>: Kanjinin o dönemki <b>Çince telaffuzundan</b> gelir. Sözlüklerde genellikle <b>katakana</b> ile yazılır: 山 → <span class="jp">サン</span>.</li>
     <li><b>Kun'yomi (訓読み, "anlam okunuşu")</b>: Kanjinin anlamına denk gelen <b>öz Japonca kelimedir</b>. Sözlüklerde <b>hiragana</b> ile yazılır: 山 → <span class="jp">やま</span>.</li></ul>
     <p>Yani 山'ın anlamı "dağ"dır; tek başına <span class="jp">やま</span> (kun), 富士山 içinde <span class="jp">さん</span> (on) okunur. Bir kanjinin birden fazla on ya da kun okunuşu olabilir; ama her kelimede yalnızca biri kullanılır.</p>`,
     `<p>Kanji came to Japan from China around the 5th–6th centuries AD. The Japanese began reading each kanji in two ways:</p>
     <ul><li><b>On'yomi (音読み, "sound reading")</b>: comes from the kanji's <b>Chinese pronunciation</b> of that era. Dictionaries usually write it in <b>katakana</b>: 山 → <span class="jp">サン</span>.</li>
     <li><b>Kun'yomi (訓読み, "meaning reading")</b>: the <b>native Japanese word</b> matching the kanji's meaning. Dictionaries write it in <b>hiragana</b>: 山 → <span class="jp">やま</span>.</li></ul>
     <p>So 山 means "mountain"; on its own it's read <span class="jp">やま</span> (kun), and inside 富士山 it's read <span class="jp">さん</span> (on). A kanji can have more than one on or kun reading, but only one is used in any given word.</p>`)}
     <div class="scroll"><table class="jtable"><tr><th>Kanji</th><th>${T('Anlam', 'Meaning')}</th><th>On'yomi</th><th>Kun'yomi</th></tr>
      <tr><td class="jp">山</td><td>${T('dağ', 'mountain')}</td><td class="jp">サン</td><td class="jp">やま</td></tr><tr><td class="jp">水</td><td>${T('su', 'water')}</td><td class="jp">スイ</td><td class="jp">みず</td></tr>
      <tr><td class="jp">食</td><td>${T('yemek', 'to eat')}</td><td class="jp">ショク</td><td class="jp">た(べる)</td></tr><tr><td class="jp">人</td><td>${T('insan', 'person')}</td><td class="jp">ジン・ニン</td><td class="jp">ひと</td></tr></table></div></section>
    <section id="ok2" class="lsec"><h3>2. ${T('Kural 1: Tek başına ya da hiraganayla biten kanji → genellikle kun', 'Rule 1: A kanji standing alone or followed by hiragana → usually kun')}</h3>
     <p>${T(`Kanji kelimede <b>tek başına</b> duruyorsa ya da arkasından <b>hiragana ekleri (okurigana)</b> geliyorsa çoğunlukla kun'yomi okunur. Fiiller ve i-sıfatlar neredeyse her zaman böyledir.`, `If a kanji <b>stands alone</b> in a word or is followed by <b>hiragana endings (okurigana)</b>, it's usually read with kun'yomi. Verbs and i-adjectives are almost always like this.`)}</p>
     <div class="scroll"><table class="jtable">${ex('山', 'やま', T('dağ — tek başına → kun', 'mountain — alone → kun'))}${ex('水', 'みず', T('su — tek başına → kun', 'water — alone → kun'))}${ex('食べる', 'たべる', T('yemek — fiil, べる okurigana → kun', 'to eat — verb, べる okurigana → kun'))}${ex('高い', 'たかい', T('yüksek/pahalı — i-sıfat → kun', 'high/expensive — i-adjective → kun'))}${ex('休む', 'やすむ', T('dinlenmek — fiil → kun', 'to rest — verb → kun'))}</table></div>
     <p class="note">${T(`İstisna örneği: 本 (ほん, kitap) ve 茶 (ちゃ, çay) tek başına olduğu hâlde on'yomi okunur. Kural "genellikle" geçerlidir; kelimeyle birlikte öğren.`, `Exceptions: 本 (ほん, book) and 茶 (ちゃ, tea) are read with on'yomi even when standing alone. The rule holds "usually"; learn readings together with the word.`)}</p></section>
    <section id="ok3" class="lsec"><h3>3. ${T('Kural 2: İki ya da daha fazla kanjiden oluşan kelime → genellikle on', 'Rule 2: A word made of two or more kanji → usually on')}</h3>
     <p>${T(`Birden fazla kanji yan yana gelip <b>tek bir kelime</b> oluşturuyorsa (熟語, jukugo) çoğunlukla her biri on'yomi okunur. Bu kelimeler genelde soyut, resmî ya da bilimsel kavramlardır.`, `If several kanji form <b>a single word</b> together (熟語, jukugo), each is usually read with on'yomi. These words are often abstract, formal or scientific concepts.`)}</p>
     <div class="scroll"><table class="jtable">${ex('学生', 'がくせい', '学 ガク + 生 セイ → on + on')}${ex('食事', 'しょくじ', '食 ショク + 事 ジ → on + on')}${ex('富士山', 'ふじさん', T('山 burada サン → on', '山 here is サン → on'))}${ex('電話', 'でんわ', '電 デン + 話 ワ → on + on')}${ex('水曜日', 'すいようび', T('水 スイ (on) — tek başına olsa みず olurdu', '水 スイ (on) — alone it would be みず'))}</table></div>
     <p>${T('Aynı kanjinin iki okunuşunu karşılaştır:', 'Compare the two readings of the same kanji:')} <span class="jp">${A.fmt('{食|た}べる')}</span> (kun) ↔ <span class="jp">${A.fmt('{食事|しょくじ}')}</span> (on) · <span class="jp">${A.fmt('{人|ひと}')}</span> (kun) ↔ <span class="jp">${A.fmt('{日本人|にほんじん}')}</span> (on).</p></section>
    <section id="ok4" class="lsec"><h3>4. ${T('Karışık okunuşlu bileşikler', 'Compounds with mixed readings')}</h3>
     <p>${T('Bazı bileşiklerde bir kanji on, diğeri kun okunur. Bunlar daha azdır; kelimeyle birlikte ezberlenir.', 'In some compounds one kanji is read on and the other kun. These are less common and are memorized with the word.')}</p>
     <ul><li><b>重箱読み (jūbako-yomi)</b>: ${T('önce on, sonra kun', 'on first, then kun')} → <span class="jp">${A.fmt('{本屋|ほんや}')}</span> (本 ホン on + 屋 や kun), <span class="jp">${A.fmt('{台所|だいどころ}')}</span>.</li>
     <li><b>湯桶読み (yutō-yomi)</b>: ${T('önce kun, sonra on', 'kun first, then on')} → <span class="jp">${A.fmt('{朝晩|あさばん}')}</span> (朝 あさ kun + 晩 バン on), <span class="jp">${A.fmt('{手帳|てちょう}')}</span>.</li></ul>
     <p>${T('Ayrıca <b>kun + kun</b> bileşikler de vardır (özellikle gündelik, somut şeylerde):', 'There are also <b>kun + kun</b> compounds (especially for everyday, concrete things):')} <span class="jp">${A.fmt('{花火|はなび}')}</span>, <span class="jp">${A.fmt('{手紙|てがみ}')}</span>.</p></section>
    <section id="ok5" class="lsec"><h3>5. ${T('Ses değişimleri', 'Sound changes')}</h3>
     <ul><li><b>Rendaku (連濁)</b>: ${T('İkinci parçanın ilk sesi yumuşar (k→g, s→z, t→d, h→b):', 'The first sound of the second part becomes voiced (k→g, s→z, t→d, h→b):')} <span class="jp">${A.fmt('{山川|やまがわ}')}</span> (かわ → がわ), <span class="jp">${A.fmt('{手紙|てがみ}')}</span> (かみ → がみ), <span class="jp">${A.fmt('{日曜日|にちようび}')}</span> (ひ → び).</li>
     <li><b>${T('Küçük っ (sokuon)', 'Small っ (sokuon)')}</b>: ${T('ク・キ・ツ・チ ile biten on okunuşu, sonraki ses k/s/t/p ise çoğu zaman っ olur:', 'An on reading ending in ク・キ・ツ・チ often becomes っ when the next sound is k/s/t/p:')} <span class="jp">${A.fmt('{学校|がっこう}')}</span> (がく + こう), <span class="jp">${A.fmt('{一緒|いっしょ}')}</span>.</li>
     <li><b>h → p</b>: ${T('ん ya da っ sonrası:', 'after ん or っ:')} <span class="jp">${A.fmt('{一本|いっぽん}')}</span>, <span class="jp">${A.fmt('{三本|さんぼん}')}</span>.</li></ul></section>
    <section id="ok6" class="lsec"><h3>6. ${T('Özel okunuşlar (jukujikun ve ateji)', 'Special readings (jukujikun and ateji)')}</h3>
     <p>${T('Bazı kelimelerde okunuş <b>tek tek kanjilere bölünemez</b>; kelimenin bütününe aittir. Bunlar kuralla değil, kelime olarak öğrenilir:', 'In some words the reading <b>can\'t be split across the individual kanji</b>; it belongs to the word as a whole. These are learned as words, not by rule:')}</p>
     <div class="scroll"><table class="jtable">${ex('今日', 'きょう', T('bugün', 'today'))}${ex('明日', 'あした', T('yarın', 'tomorrow'))}${ex('大人', 'おとな', T('yetişkin', 'adult'))}${ex('一人', 'ひとり', T('bir kişi', 'one person'))}${ex('二人', 'ふたり', T('iki kişi', 'two people'))}${ex('一日', 'ついたち', T('ayın 1\'i (ama "bir gün" = いちにち)', 'the 1st of the month (but "one day" = いちにち)'))}${ex('お土産', 'おみやげ', T('hediyelik eşya', 'souvenir'))}${ex('眼鏡', 'めがね', T('gözlük', 'glasses'))}</table></div></section>
    <section id="ok7" class="lsec"><h3>7. ${T('Sayılar ve sayaçlar', 'Numbers and counters')}</h3>
     <p>${T(`Sayılar genellikle on'yomi okunur (一 いち, 二 に, 三 さん). Ama <b>つ</b> sayacıyla ve küçük sayılarda kun'yomi kullanılır: ひとつ, ふたつ, みっつ. Gün sayımı karışıktır:`, `Numbers are usually read with on'yomi (一 いち, 二 に, 三 さん). But with the counter <b>つ</b> and small numbers, kun'yomi is used: ひとつ, ふたつ, みっつ. Counting days is mixed:`)} <span class="jp">${A.fmt('{二日|ふつか}')}</span>, <span class="jp">${A.fmt('{三日|みっか}')}</span>, <span class="jp">${A.fmt('{二十日|はつか}')}</span>. ${T('Sayaçlarda ses değişimi sıktır', 'Sound changes are common with counters')}: いっぽん・にほん・さんぼん.</p></section>
    <section id="ok8" class="lsec"><h3>8. ${T('Strateji: yeni bir kelimeyi görünce', 'Strategy: when you see a new word')}</h3>
     <ol>${T(`<li>Kanji tek başına mı, arkasında hiragana var mı? → <b>önce kun'yomi</b> dene.</li><li>İki-üç kanji yan yana mı? → <b>önce on'yomi</b> dene.</li><li>Bilinen bir kelimeye benziyor mu? Aynı kanjili bildiğin kelimeleri hatırla (学生 → 学校).</li><li>Emin değilsen furiganaya bak ya da sözlükte kontrol et; okunuşu <b>kelimeyle birlikte</b> ezberle, kanjiyle tek başına değil.</li><li>Kanjinin içindeki <a href="#radicals">ses ipucu bileşenine</a> bak: 青 (セイ) içeren 晴・清・精 de genellikle セイ okunur.</li>`, `<li>Is the kanji alone, or followed by hiragana? → try <b>kun'yomi first</b>.</li><li>Are two or three kanji side by side? → try <b>on'yomi first</b>.</li><li>Does it resemble a word you know? Recall words you know with the same kanji (学生 → 学校).</li><li>If unsure, check the furigana or a dictionary; memorize the reading <b>together with the word</b>, not with the kanji alone.</li><li>Look at the <a href="#radicals">sound-hint component</a> inside the kanji: 晴・清・精, which contain 青 (セイ), are also usually read セイ.</li>`)}</ol></section>
    <section id="ok9" class="lsec"><h3>9. ${T('Alıştırma: bu kelimede hangisi okunur?', 'Practice: which reading does this word use?')}</h3>
     <p>${T('Kelimeyi gör, okunuş türünü tahmin et; sonra okunuşu ve parça parça açıklamasını gör. Sorular aktif seviyene kadar olan kelimelerden gelir.', 'Look at the word and guess the reading type; then see the reading and a part-by-part explanation. Questions come from words up to your active level.')}</p>
     <div class="row"><label>${T('Seviye', 'Level')} <select id="ok-lv">${['N5', 'N4', 'N3'].map(L => `<option ${L === (A.activeLevel ? (['N2', 'N1'].includes(A.activeLevel()) ? 'N3' : A.activeLevel()) : 'N5') ? 'selected' : ''}>${L}</option>`).join('')}</select></label><button class="btn pri" id="ok-go">${T('15 soruluk alıştırma', '15-question practice')}</button></div>
     <p class="muted sm">${T('Sınıflandırma, KANJIDIC okunuş listelerine göre otomatik yapılmıştır; belirsiz kelimeler alıştırmaya alınmamıştır.', 'Classification was done automatically from KANJIDIC reading lists; ambiguous words were left out of the practice.')}</p></section>`;
  },
  bind() {
    $$('[data-jump]').forEach(a => a.onclick = e => { e.preventDefault(); const t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth' }); });
    $('#ok-go').onclick = () => {
      const L = $('#ok-lv').value, pool = JD.onkun.filter(x => upTo(L).includes(x.lv));
      const byT = t => shuffle(pool.filter(x => x.t === t));
      const pick = shuffle([...byT('on').slice(0, 6), ...byT('kun').slice(0, 6), ...byT('mix').slice(0, 3)]);
      const LAB = { on: T("On'yomi (Çince kökenli)", "On'yomi (Chinese-derived)"), kun: T("Kun'yomi (öz Japonca)", "Kun'yomi (native Japanese)"), mix: T('Karışık (on + kun)', 'Mixed (on + kun)') };
      // data/onkun.js'de yalnız Türkçe anlam (x.tr) var; İngilizce arayüzde önce uygulamanın iki dilli kelime dizinini dene, bulunamazsa Türkçe metne düş
      const wordMean = x => { if (A.isEn && A.isEn() && A.lookupWord) { const hit = A.lookupWord(x.w, x.r, '', []); if (hit && !hit.none && hit.m) return hit.m; } return x.tr || ''; };
      const qs = pick.map(x => ({ id: null, area: 'k', glyph: esc(x.w), cls: x.w.length > 3 ? 'long' : 'mid', prompt: T('Bu kelime hangi okunuşla okunur?', 'Which reading type?'), opts: [LAB.on, LAB.kun, LAB.mix], ans: LAB[x.t], say: x.r, sayAfter: true,
        after: `<div class="jp" style="font-size:24px">${A.fmt(`{${x.w}|${x.r}}`)}</div><div class="muted">${esc(wordMean(x))}</div><div class="segs">${x.seg.map(([c, r, t]) => `<span class="seg ${t}"><b class="jp">${esc(c)}</b> <span class="jp">${esc(r)}</span> <small>${t === 'on' ? 'on' : 'kun'}</small></span>`).join(' + ')}${x.ok ? ` + <span class="seg"><span class="jp">${esc(x.ok)}</span> <small>okurigana</small></span>` : ''}</div>` }));
      A.startSession(qs, { title: T('On / kun alıştırması', 'On/kun practice'), back: '#kanji-readings', srs: false });
    };
  }
};
V['kanji-okuma'] = lazy(OK);

/* ================= RADİKALLER ================= */

/* ---------- birleşik kanji çözümlemesi (radcomp.js: KanjiVG bileşenleri, ses bileşeni işareti, okunuşlar) ---------- */
const isEnUI = () => (A.S.settings.ui || 'tr') !== 'tr';
const cmean = e => { const c = (JD.radcm || {})[e]; if (!c) return ''; return (isEnUI() ? (c[1] || '') : (c[0] || '')).split(/[,;]/).slice(0, 2).join(',').trim(); };
const con = e => ((JD.radcm || {})[e] || [])[2] || '';
const kmean1 = k => String(JD.kmean[k] || '').split(/[,;]/).slice(0, 2).join(',').trim();
const kana2 = s => String(s).split('・');
const POSN = { left: ['solda', 'left'], right: ['sağda', 'right'], top: ['üstte', 'on top'], bottom: ['altta', 'at the bottom'], tare: ['üst-solda', 'top-left'], nyo: ['sol-altta', 'bottom-left'], kamae: ['çevrede', 'around'], nyoc: ['sol-altta', 'bottom-left'] };
// radikalin kanjideki yeri: adından (〜へん, 〜づくり, 〜かんむり…)
function radPlace(r) {
  const n = r.n || '', out = [];
  if (/へん|べん/.test(n)) out.push([T('へん (hen): kanjinin solunda', 'へん (hen): on the left'), 'left']);
  if (/つくり|づくり/.test(n)) out.push([T('つくり (tsukuri): kanjinin sağında', 'つくり (tsukuri): on the right'), 'right']);
  if (/かんむり|がしら|かしら|やね|ぶた/.test(n)) out.push([T('かんむり (kanmuri): kanjinin üstünde', 'かんむり (kanmuri): on top'), 'top']);
  if (/あし/.test(n)) out.push([T('あし (ashi): kanjinin altında', 'あし (ashi): at the bottom'), 'bottom']);
  if (/たれ|だれ/.test(n)) out.push([T('たれ (tare): üstten sola sarkar', 'たれ (tare): hangs over the top-left'), 'tare']);
  if (/にょう|にゅう/.test(n)) out.push([T('にょう (nyō): soldan alta uzanır', 'にょう (nyō): runs from left to bottom'), 'nyo']);
  if (/がまえ|かまえ/.test(n)) out.push([T('かまえ (kamae): kanjiyi çevreler', 'かまえ (kamae): encloses the kanji'), 'kamae']);
  return out;
}
const part = (e, k) => `<span class="cpart ${k === 'r' ? 'is-r' : k === 'p' ? 'is-p' : ''}"><span class="jp" lang="ja">${esc(e)}</span><small>${k === 'r' ? T('anlam', 'meaning') : k === 'p' ? T('ses', 'sound') : ''}${cmean(e) ? (k ? ': ' : '') + esc(cmean(e)) : ''}${k === 'p' && con(e) ? ` · ${esc(con(e))}` : ''}</small></span>`;
// tek kanji için çözümleme satırı
A.kanjiAnalysis = function (k) {
  const P = (JD.radcomp || {})[k]; if (!P) return '';
  const note = (JD.radnote || {})[k], ph = P.find(x => x[1] === 'p'), rd = P.find(x => x[1] === 'r'), kon = (JD.radon || {})[k] || '';
  let why = '';
  if (ph) {
    const same = kana2(kon).some(o => kana2(con(ph[0])).includes(o));
    why = `<b>${T('Anlam + ses', 'Meaning + sound')}</b> (形声): ${rd ? T(`anlam alanını <span class="jp">${esc(rd[0])}</span> (${esc(cmean(rd[0]))}) verir, `, `<span class="jp">${esc(rd[0])}</span> (${esc(cmean(rd[0]))}) gives the meaning field, `) : ''}${T(`okunuşu <span class="jp">${esc(ph[0])}</span> taşır`, `<span class="jp">${esc(ph[0])}</span> carries the sound`)}${con(ph[0]) ? ` (<span class="jp">${esc(con(ph[0]))}</span>)` : ''}. ${kon ? (same ? `✓ ${T('Bugün de okunuşu', 'Today it is still read')} <span class="jp">${esc(kon)}</span>.` : T(`Japoncada okunuşu değişmiş: <span class="jp">${esc(kon)}</span>.`, `The Japanese reading has shifted: <span class="jp">${esc(kon)}</span>.`)) : ''}`;
  }
  if (note) why += `${why ? '<br>' : ''}<b>${note[0] === 'h' ? T('Hatırlatıcı', 'Memory aid') : T('Anlam + anlam', 'Meaning + meaning')}</b>${note[0] === 'g' ? ' (会意)' : ''}: ${esc(isEnUI() ? note[2] : note[1])}`;
  if (!why) why = `${T('Parçaların anlamları', 'Meanings of the parts')}: ${P.filter(x => cmean(x[0])).map(x => `<span class="jp">${esc(x[0])}</span> ${esc(cmean(x[0]))}`).join(' + ') || '—'}${rd ? T(`. Anlam alanını en çok <span class="jp">${esc(rd[0])}</span> belirler.`, `. <span class="jp">${esc(rd[0])}</span> sets the meaning field.`) : ''}`;
  return `<div class="kan"><div class="kan-eq"><span class="kan-k jp" lang="ja">${esc(k)}</span><span class="kan-op">=</span>${P.map(x => part(x[0], x[1])).join('<span class="kan-op">+</span>')}<span class="kan-op">→</span><span class="kan-m">${esc(kmean1(k))}${kon ? ` <span class="muted jp">${esc(kon)}</span>` : ''}</span></div><p class="kan-why sm">${why}</p></div>`;
};
const HOWTO = () => `<section class="card howto"><h3>${T('Birleşik kanjiler nasıl anlam kazanır?', 'How do compound kanji get their meaning?')}</h3>
  <div class="ktypes">
   <div><b>象形 · ${T('resim', 'picture')}</b><span class="jp" lang="ja">日 月 木 山 人</span><small>${T('Nesnenin sadeleşmiş çizimi.', 'A simplified drawing of a thing.')}</small></div>
   <div><b>指事 · ${T('işaret', 'sign')}</b><span class="jp" lang="ja">上 下 本 末</span><small>${T('Soyut fikri çizgiyle göstermek (木 + kök çizgisi = 本).', 'An abstract idea marked with a stroke (木 + root mark = 本).')}</small></div>
   <div><b>会意 · ${T('anlam + anlam', 'meaning + meaning')}</b><span class="jp" lang="ja">休 明 林 男</span><small>${T('İki anlam birleşip yeni anlam verir: 亻 insan + 木 ağaç = 休 dinlenmek.', 'Two meanings combine: 亻 person + 木 tree = 休 rest.')}</small></div>
   <div><b>形声 · ${T('anlam + ses', 'meaning + sound')}</b><span class="jp" lang="ja">晴 語 銀 花</span><small>${T('Kanjilerin büyük çoğunluğu: radikal anlam alanını, diğer parça okunuşu verir. 日 hava + 青 (セイ) = 晴 (セイ) açık hava.', 'Most kanji: the radical gives the meaning field, the other part the reading. 日 weather + 青 (セイ) = 晴 (セイ) clear weather.')}</small></div>
  </div>
  <p class="sm"><b>${T('Yeni bir kanjiyi çözerken', 'Decoding a new kanji')}:</b></p>
  <ol class="sm"><li>${T('<b>Radikali bul</b> (genelde solda, üstte ya da çevrede): konu alanını söyler. 氵 → su, 言 → söz, 扌 → el hareketi.', '<b>Find the radical</b> (usually left, top or around): it tells the topic. 氵 → water, 言 → words, 扌 → hand action.')}</li>
   <li>${T('<b>Kalan parçaya bak:</b> bildiğin bir kanji mi? Çoğu zaman okunuşu verir: 青 (セイ) → 晴・清・精・静 hepsi セイ.', '<b>Look at the rest:</b> is it a kanji you know? It often gives the reading: 青 (セイ) → 晴・清・精・静 are all セイ.')}</li>
   <li>${T('<b>İki parça da anlamlıysa</b> küçük bir hikâye kur (休: ağaca yaslanan insan). Hikâye gerçek köken olmasa bile hatırlamayı kolaylaştırır.', '<b>If both parts carry meaning</b>, make a tiny story (休: a person leaning on a tree). Even if not the true origin, it helps memory.')}</li>
   <li>${T('Tahminini <b>kelimeyle doğrula</b>; parçalar yön gösterir ama kesin anlamı kelime belirler.', '<b>Check your guess with a word</b>; parts point the way, the word decides the exact meaning.')}</li></ol>
  <div class="kan-try"><label for="kan-in" class="sm"><b>${T('Kanji çözümleyici', 'Kanji decoder')}</b> — ${T('bir kanji yaz ya da yapıştır', 'type or paste a kanji')}</label><div class="row nowrap"><input type="text" id="kan-in" maxlength="4" placeholder="${T('ör. 語', 'e.g. 語')}" lang="ja" style="max-width:140px;font-size:22px"><button class="btn" id="kan-go">${T('Çözümle', 'Decode')}</button></div><div id="kan-out"></div></div>
 </section>`;
A.bindKanjiTry = () => { const i = $('#kan-in'), o = $('#kan-out'); if (!i) return; const go = () => { const ks = [...i.value].filter(c => /[一-鿿]/.test(c)); o.innerHTML = ks.length ? ks.map(k => A.kanjiAnalysis(k) || `<p class="muted sm"><span class="jp">${esc(k)}</span>: ${T('Bu kanji uygulamadaki N5–N1 listelerinde yok ya da tek parçadan oluşuyor.', 'Not in the N5–N1 lists here, or it has a single part.')}</p>`).join('') : ''; }; $('#kan-go').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); }; };

const RAD = {
  html(a) {
    const R = JD.radicals, lv = A.activeLevel ? A.activeLevel() : 'N5';
    const seen = A.S.rad || {}; if (seen['辵'] && !seen['辶']) seen['辶'] = seen['辵'];
    const grp = L => R.filter(r => r.lv === L);
    return `<div class="crumbs"><a href="#kanji">Kanji</a></div>
    <h2>${T('Radikaller (bileşenler)', 'Radicals')}</h2>
    <p class="lead">${T('Kanjilerin çoğu daha küçük parçalardan oluşur. Bu parçalardan biri, kanjinin <b>anlam alanını</b> gösteren <b>radikaldir</b> (部首, bushu): 氵 (su) içeren 海・池・洗 su ile ilgilidir. Radikalleri tanımak yeni kanjileri tahmin etmeyi, hatırlamayı ve sözlükte bulmayı kolaylaştırır. Sözlüklerde 214 radikal (Kangxi sistemi) kullanılır; burada hepsi, ilk karşılaşacağın seviyeye göre sıralı.', 'Radicals hint at meaning and help memory. All 214 Kangxi radicals, ordered by level.')}</p>
    ${HOWTO()}
    <div class="card fill"><b>${T('Radikaller ne zaman öğrenilir?', 'When to learn radicals')}</b><ol class="sm"><li>${T('<b>Kanjiye başlarken:</b> ★ işaretli 10 başlangıç radikalini ilk kanjilerle birlikte öğren. Bunlar N5 kanjilerinde en sık geçen parçalardır.', '<b>At the start:</b> learn the 10 ★ starter radicals with your first kanji.')}</li><li>${T('<b>Sonra seviyesine geldikçe:</b> Diğer radikaller, onları içeren ilk kanjinin seviyesinde listelenir (ör. 食 → N5, çünkü 食 ve 飲 N5 kanjisidir). Yeni bir kanjide tanımadığın parça görünce o radikali aç.', '<b>Then just in time:</b> each radical is listed at the level of the first kanji that uses it.')}</li><li>${T('Her radikalin anlamını ve kanji içindeki biçimlerini (ör. 水 → 氵) öğren; adını ezberlemen şart değil.', 'Learn meaning and forms (水 → 氵); names are optional.')}</li><li>${T('Alıştırmalarla pekiştir: "Bu radikalin anlamı?" ve "Bu kanjinin radikali hangisi?"', 'Practice with the quizzes.')}</li></ol>
     <p class="muted sm">${T('Neden böyle? Japon okullarında radikal (へん・つくり) konusu 3.–4. sınıfta, çocuklar 240 kanjiyi öğrendikten sonra işlenir. WaniKani ve Heisig gibi yetişkin yöntemleri ise bileşeni, onu kullanan kanjiden hemen önce öğretir. Araştırmalar da radikali kanjiden önce ya da kanjiyle ilk karşılaşmada öğretmenin, hiç öğretmemekten daha iyi hatırlattığını gösteriyor. 214 radikali baştan ezberlemek gerekmez.', 'Radicals are taught just before the kanji that use them.')}</p>
     <div class="row"><button class="btn pri" id="rd-q1">${T('Radikal anlamı alıştırması', 'Radical meaning quiz')}</button><button class="btn" id="rd-q2">${T('Kanjide radikali bul', 'Find radical in kanji')}</button></div></div>
    ${['N5', 'N4', 'N3', 'N2', 'N1', 'X'].filter(L => grp(L).length).map(L => `${L === 'X' ? `<details><summary><b>${T('JLPT kanjilerinde radikal olarak geçmeyenler', 'Not used as radical in JLPT kanji')}</b> <span class="muted sm">(${grp(L).length})</span></summary><p class="muted sm">${T('Bu radikaller sözlükte arama yaparken karşına çıkar; seviye kanjilerinde kullanılmadıkları için öğrenmen gerekmez.', 'Only needed for dictionary lookup.')}</p>` : `<details class="wkgrp radgrp" ${L === lv ? 'open' : ''}><summary><span class="wkgrp-t">${L}</span><span class="wkgrp-s">${T('düzeyi için radikaller', 'radicals')} · ${grp(L).map(r => esc(r.r)).slice(0, 12).join(' ')}</span><span class="wkgrp-n${grp(L).every(r => seen[r.r]) ? ' ok' : ''}">${grp(L).filter(r => seen[r.r]).length}/${grp(L).length}</span></summary>`}<div class="radgrid">${grp(L).map(r => `<a class="radc ${seen[r.r] ? 'seen' : ''}" href="#radical-${encodeURIComponent(r.r)}">${r.core ? '<span class="rstar" title="' + T('Başlangıç radikali', 'Starter radical') + '">★</span>' : ''}<span class="jp big">${esc(r.r)}</span>${r.v.length ? `<span class="jp vars">${esc(r.v.join(' '))}</span>` : ''}<small>${esc(r.m)}</small></a>`).join('')}</div></details>`).join('')}
    <details><summary><b>${T('214 radikalin tam listesi (çizgi sayısına göre)', 'All 214 radicals by stroke count')}</b></summary><div class="scroll"><table class="jtable"><tr><th>No</th><th>${T('Radikal', 'Radical')}</th><th>${T('Çizgi', 'Strokes')}</th><th>${T('Adı', 'Name')}</th><th>${T('Anlamı', 'Meaning')}</th><th>${T('Seviye', 'Level')}</th></tr>${[...R].sort((a, b) => a.no - b.no).map(r => `<tr><td>${r.no}</td><td class="jp" style="font-size:22px"><a href="#radical-${encodeURIComponent(r.r)}">${esc(r.r)}</a>${r.v.length ? ` <span class="muted" style="font-size:15px">${esc(r.v.join(' '))}</span>` : ''}</td><td>${r.sc}</td><td class="jp sm">${esc(r.n)}</td><td>${esc(r.m)}</td><td>${r.lv === 'X' ? '—' : r.lv}</td></tr>`).join('')}</table></div></details>
    <h3>${T('Ses ipucu veren bileşenler', 'Phonetic components')}</h3>
    <p>${T('Bazı bileşenler anlamı değil <b>okunuşu</b> gösterir. Aynı ses bileşenini taşıyan kanjilerin on okunuşu çoğu zaman aynı ya da benzerdir. Bu her zaman tutmaz ama yeni kanjiyi okurken güçlü bir ipucudur.', 'Some components hint at the on reading.')}</p>
    <div class="scroll"><table class="jtable"><tr><th>${T('Bileşen', 'Component')}</th><th>${T('Okunuş', 'Reading')}</th><th>${T('Örnekler', 'Examples')}</th></tr>${JD.phonetic.map(p => `<tr><td class="jp" style="font-size:22px">${esc(p.c)}</td><td class="jp">${esc(p.on)}</td><td class="jp">${p.k.map(k => `<span title="${esc(JD.kmean[k] || '')}">${esc(k)}</span>`).join(' ')}${p.others.length ? ` <span class="muted sm">(${T('farklı/ses değişimli', 'variant')}: ${esc(p.others.join(' '))})</span>` : ''}</td></tr>`).join('')}</table></div>`;
  },
  bind() {
    const R = JD.radicals;
    const items = R.flatMap(r => Object.entries(r.ex).flatMap(([L, ks]) => ks.map(k => ({ k, r, L }))));
    const L0 = A.activeLevel ? A.activeLevel() : 'N5', known0 = R.filter(r => upTo(L0).includes(r.lv)), known = known0.length >= 8 ? known0 : R.filter(r => upTo('N4').includes(r.lv));
    $('#rd-q1').onclick = () => {
      const qs = shuffle(known).slice(0, 12).map(r => ({ id: null, area: 'k', glyph: esc(r.r + (r.v.length ? ' ' + r.v.join(' ') : '')), cls: 'mid', prompt: T('Bu radikalin anlamı?', 'Meaning of this radical?'), opts: shuffle([r.m, ...shuffle(R.filter(x => x !== r)).slice(0, 3).map(x => x.m)]), ans: r.m, after: `<p>${esc(r.n)} — ${esc(r.h)}</p>` }));
      A.startSession(qs, { title: T('Radikal anlamı', 'Radical meaning'), back: '#radicals', srs: false });
    };
    $('#rd-q2').onclick = () => {
      const pool = shuffle(items.filter(x => upTo(L0 === 'N5' ? 'N4' : L0).includes(x.L) && known.includes(x.r))).slice(0, 12);
      const qs = pool.map(x => ({ id: null, area: 'k', glyph: esc(x.k), prompt: T('Bu kanjinin radikali (anlam bileşeni) hangisi?', 'Which is the radical?'), opts: shuffle([x.r.r + ' ' + x.r.m, ...shuffle(known.filter(y => y !== x.r)).slice(0, 3).map(y => y.r + ' ' + y.m)]), ans: x.r.r + ' ' + x.r.m, optJp: false, after: `<p><span class="jp" style="font-size:22px">${esc(x.k)}</span> = ${esc(JD.kmean[x.k] || '')} · ${T('radikal', 'radical')}: <span class="jp">${esc(x.r.r)}</span> (${esc(x.r.m)})</p>` }));
      A.startSession(qs, { title: T('Kanjide radikal', 'Radical in kanji'), back: '#radicals', srs: false });
    };
  }
};
RAD.bind = (b0 => function (a) { b0 && b0.call(this, a); A.bindKanjiTry(); })(RAD.bind);
V.radikal = lazy(RAD);
const RADD = {
  html(ch) {
    const r = JD.radicals.find(x => x.r === ch) || JD.radicals.find(x => x.v.includes(ch)); if (!r) return `<p>—</p>`; ch = r.r;
    A.S.rad = A.S.rad || {}; if (!A.S.rad[ch]) { A.S.rad[ch] = today(); A.save(); }
    const i = JD.radicals.indexOf(r), prev = JD.radicals[i - 1], next = JD.radicals[i + 1];
    return `<div class="crumbs"><a href="#kanji">Kanji</a> › <a href="#radicals">${T('Radikaller', 'Radicals')}</a></div>
    <div class="kdetail"><div class="kleft"><div id="rd-svg">${A.strokeSvg ? A.strokeSvg(ch) : ''}</div>${r.v.filter(v => JD.strokes && JD.strokes[v]).map(v => `<p class="muted sm" style="margin:10px 0 2px">${T('Kanji içindeki biçimi', 'Form inside kanji')}: <span class="jp">${esc(v)}</span></p><div class="rd-var">${A.strokeSvg(v)}</div>`).join('')}</div><div class="kright">
     <div class="jp" style="font-size:64px;line-height:1">${esc(ch)} ${r.v.length ? `<span style="font-size:40px">${esc(r.v.join(' '))}</span>` : ''}</div>
     <p><b>${esc(r.m)}</b></p><p class="jp">${esc(r.n)}</p>${r.h ? `<p>${esc(r.h)}</p>` : ''}
     ${r.v.length ? `<p class="sm">${T('Kanji içinde başka biçimlerde de yazılır', 'Other forms')}: <span class="jp" style="font-size:20px">${esc(r.v.join('、'))}</span></p>` : ''}
     <p class="sm"><span class="pill">${r.lv === 'X' ? T('seviye dışı', 'not in JLPT kanji') : esc(r.lv)}</span> <span class="pill">${T('Radikal no.', 'Radical no.')} ${r.no} · ${r.sc} ${T('çizgi', 'strokes')}</span> ${r.core ? `<span class="pill">★ ${T('başlangıç radikali', 'starter radical')}</span>` : ''}</p>
     ${r.self ? `<p class="sm">${T('Kendisi de bir kanji', 'Also a kanji itself')}: <span class="jp" style="font-size:20px">${esc(r.r)}</span> (${esc(JD.kmean[r.r] || r.m)}) · ${esc(r.self)}</p>` : ''}
     ${r.first && r.first.length ? `<p class="sm">${T('Bu radikali taşıyan ilk kanjiler', 'First kanji with it')}: <span class="jp" style="font-size:20px">${esc(r.first.join('、'))}</span></p>` : ''}
     <p class="muted sm">${T('Bu radikali taşıyan kanji sayısı (N5–N1)', 'Kanji with this radical')}: ${r.tot}</p></div></div>
    ${(() => {
      const ks = LVL.flatMap(L => r.ex[L] || []), an = ks.filter(k => (JD.radcomp || {})[k]);
      const ph = an.filter(k => JD.radcomp[k].some(x => x[1] === 'p')).length;
      const pick = [...an.filter(k => (JD.radnote || {})[k]), ...an.filter(k => !(JD.radnote || {})[k])].slice(0, 8), rest = an.filter(k => !pick.includes(k));
      const pl = radPlace(r);
      return `<section class="card radhow"><h3>${T('Birleşik kanjilerde nasıl çalışır?', 'How it works in compound kanji')}</h3>
       ${r.h ? `<p>${esc(r.h)}</p>` : ''}
       ${pl.length ? `<p class="sm">${T('Kanjideki yeri', 'Position in kanji')}: ${pl.map(x => esc(x[0])).join(' · ')}</p>` : ''}
       ${an.length ? `<p class="sm muted">${ph ? T(`Bu radikali taşıyan ${an.length} kanjinin ${ph} tanesinde diğer parça <b>okunuşu</b> verir (anlam + ses); kalanlarda parçalar anlamca birleşir ya da tarihsel biçimlerdir.`, `In ${ph} of the ${an.length} kanji with this radical, the other part gives the <b>reading</b> (meaning + sound); in the rest the parts combine in meaning or are historical shapes.`) : T(`Bu radikali taşıyan ${an.length} kanjinin hiçbirinde ayrı bir ses bileşeni yok; parçalar anlamca birleşir ya da tarihsel biçimlerdir.`, `None of the ${an.length} kanji with this radical has a separate sound component; the parts combine in meaning or are historical shapes.`)}</p>
       <h4>${T('Örnek çözümlemeler', 'Worked examples')}</h4>${pick.map(A.kanjiAnalysis).join('')}
       ${rest.length ? `<details><summary>${T(`Diğer ${rest.length} kanjinin çözümlemesi`, `Analysis of the other ${rest.length} kanji`)}</summary>${rest.map(A.kanjiAnalysis).join('')}</details>` : ''}` : `<p class="sm muted">${r.self ? T('Bu radikal kendi başına bir kanji olarak kullanılır; uygulamadaki seviye kanjilerinde başka bir kanjinin radikali olarak geçmez.', 'This radical is used as a kanji on its own; it is not the radical of other level kanji here.') : T('Uygulamadaki seviye kanjilerinde bu radikal kullanılmaz; sözlükte arama yaparken karşına çıkabilir.', 'Not used in the level kanji here; you may meet it in dictionaries.')}</p>`}
       <p class="muted sm">${T('Parça ve ses bileşeni bilgisi KanjiVG verisinden, okunuşlar KANJIDIC’ten alınır. “Hatırlatıcı” yazanlar gerçek köken değil, akılda tutma hikâyesidir.', 'Part and sound-component data from KanjiVG, readings from KANJIDIC. “Memory aid” items are stories for remembering, not true origins.')}</p></section>`;
    })()}
    ${r.tot ? `<p class="muted sm">${T('Aşağıdakiler, sözlükteki radikali bu olan kanjilerdir.', 'Kanji listed under this radical in dictionaries.')}</p>` : `<p class="muted sm">${T('Uygulamadaki N5–N1 kanjilerinin hiçbiri sözlükte bu radikal altında yer almıyor.', 'No JLPT kanji in this app is listed under this radical.')}</p>`}${LVL.filter(L => r.ex[L]).map(L => `<h3>${L} ${T('kanjileri', 'kanji')}</h3><div class="kgrid">${r.ex[L].map(k => `<a class="kcell" href="${A.kanjiHref ? A.kanjiHref(L, k) : `#lv-${L.toLowerCase()}-kanji-${encodeURIComponent(k)}`}" title="${esc(JD.kmean[k] || '')}"><span class="jp">${esc(k)}</span><small>${esc((JD.kmean[k] || '').split(/[,;]/)[0])}</small></a>`).join('')}</div>`).join('')}
    <div class="row between" style="margin-top:14px">${prev ? `<a class="btn" href="#radical-${encodeURIComponent(prev.r)}">← ${esc(prev.r)} ${esc(prev.m)}</a>` : '<span></span>'}${next ? `<a class="btn ind" href="#radical-${encodeURIComponent(next.r)}">${esc(next.r)} ${esc(next.m)} →</a>` : ''}</div>`;
  },
  bind() { }
};
// Eski rehber sayfasının çalışma önerisi kartları; yeni kullanım kılavuzu (js/guide.js, V.rehber) bunları sonda gösterir
A.guideTips = () => { const h = OLD_GUIDE.html(), i = h.indexOf('<div class="card"><h3><span class="tour-seal sm">順'); return i < 0 ? '' : h.slice(i); };
const radDetail = lazy(RADD);
// 214 radikal + değişken biçimlerin çizgi sırası (KanjiVG)
let radStrokesP = null;
const loadRadStrokes = () => radStrokesP || (radStrokesP = new Promise(res => { const sc = document.createElement('script'); sc.src = 'data/rad-strokes.js'; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); }));
// #radical-<char> rotası
const r0 = A.route;
A.route = function () {
  const h = decodeURIComponent(A.rt((location.hash || '').slice(1)));
  const m = h.match(/^radikal-(.+)$/);
  if (m && !A.sess) { A.stopSpeak(); $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'kanji')); A.loadStrokes().then(loadRadStrokes).then(() => { $('#view').innerHTML = radDetail.html(m[1]); radDetail.bind(m[1]); window.scrollTo(0, 0); }); return; }
  return r0();
};
// Kanji sayfalarının üstüne rehber kartları
const guideCards = () => `<div class="grid2 kguide"><a class="card lcard" href="#kanji-readings"><b>📖 ${T("On'yomi mi kun'yomi mi?", 'On or kun?')}</b><span class="muted sm">${T('Kanjinin hangi okunuşunun ne zaman kullanıldığını öğren', 'Learn which reading to use')}</span></a><a class="card lcard" href="#radicals"><b>🧩 ${T('Radikaller', 'Radicals')}</b><span class="muted sm">${T('Kanjileri parçalarından tanı, anlamını tahmin et', 'Recognize kanji by parts')}</span></a></div>`;
A.kanjiGuideCards = guideCards;
// N5 kanji sayfası da levels.js görünümünü kullandığından kılavuz kartları orada (A.kanjiGuideCards) eklenir.

/* ================= BAŞLANGIÇ REHBERİ (ilk açılış + #guide) ================= */
const STEPS = [
  { i: '入', h: T('Ronin Gakuen\'e hoş geldin', 'Welcome to Ronin Gakuen'), p: T('Japoncayı sıfırdan JLPT N1\'e kadar Türkçe açıklamalarla, adım adım öğreneceksin. İlk dersin yaklaşık 8 dakika sürer ve sonunda ilk hiragana harflerini okuyabilirsin. Bu 4 adımlık tur nereden başlayacağını gösterir.', 'You will learn Japanese step by step, from zero up to JLPT N1, with explanations in English. Your first lesson takes about 8 minutes, and by the end you can read your first hiragana. This 4-step tour shows where to begin.') },
  { i: '始', h: T('Nereden başlamalıyım?', 'Where should I start?'), p: T('Hiç Japonca bilmiyorsan <b>N5</b> ile, hiragana ve katakanadan başla. Biraz biliyorsan önce <b>Seviye tespit sınavı</b>nı yap (5–20 dk); hangi seviyeden devam edeceğini söyler. Seviyeni istediğin zaman sağ üstteki <b>N5 ▾</b> düğmesinden değiştirebilirsin; bütün sekmeler o seviyeye geçer.', 'If you know no Japanese yet, start with <b>N5</b>: hiragana and katakana first. If you know some, take the <b>placement test</b> (5–20 min); it tells you which level to continue from. You can switch levels anytime with the <b>N5 ▾</b> button at the top right; every tab follows the level you pick.'), a: [['#placement', T('Seviye tespit sınavı', 'Placement test')], ['#kana', T('Kana ile başla', 'Start with kana')]] },
  { i: '道', h: T('Yolculuk: adım adım ilerle', 'The Journey: one step at a time'), p: T('Eski Japonya\'da ronin, kendini geliştirmek için yola çıkan ustasız samuraydı. <b>Yolculuk</b> sekmesi de seni beş bölümde N5\'ten N1\'e götürür: <b>入門</b> Kapıdan giriş, <b>稽古</b> Talim, <b>修行</b> Sınanma yolculuğu, <b>免許</b> Ustalık izni, <b>皆伝</b> Tam aktarım. Her adım sana sorularla öğretir: yeni kelime, kanji ve kurallar şıklı sorularla gelir, cevaptan sonra anlamı, okunuşu ve sesi gösterilir; sesli sorularla da dinlersin. Yanlış yaptığın sorular adımın sonunda yeniden gelir. Adımı bitirince kırmızı mühürle işaretlenir ve sıradaki açılır. Ne çalışacağını düşünmek istemiyorsan buradan ilerlemen yeterli.', 'In old Japan a ronin was a masterless samurai who took to the road to train. The <b>Journey</b> tab takes you from N5 to N1 in five sections: <b>入門</b> Entering the gate, <b>稽古</b> Practice, <b>修行</b> The trial journey, <b>免許</b> The licence of mastery, <b>皆伝</b> Full transmission. Each step teaches you through questions: new words, kanji and rules arrive as multiple-choice questions, and after each answer you see the meaning, reading and audio; some questions are spoken. Anything you get wrong comes back at the end of the step. When you finish a step it gets a red seal and the next one opens. If you would rather not decide what to study, simply follow this path.'), a: [['#journey', T('Yolculuğa git', 'Open the Journey')]] },
  { i: '今', h: T('Her gün: Bugün ekranı', 'Every day: the Today screen'), p: T('<b>Bugün</b> ekranı günün planını verir: tekrarı gelen kelime ve kanjiler, yolculuktaki sıradaki adım, kısa bir dinleme ya da okuma. Her işin tahmini süresi yazar; hedefine ulaşınca "bugünlük yeterli" der. Günde 20–40 dakika düzenli çalışmak, ara sıra uzun oturumlardan daha etkilidir.', 'The <b>Today</b> screen gives you the day\'s plan: words and kanji due for review, your next step on the Journey, and a short listening or reading task. Each item shows an estimated time, and the screen tells you when you have done enough for the day. Studying 20–40 minutes every day works better than occasional long sessions.') },
  { i: '復', h: T('Tekrar sistemi', 'Spaced repetition'), p: T('Öğrendiğin her kelime ve kanji, unutmaya başlayacağın zamanda yeniden sorulur. Bir öğe ancak farklı günlerde birkaç kez doğru bilinince <b>%100 (öğrenildi)</b> olur. İstersen işaretleri sıfırlayıp yeniden çalışabilirsin.', 'Every word and kanji you learn comes back just as you are about to forget it. An item only reaches <b>100% (learned)</b> after you answer it correctly several times on different days. You can reset items and study them again whenever you like.') },
  { i: '学', h: T('Bölümler', 'What is inside'), p: T('<b>Dersler</b>: dil bilgisi ve kelimeler · <b>Kanji</b>: çizgi sırası, yazma, okunuş rehberi; <b>radikaller</b> ve her kanjinin parçalarının anlama nasıl katkı verdiği · <b>Kelime</b>: kartlar ve 6 alıştırma türü · <b>Okuma</b>: metinlerde kanjili bir sözcüğe dokununca anlamı küçük bir baloncukta görünür (sınavlarda kapalıdır) · <b>Dinleme</b>: diyaloglar ve gölgeleme · <b>Sınavlar</b>: haftalık sınavlar ve her seviyenin deneme sınavı · <b>İlerleme</b>: istatistikler ve başarımlar.', '<b>Lessons</b>: grammar and vocabulary · <b>Kanji</b>: stroke order, writing, a reading guide, plus <b>radicals</b> and how each kanji\'s parts build its meaning · <b>Words</b>: flashcards and 6 drill types · <b>Reading</b>: tap a word written in kanji to see its meaning in a small bubble (turned off in exams) · <b>Listening</b>: dialogues and shadowing · <b>Exams</b>: weekly tests and a mock exam for every level · <b>Progress</b>: statistics and achievements.') },
  { i: '設', h: T('Ayarlar ve hesap', 'Settings and account'), p: T('Kanjilerin üstündeki okunuş (furigana) üstteki <ruby>字<rt>じ</rt></ruby> düğmesiyle açılıp kapanır. <b>Ayarlar</b>\'da günlük süre hedefi, ses hızı, ses efektleri, tema ve dil bulunur; sesleri internetsiz kullanım için indirebilirsin. Hesap açarsan ilerlemen buluta kaydedilir ve başka cihazda da devam edersin; şifreni unutursan e-postana gelen bağlantıyla yenileyebilirsin.', 'Furigana (the readings above kanji) can be switched on and off with the <ruby>字<rt>じ</rt></ruby> button at the top. <b>Settings</b> holds your daily time goal, audio speed, sound effects, theme and language, and lets you download the audio for offline use. With an account your progress is saved to the cloud so you can continue on another device; if you forget your password, you can reset it from the link sent to your email.'), a: [['#settings', T('Ayarlara git', 'Open settings')]] },
  { i: '旅', h: T('Hazırsın!', 'You\'re ready!'), p: T('Bu rehbere istediğin zaman menüdeki <b>Rehber</b> bağlantısından dönebilirsin. がんばって！ (Başarılar!)', 'You can come back to this guide anytime from <b>Guide</b> in the menu. がんばって！ (Good luck!)'), a: [['#journey', T('Yolculuğa başla', 'Start the Journey')]] }
];
// Tanıtım turu kısa tutulur (8 adım çoğu kişinin atlamasına yol açıyordu): hoş geldin, nereden başlamalı, her gün, hazırsın.
// Diğer adımların içeriği Rehber sayfasında (#guide) duruyor.
// 2. adım: hedef seçimi (JLPT / doğal Japonca / ikisi). Seçim A.S.settings.goal'a yazılır; son adımın düğmeleri buna göre değişir.
const GOAL = { i: '志', goal: true, h: T('Hedefin ne?', 'What is your goal?'), p: T('Seçimine göre yolunu hazırlayalım. Sonra Ayarlar\'dan istediğin zaman değiştirebilirsin; hiçbir bölüm kapanmaz.', 'We will set up your path. You can change it anytime in Settings; nothing gets locked.') };
const goalOf = () => (A.S.settings && A.S.settings.goal) || 'both';
const LAST = () => { const g = goalOf(), s = STEPS[STEPS.length - 1];
  const a = g === 'jlpt' ? [['#placement', T('Seviye tespit sınavı', 'Placement test')], ['#journey', T('JLPT yolculuğuna başla', 'Start the JLPT journey')]]
    : g === 'natural' ? [['#lesson-1-1', T('Hiraganayla başla', 'Start with hiragana')], ['#decks', T('En sık kelimeler', 'Most common words')]]
    : [['#journey', T('Yolculuğa başla', 'Start the journey')], ['#decks', T('Doğal Japonca kelimeler', 'Natural Japanese words')]];
  return Object.assign({}, s, { a }); };
const TOUR_ = () => [STEPS[0], GOAL, STEPS[3], LAST()];
A.showTour = function (k = 0) {
  const old = $('#tour'); if (old) old.remove();
  const STEPS = TOUR_();
  const s = STEPS[k], el = document.createElement('div'); el.id = 'tour'; el.className = 'celebrate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'tour-h');
  el.innerHTML = `<div class="cb-card tour">${(k === 0 || k === STEPS.length - 1) && A.mascot ? `<div class="cb-mascot">${A.mascot(k === 0 ? 'happy' : 'cheer', 84)}</div>` : `<div class="tour-seal">${s.i}</div>`}<h3 id="tour-h">${s.h}</h3><p>${s.p}</p>${s.goal ? `<div class="rg-goals">${[['jlpt', '🎯', T('JLPT sınavı', 'The JLPT exam'), T('N5→N1 sınav programı, deneme sınavları', 'N5→N1 exam program, mock exams')], ['natural', '🌸', T('Doğal Japonca', 'Natural Japanese'), T('Günlük hayatta en çok kullanılan Japonca, sınavsız', 'The Japanese people really use, no exam')], ['both', '⛩', T('İkisi de', 'Both'), T('JLPT yolu + sık kelimeler', 'JLPT path + common words')]].map(([v, ic, t, d]) => `<button type="button" class="rg-goal ${goalOf() === v && A.S.settings && A.S.settings.goalAsked ? 'on' : ''}" data-goal="${v}"><span aria-hidden="true">${ic}</span><b>${t}</b><small>${d}</small></button>`).join('')}</div>` : ''}${s.a ? `<div class="row c">${s.a.map(([h, t]) => `<a class="btn sm" href="${h}" data-tclose${h === "#decks" ? " data-natlib" : ""}>${t}</a>`).join('')}</div>` : ''}
   <div class="dots">${STEPS.map((_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('')}</div>
   <div class="row between">${k ? `<button class="btn" id="t-prev">← ${T('Geri', 'Back')}</button>` : `<button class="btn ghost" id="t-skip">${T('Atla', 'Skip')}</button>`}<button class="btn pri" id="t-next">${k < STEPS.length - 1 ? T('İleri', 'Next') + ' →' : T('Başla', 'Start')}</button></div></div>`;
  document.body.appendChild(el);
  const close = () => { el.remove(); A.S.onb = A.S.onb || today(); A.S.onbV = 2; A.S.tourSeen = 1; A.save(); };
  el.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => { A.S.settings = A.S.settings || {}; A.S.settings.goal = b.dataset.goal; A.S.settings.goalAsked = 1; A.save(); A.showTour(k + 1); });
  el.querySelector('#t-next').onclick = () => { if (s.goal && !(A.S.settings && A.S.settings.goalAsked)) { A.S.settings = A.S.settings || {}; A.S.settings.goal = A.S.settings.goal || 'both'; A.S.settings.goalAsked = 1; A.save(); } if (k < STEPS.length - 1) A.showTour(k + 1); else { if (A.metric) A.metric('tour'); close(); } };
  const pv = el.querySelector('#t-prev'); if (pv) pv.onclick = () => A.showTour(k - 1);
  const sk = el.querySelector('#t-skip'); if (sk) sk.onclick = close;
  el.querySelectorAll('[data-tclose]').forEach(a => a.addEventListener('click', close));
  // Klavye: Esc kapatır, Tab pencerenin içinde döner
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...el.querySelectorAll('button, a[href], input, select, [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  el.querySelector('#t-next').focus();
};
const OLD_GUIDE = {
  html() {
    return `<h2>${T('Rehber: nasıl çalışmalıyım?', 'Guide: how should I study?')}</h2><button class="btn pri" id="rh-tour">${T('Tanıtım turunu yeniden göster', 'Show the tour again')}</button>
    ${STEPS.slice(1, -1).map(s => `<div class="card"><h3><span class="tour-seal sm">${s.i}</span> ${s.h}</h3><p>${s.p}</p>${s.a ? `<div class="row">${s.a.map(([h, t]) => `<a class="btn sm" href="${h}">${t}</a>`).join('')}</div>` : ''}</div>`).join('')}
    <div class="card"><h3><span class="tour-seal sm">順</span> ${T('Önerilen sıra', 'Suggested order')}</h3><ol><li>${T('Hiragana → katakana (1–2 hafta)', 'Hiragana, then katakana (1–2 weeks)')}</li><li>${T('Yolculuk\'ta 入門 bölümü (N5): 12 ünite; günde ~1 saatle yaklaşık 12 hafta, daha az süreyle daha uzun', 'The 入門 section of the Journey (N5): 12 units; about 12 weeks at ~1 hour a day, longer with less time')}</li><li>${T('N5 deneme sınavı; gerekirse seviye tespiti; sonra 稽古 (N4)', 'The N5 mock exam, a placement test if you want one, then 稽古 (N4)')}</li><li>${T('Her seviyede: yolculuk adımları + Bugün ekranındaki günlük kelime/kanji tekrarı', 'At every level: the Journey steps plus the daily word and kanji reviews on Today')}</li><li>${T('Bölüm sonundaki seviye sınavında %60 ve üstü alınca bir sonraki bölüme geç', 'Move on to the next section once you score 60% or more on the level exam at its end')}</li></ol></div>
    <div class="card"><h3><span class="tour-seal sm">理</span> ${T('Neden bu yöntem?', 'Why this method?')}</h3><ul class="sm"><li>${T('<b>Aralıklı tekrar</b>: bilgiyi unutmaya başladığın anda tekrar etmek, aynı süreyi tek seferde çalışmaktan çok daha kalıcıdır.', '<b>Spaced repetition</b>: reviewing something just as you start to forget it makes it stick far better than studying it once for the same amount of time.')}</li><li>${T('<b>Hatırlayarak çalışma</b>: cevabı görmeden önce hatırlamaya çalışmak (sınav, kart) öğrenmeyi güçlendirir.', '<b>Retrieval practice</b>: trying to recall the answer before you see it (tests, flashcards) strengthens learning.')}</li><li>${T('<b>Karışık çalışma</b>: farklı konuları karıştırmak, ayırt etme becerisini geliştirir.', '<b>Interleaving</b>: mixing different topics improves your ability to tell them apart.')}</li><li>${T('<b>Kısa ve düzenli oturumlar</b>: her gün 20–40 dakika, haftada bir uzun oturumdan daha etkilidir.', '<b>Short, regular sessions</b>: 20–40 minutes a day beats one long session a week.')}</li></ul></div>`;
  },
  bind() { }
};

// menüye Rehber bağlantısı
setTimeout(() => {
  const nav = $('#nav'); if (nav && !nav.querySelector('[data-h="rehber"]')) { const a = document.createElement('a'); a.href = '#guide'; a.dataset.h = 'rehber'; a.textContent = T('Rehber', 'Guide'); nav.appendChild(a); }
}, 600);
/* Tanıtım turu: hesap (ya da misafir) başına yalnız BİR kez, her zaman 1. sayfadan.
   Giriş ekranında, kullanıcı adı seçilmeden, bir pencere/oturum açıkken ya da ders içindeyken gösterilmez.
   "Görüldü" bilgisi ilerleme verisinde (A.S.onb) durur; hesaba kaydedildiği için başka cihazda da tekrar çıkmaz.
   Daha önce turu görmüş herkes (onb dolu) bir daha görmez. */
let tourT = null;
A.maybeTour = function () {
  try {
    if (!A.S || A.S.onb || A.S.tourSeen) return false;
    try { if (localStorage.getItem('rg-tour')) return false; } catch (e) { }
    if (document.querySelector('#tour, .celebrate') || A.sess || (A._dj && A._dj())) return false;
    if (document.body.classList.contains('authscreen')) return false;
    // Paylaşılan bir bağlantıyla (ör. bir ders) gelen kişi önce o içeriği görsün; tur bir sonraki açılışta çıkar
    try { if (sessionStorage.getItem('rg-deeplink')) return false; } catch (e) { }
    const h = A.rt((location.hash || '#today').slice(1));
    if (/^(giris|sifre-yenile|seviye-tespit|rehber|ders|okumaders|dinlemeders|hafta|deneme|kana-tespit|gelistirici)/.test(h)) return false;
    const m = $('#modal'); if (m && !m.hidden) return false;           // ör. kullanıcı adı seçme penceresi açık
    if (A.accountsOn) {
      const u = A.account && A.account.user, guest = (() => { try { return !!localStorage.getItem('rg-guest'); } catch (e) { return false; } })();
      if (!u && !guest) return false;                                   // henüz giriş yok
      if (u && !(A.account.profile && A.account.profile.username)) return false; // kullanıcı adı seçilmeden değil
      if (u && !A.remoteLoaded) return false;                             // hesaptaki ilerleme gelmeden değil (başka cihazda görmüş olabilir)
    }
    A.S.tourSeen = 1; A.save(); try { localStorage.setItem('rg-tour', '1'); } catch (e) { }                                          // açıldığı anda işaretle: yarıda kapatılsa da tekrar çıkmaz
    A.showTour(0); return true;
  } catch (e) { return false; }
};
const tourCheck = () => { clearTimeout(tourT); tourT = setTimeout(A.maybeTour, 900); };
window.addEventListener('rg-auth-ready', tourCheck);
window.addEventListener('hashchange', tourCheck);
// kullanıcı adı penceresi kapanınca / misafir seçilince de denenir
new MutationObserver(tourCheck).observe(document.body, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('click', e => { if (e.target && (e.target.id === 'guest' || e.target.closest && e.target.closest('#modal'))) tourCheck(); }, true);
tourCheck();
const tourPoll = setInterval(() => { if (A.S && (A.S.onb || A.S.tourSeen)) return clearInterval(tourPoll); A.maybeTour(); }, 3000);
})();
