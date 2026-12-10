/* Ronin Gakuen — Kitsune'nin Yolu (狐の道): N5'ten N1'e zorlaşan, isteğe bağlı hikâye kitabı.
   #hikaye: kitap dizini · #hikaye-s01: bölüm okuyucu (furigana, cümle cümle çeviri, karakter sesleri, sözlükçe, sorular).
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
const userRank = () => RANK[A.S.settings.level] || 0;
const isOpen = (c, i) => i === 0 || !!st()[c.id] || !!st()[CH()[i - 1].id] || RANK[c.L] <= userRank();
const chars = c => c.s.reduce((a, s) => a + plain(s[1]).length, 0);
const mins = c => Math.max(3, Math.round(chars(c) / CPM[c.L] + c.q.length * 0.7));
const tailsNow = () => CH().reduce((m, c) => st()[c.id] ? Math.max(m, c.tails) : m, 1);
const ttl = c => en() ? c.t[1] : c.t[0];

A.storyBanner = () => {
  const n = Object.keys(st()).length;
  return `<a class="card storyban" href="#hikaye"><span class="sb-fox" aria-hidden="true">🦊</span><span class="sb-t"><b>${T("Kitsune'nin Yolu", 'The Way of the Kitsune')} <span class="jp" lang="ja">狐の道</span></b>
   <span class="muted sm">${T("N5'ten N1'e zorlaşan 20 bölümlük özgün bir macera. Okudukça Kon yeni kuyruklar kazanır; her bölüm sesli, çevirili ve sorulu.", 'An original 20-chapter adventure that grows from N5 to N1. As you read, Kon earns new tails; every chapter has audio, translations and questions.')}</span></span>
   <span class="sb-p"><b>${n}</b><small>/20</small></span></a>`;
};

V.hikaye = {
  html() {
    if (!CH().length) return `<p class="muted">${T('Hikâye yükleniyor…', 'Loading the story…')}</p>`;
    const list = CH(), next = list.find((c, i) => !st()[c.id] && isOpen(c, i));
    const tails = tailsNow();
    return `<section class="hero storyhero"><div><div class="lvl-tag">${T('İsteğe bağlı okuma kitabı', 'Optional reading book')} · 物語</div><h2>${T("Kitsune'nin Yolu", 'The Way of the Kitsune')} <span class="jp" lang="ja">狐の道</span></h2>
      <p class="lead">${T("Tek kuyruklu genç tilki Kon, kaybolan ustası Kurogane'yi ararken kelimeleri yiyen bir mürekkep gölgesiyle karşılaşır. Hikâye N5'te kısa, sade cümlelerle başlar; sen ilerledikçe dili de büyür.", 'Kon, a young one-tailed fox, sets out to find its vanished master Kurogane and meets an ink shadow that eats words. The story starts with short, simple N5 sentences and its language grows as you do.')}</p>
      ${next ? `<div class="row" style="margin-top:12px"><a class="btn pri" href="#hikaye-${next.id}">${st()[list[0].id] ? T('Kaldığın yerden devam et', 'Continue reading') : T('Okumaya başla', 'Start reading')}: ${esc(ttl(next))}</a></div>` : ''}</div>
      <div class="sb-tails" aria-label="${T('Kon\'un kuyrukları', 'Kon\'s tails')}: ${tails}/9"><b>${'🦊'}</b><span>${tails}/9 ${T('kuyruk', 'tails')}</span><div class="tailrow">${Array.from({ length: 9 }, (_, i) => `<i class="${i < tails ? 'on' : ''}"></i>`).join('')}</div></div></section>
      <p class="muted sm">${T('Bölümler sırayla açılır; seçtiğin seviyeye kadar olan bölümler zaten açıktır. Kelimeye dokununca okunuşu ve anlamı çıkar.', 'Chapters open in order; chapters up to your selected level are already open. Tap a word for its reading and meaning.')}</p>
      ${PARTS().map(([L, ja, name], pi) => `<h3 class="sb-part"><span class="pill">${L}</span> ${T(`${pi + 1}. kısım`, `Part ${pi + 1}`)} — ${esc(name)} <span class="jp muted" lang="ja">${ja}</span></h3>
      <div class="grid sbgrid">${list.map((c, i) => [c, i]).filter(([c]) => c.L === L).map(([c, i]) => {
        const r = st()[c.id], open = isOpen(c, i);
        return open ? `<a class="card sbc ${r ? 'done' : ''} ${c === next ? 'next' : ''}" href="#hikaye-${c.id}"><span class="sbn">${i + 1}</span><b>${esc(ttl(c))}</b><span class="jp muted" lang="ja">${esc(c.t[2])}</span><span class="muted sm">~${mins(c)} ${T('dk', 'min')}${r ? ` · ✓ %${r.p}` : ''}</span></a>`
          : `<div class="card sbc locked" aria-disabled="true"><span class="sbn">${i + 1}</span><b>🔒 ${esc(ttl(c))}</b><span class="muted sm">${T('Önceki bölümü bitirince açılır', 'Opens after the previous chapter')}</span></div>`;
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
    if (!c) return `<p>${T('Bölüm bulunamadı.', 'Chapter not found.')}</p><a class="btn" href="#hikaye">${T('Kitaba dön', 'Back to the book')}</a>`;
    if (!isOpen(c, i)) return `<div class="crumbs"><a href="#hikaye">${T("Kitsune'nin Yolu", 'The Way of the Kitsune')}</a></div><div class="card"><h2>🔒 ${esc(ttl(c))}</h2><p>${T('Bu bölüm, önceki bölümü bitirince açılır.', 'This chapter opens after you finish the previous one.')}</p><a class="btn pri" href="#hikaye-${list[i - 1].id}">${T('Önceki bölüm', 'Previous chapter')}: ${esc(ttl(list[i - 1]))}</a></div>`;
    const part = PARTS().find(p => p[0] === c.L), r = st()[c.id];
    const fu = A.S.settings.furigana === false ? false : RANK[c.L] <= 2;
    const line = (s, k) => {
      const w = who(s[0], c.id), tr = en() ? s[3] : s[2];
      return `<div class="rxs sline ${w ? 'dlg' : ''}" id="sl-${k}" ${w ? `style="--sc:${COLOR[s[0]] || '#777'}"` : ''}>${w ? `<span class="swho" lang="ja">${esc(w[0])}<small lang="${en() ? 'en' : 'tr'}">${esc(w[1])}</small></span>` : ''}<div class="rxline"><span class="rxj">${ruby(s[1])}</span><span class="rxact"><button class="rxtb" data-i="${k}" aria-expanded="false" title="${T('Çeviri', 'Translation')}">${T('TR', 'EN')}</button><button class="btn sm" data-sv="${k}" aria-label="${T('Dinle', 'Listen')}">🔊</button></span></div><span class="rxtr" id="rxt-${k}" hidden lang="${en() ? 'en' : 'tr'}">${esc(tr)}</span></div>`;
    };
    return `<div class="crumbs"><a href="#hikaye">${T("Kitsune'nin Yolu", 'The Way of the Kitsune')}</a> › ${T(`${i + 1}. bölüm`, `Chapter ${i + 1}`)}</div>
    <div class="rxhead" style="--gc:#c0392b"><div class="rxg"><span class="rxicon" aria-hidden="true">🦊</span>${T(`${RANK[c.L] + 1}. kısım`, `Part ${RANK[c.L] + 1}`)} · ${esc(part[2])} <span class="jp" lang="ja">· ${part[1]}</span><span class="pill">${c.L}</span></div>
     <h2>${i + 1}. ${esc(ttl(c))} <span class="jp muted" lang="ja">${ruby(c.t[2])}</span></h2>
     <p class="muted sm">~${mins(c)} ${T('dk', 'min')} · ${c.s.length} ${T('cümle', 'sentences')} · ${chars(c)} ${T('karakter', 'chars')} · ${c.q.length} ${T('soru', 'questions')}${r ? ` · ${T('son sonuç', 'last')} %${r.p}` : ''}</p>
     <ol class="rxsteps"><li>${T('Önce çeviriye bakmadan oku', 'Read without the translation first')}</li><li>${T('Takıldığın kelimeye dokun; zor cümlede çeviri düğmesine bas', 'Tap a word you are stuck on; tap the translation button on hard sentences')}</li><li>${T('Sorularla kendini dene', 'Check yourself with the questions')}</li></ol></div>
    <div class="rxbar"><button class="btn sm pri" id="sb-all">▶ ${T('Tümünü dinle', 'Listen to all')}</button><button class="btn sm" id="rx-tr">${T('Tüm çevirileri göster', 'Show all translations')}</button><label class="btn sm rxfu"><input type="checkbox" id="rx-fu" ${fu ? 'checked' : ''}> ${T('Furigana', 'Furigana')}</label></div>
    <article class="paper storypaper ${fu ? '' : 'nofu'}" lang="ja" style="--gc:#c0392b"><div class="paper-h"><span aria-hidden="true">📖</span> 狐の道 · ${esc(c.t[2])}</div><div class="rxtext jp">${c.s.map(line).join('')}</div></article>
    <section class="card rxgl"><h3>📘 ${T('Anahtar kelimeler', 'Key words')} <span class="muted sm">${c.gl.length}</span></h3><div class="glgrid">${c.gl.map((g, k) => `<div class="glc"><span class="glw jp" lang="ja">${esc(g[0])}</span><span class="glr jp" lang="ja">${g[1] !== g[0] ? esc(g[1]) : ''}</span><span class="glm">${esc(en() ? g[3] : g[2])}</span><button class="btn sm sb-add" data-k="${k}">＋ ${T('Tekrara ekle', 'Add to review')}</button></div>`).join('')}</div></section>
    <section class="card rxqs" id="rx-q"><h3>❓ ${T('Sorular', 'Questions')} <span class="muted sm" id="rx-qn">0/${c.q.length}</span></h3>${c.q.map((q, k) => `<div class="rxq" data-k="${k}"><p class="jp" lang="ja"><span class="qn">${k + 1}</span> ${ruby(q[0])}</p><div class="opts">${shuf(q[2], c.id + k).map(o => `<button class="opt jp" lang="ja" data-o="${esc(o)}">${ruby(o)}</button>`).join('')}</div><p class="rxexp muted sm" hidden></p></div>`).join('')}
     <div class="rxres" id="rx-res" hidden></div></section>
    <div class="row">${i + 1 < list.length ? `<a class="btn pri" id="sb-next" href="#hikaye-${list[i + 1].id}" ${r ? '' : 'hidden'}>${T('Sonraki bölüm', 'Next chapter')}: ${esc(ttl(list[i + 1]))} →</a>` : ''}<a class="btn" href="#hikaye">${T('Kitaba dön', 'Back to the book')}</a></div>`;
  },
  bind(id) {
    const list = CH(), i = list.findIndex(c => c.id === id), c = list[i]; if (!c || !isOpen(c, i)) return;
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
  const h = decodeURIComponent((location.hash || '').slice(1));
  const m = h.match(/^hikaye(?:-(s\d\d))?$/);
  if (!m) { stopAll(); return r0.apply(this, arguments); }
  stopAll();
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.h === 'okuma'));
  const draw = () => {
    const v = m[1] ? V.hikayebolum : V.hikaye;
    $('#view').innerHTML = v.html(m[1]); A.bindSay && A.bindSay($('#view')); v.bind(m[1]);
    document.body.classList.toggle('nofuri', A.S.settings.furigana === false);
  };
  if (CH().length) draw();
  else { $('#view').innerHTML = `<p class="muted">${T('Hikâye yükleniyor…', 'Loading the story…')}</p>`; load().then(draw).catch(() => { $('#view').innerHTML = `<div class="card"><p>${T('Hikâye yüklenemedi. Bağlantını kontrol edip sayfayı yenile.', 'The story could not be loaded. Check your connection and reload.')}</p><a class="btn" href="#okuma">${T('Okuma', 'Reading')}</a></div>`; }); }
  window.scrollTo(0, 0);
};
// Okuma sayfalarına kitap kartı
if (V.okuma) { const h0 = V.okuma.html; V.okuma.html = function (a) { const h = h0.call(this, a); return h.replace(/(<\/section>)/, '$1' + A.storyBanner()); }; }
const LV = A.lvViews;
if (LV && LV.oku) { const h1 = LV.oku; LV.oku = (L, a) => { const h = h1(L, a); const j = h.indexOf('</section>'); return j > 0 ? h.slice(0, j + 10) + A.storyBanner() + h.slice(j + 10) : A.storyBanner() + h; }; }
})();
