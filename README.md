# YKS Yolu

## 27 Aralık 2026 bakım sürümü

Yayın derlemesi, boş yerel stil dosyasını mevcut güvenli yayın stiliyle koruyarak otomatik tamamlanır. Ayarlar bölümünde JSON yedeği geri yükleme bulunur; yönetici panelinde yönetici yetkisi verme/kaldırma işlemleri güncel hesap ve son yönetici kontrolleriyle korunur. Bildirim ve parola kurtarma e-postası gibi tarayıcı/harici servis gerektiren özellikler için ayrıca sağlayıcı yapılandırması gerekir.

YKS, LGS ve MEB İOKBS bursluluk sınavına hazırlanan öğrenciler için çalışma araçları sunan, mobil uyumlu bir web uygulaması.

Uygulamanın logosu, açık bir kitaptan ufka uzanan yolu temsil eder. Üst menü, tarayıcı simgesi ve PWA simgeleri aynı tasarımı kullanır; ana kaynak `icon.svg` dosyasıdır.

Son görüntülenen tema cihazda yalnızca renk tercihi olarak saklanır ve hesap verileri yüklenmeden önce uygulanır. Hesap eşitlemesi tamamlanınca güncel hesap teması kullanılır. Android'e önceden kurulmuş uygulamanın ana ekran simgesini Chrome kendi güncelleme takviminde yeniler; bu işlem site tarafından zorlanamaz. Manifest adresi ve uygulama kimliği sabit tutulur.

Codex ve diğer kodlama ajanları için geliştirme, yeni hesaba kurulum ve veri koruma rehberi: [AGENTS.md](AGENTS.md).

Koçum'da güncel TYT ve AYT/YDT netlerini doğrudan kaydedebilir; hedef programın geçmiş net aralığına kalan farkı, çalışma tavsiyeni ve her kayıtta değişen kısa motivasyon sözünü görebilirsin. Konu takibi MEB 2026 belgelerinden ayrıntılı başlık/kazanımlarla genişletilmiştir; kaynak yılı, sonraki kapsam sınırı ve veri koruma kuralları [konu rehberinde](CURRICULUM.md) açıklanır.

