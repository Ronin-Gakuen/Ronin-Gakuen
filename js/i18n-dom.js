/* Ronin Gakuen — arayüz çeviri katmanı.
   Türkçe dışındaki arayüz dillerinde, sayfadaki arayüz metinlerini (düğmeler, başlıklar, ayarlar, oturum ve sonuç ekranları)
   data/i18n-ui.js sözlüğüyle çevirir. Ders içeriği (konu anlatımları, ders/gün başlıkları, örnekler, soru şıkları, Japonca metinler)
   bilerek çevrilmez. Sözlükte olmayan bir metin olduğu gibi kalır (İngilizce ya da Türkçe). */
(function () {
  const A = window.APP; if (!A || !A.S) return;
  const u = (A.S.settings && A.S.settings.ui) || 'tr'; if (u === 'tr') return;
  const D = (window.JD && JD.i18nUI) || {}, EN = D.en || {}, LX = u === 'en' ? null : (D[u] || {});
  const EXCL = '.kcell, .kgrid, .kc, .kgrid2 small, .radgrid small, .rcell, .vtable, .ktab, .segs, .lcard b, .lcard .muted, .lsec, .exlist, .trhid, .text, .mn, .rxtr, .passage, .jp, [lang=ja], .kws, .gl, .ex, .after, details.card p, .rxtext, .exs, .dtitle, .note-content, code, .opts, .glyph, .prompt-content, textarea, input, script, style, [data-noi18n]';
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // {t} içeren şablonlar: "{n}. gün — {t}" gibi; {t} kısmı (ders/gün başlığı) sözlükte varsa çevrilir, yoksa olduğu gibi kalır.
  const TPL = Object.keys(EN).filter(k => k.includes('{t}')).map(k => ({ k, re: new RegExp('^' + esc(k).replace(/\\\{n\\\}/g, '\\{n\\}').replace(/\\\{t\\\}/g, '(.+?)') + '$') }));
  // Normalize edilmiş metni ({n} ile) çevirir; bulamazsa null. Şablon grupları da aynı işlevle (iç içe) çevrilir.
  function tn(k, depth) {
    const e = EN[k], base = e !== undefined ? e : k;
    if (LX && LX[base] !== undefined) return LX[base];
    if (e !== undefined) return e;            // diğer dillerde sözlükte yoksa İngilizce
    if (depth > 2) return null;
    for (const t of TPL) {
      const m = k.match(t.re); if (!m) continue;
      const en = EN[t.k], tp = (LX && LX[en] !== undefined) ? LX[en] : en;
      let gi = 1; return tp.replace(/\{t\}/g, () => { const g = m[gi++] || ''; const r = tn(g, depth + 1); return r == null ? g : r; });
    }
    return null;
  }
  function one(core) {
    const nums = [];
    const k = core.replace(/\d+/g, m => { nums.push(m); return '{n}'; });
    const out = tn(k, 0); if (out == null) return null;
    let i = 0; return out.replace(/\{n\}/g, () => (nums[i++] ?? ''));
  }
  function tr(s) {
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); const core = m[2]; if (!core || core.length > 400) return null;
    let r = one(core); if (r != null) return m[1] + r + m[3];
    const p = core.match(/^([^\p{L}\d{]+)(\S[\s\S]*)$/u);   // baştaki "· ", "› ", emoji vb.
    if (p) { r = one(p[2]); if (r != null) return m[1] + p[1] + r + m[3]; }
    return null;
  }
  A.trUi = s => tr(s) ?? s;
  // Sayı biçimi: Türkçe "%80" ve "1.500" İngilizcede "80%" ve "1,500" yazılır. Sözlükte olmayan metinlerde de uygulanır.
  const PCT = /(^|[\s(:·≥≤~/])%(\d+(?:\.\d+)?)(?=$|[\s).,;:·/+–—-])/g, THO = /(^|[\s(~])(\d{1,3})\.(\d{3})(?![\d.])/g;
  const num = s => s.replace(PCT, '$1$2%').replace(THO, '$1$2,$3');
  function fx(v) { const r = tr(v), o = num(r == null ? v : r); return o === v ? null : o; }
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { const p = root.parentElement; if (p && !p.closest(EXCL)) { const r = fx(root.nodeValue); if (r != null && r !== root.nodeValue) root.nodeValue = r; } return; }
    if (root.nodeType !== 1 || root.closest(EXCL)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const p = n.parentElement; if (!p || p.closest(EXCL)) continue;
      const r = fx(n.nodeValue); if (r != null && r !== n.nodeValue) n.nodeValue = r;
    }
    const els = [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')];
    els.forEach(el => { if (el.closest && el.closest('code,script,style,[data-noi18n]')) return; ATTRS.forEach(a => { const v = el.getAttribute && el.getAttribute(a); if (v) { const r = tr(v); if (r != null && r !== v) el.setAttribute(a, r); } }); });
  }
  let queued = new Set(), sched = false;
  const flush = () => { sched = false; const q = queued; queued = new Set(); q.forEach(walk); };
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') queued.add(m.target);
      else m.addedNodes.forEach(x => queued.add(x));
    }
    if (!sched) { sched = true; queueMicrotask(flush); }
  });
  try { document.documentElement.lang = u; } catch (e) { } // sekme başlığı: js/doctitle.js
  const start = () => { walk(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
