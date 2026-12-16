/* Ronin Gakuen — web yazı tipleri (Noto Sans JP, Klee One) ekranı bekletmeden yüklenir.
   16 Ara 2026: stil dosyası <link rel="stylesheet"> ile <head>'deyken yavaş internette Google'a bağlanana kadar ekran boş
   kalıyordu. Betikle eklenen stil dosyası çizimi bekletmez: önce sistem yazı tipi görünür, yazı tipi inince yerine geçer
   (display=swap). İnternetsiz açılışta da hiçbir şey beklemez. */
(function () {
  try {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Klee+One:wght@600&family=Noto+Sans+JP:wght@400;700&display=swap';
    document.head.appendChild(l);
  } catch (e) { }
})();
