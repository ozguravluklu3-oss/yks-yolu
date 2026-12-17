# Koçum

17 Aralık 2026 (`v23`): üniversite ve bölüm önerileri kaynak kesintisinde de açılır. `education-lookups.json`, resmî YÖK Atlas listesinin doğrulanmış herkese açık kopyasıdır; son doğrulama zamanı dosyanın `checkedAt` alanındadır. Aynı liste cihazda `yks-public-education-lookups-v1` anahtarında tutulur; öğrenci bilgisi içermez. Kaynak isteği süreyle sınırlıdır, eşzamanlı sorgular paylaşılır; ilk ziyarette paketli liste, sonraki ziyarette son geçerli kopya kullanılabilir. Güncel kaynak yanıtı gelince kopya yenilenir. Kopya kullanılırken tarihi gösterilir; program kodları ve hedef netleri bu listeden üretilmez, mevcut resmî program API'sinden gelir. Yeni paket yayımlanırken kopya resmî kaynaktan yeniden alınmalı ve dosya yapı/PWA listelerinde korunmalıdır.

Seçim kutuları ve öneri listeleri ayrı grid satırlarına yerleşir; ok yalnızca giriş kutusunun yanında ortalanır. Program düğmeleriyle girişler arasındaki boşluk ve eşitleme kutusunun sayfa hizası sabittir. `node scripts/check-coach-resilience.cjs <adres>` ilk ziyaret kesintisi, kayıtlı kopya, kaynak geri gelince yenileme, Türkçe arama/seçim ve altı tema/320–1920 px hizalama kontrollerini ayrı hesapsız tarayıcıda yapar.

15 Aralık 2026: **Güncel netlerim** bölümüne deneme oluşturmadan ayrı TYT ve AYT/YDT neti girilebilir. Her kayıt `coachNets` koleksiyonunda bağımsız kimlikle saklanır, cihazlar arasında birleştirilir ve geçmiş listesinde görünür. Eski denemeler değiştirilmez. Kaydetme sonrası uygulama içi tavsiye penceresi hedefin geçmiş alt/üst net aralığına kalan farkı, çalışma yönünü, kayıtlara dayalı konu önceliklerini ve her kayıtta değişen kısa bir motivasyon cümlesini gösterir.

TYT için en son güncel kayıt, alan için yalnızca hedefle eşleşen SAY/EA/SÖZ/DİL kaydı kullanılır. Sıfır ve negatif netler kaybolmaz; TYT -30–120, alan -20–80 aralığında sonlu sayılar sunucuda doğrulanır. Çalışma yönü, alt sınıra kalan farkın test uzunluğuna bölünmesiyle (TYT 120, alan 80) karşılaştırılır; yakın farklarda dengeli çalışma önerilir. Bu yöntem puan katsayısı veya kazanma olasılığı değildir. Ders önerileri yalnız netten türetilmez; konu durumu, soru yanlış/boş kayıtları ve yanlış defteri kullanılır. Veri yoksa önerinin konu durumuna dayandığı yazılır.

`node scripts/check-coach-nets.cjs <adres>` doğrudan giriş, fark/tavsiye, motivasyon, geçmiş, sınırlar, taslak koruma ve temaları kontrol eder. `check-coach.mjs` ve `check-coach-browser.cjs` geçici hesaplarda eşzamanlı/çevrimdışı net kayıtlarının birleştirilmesini de doğrular. MEB konu güncellemesi için [CURRICULUM.md](CURRICULUM.md) kullanılır.

Koçum, YKS öğrencisinin üniversite ve program hedefini resmî YÖK Atlas verileriyle karşılaştırır. Masaüstü ve mobil menüde ayrı `#kocum` bölümü vardır. LGS/İOKBS ekranında YKS hazırlığına geçiş bağlantısı gösterilir.

Üniversite ve bölüm aranır; dil, fakülte, burs ve program kodu dikkate alınarak tam program seçilir. Hedef hesapla eşitlenir. Mevcut serbest metin profil hedefi korunur; yapılandırılmış program seçimi Koçum içinde yapılır.

Üniversite ve bölüm alanına dokununca kaydırılabilir liste açılır; ilk harften itibaren eşleşmeler daralır. Öneriye dokunmak veya Enter'a basmak seçim yapar. Ok tuşlarıyla önerilerde gezilebilir; Escape listeyi kapatır. Türkçe harfler ve aksansız yazım birlikte aranır. Seçim değişince önceki program seçimi temizlenir.