[Hesaplı web uygulamasını aç](https://yks-yolu.yks-yolu.workers.dev/yks-yolu/)

- YKS veya LGS hedefine ve günlük süreye göre çalışma planı.
- Ayrı **Koçum** bölümü: canlı YÖK Atlas üniversite/program seçimi, kaynak ve yıl bilgisiyle geçmiş yerleşen net aralığı, öğrencinin son/ortalama/en iyi neti, tüm denemeleri ve kayıtlara dayalı konu öncelikleri. Ayrıntılar: [COACH.md](COACH.md).
- Bursluluk (İOKBS) seçildiğinde 5, 6, 7, 8, hazırlık, 9, 10 ve 11. sınıf seçimi; sınıfa özel dersler, ayrı hedefler, kayıtlar ve plan. Ayarlar → Hazırlandığım sınav → Bursluluk → Sınıfım → Ayarları kaydet.
- Ders başlıklarına dokunarak açılan TYT, AYT, YDT ve 8. sınıf LGS konu takibi.
- Soru kayıtları, deneme net hesabı ve gelişim grafiği.
- Görsel ve çözüm notu eklenebilen yanlış defteri.
- Pomodoro sayacı ve öğrenci paneli.
- Her gün yenilenen motivasyon sözü ve altı renk teması.
- Veritabanından yetkilendirilen yönetici paneli: öğrenci takibi, kayıt düzenleme, parola yenileme, hesap dondurma ve işlem geçmişi.

## Kullanım

Uygulamayı yukarıdaki adresten açın. Sağ üstteki hesap düğmesinden e-posta ve en az 6 karakterlik parolayla hesap oluşturun. Aynı hesapla diğer cihazda giriş yaptığınızda kayıtlar sayfa yenilenmeden eşitlenir. Hesapsız kullanım da devam eder.

Hesaplı kayıtların asıl kopyası Cloudflare D1 veritabanındadır. Her hesap için bir Durable Object yazmaları sıraya koyar ve WebSocket üzerinden diğer cihazlara değişiklik bildirir. Farklı kayıtlar ve aynı kaydın farklı alanları birleştirilir. Aynı alan iki farklı şekilde değiştirilirse uygulama içinde seçim istenir.

Bağlantı kesildiğinde hesabın son kopyası ve bekleyen işlemler IndexedDB'de tutulur. Bağlantı döndüğünde bekleyen işlemler benzersiz işlem kimliğiyle tekrar gönderilir. Tarayıcı depolamasını silmek henüz gönderilmemiş kayıtları silebilir; Ayarlar'dan yedek indirin. Hesapsız kayıtlar ayrı `localStorage` alanında kalır. Fotoğraflar ve çalışma kayıtları bu GitHub deposuna yüklenmez.

Her cihazın ayrı HTTPOnly/Secure/SameSite oturum çerezi bulunur. Parolalar scrypt ve rastgele tuzla özetlenir. Ayarlar'dan cihaz oturumlarını kapatabilir, parolayı değiştirebilir ve hesabı silebilirsiniz. E-posta gönderme servisi ve e-posta doğrulaması kurulmamıştır. Parola kurtarma için hesap oluştururken gösterilen kurtarma kodunu saklayın; her kullanımda veya yenilemede önceki kod geçersiz olur.

[Eski GitHub Pages sitesi](https://ozguravluklu3-oss.github.io/yks-yolu/) yerel kayıtları korur. Hesaplı sürümde Ayarlar → **Eski siteden aktar**, eski site penceresinde onay, ardından hesaplı sürümde aktarım onayı kullanılır. Yeni hesap aynı adresteki hesapsız kayıtları da isteğe bağlı aktarır. Ortak kayıtlarda aktarılan yerel seçimlerin kullanılacağı onayda belirtilir.

Cloudflare ücretsiz kotaları geçerlidir. Uygulama hesap başına 25 MB ve görsel başına 400 KB sınırı uygular. Kota veya bağlantı hatalarında bekleyen kayıtlar silinmez.

Yanlış defterinde **Soru ekle → Galeriden fotoğraf seç** ile telefonundaki fotoğrafı veya ekran görüntüsünü seçebilirsin. Önizleme hazırlanır; 20 MB'a kadar, tarayıcının açabildiği görseller cihazda küçültülerek kayıt başına 400 KB sınırına uygun hale getirilir. Hazır fotoğrafı kaldırabilir veya değiştirebilirsin. Soru metni yazmadan yalnızca başlık ve fotoğrafla da kayıt oluşturulabilir. Yönetici panelindeki soru görseli alanı aynı hazırlama işlemini kullanır.

## GitHub Pages

Yönetici kullanımı ve yetkilendirme ayrıntıları için [yönetici rehberine](ADMIN.md) bakın.

Bu depo statik uygulama dosyalarını ve Cloudflare Worker sunucusunu içerir. GitHub Pages yayın kaynağı `main` dalının kök klasörüdür (`/`); burası eski yerel sürüm ve aktarım köprüsüdür. Hesap istekleri ana Cloudflare adresinde aynı kaynak üzerinden çalışır.

`main` dalına push GitHub Pages'i günceller; Cloudflare yayını ayrıca `npm run deploy` ile yapılır. Kurulum, gizli anahtarlar ve test komutları için [sunucu rehberine](DEPLOYMENT.md) bakın. Alan ve tema seçimleri uygulamanın Ayarlar bölümündedir.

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

İlk çevrimiçi açılışta uygulama dosyaları hazırlanır; ardından sayfalar internet bağlantısı olmadan açılabilir. Hesaplı kayıtlarda çevrimdışı işlemler IndexedDB kuyruğunda tutulur, bağlantı dönünce eşitlenir. Service Worker yalnızca uygulama dosyalarını önbelleğe alır; `/api/` yanıtlarını önbelleğe almaz. Eski GitHub adresindeki PWA'nın kendi kaynağı vardır; hesaplı sürümü ana Cloudflare adresinden ayrıca yükleyin.

Yeni bir uygulama paketi hazır olduğunda **Güncelle** ve **Sonra** seçenekleri gösterilir. Kullanıcı güncellemeyi seçtiğinde sayfa yenilenir; kaydedilmiş çalışma verileri korunur.

### PWA dosyaları

- `manifest.webmanifest`: GitHub Pages `/yks-yolu/` kapsamı, kurulum görünümü ve simgeler.
- `sw.js`: uygulama dosyalarının çevrimdışı önbelleği. Yalnızca bu uygulamanın eski önbelleklerini temizler; çalışma kayıtlarına dokunmaz.
- `pwa.js`: kurulum ve güncelleme arayüzü.
- `icons/`: mevcut SVG logodan üretilen PNG simgeler.

Çevrimdışı uygulama paketini değiştiren yeni sürümlerde `sw.js` içindeki `RELEASE` değerini artırın. PWA özellikleri HTTPS veya localhost üzerinden çalışır; `index.html` dosyasını doğrudan açmak yalnızca temel web uygulamasını çalıştırır.
