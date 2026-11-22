# YKS Yolu

YKS ve LGS'ye hazırlanan öğrenciler için çalışma araçları sunan, mobil uyumlu bir web uygulaması.

[Web uygulamasını aç](https://ozguravluklu3-oss.github.io/yks-yolu/)

- YKS veya LGS hedefine ve günlük süreye göre çalışma planı.
- Ders başlıklarına dokunarak açılan TYT, AYT, YDT ve 8. sınıf LGS konu takibi.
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

## YKS / LGS seçimi

**Ayarlar → Hazırlandığım sınav** alanından YKS veya LGS seçip ayarları kaydedin. Ana sayfadaki **Sınavımı değiştir** bağlantısı da bu bölümü açar.

LGS hazırlığında altı ders bulunur: Türkçe, Matematik, Fen Bilimleri, T.C. İnkılap Tarihi ve Atatürkçülük, Din Kültürü ve Ahlak Bilgisi, İngilizce. Hedef lise ve günlük çalışma süresi girilebilir. Konu listesi, öğrencinin düzenleyebildiği bir başlangıç listesidir.

LGS tam denemelerinde Türkçe, Matematik ve Fen Bilimleri için 20'şer; diğer üç ders için 10'ar soru kaydedilir. Ders bazındaki doğru/yanlış girişlerinden boşlar ve toplamlar hesaplanır. Net hesabı LGS için `doğru − yanlış / 3`, YKS için `doğru − yanlış / 4` şeklindedir. Bu araç sınav puanı veya yüzdelik dilim tahmini yapmaz.

YKS ve LGS hedefleri, planları, denemeleri, soru kayıtları, yanlış defterleri ve tamamlanan odak süreleri ayrı gösterilir. Mod değiştirmek diğer moddaki kayıtları silmez. Önceki sürümlerde kaydedilmiş YKS verileri korunarak LGS kataloğu bir kez eklenir. Açık bir odak oturumu varken sınavı değiştirmek için uygulama içinde onay istenir.

### LGS kaynakları

- [MEB 2026 LGS başvuru ve uygulama kılavuzu duyurusu](https://susurluk.meb.gov.tr/www/lgs-basvuru-ve-uygulama-kilavuzu-2026/icerik/1683/)
- [MEB ÖDSGM 8. sınıf Matematik üniteleri](https://odsgm.meb.gov.tr/www/8-sinif-matematik-unitelendirilmis-ornek-sorular/icerik/677)
- [MEB ÖDSGM 8. sınıf Fen Bilimleri üniteleri](https://odsgm.meb.gov.tr/www/8-sinif-fen-bilimleri-unitelendirilmis-ornek-sorular/icerik/676)
- [MEB ÖDSGM 8. sınıf İngilizce üniteleri](https://odsgm.meb.gov.tr/www/8-sinif-ingilizce-unitelendirilmis-ornek-sorular/icerik/673)
- [MEB ÖDSGM 8. sınıf Din Kültürü ve Ahlak Bilgisi üniteleri](https://odsgm.meb.gov.tr/www/8-sinif-din-kulturu-ve-ahlak-bilgisi-unitelendirilmis-ornek-sorular/icerik/674)

Yeni sınav yıllarında güncel MEB kılavuzu ve öğrencinin kullandığı ders kitabı esas alınmalıdır.

### Kontroller

Node.js ile veri geçişi, sınav kuralları, ders sınırları ve iki hazırlık alanı arasındaki kayıt koruma kontrolleri:

```sh
node --test tests/lgs-core.test.cjs
```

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