Bu davranış `target-suggestions.js` üzerinden Koçum'un üniversite ve bölüm aramalarında, öğrencinin YKS profil hedefinde ve yönetici panelindeki öğrencinin YKS hedefinde ortaktır. Birleşik hedefte üniversite seçimi `Üniversite · ` yazar; ardından bölüm yazılıp öneriden seçilebilir. Alan serbest metin olarak düzenlenebilir. Uzun üniversite/bölüm adları için profil hedefi sınırı 240 karakterdir. LGS ve İOKBS hedeflerinde üniversite önerisi açılmaz. Yeni hedef alanlarını `data-education-suggest="university|group|target"` ile bağlayın; `target` alanının formu güncel sınavı belirtmelidir.

`v17` ile Koçum'da üniversite ve bölüm için arama ve seçim tek görünür alanda birleşir. `data-education-browse="true"` olan alan odağa geldiğinde tam liste açılır; liste kaydırılabilir ve yazıldıkça daralır. Seçili resmî kimlikler gizli alanlarda tutulur; metni değiştirmek eski kimliği ve program seçimini temizler. Kaydedilmiş hedefin metin ve kimlikleri birlikte geri yüklenir. Aynı kaydırılabilir öneri davranışı YKS profil ve yönetici hedefinde de kullanılır.

`v20` program arama düzeltmesi: **Programları bul**, öneriye dokunulmadan yazılan üniversite/bölümü de resmî listede tek bir adla eşleşiyorsa çözer; Türkçe harflerin aksansız yazımı desteklenir. Birden fazla eşleşmede ilk sonuç kendiliğinden seçilmez; ilgili alan açılıp seçim istenir. Sonuç sayısı gösterilir ve program alanına odaklanılır. Başarısız yeniden aramada eski programlar temizlenir; arama sırasında seçim değişmişse eski yanıt uygulanmaz. `node scripts/check-coach-find.cjs <uygulama-kök-adresi>` bu akışı ayrı hesapsız tarayıcıda, gerçek öğrenci kaydını değiştirmeden doğrular.

13 Aralık 2026 öneri güncellemesi (`v15`, Worker `a089602a-0f14-4d2d-8920-2067dfc86e97`): 46 test geçti. Yerel tarayıcıda ilk harf, Türkçe/aksansız yazım, klavye ve dokunma seçimi, boş/sonuçsuz arama, öğrenci hedef kaydı ve ortak yönetici alanı bağlamı kontrol edildi. Canlı `node scripts/check-target-suggestions.cjs https://yks-yolu.yks-yolu.workers.dev` kontrolü üniversite/bölüm önerilerini, birleşik hedef kaydını, LGS'de önerilerin kapanmasını ve 320/390 px ile masaüstü görünümünü doğruladı. PWA çevrimdışı kullanım ve güncelleme akışı geçti. Gerçek öğrenci kaydı değiştirilmedi.

## Kaynak ve hesaplama

