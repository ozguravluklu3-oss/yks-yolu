# YKS Yolu

YKS'ye hazırlanan öğrenciler için ücretsiz çalışma araçları sunan, mobil uyumlu bir web uygulaması.

[Web uygulamasını aç](https://ozguravluklu3-oss.github.io/yks-yolu/)

- Kişisel hedefe, alana ve günlük süreye göre çalışma planı.
- Ders başlıklarına dokunarak açılan TYT, AYT ve YDT konu takibi.
- Soru kayıtları, deneme net hesabı ve gelişim grafiği.
- Görsel ve çözüm notu eklenebilen yanlış defteri.
- Pomodoro sayacı ve öğrenci paneli.
- Her gün yenilenen motivasyon sözü ve altı renk teması.

## Kullanım

`index.html` dosyasını güncel bir tarayıcıda açın. Kurulum ve üyelik gerekmez.

Kayıtlar tarayıcıdaki `localStorage` alanında saklanır. Cihazlar ve farklı site adresleri arasında otomatik olarak eşitlenmez. Tarayıcı verilerini silmeden önce Ayarlar bölümünden yedek indirin. Sorular, görseller ve kişisel çalışma kayıtları bu GitHub deposuna gönderilmez.

## GitHub Pages

Bu depo bağımlılık gerektirmeyen statik HTML, CSS ve JavaScript dosyaları içerir. GitHub Pages yayın kaynağı `main` dalının kök klasörüdür (`/`). `.nojekyll` dosyası sayesinde ek bir derleme adımı gerekmez.

Site güncellemeleri `main` dalına gönderildiğinde GitHub Pages yeniden yayımlar. Alan ve tema seçimleri uygulamanın Ayarlar bölümündedir.

## Telefona veya bilgisayara yükleme

Uygulamayı HTTPS web adresinden açın ve Ayarlar'daki kurulum bölümünü kullanın. Destekleyen tarayıcılarda doğrudan yükleme düğmesi gösterilir. iPhone ve iPad'de Safari'nin Paylaş menüsündeki **Ana Ekrana Ekle** seçeneği de kullanılabilir.

İlk çevrimiçi açılışta uygulama dosyaları hazırlanır; ardından sayfalar internet bağlantısı olmadan açılabilir. Çalışma kayıtları aynı tarayıcıdaki yerel depolamada kalır. PWA kurulumu hesap veya cihazlar arası eşitleme eklemez.

Yeni bir uygulama paketi hazır olduğunda **Güncelle** ve **Sonra** seçenekleri gösterilir. Kullanıcı güncellemeyi seçtiğinde sayfa yenilenir; kaydedilmiş çalışma verileri korunur.

### PWA dosyaları

- `manifest.webmanifest`: GitHub Pages `/yks-yolu/` kapsamı, kurulum görünümü ve simgeler.
- `sw.js`: uygulama dosyalarının çevrimdışı önbelleği. Yalnızca bu uygulamanın eski önbelleklerini temizler; çalışma kayıtlarına dokunmaz.
- `pwa.js`: kurulum ve güncelleme arayüzü.
- `icons/`: mevcut SVG logodan üretilen PNG simgeler.

Çevrimdışı uygulama paketini değiştiren yeni sürümlerde `sw.js` içindeki `RELEASE` değerini artırın. PWA özellikleri HTTPS veya localhost üzerinden çalışır; `index.html` dosyasını doğrudan açmak yalnızca temel web uygulamasını çalıştırır.
