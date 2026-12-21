# Güvenlik Politikası

Ronin Gakuen (roningakuen.app) ücretsiz bir Japonca öğrenme platformudur. Bu depo
herkese açıktır; depodaki hiçbir dosya gizli anahtar içermemelidir (bkz. aşağıdaki
"Kapsam" bölümü). Gerçek gizli değerler Cloudflare Workers ortam değişkenlerinde
tutulur ve depoda bulunmaz.

## Güvenlik açığı bildirme

Bir güvenlik açığı bulduysanız **lütfen GitHub Issues üzerinden herkese açık
bildirmeyin.** Bunun yerine doğrudan e-posta ile bize ulaşın:

- **destek@roningakuen.app** (Türkçe)
- **support@roningakuen.app** (English)

E-postanıza mümkünse şunları ekleyin:
- Açığın kısa açıklaması ve olası etkisi
- Yeniden üretme adımları (varsa bir kavram kanıtı / ekran görüntüsü)
- Etkilenen sayfa, dosya veya API uç noktası

### Ne bekleyebilirsiniz

- 48 saat içinde bildiriminizin alındığına dair yanıt.
- Açığın değerlendirilmesi ve ciddiyetine göre bir düzeltme takvimi paylaşımı.
- Düzeltme yayına girdikten sonra, izniniz ve tercihinize göre teşekkür/kredi.

Şu anda bir ödüllü güvenlik açığı programımız (bug bounty) yoktur; bu ücretsiz,
reklam destekli bir eğitim projesidir.

## Kapsam

Kapsam içinde:
- roningakuen.app web sitesi ve PWA'sı
- `app.roningakuen.twa` Android uygulaması (Google Play, şu an kapalı test)
- Cloudflare Workers API'leri (`/api/*`)
- Firebase Auth / Firestore yapılandırması ve güvenlik kuralları

Kapsam dışında:
- Üçüncü taraf servisler (Discord, Google Play, Firebase, Cloudflare, AdMob/AdSense
  altyapısının kendisi) — bunları ilgili sağlayıcıya bildirin.
- Sosyal mühendislik, kaba kuvvet (brute force) ve hizmet dışı bırakma (DoS) saldırıları.
- Depoda herkese açık olması beklenen ve zaten güvenlik kuralları / App Check ile
  korunan değerler: Firebase web yapılandırması (`firebase-config.js`), App Check site
  anahtarı, AdMob/AdSense yayıncı ve birim kimlikleri. Bunlar sır değildir.

Gerçek bir sızıntı şüpheniz varsa (örn. bir Cloudflare gizli değeri, servis hesabı
anahtarı ya da imzalama anahtarı depoda görünüyorsa), lütfen bunu da yukarıdaki
e-postalardan hemen bildirin; bu durum en yüksek öncelikle ele alınır.

## Desteklenen sürümler

Bu proje tek bir canlı sürüm olarak işletilir (sürekli dağıtım); yama her zaman
`main` dalına ve o an yayındaki siteye/uygulamaya uygulanır. Ayrı, eski sürümler
için güvenlik desteği yoktur.
