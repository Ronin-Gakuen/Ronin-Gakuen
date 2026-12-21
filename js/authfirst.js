/* Giriş ekranında önce "hesap açmadan başla" (16 Ara).
   Değerlendirmede görüldü: "Hesap açmadan dene" giriş formunun altında kalıyordu, telefonda ekranın dışındaydı.
   Bu dosya giriş ekranını (js/account.js, küçültülmüş ve kaynaksız olduğu için değiştirilmez) yerinde düzenler:
   1) En üste büyük "Hemen başla" düğmesi (asıl #guest düğmesine tıklar) ve uygulamanın ne verdiğini anlatan 3 satır.
   2) Giriş formu "Hesabın var mı? Giriş yap" arkasına katlanır (Android'de js/native.js aynısını zaten yapıyor).
   3) Altta arama motorlarına açık JLPT listelerine bağlantı. */
(function () {
  'use strict';
  const T = (tr, en) => (window.APP && window.APP.T ? window.APP.T(tr, en) : tr);
  const native = () => document.documentElement.classList.contains('native-app');
  const st = document.createElement('style');
  st.textContent = `.auth .rg-start{text-align:center;margin:4px 0 18px}
.auth .rg-start .btn.pri{width:100%;font-size:17px;min-height:52px}
.auth .rg-start ul{list-style:none;padding:0;margin:14px 0 0;text-align:left;display:grid;gap:8px}
.auth .rg-start li{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.4}
.auth .rg-start li b{color:var(--rg-red,#d23a2b);font-size:16px;line-height:1.2;min-width:20px;text-align:center}
.auth .rg-acc{margin:0 0 10px;text-align:center;font-weight:600}
.auth.rg-compact:not(.rg-mail) .card>.seg,.auth.rg-compact:not(.rg-mail) .card>form{display:none!important}
.auth.rg-compact #rg-mail{width:100%}
.auth.rg-compact.rg-mail #rg-mail{display:none}
.auth .rg-guest-old>.btn{display:none}
.auth .rg-jlpt{margin-top:6px}`;
  document.head.appendChild(st);

  function fix() {
    const a = document.querySelector('#view .auth');
    if (!a || a.querySelector('.rg-start')) return;
    const guest = a.querySelector('#guest'), card = a.querySelector('.card');
    if (!guest || !card) return;
    const en = T('tr', 'en') === 'en';
    // Üst metnin ikinci cümlesi ("ilerlemen hesabına kaydedilir") artık giriş kutusunun işi; yalnız ilk satır kalır
    const lead = a.querySelector('.lead');
    if (lead && lead.innerHTML.includes('<br>')) lead.innerHTML = lead.innerHTML.split('<br>')[0];
    // 1) Hemen başla
    const box = document.createElement('div');
    box.className = 'rg-start';
    box.innerHTML = `<button type="button" class="btn pri" id="rg-start">${T('Hemen başla, hesap gerekmez', 'Start now, no account needed')}</button>
<ul>
<li><b>あ</b><span>${T('Hiraganadan JLPT N1\'e kadar dersler, kanji, kelime, okuma, dinleme ve deneme sınavları', 'Lessons from hiragana to JLPT N1, plus kanji, vocabulary, reading, listening and mock exams')}</span></li>
<li><b>今</b><span>${T('Her gün ne çalışacağını söyleyen kısa bir program; ilk ders yaklaşık 8 dakika', 'A short daily plan that tells you what to study; the first lesson takes about 8 minutes')}</span></li>
<li><b>無</b><span>${T('Ücretsiz. İlerlemen bu cihazda saklanır, istersen sonra hesaba taşırsın', 'Free. Your progress is kept on this device; move it to an account later if you like')}</span></li>
</ul>`;
    box.querySelector('#rg-start').addEventListener('click', () => guest.click());
    card.before(box);
    // Eski misafir düğmesi gizlenir; altındaki açıklama ve gizlilik bağlantısı kalır
    const old = guest.closest('.c');
    if (old) old.classList.add('rg-guest-old');
    // 2) Giriş formu katlanır (Android bunu js/native.js ile kendisi yapıyor)
    const acc = document.createElement('p');
    acc.className = 'rg-acc';
    acc.textContent = T('Hesabın var mı? Giriş yap ya da hesap oluştur', 'Have an account? Sign in or sign up');
    card.prepend(acc);
    if (!native() && !a.querySelector('#rg-mail')) {
      const or = a.querySelector('.card > .or');
      if (or) {
        a.classList.add('rg-compact');
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn'; b.id = 'rg-mail';
        b.textContent = '✉ ' + T('E-posta ile giriş yap veya hesap oluştur', 'Sign in or sign up with email');
        b.addEventListener('click', () => { a.classList.add('rg-mail'); const i = a.querySelector('#in-id'); if (i) setTimeout(() => i.focus(), 50); });
        or.after(b);
      }
    }
    // 3) JLPT listeleri (giriş yapmadan da okunur, arama motorları da görür)
    if (old && !native()) {
      const p = document.createElement('p');
      p.className = 'muted sm rg-jlpt';
      p.innerHTML = `<a href="${en ? 'en/jlpt/' : 'jlpt/'}">${T('JLPT N5–N1 kelime, kanji ve dil bilgisi listeleri', 'JLPT N5–N1 vocabulary, kanji and grammar lists')}</a>`;
      old.appendChild(p);
    }
  }
  // Oturum hazır olmadan giriş ekranına atma (16 Ara). js/account.js'in yönlendirmesi oturum geri yüklenmeden çağrılınca
  // (ör. js/story.js açılışta Bugün'ü yeniden çizer) giriş yapmış kişi bir an giriş ekranını görüyordu. Bu dosya account.js'ten
  // sonra yüklenir: o aradaki yönlendirmeleri atlar; oturum gelince js/app.js zaten bir kez yönlendirir. Misafirler ve giriş/şifre
  // sayfaları etkilenmez. İşaret (RG_AUTH_OK) js/boot.js'te konur.
  const A0 = window.APP;
  if (A0 && A0.accountsOn && A0.route && !window.RG_AUTH_OK) {
    const r0 = A0.route; let held = false;
    A0.route = function () {
      if (!window.RG_AUTH_OK && !localStorage.getItem('rg-guest')) {
        const h = A0.rt ? A0.rt((location.hash || '').slice(1)) : '';
        if (h !== 'giris' && h !== 'sifre-yenile') { held = true; return; }
      }
      return r0.apply(this, arguments);
    };
    // bekletilen yönlendirmeyi oturum gelince bir kez yap (app.js'in kendi yönlendirmesi bu işaretten önce gelebilir)
    window.addEventListener('rg-auth-ok', () => { if (held && !A0.sess) { held = false; try { A0.route(); } catch (e) { console.error(e); } } }, { once: true });
  }
  const start = () => { const v = document.getElementById('view'); if (v) { new MutationObserver(fix).observe(v, { childList: true }); fix(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
