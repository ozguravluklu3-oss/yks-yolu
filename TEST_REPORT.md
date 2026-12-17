# Son kontrol — 22 Kasım 2026

17 Aralık 2026 Koçum hizalama ve öneri kesintisi (`v23`, Worker `84d5759d-f61b-48f8-90d1-2e201bfceae5`): seçim oku girişin grid satırında ortalandı; öneri listesi ayrı satıra, düğmeler ve eşitleme kutusu sayfa hizasına alındı. Resmî uçtan aynı gün doğrulanan 228 üniversite/612 bölüm, `education-lookups.json` ile pakete eklendi. Cihazdaki son geçerli liste veya paketli kopya kaynak hatasında kullanılabilir; kopyanın tarihi gösterilir ve canlı yanıt gelince yenilenir. API yanıtları PWA önbelleğine alınmadı; yalnız herkese açık statik liste eklendi. Öğrenci verisi bu listede bulunmaz.

50 birim/SQLite testi, PWA kurulum/çevrimdışı/kayıt koruma/güncelleme, yerel ve yayın sonrasında canlı tarayıcıda ilk ziyaret kaynak hatası, son geçerli kopya, bağlantı düzelince yenileme, Türkçe arama/seçim, 320/390/1024/1440/1920 px ve altı tema hizalama kontrolleri geçti. Yerel ve canlı program bulma, eski seçeneklerin hata sonrası temizlenmesi ve eski yanıtın değişen sorguya uygulanmaması da doğrulandı. Gerçek öğrenci kayıtları ve yerel boş `style.css` korunarak ayrı paketle yayınlandı.

15 Aralık 2026 güncel netler ve MEB kataloğu (`v22`, Worker `0f70c472-ed14-4653-815b-5aabe5dc60e0`): Koçum'a doğrudan ayrı TYT/AYT-YDT girişi, kalıcı net geçmişi, hedefin geçmiş aralığına fark, test uzunluğuna göre çalışma yönü, kayıtlara dayalı ders/konu önerileri ve her kayıtta değişen motivasyon içeren uygulama içi pencere eklendi. MEB 2026 kapsam belgelerinden 3.364 ayrıntılı konu/kazanım eklendi; kaynak sayfaları, sürüm ve SHA-256 özetleri [CURRICULUM.md](CURRICULUM.md) ile [CURRICULUM_SOURCES.json](CURRICULUM_SOURCES.json) içindedir. 2027 kesin kapsamı olarak sunulmaz.

Bu sürümde 50 birim/SQLite testi geçti. Yerel ve canlı tarayıcıda doğrudan net girişi/hedef farkı/tavsiye/motivasyon, deneme oluşturmadan geçmiş saklama, sınır kontrolü, taslak koruma, altı tema ve 320/390 px/masaüstü kontrol edildi. Canlı iki tarayıcıda yenilemeden net eşitleme, çevrimdışı net kuyruğunun eşzamanlı diğer kayıtla birleşmesi ve açık taslağın korunması geçti. Canlı API kontrolünde iki net kaydı ve resmî kaynaklı konu durumunun D1 kalıcılığı ile geçersiz net reddi doğrulandı. Tüm YKS/LGS/sekiz bursluluk sınıfı kaynaklı konuları gösterdi, ilerleme yeniden açılışta korundu. PWA kurulum/çevrimdışı/kayıt koruma/güncelleme ve katalog üretiminin aynı çıktıyı vermesi geçti. İki canlı kontrolün geçici hesapları silindi; son salt okunur test hesabı sorgusu boş döndü. Gerçek öğrencilerin kayıtları, SQL şeması ve gizli anahtarlar değiştirilmedi. Yerel boş `style.css` korunarak ayrı yayın paketi kullanıldı.