Kaynak: [YÖK Atlas](https://yokatlas.yok.gov.tr/). Güncel uygulamasının kullandığı herkese açık JSON uçları: `/api/tercih-kilavuz/universiteler`, `/api/tercih-kilavuz/universite-programlar`, `/api/tercih-kilavuz/search`, `/api/netler/search`. Worker sadece bu sabit kaynaklara istek yapar. Öğrencinin e-postası, denemeleri, soru notları veya görselleri dış kaynağa gönderilmez. Sorgular program kodu veya herkese açık üniversite/bölüm kimlikleridir.

`worker/coach.mjs` yanıtları asgari program alanlarına indirger. Kaynak verileri çalışan Worker belleğinde en fazla 30 dakika tutulur; sorgu zamanı arayüzde ayrıca yazılır. Kalıcı veritabanı veya yeni dış hizmet anahtarı gerekmez. Taban sıra/puan yılı ile net verisinin yılları ayrı gösterilir. Doğrulanan örnek yanıtta program bilgisi 2026, netler 2025/2024/2023'tür; bu yıllar kodda sabitlenmez.

Aralık, seçilen **aynı programın** son en fazla üç yayımlanmış yılında son yerleşen adayların ilgili test toplamlarının en küçüğü/en büyüğüdür. Eksik ders neti olan yılın test toplamı hesaplanmaz. Eksik veri sıfıra çevrilmez. Bir yıllık veri varsa alt/üst sınır aynıdır. Bu bir istatistiksel güven aralığı veya kesin kazanma sınırı değildir. OBP ve geçmiş başarı sırası ayrıca görünür; öğrenciye sahte yerleştirme puanı veya kazanma olasılığı verilmez.

Öğrencinin testlere göre son denemesi, son en fazla üç deneme ortalaması, en iyi neti ve tüm deneme geçmişi gösterilir. TYT ve AYT/YDT ayrı tutulur. Fark, referans alt/üst sınırından öğrencinin netinin çıkarılması ve negatif farkın sıfırlanmasıdır. Yeni AYT kayıtları SAY/EA/SÖZ puan türü taşır. Eski AYT kayıtları öğrenci Koçum'da türünü belirtince karşılaştırmaya katılır; farklı türler karıştırılmaz. Aynı tarihte saat içermeyen eski denemeler kayıt kimliğiyle kararlı biçimde sıralanır.

Konu önerileri hedefin puan türüne uygun, tamamlanmamış konulardan seçilir. Son 30 günlük ders soru kayıtlarındaki yanlış/boş oranı, bekleyen yanlış defteri kayıtları ve konu durumu kullanılır. Başlıkla doğrudan eşleşen yanlışlar ayrıca belirtilir. Kayıt yoksa önerinin yalnızca konu durumuna dayandığı yazılır. Toplam deneme netinden belirli bir ders veya konu hatası tahmin edilmez. Gelişim grafiği son 10 denemeyi, açılır tablo tüm uygun denemeleri gösterir.

## Veri ve güvenlik

`coach` yeni bir tekil belge türüdür: `{programCode:''}` veya 9 haneli resmî program kodu. `exams.scoreType` isteğe bağlıdır; eski kayıtlar geçerlidir. `sync-core.js` eski önbellekte olmayan Koçum ayarını boş hedefle tamamlar. Alan bazlı çakışma ve hesap yalıtımı korunur; SQL geçişi gerekmez. Açık Koçum seçim taslağı uzak güncellemeyle sıfırlanmaz; analiz alanı güncel öğrenci kayıtlarıyla yenilenir.

`/api/coach/*` sadece okuma amaçlı, herkese açık program metadatası sunar. Öğrenci hesap API'lerinin yetki kontrolleri aynıdır. Kaynak URL kullanıcıdan alınmaz; kimlikler doğrulanır, istek süresi sınırlanır ve dış yönlendirmeler reddedilir. Yanlış kaynak yanıtında net uydurmak yerine hata gösterilir. API yanıtları Service Worker önbelleğine alınmaz; kendi deneme kayıtları mevcut çevrimdışı depolamada korunur.

## Kontrol

`node --test tests/coach.test.cjs` hesapları, puan türü yalıtımını, geçmiş kayıtlarla uyumu, eksik verileri, hedef birleştirmesini ve kaynak adresi kısıtlamasını kontrol eder. Gerçek kaynak yanıtından alınan test verileriyle tarayıcıda hedef seçimi, eski AYT sınıflandırması, yeni puan türü kaydı, 320/390 px ve masaüstü, altı tema ve yeniden açılış kontrol edilir. Canlı doğrulamada sadece geçici test hesapları kullanılmalıdır.

13 Aralık 2026 doğrulaması: 46 birim/SQLite testi geçti. Yerel tarayıcıda resmî yanıt örneğiyle hedef seçimi, doğru yıl ve net farkı, eski AYT türünü işaretleme, puan türü içeren yeni deneme, yeniden açılış, 320/390 px ve masaüstü ile altı tema geçti. PWA kurulum koşulları, yedi mevcut bölümün çevrimdışı açılışı, kayıt koruma ve kullanıcı onaylı güncelleme geçti.

Canlı komutlar:

```sh
node scripts/check-coach.mjs https://yks-yolu.yks-yolu.workers.dev
node scripts/check-coach-browser.cjs https://yks-yolu.yks-yolu.workers.dev
```

İlk kontrol gerçek resmî üniversite/program listesini, net yıllarını, geçersiz istek reddini, iki oturumun hedef/deneme birleşimini ve D1 kalıcılığını doğruladı. İkinci kontrol hedefin, denemenin ve soru kaydına dayalı konu önceliğinin iki açık tarayıcıda yenilemeden değişmesini doğruladı. İki kontrolün geçici hesapları kaldırıldı.

Cloudflare'ın bu uyumluluk tarihinde `redirect:'error'` seçeneği ek bayrak ister; kaynak bağlantısı `redirect:'manual'` kullanır ve yönlendirme yanıtlarını takip etmeden reddeder. Bu davranış için regresyon testi vardır. Kaynak bağlantı hatasının yalnızca türü ve kısa teknik mesajı loglanır.

Yayın paketi `v14`, Worker sürümü `ca8c3070-feca-4a34-a801-dfae4ff8fe3f`. Boş yerel `style.css` değiştirilmedi; test/yayın paketi ayrı dizinde canlı yayınla özeti eşleşen HEAD stil dosyasıyla hazırlandı. SQL şeması, gizli anahtarlar ve gerçek öğrenci kayıtları değiştirilmedi.
