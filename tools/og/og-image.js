// Paylaşım (og:image) görseli üretici, 1200x630. Önce telefon ekranlarını yakala (proje dosyaları google-play/arac/cap.js, dev-server 8799):
//   node cap.js en 390 844 3 /tmp/cap/ph-en today=today@0 kanji=lesson-1-1@0
// Sonra: node tools/og/og-image.js '[["en","red"]]'  -> /tmp/og/og-en-red.png ; store/og-1200x630.png olarak kaydet.
// Logo: seal.svg (dolu kırmızı mühür, PR 69).
const {chromium}=require('playwright');const fs=require('fs');
const b64=(f,t='png')=>`data:image/${t};base64,`+fs.readFileSync(f).toString('base64');
const seal='data:image/svg+xml;base64,'+fs.readFileSync('/home/user/Ronin-Gakuen/seal.svg').toString('base64');const kon=b64('/home/user/Ronin-Gakuen/img/av/c-kon.webp','webp');
const T={tr:{h1:'Japonca öğren',h2:'sıfırdan <b>JLPT N1</b>’e',sub:'Ücretsiz · Türkçe açıklamalı · Hesapsız da çalışır',chips:['Hiragana','Kanji','Kelime','Dinleme','Deneme sınavı']},
 en:{h1:'Learn Japanese',h2:'from zero to <b>JLPT N1</b>',sub:'Free · Clear explanations · No account needed',chips:['Hiragana','Kanji','Vocabulary','Listening','Practice tests']}};
function html(l,theme){const t=T[l];const red=theme==='red';
const ph=(f,x,y,r,z)=>`<div class="ph" style="left:${x}px;top:${y}px;transform:rotate(${r}deg);z-index:${z}"><img src="${b64(f)}"></div>`;
return `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&family=Klee+One:wght@600&display=block" rel="stylesheet">
<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:Inter,sans-serif;
background:${red?'radial-gradient(circle at 10% 6%,rgba(255,255,255,.22),transparent 42%),linear-gradient(135deg,#ef6b4e,#e2513a 45%,#c9372a)':'radial-gradient(circle at 85% 20%,#fde3d9,transparent 55%),linear-gradient(160deg,#fffaf3,#f8efe2)'};color:${red?'#fff':'#2a1512'}}
.dots{position:absolute;inset:0;background-image:radial-gradient(${red?'rgba(255,255,255,.12)':'rgba(210,58,43,.10)'} 2.2px,transparent 2.7px);background-size:34px 34px}
.wm{position:absolute;left:-40px;bottom:-150px;font:600 560px/1 'Klee One',serif;color:${red?'rgba(255,255,255,.07)':'rgba(210,58,43,.06)'};transform:rotate(-6deg)}
.brand{position:absolute;left:72px;top:58px;display:flex;align-items:center;gap:18px}
.seal{width:84px;height:84px;filter:drop-shadow(0 0 0 #fff) drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 8px 16px rgba(100,15,0,.3))}
.bn{font-weight:800;font-size:38px;letter-spacing:-.01em}.bj{font:600 22px/1 'Klee One',serif;color:${red?'rgba(255,255,255,.85)':'#d23a2b'};margin-top:6px;letter-spacing:.12em}
.txt{position:absolute;left:72px;top:190px;width:600px}
.h1{font-weight:800;font-size:76px;letter-spacing:-.025em;line-height:1.02}
.h2{font-weight:700;font-size:44px;letter-spacing:-.015em;margin-top:10px;white-space:nowrap}
.h2 b{background:${red?'#2a1512':'#d23a2b'};color:#fff;border-radius:999px;padding:.02em .42em;margin:0 .06em}
.sub{font-weight:500;font-size:23px;margin-top:24px;color:${red?'rgba(255,255,255,.9)':'#6b5248'}}
.chips{display:flex;gap:10px;margin-top:28px}
.chips span{white-space:nowrap;font-weight:600;font-size:18px;padding:8px 15px;border-radius:999px;background:${red?'rgba(255,255,255,.16)':'#fff'};border:1.5px solid ${red?'rgba(255,255,255,.35)':'#efd9cf'};color:${red?'#fff':'#7a2a1f'}}
.url{position:absolute;left:72px;bottom:44px;font-weight:600;font-size:21px;color:${red?'rgba(255,255,255,.85)':'#a0806f'};letter-spacing:.02em}
.ph{position:absolute;width:300px;padding:9px;border-radius:40px;background:#1b1716;box-shadow:0 30px 70px rgba(80,10,0,.32)}
.ph img{display:block;width:282px;border-radius:32px}
.kon{position:absolute;left:700px;top:400px;width:150px;height:150px;border-radius:50%;border:7px solid #fff;box-shadow:0 14px 34px rgba(80,10,0,.3);z-index:5;overflow:hidden}
.kon img{width:100%;height:100%}
</style></head><body><div class="dots"></div><div class="wm">学</div>
<div class="brand"><img class="seal" src="${seal}" alt=""><div><div class="bn">Ronin Gakuen</div><div class="bj">浪人学園</div></div></div>
<div class="txt"><div class="h1">${t.h1}</div><div class="h2">${t.h2}</div><div class="sub">${t.sub}</div>
<div class="chips">${t.chips.map(c=>`<span>${c}</span>`).join('')}</div></div>
<div class="url">roningakuen.app</div>
${ph(`/tmp/cap/ph-${l}-today.png`,760,70,-5,1)}${ph(`/tmp/cap/ph-${l}-kanji.png`,945,40,5,2)}
<div class="kon"><img src="${kon}"></div></body></html>`}
(async()=>{const br=await chromium.launch();const p=await br.newPage({viewport:{width:1200,height:630}});
for(const [l,th] of JSON.parse(process.argv[2])){await p.setContent(html(l,th),{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:`/tmp/og/og-${l}-${th}.png`});}
await br.close()})();