13 Aralık 2026 yönetici hedef alanı (`v21`, Worker `876aafdb-eea1-4753-b073-ec19c1e7a0ea`): `ad-target` kimliğinin reklam gizleme filtresiyle çakışması giderildi; yeni kimlik `student-target`, form alan adı ve sunucu davranışı aynı kaldı. Yerel pakette ve yayın sonrasında canlı adreste izole tarayıcıda eski kimliğin reklam kuralıyla gizlendiği ve yeni alanın altı tema/320/390 px/masaüstünde görünür olduğu doğrulandı. Etiket bağlantısı, üniversite/bölüm önerisi, uygulama içi onayla örnek hedef kaydı ve LGS'de üniversite önerilerinin kapanması geçti. PWA kurulum/çevrimdışı/kayıt koruma/güncelleme kontrolü geçti. Bu UI testi bütün yönetici isteklerini bellek içi örnek öğrenciyle yanıtladı; gerçek yönetici API isteği, yetki ataması veya öğrenci kaydı değişikliği yapılmadı.

13 Aralık 2026 Koçum program arama düzeltmesi (`v20`, Worker `a7ead17d-13c3-493b-8250-2c09fc899df5`): canlı resmî liste/program/net uçları salt okunur kontrol edildi. Öneriye dokunulmadan yazılan tekil üniversite/bölüm adları çözülür; belirsiz/boş/eşleşmeyen adlarda seçim istenir. Yerel aday pakette ve yayın sonrasında canlı adreste tarayıcı testi gerçek programı bulma ve hedef kaydını, öneriden seçimle uyumu, hata sonrası eski seçeneklerin temizlenmesini, değişen sorguya eski yanıtın uygulanmamasını ve altı tema/320/390 px/masaüstünü doğruladı. 46 birim/SQLite testi ve PWA kurulum/çevrimdışı/kayıt koruma/güncelleme kontrolleri geçti. Gerçek öğrenci kayıtlarına dokunulmadı; boş yerel `style.css` korundu.

13 Aralık 2026 parola ve konu seçimi (`v19`, Worker `383acc19-a19b-4ede-8f8b-315c101f1666`): yeni parolaların alt sınırı kayıt, değiştirme, kurtarma ve yönetici yenilemesinde 6 karakter oldu. Göz düğmesi yalnızca basılı tutulurken gösterir; bırakma, odak kaybı ve pencere kapanışında gizler. TYT/AYT seçimi dolu zemin, belirgin kenarlık, ✓ ve `aria-pressed` ile belirtilir. 46 birim/SQLite testi, yerel ve canlı mobil/masaüstü tarayıcı kontrolleri (fare/dokunma/klavye ve altı tema), PWA kurulum/çevrimdışı/kayıt koruma/güncelleme kontrolleri geçti. Canlı geçici hesapta kayıt, giriş, değiştirme ve kurtarmada 6 karakter kabulü ile 5 karakter reddi doğrulandı; test hesabı silindi. Gerçek öğrenci kayıtları değiştirilmedi. Boş yerel `style.css` korunarak paket, canlı yayınla özeti eşleşen HEAD stil dosyasıyla ayrı dizinde hazırlandı.

13 Aralık 2026 siyah Gece teması (`v18`): kullanıcı onayıyla Gece temasının zemini/kartları saf siyah, ana ve yardımcı metinleri beyaz yapıldı. Erken tema uygulamasının zemin ve tarayıcı rengi de siyahla eşleştirildi. 46 birim/SQLite testi, mobil/masaüstü siyah zemin-beyaz yazı/link kontrolü, gecikmeli hesap yüklemesinde tema koruma ve PWA kontrolleri geçti. Diğer temalar ve varsayılan tema seçimi değişmedi.

13 Aralık 2026 birleşik seçim alanları (`v17`, Worker `487f6b21-22e0-4f3e-9366-d9c5d6f30bbb`): üniversite ve bölümün arama/seçme kontrolleri tek görünür alanda birleşti. Boş alana dokunarak tam listeyi açma, kaydırma, yazarak filtreleme, seçim ve yeniden açıldığında hedef metninin geri yüklenmesi tarayıcıda doğrulandı. 46 test, mobil/masaüstü ve PWA kontrolleri geçti; canlı hesapsız tarayıcı kontrolü de geçti.

