/* Ronin Gakuen — ustalık yüzdesi ("öğrenildi" işareti)
   Bir kanji/kelime, tek doğru cevapla değil, pekiştirildikçe öğrenilmiş sayılır:
   - her doğru cevap ustalık sayacını 1 artırır, ama aynı gün en fazla 2 kez (tekrarın farklı günlere yayılması gerekir)
   - yanlış cevap sayacı 2 düşürür
   - sayaç, Ayarlar'daki hedefe (5 / 10 / 20) ulaşınca %100 = öğrenildi
   - öğrenci tek bir öğenin ya da tüm öğelerin işaretini kaldırabilir; kaldırılan öğeler yeniden sorulur */
(function () {
'use strict';
const A = window.APP, { $, $$, esc, ITEM, today } = A;
const T = (a, b) => (A.T ? A.T(a, b) : a);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
A.masteryGoal = () => +(A.S.settings.masteryGoal || 5);
A.mastery = function (id) {
  const it = A.S.items[id]; if (!it) return 0;
  const st = it.st != null ? it.st : Math.max(0, (it.b || 0) - 1); // eski kayıtlar için kutudan tahmin
  return Math.min(100, Math.round(st / A.masteryGoal() * 100));
};
A.isLearned = id => A.mastery(id) >= 100;
const g0 = A.grade;
A.grade = function (id, ok) {
  g0(id, ok);
  const it = A.S.items[id]; if (!it) return;
  if (it.st == null) it.st = Math.max(0, (it.b || 1) - 2);
  const d = today();
  if (it.cd !== d) { it.cd = d; it.dc = 0; }
  if (ok) { if ((it.dc || 0) < 2) { it.st = Math.min(A.masteryGoal(), it.st + 1); it.dc = (it.dc || 0) + 1; } }
  else it.st = Math.max(0, it.st - 2);
  if (it.st >= A.masteryGoal() && !it.ld) it.ld = d; // öğrenildiği gün (başarımlar ve özetler için)
  if (it.st < A.masteryGoal()) delete it.ld;
  A.save();
};
A.unlearn = function (ids) {
  const d = today();
  ids.forEach(id => { const it = A.S.items[id]; if (!it) return; it.st = 0; it.b = 1; it.due = d; delete it.ld; it.um = d; });
  A.save();
};
A.masteryBadge = id => { const m = A.mastery(id); return `<span class="mpct ${m >= 100 ? 'full' : m ? 'part' : ''}" title="${T('ustalık', 'mastery')}">${m >= 100 ? '✓' : m + '%'}</span>`; };
A.masteryBar = id => { const m = A.mastery(id); return `<div class="mbar" aria-label="${T('ustalık', 'mastery')} %${m}"><i style="width:${m}%"></i></div>`; };
// karışık sorular için: öğrenilmemişler önce, sonra az bilinenler
A.mixPool = (ids, n) => {
  const sh = shuffle(ids.slice());
  const not = sh.filter(id => !A.isLearned(id)).sort((a, b) => A.mastery(a) - A.mastery(b));
  const yes = sh.filter(id => A.isLearned(id));
  return not.concat(yes).slice(0, n);
};
// Kanji yönetim paneli (N5 ve seviye kanji sayfalarına eklenir)
A.kanjiManage = function (ids, scope) {
  const learned = ids.filter(A.isLearned);
  const avg = ids.length ? Math.round(ids.reduce((a, id) => a + A.mastery(id), 0) / ids.length) : 0;
  return `<div class="card fill kman"><div class="row between"><b>${T('Ustalık', 'Mastery')}: ${learned.length}/${ids.length} ${T('öğrenildi', 'learned')} · ${T('ortalama', 'average')} %${avg}</b>
   <span class="muted sm">${T('Hedef', 'Goal')}: ${A.masteryGoal()} ${T('pekiştirme', 'reinforcements')} = %100 (<a href="#settings">${T('değiştir', 'change')}</a>)</span></div>
   <div class="mbar"><i style="width:${avg}%"></i></div>
   <div class="row" style="margin-top:8px"><button class="btn sm" data-km="mix">${T('Öğrenilmemişlerden karışık 20 soru', 'Mixed 20 (unlearned first)')}</button>${learned.length ? `<button class="btn sm" data-km="review">${T('Öğrenilenleri yeniden sor', 'Re-quiz learned')}</button><button class="btn sm danger" data-km="reset">${T('Tüm işaretleri kaldır', 'Clear all marks')} (${learned.length})</button>` : ''}</div>
   <p class="muted sm">${T('Bir kanjinin işaretini tek tek kaldırmak için kanjiye dokun → "Öğrenildi işaretini kaldır".', 'Tap a kanji to unmark it individually.')}</p></div>`;
};
A.bindKanjiManage = function (ids, back) {
  $$('[data-km]').forEach(b => b.onclick = () => {
    const k = b.dataset.km;
    if (k === 'mix') return A.startSession(A.mixPool(ids, 20).map(id => A.qKanji(id, Math.random() < 0.5 ? 'mean' : 'read')), { title: T('Kanji karışık', 'Kanji mixed'), back });
    if (k === 'review') { const l = ids.filter(A.isLearned); return A.startSession(shuffle(l).slice(0, 20).map(id => A.qKanji(id, Math.random() < 0.5 ? 'mean' : 'read')), { title: T('Öğrenilenler', 'Learned'), back }); }
    if (k === 'reset') { const l = ids.filter(A.isLearned); if (!confirm(T(`${l.length} kanjinin "öğrenildi" işareti kaldırılsın mı? Bu kanjiler tekrar ve karışık sorularda yeniden sorulacak.`, `Clear ${l.length} marks?`))) return; A.unlearn(l); A.toast(T('İşaretler kaldırıldı', 'Marks cleared')); A.route(); }
  });
};
})();
