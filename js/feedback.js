/* Ronin Gakuen — her sayfadan geri bildirim (2026-12-15 talimatı, bölüm 3).
   "Bildir" artık ana menüde değil. Yerine:
     telefon: her sayfanın altında küçük "Bu sayfa hakkında geri bildirim" satırı (içeriğin üstüne binmez) + "Daha fazla" sayfasında "Geri bildirim"
     tablet / masaüstü: sağ alttaki küçük 💬 balonu (#rp-fab, js/account.js) + masaüstü yan menünün altında "Geri bildirim"
   Giriş yapmış kullanıcı: js/account.js'deki mevcut akış aynen açılır (ekranda yer işaretleme dahil).
   Misafir: üyelik istemeyen sade form; /api/feedback'e gönderilir (worker/feedback.js). Kayıtta sayfa adresi ve sayfa adı bulunur.
   Eski #report adresi çalışmaya devam eder. */
(function () {
'use strict';
const A = window.APP; if (!A) return;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const signedIn = () => !!(A.account && A.account.user);
const KINDS = () => [['hata', T('Hata', 'Bug')], ['icerik', T('İçerik yanlışı', 'Content error')], ['ceviri', T('Çeviri', 'Translation')], ['oneri', T('Öneri', 'Idea')], ['sikayet', T('Şikâyet / kaldırma', 'Complaint / removal')], ['diger', T('Diğer', 'Other')]];

// Kaynak sayfa: adres + okunur ad (sayfa başlığı, yoksa menüdeki adı)
function source() {
  const page = (location.hash || '#today').slice(1).slice(0, 120);
  let title = '';
  // Bugün sayfasındaki ilk başlık "sıradaki ders" kartıdır (ör. "Ders 1.1"); kayıtta sayfanın kendi adı görünsün
  const r = A.rt ? A.rt(page) : page;
  if (r === 'bugun' || r === 'today' || /^lv-n[1-4]-bugun$/.test(r)) return { page, title: T('Bugün', 'Today') };
  const h = document.querySelector('#view h2, #view h1, #view .prompt');
  if (h) title = h.textContent.replace(/\s+/g, ' ').trim();
  if (!title) { const on = document.querySelector('#rgnav .rg-kids a.on, #rgnav .rg-g.on .nl'); if (on) title = on.textContent.trim(); }
  return { page, title: title.slice(0, 150) };
}

let busy = false;
// Soru/alıştırma/sözlük kaydının sağ altındaki simgeden açıldıysa hangi öğe olduğu (kayıtta "where" alanı)
let ITEM = '';
const txt = (el, n) => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('rt, rp, button, .rgfb-i').forEach(x => x.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, n); };
function describe(host) {
  if (!host) return '';
  if (host.matches('.genko')) {
    const c = document.querySelector('#view .shead .muted'), pr = document.querySelector('#view .prompt');
    return `${T('Soru', 'Question')}${c ? ' ' + txt(c, 12) : ''}: ${txt(host.querySelector('.g'), 80)}${pr ? ' · ' + txt(pr, 80) : ''}`.slice(0, 200);
  }
  if (host.matches('.card.trans')) return `${T('Çeviri alıştırması', 'Translation exercise')}: ${txt(host.querySelector('.trsrc, .text'), 150)}`;
  if (host.matches('.rq')) return `${T('Anlama sorusu', 'Comprehension question')}: ${txt(host.querySelector('b, p, .q') || host, 150)}`;
  if (host.matches('#dk-res li')) return `${T('Sözlük', 'Dictionary')}: ${txt(host, 150)}`;
  if (host.matches('li.wc')) return `${T('Kelime', 'Word')}: ${txt(host.querySelector('.wc-top'), 60)} · ${txt(host.querySelector('.wc-m'), 80)}`;
  if (host.matches('td')) { const tr = host.closest('tr'); return `${T('Kelime', 'Word')}: ${txt(tr && tr.cells[0], 60)} · ${txt(tr && tr.cells[1], 80)}`; }
  return txt(host, 150);
}
// Her sorunun, alıştırmanın ve sözlük kaydının sağ altında küçük, hep görünen "Hata bildir" simgesi (mevcut [data-feedback] akışı)
const HOSTS = '.sess .genko, #view .card.trans, #view .rq, #dk-res li:not(.rg-dkh):not(.muted), #view .wlist li.wc, #view .vtable tbody tr, #view .rg-dtable tbody tr';
const ICON = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4h11l-1.5 3.5L16 11H5"/></svg>';
function decorate(root) {
  const els = root.matches && root.matches(HOSTS) ? [root] : [];
  if (root.querySelectorAll) els.push(...root.querySelectorAll(HOSTS));
  for (let el of els) {
    if (el.tagName === 'TR') { el = el.cells[el.cells.length - 1]; if (!el) continue; } // tablo satırı: simge son hücrenin sağ altında
    if (el.querySelector(':scope > .rgfb-i')) continue;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'rgfb-i'; b.setAttribute('data-feedback', ''); b.setAttribute('data-noi18n', '');
    const lab = T('Bunda hata bildir', 'Report a problem with this'); b.setAttribute('aria-label', lab); b.title = lab;
    b.innerHTML = ICON; el.classList.add('rgfb-host'); el.appendChild(b);
  }
}
let dq = false;
const mo = new MutationObserver(() => { if (dq) return; dq = true; requestAnimationFrame(() => { dq = false; decorate(document.getElementById('view') || document.body); }); });
const startDecor = () => { const v = document.getElementById('view'); if (!v) return; decorate(v); mo.observe(v, { childList: true, subtree: true }); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startDecor); else startDecor();
function guestForm(inline, o) {
  o = o || {};
  const s = source(), pre = o.kind || 'hata';
  return `<form class="fb-form" novalidate>
    ${inline ? '' : `<h3 class="fb-h">${esc(T('Geri bildirim', 'Feedback'))}</h3>`}
    <p class="muted sm fb-src">${esc(T('Sayfa', 'Page'))}: <b>${esc(s.title || s.page)}</b>${ITEM ? `<br>${esc(T('Nerede', 'Where'))}: <b>${esc(ITEM)}</b>` : ''}</p>
    <fieldset class="fb-kinds"><legend class="sm">${esc(T('Ne hakkında?', 'What is it about?'))}</legend>
      ${KINDS().map(([k, t]) => `<label class="fb-k"><input type="radio" name="fbk" value="${k}" ${k === pre ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}
    </fieldset>
    <label class="fb-l" for="fb-text">${esc(T('Mesajın', 'Your message'))}</label>
    <textarea id="fb-text" rows="4" maxlength="2000" required placeholder="${esc(pre === 'sikayet' ? T('Neyi, neden bildiriyorsun? (ör. kullanıcı adı hakaret içeriyor)', 'What are you reporting and why? (e.g. the username is offensive)') : T('Ne oldu ya da ne önerirsin? Birkaç kelime yeter.', 'What happened, or what do you suggest? A few words are enough.'))}">${esc(o.text || '')}</textarea>
    <p class="muted sm fb-sk"${pre === 'sikayet' ? '' : ' hidden'}>${esc(T('Şikâyetleri en geç 24 saat içinde inceleriz; kurallara ya da kanuna aykırı bulunan kullanıcı adı, avatar veya içerik kaldırılır. Kişilik hakkı ihlallerinde bize e-postayla da ulaşabilirsin: destek@roningakuen.app', 'We review complaints within 24 hours; usernames, avatars or content that break the rules or the law are removed. For personal rights violations you can also email us: support@roningakuen.app'))} <a href="contact.html#${T('tr', 'en')}" target="_blank" rel="noopener">${esc(T('Şikâyet süreci', 'Complaint process'))}</a></p>
    <input type="text" name="hp" class="fb-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="muted sm">${esc(T('Üyelik gerekmez. Ad, e-posta ya da ilerleme bilgin gönderilmez; yalnız mesajın, sayfanın adı, dil ve tarayıcı türü.', 'No account needed. Your name, email and progress are not sent; only your message, the page name, language and browser type.'))} <a href="privacy.html#${T('tr', 'en')}" target="_blank" rel="noopener">${esc(T('Aydınlatma metni', 'Privacy notice'))}</a></p>
    <p class="fb-msg" role="status" aria-live="polite"></p>
    <div class="row fb-acts"><button type="submit" class="btn pri">${esc(T('Gönder', 'Send'))}</button>${inline ? '' : `<button type="button" class="btn" data-fb-close>${esc(T('Vazgeç', 'Cancel'))}</button>`}</div>
    ${signedIn() ? '' : `<p class="muted sm fb-in">${esc(T('Hesabın varsa giriş yaparak gönderirsen ekranda hatanın yerini de işaretleyebilirsin.', 'If you have an account, signing in lets you also mark the spot on screen.'))} <a href="#login">${esc(T('Giriş yap', 'Sign in'))}</a></p>`}
  </form>`;
}
function bindForm(root, src, done) {
  const f = root.querySelector('.fb-form'); if (!f) return;
  const msg = f.querySelector('.fb-msg'), ta = f.querySelector('#fb-text'), btn = f.querySelector('[type=submit]');
  const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };
  const cl = f.querySelector('[data-fb-close]'); if (cl) cl.onclick = () => done && done(false);
  const sk = f.querySelector('.fb-sk');
  f.querySelectorAll('input[name=fbk]').forEach(r => r.onchange = () => { if (sk) sk.hidden = r.value !== 'sikayet' || !r.checked; });
  f.onsubmit = async e => {
    e.preventDefault(); if (busy) return;
    const text = ta.value.trim();
    if (text.length < 3) { say(T('Lütfen birkaç kelime yaz.', 'Please write a few words.'), true); ta.focus(); return; }
    if (navigator.onLine === false) { say(T('İnternet bağlantısı yok. Bağlanınca tekrar dene; yazdığın burada duruyor.', 'You are offline. Try again when connected; your text is kept here.'), true); return; }
    busy = true; btn.disabled = true; btn.textContent = T('Gönderiliyor…', 'Sending…'); say('');
    const body = { kind: (f.querySelector('input[name=fbk]:checked') || {}).value || 'diger', text: text.slice(0, 2000), page: src.page, title: src.title, where: src.where || '', ui: (A.S && A.S.settings && A.S.settings.ui) || 'tr', hp: f.hp.value };
    let ok = false, code = '';
    try {
      // App Check jetonu (bot koruması; varsa). Alınamazsa istek jetonsuz gider.
      const ac = window.RG_APPCHECK_TOKEN ? await window.RG_APPCHECK_TOKEN() : '';
      const r = await fetch('/api/feedback', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, ac ? { 'X-Firebase-AppCheck': ac } : {}), body: JSON.stringify(body) });
      ok = r.ok; if (!ok) { try { code = (await r.json()).error || r.status; } catch (er) { code = r.status; } }
    } catch (er) { code = 'net'; }
    busy = false; btn.disabled = false; btn.textContent = T('Gönder', 'Send');
    if (ok) {
      f.innerHTML = `<div class="fb-ok"><p class="fb-okt">✓ ${esc(T('Teşekkürler, geri bildirimin bize ulaştı.', 'Thanks, we got your feedback.'))}</p><p class="muted sm">${esc(body.kind === 'sikayet' ? T('Şikâyetini en geç 24 saat içinde inceleyeceğiz. Yanıt almak istersen destek@roningakuen.app adresine yaz.', 'We will review your complaint within 24 hours. If you want a reply, email support@roningakuen.app.') : T('Okuyup gerekirse düzeltiyoruz. Misafir olarak gönderdiğin için sana yanıt veremiyoruz.', 'We read every message and fix what we can. As a guest we cannot reply to you.'))}</p>${done ? `<button type="button" class="btn" data-fb-close>${esc(T('Kapat', 'Close'))}</button>` : ''}</div>`;
      const c2 = f.querySelector('[data-fb-close]'); if (c2) { c2.onclick = () => done(true); c2.focus(); }
      return;
    }
    say(code === 'too-many' ? T('Kısa sürede çok fazla gönderim oldu. Bir dakika sonra tekrar dene.', 'Too many messages in a short time. Try again in a minute.')
      : code === 'not-configured' || code === 404 || code === 405 ? T('Misafir gönderimi bu sürümde henüz açık değil. Giriş yaparak gönderebilirsin.', 'Guest sending is not available in this version yet. You can send it after signing in.')
      : code === 'net' ? T('Gönderilemedi: bağlantı sorunu. Yazdığın burada duruyor, tekrar dene.', 'Could not send: connection problem. Your text is kept, try again.')
      : T('Gönderilemedi. Biraz sonra tekrar dene.', 'Could not send. Please try again later.'), true);
  };
}
function openGuest(o) {
  const src = Object.assign(source(), { where: ITEM });
  A.modal(guestForm(false, o));
  const m = document.getElementById('modal'); if (!m) return;
  m.querySelector('.mbox').classList.add('fb-box');
  m.querySelector('.mbox').setAttribute('aria-label', T('Geri bildirim', 'Feedback'));
  const close = () => { m.hidden = true; m.innerHTML = ''; };
  bindForm(m, src, close);
  const ta = m.querySelector('#fb-text'); if (ta) setTimeout(() => ta.focus({ preventScroll: true }), 50);
}
function open() {
  if (signedIn()) {
    const fab = document.getElementById('rp-fab');
    if (fab) {
      const item = ITEM; fab.click();
      // hesaplı bildirim formu (js/account.js): "Nerede?" alanına soru/kayıt bilgisini yaz; kayıt aynı (reports, where alanı)
      if (item) setTimeout(() => { const w = document.getElementById('rp-w'); if (w && !w.value) w.value = item.slice(0, 200); }, 0);
      return;
    }
  }
  openGuest();
}
// Şikâyet / kaldırma talebi (ör. başka bir kullanıcının profilinden "Bildir"). Giriş yapmış olsa da sade form açılır:
// /api/feedback'e 'sikayet' türüyle gider (Firestore kuralı değişmeden çalışsın diye sunucu yazar).
function report(text) { ITEM = ''; openGuest({ kind: 'sikayet', text: text || '' }); }
A.feedback = { open, source, report };

// Misafirde mevcut 💬 balonu ve "Bildir" sayfası giriş istemesin: misafir formunu aç
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#rp-fab, [data-feedback]');
  if (!t) return;
  if (t.id !== 'rp-fab') ITEM = t.classList.contains('rgfb-i') ? describe(t.parentElement) : '';
  if (t.id === 'rp-fab' && signedIn()) return; // account.js kendi akışını açar
  e.preventDefault(); e.stopImmediatePropagation();
  if (t.id === 'rp-fab') openGuest(); else open();
}, true);

// Telefonda: her sayfanın en altında küçük bir satır (üst çubuk dolu; sabit balon içeriğin üstüne biniyordu). css/nav.css
function mountFoot() {
  const main = document.getElementById('view'); if (!main || document.getElementById('rgfb-foot')) return;
  const d = document.createElement('div'); d.id = 'rgfb-foot'; d.className = 'rgfb-foot';
  d.innerHTML = `<button type="button" data-feedback><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h16v10H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg><span></span></button>`;
  main.after(d); label();
}
function label() { const s = document.querySelector('#rgfb-foot span'); if (s) s.textContent = T('Bu sayfa hakkında geri bildirim', 'Feedback about this page'); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountFoot); else mountFoot();
addEventListener('rg-lang', label);

// #report: misafire giriş kartı yerine formun kendisi
const V = A.V, base = V.bildir;
if (base) {
  const page = {
    html() {
      if (signedIn()) return base.html.apply(this, arguments);
      return `<section class="hero"><div><div class="lvl-tag">${esc(T('Geri bildirim', 'Feedback'))}</div><h2>${esc(T('Geri bildirim gönder', 'Send feedback'))}</h2>
        <p class="lead">${esc(T('Hata, yanlış içerik, çeviri ya da öneri: her sayfadaki küçük 💬 düğmesiyle o sayfadan da gönderebilirsin.', 'Bug, wrong content, translation or idea: you can also send it from any page with the small 💬 button.'))}</p></div></section>
        <section class="card fb-page">${guestForm(true)}</section>`;
    },
    bind() {
      if (signedIn()) return base.bind && base.bind.apply(this, arguments);
      const prev = (() => { try { return sessionStorage.getItem('rg-fb-from') || ''; } catch (e) { return ''; } })();
      bindForm(document.getElementById('view'), prev ? JSON.parse(prev) : { page: 'report', title: T('Geri bildirim', 'Feedback') }, null);
    }
  };
  V.bildir = V['hata-bildir'] = page;
}
// #report sayfasına hangi sayfadan gelindi: rota değişmeden önce eski sayfanın adını sakla (kaynak sayfa adı doğru kalsın)
const isRep = h => /^#(report|bildir|hata-bildir)$/.test(h || '');
let cur = { page: 'today', title: '' };
const r0 = A.route;
A.route = function () {
  try { if (isRep(location.hash) && cur.page && !isRep('#' + cur.page)) sessionStorage.setItem('rg-fb-from', JSON.stringify(cur)); } catch (e) { }
  const o = r0.apply(this, arguments);
  try { if (!isRep(location.hash)) cur = source(); } catch (e) { }
  return o;
};
})();