13 Aralık 2026 görev süresi düzeltmesi (`v16`): görev formu 5 dakikalık adımlar yerine 1–600 arasında her tam dakikayı kabul eder; yönetici ve sunucunun mevcut sınırıyla uyumludur. Tarayıcıda 12 dakikalık görevin kaydı ve yeniden açılışta korunması, 1/37/600 kabulü, 0/kesirli/601 reddi, mobil görünüm ve PWA güncellemesi doğrulandı.

13 Aralık 2026 Koçum güncellemesi: 46 birim/SQLite testi, resmî veri bağlantısı, mobil/masaüstü arayüzü, PWA ve canlı iki tarayıcıda yenilemeden güncelleme geçti. Kapsam, kaynaklar ve sınırlar: [COACH.md](COACH.md).

Aynı tarihli `v15` eklemesi: tüm üniversite/bölüm hedef alanlarına ilk harften öneriler eklendi; 46 test, tarayıcıda alan seçimi/hedef kaydı ve canlı 320/390 px/masaüstü kontrolü geçti. Ayrıntılar aynı rehberdedir.

1 Aralık 2026 bursluluk (İOKBS) güncellemesi ve gerçek konu listesi düzeltmesi: son sürümde 39 test, mobil/masaüstü konu takibi, PWA ve canlı eşitleme geçti. Ayrıntılar ve ilk sürümün yönetici kontrolleri için [bursluluk raporuna](SCHOLARSHIP.md) bakın.

30 Kasım 2026 tema açılışı ve mobil logo güncellemesi (`v11`): 32 birim/SQLite testi geçti. Mobil tarayıcıda uygulama betiği ve hesap yanıtı bekletilerek koyu temanın korunması ve uzak tema değişikliğinin kaydedilmesi doğrulandı. PWA kurulum koşulları, 7 çevrimdışı sayfa, kayıt koruma ve kullanıcı onaylı güncelleme geçti. Android cihazda işletim sistemi simgesinin yenilenmesi fiziksel cihazda doğrulanmadı; bunu Chrome yönetir. Boş yerel `style.css` korunarak paket, canlı yayınla özeti eşleşen HEAD stil dosyasıyla ayrı dizinde hazırlandı.

30 Kasım 2026 tarihli galeri fotoğrafı düzeltmesi ve 29 test sonucu için [galeri raporuna](GALLERY_2026-11-30.md) bakın.

24 Kasım 2026 tarihli eşitleme düzeltmesi, yeni 26 test sonucu ve yerel boş stil dosyası bulgusu için [hata araştırması raporuna](INVESTIGATION_2026-11-24.md) bakın. Aşağıdaki bölüm önceki sürümün tarihsel kontrol kaydıdır.

Yayın: https://yks-yolu.yks-yolu.workers.dev/yks-yolu/

PWA paketi: `v6`. Cloudflare Worker sürümü: `9b16da26-6887-4aff-82a9-bcc3faf12706`.

## Geçen kontroller

| Alan | Sonuç |
| --- | --- |
| Birim ve SQLite testleri | 21 test geçti. YKS/LGS geçişi, netler, plan kapsamı, alan bazlı birleştirme, çakışma atomikliği, yönetici veri işlemleri, kayıt doğrulama. |
| Normal hesap API | Canlı D1 üzerinde kayıt/giriş, güvenli çerezler, iki cihaz, kullanıcı yalıtımı, CSRF, tekrar gönderme, delta eşitleme, oturum iptali, tek kullanımlık kurtarma ve hesap silme geçti. |
| Yönetici API | Varsayılan öğrenci rolü, kayıt isteğiyle yetki alınamaması, güncel rol kontrolü, yetki kaldırma, yönetici hesaplarını hedefleyememe, arama, detay, düzenleme, işlem geçmişi, parola yenileme, dondurma/açma ve e-posta sürüm kontrolü geçti. |
| Yönetici tarayıcı testi | Ayrı yönetici ve öğrenci tarayıcılarında profil alanlarının birleşmesi, eski taslağın reddedilip korunması, görev/konu/soru/LGS denemesi/görsel/odak düzenlemesi, silme, otomatik izleme, dondurma/açma, canlı parola yenileme ve geçmiş geçti. |
| Normal öğrenci tarayıcı testi | İki ayrı tarayıcıda sayfa yenilenmeden eşitleme, eşzamanlı değişiklikler, form taslağı koruma, çakışma seçimi, çevrimdışı yeniden açma ve kuyruk gönderimi, plan, görsel ve oturum iptali geçti. |
| Mobil ve temalar | 390 piksel mobil genişlik ve altı tema kontrol edildi. Yönetici kayıt penceresi yatay taşma yapmadı. |
| Uygulama içi onaylar | Beş kayıt silme türü, plan yenileme, sayaç sıfırlama/mod değişimi, Vazgeç/Escape/dış alan ve klavye odağı geçti. Tarayıcı JavaScript onayı sayısı: 0. |
| YKS/LGS ekranları | Eski kayıt geçişi, ayrı hedefler/planlar, altı LGS dersi, 90 soruluk deneme, üç yanlış net hesabı ve görselli defter geçti. |
| PWA | Kurulum koşulları, simgeler, yedi çevrimdışı bölüm, kayıtların korunması, kullanıcı seçimiyle güncelleme ve uygulamaya özel önbellek geçti. |
| Önbellek ve yetki sınırları | API yanıtları Service Worker'a alınmadı. Yöneticinin incelediği öğrenci verisi yönetici hesabının IndexedDB kopyasına yazılmadı. Beklenen hesap ile oturum uyuşmuyorsa okuma ve yönetim istekleri reddedildi. |
| Dağıtım | Worker derlemesi, D1 `0003_admin.sql` geçişi, JavaScript sözdizimi ve Git whitespace kontrolü geçti. |
| Çalışan bağımlılıklar | `npm audit --omit=dev`: bilinen güvenlik açığı sayısı 0. |

## Komutlar

```sh
npm test
node scripts/check-cloud.mjs https://yks-yolu.yks-yolu.workers.dev
node scripts/check-admin.mjs https://yks-yolu.yks-yolu.workers.dev
node scripts/check-browser.cjs https://yks-yolu.yks-yolu.workers.dev
node scripts/check-admin.mjs https://yks-yolu.yks-yolu.workers.dev --browser-only
```

YKS/LGS, onay ve PWA kontrolleri mevcut yerel Edge/CDP kontrol yardımcılarıyla ayrıca çalıştırıldı. Canlı kontroller rastgele deneme hesapları üzerinde yapıldı; gerçek öğrencilerin kayıtları değiştirilmedi. Test hesapları ve bunların yönetici işlem geçmişi temizlendi. Mevcut veritabanında yalnızca kullanıcının açıkça belirttiği hesabına kalıcı yönetici yetkisi verildi.

## İşletim sınırları

Yerel Windows Workerd motoru bu ortamda başlatılamadığı için sunucu doğrulaması gerçek Cloudflare üzerinde yapıldı. Yerel birim/SQLite ve statik tarayıcı kontrolleri ayrıca geçti. Yönetici paneli çevrimiçi çalışır; yönetici ekranı 15 saniyede bir güncellenir. Kullanıcının kendi cihazları arasındaki eşitleme WebSocket ile anlıktır. E-posta gönderme servisi ve doğrulama yoktur; parola kurtarma kodla yapılır. Cloudflare ücretsiz kullanım kotaları ve mevcut 25 MB/hesap, 400 KB/görsel sınırları devam eder.
