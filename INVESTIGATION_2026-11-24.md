# Hata araştırması — 24 Kasım 2026

Yayın: https://yks-yolu.yks-yolu.workers.dev/yks-yolu/

Düzeltme yayını: `8e98babb-7055-4956-8f88-e6f6d4a55ba0`. Çevrimdışı paket sürümü: `v7`.

## Yeniden üretilen sorun

Canlı iki tarayıcı testinde bağlantı kesilip geri geldikten sonra bir cihazın haftalık planı diğer cihazda görünmedi. İlk cihaz 10. revizyonda, diğer cihaz 9. revizyonda kaldı; ikinci cihaz buna rağmen güncel durumunu gösterdi. Sunucudaki kayıtlar korunmuştu.

`cloud.js` içindeki `pull()` sürmekte olan bir okuma varsa onu bekliyor ve yeni bildirim için ayrıca güncel veri gerekip gerekmediğini denetlemeden dönüyordu. Eski okumanın sonucu IndexedDB'ye yazılırken daha yeni bir WebSocket bildirimi geldiğinde bu bildirim atlanabiliyordu. Yazma onayı da benzer biçimde eski bir okumayı bekledikten sonra bekleyen işlemi erken kuyruktan çıkarabiliyordu.

İki kontrollü test eski kodda başarısız oldu: yeni bildirim için ikinci okuma yapılmadı ve onaylı işlem güncel kopyası önbelleğe alınmadan kuyruktan çıkarıldı. Aynı testler düzeltmeden sonra geçti.

## Düzeltme

- Bildirimdeki revizyon, okumanın ulaşması gereken asgari sürüm olarak kullanılır. Sürmekte olan okuma bu sürüme ulaşmamışsa yeni okuma yapılır.
- Yazma onayındaki revizyon okunup cihazda saklanmadan işlem kuyruktan silinmez.
- Hesap değişiminde eski bekleyiciler ve eski bağlantı olayları yeni hesabın eşitlemesini yönetmez.
- Sunucu vaat edilen sürümü vermezse sınırsız istek döngüsü yerine işlem hata verip yeniden denemeye bırakılır.
- `sw.js` sürümü `v7` yapıldı; uygulama içindeki güncelleme akışıyla yeni paket alınabilir.

## Ayrı yerel dosya bulgusu

Çalışma başında yerel `style.css` dosyası 0 bayttı ve Git'te önceden var olan bir değişiklik olarak görünüyordu. Canlı dosya doluydu ve GitHub'daki son çalışan dosyayla birebir eşleşiyordu. Bu yerel durum canlı eşitleme hatasının sebebi olarak gösterilmedi.

Kullanıcının mevcut dosyasının üzerine yazılmadı. Yayın paketi ayrı bir çalışma dizininde, mevcut Git sürümünden alınan ve canlı dosyayla özeti karşılaştırılan stil kullanılarak hazırlandı. Boş dosyanın ileride yanlışlıkla yayımlanmasını engellemek için yapı betiğine, gerekli kaynak dosyaları boşsa çıktı oluşturmadan durma kontrolü eklendi.

Bu nedenle yerel dosya geri getirilene kadar bu çalışma kopyasındaki normal yapı komutu `style.css` için açık bir hata verir. GitHub'daki stil dosyası ve canlı görünüm değiştirilmedi.

## Kontroller

| Kontrol | Sonuç |
| --- | --- |
| Birim/SQLite | 26 test geçti; yeni eşitleme gecikmesi, erken kuyruk silme, hesap değişimi ve boş yapı dosyası kontrolleri dahil. |
| Canlı hesap API | Giriş/kayıt, D1 kayıt, iki cihaz, eşzamanlı değişiklikler, tekrar gönderim, CSRF, hesap yalıtımı, oturum iptali, kurtarma ve silme geçti. |
| Canlı yönetici API | Yetki, öğrenci detay/düzenleme, çakışma, işlem geçmişi, parola yenileme, dondurma/açma ve e-posta kontrolleri geçti. |
| Canlı öğrenci tarayıcıları | Düzeltme sonrası iki ayrı tarayıcıda yeni plan, anlık güncelleme, form taslakları, çevrimdışı yeniden açma, kuyruk geri gönderimi, görsel ve oturum iptali geçti. |
| PWA | Ayrı yayın paketinde kurulum koşulları, yedi çevrimdışı bölüm, kullanıcı seçimiyle güncelleme ve kayıt koruma geçti. |
| Canlı dosyalar | Sayfa/JavaScript/stil dosyaları HTTP 200 döndü. Yeni `cloud.js` ve `sw.js` yayınlanan kaynakla eşleşti. Oturumsuz hesap istekleri beklenen 401 yanıtını verdi. |
| Mevcut veri yapısı | Salt okunur sorgularda bozuk JSON ve geçersiz profil yapısı sayısı 0. Gerçek kullanıcıların kayıtları, parolaları ve yetkileri değiştirilmedi. |

Cloudflare canlı hata günlüğü bağlantısı kararlı kalmadığından geçmişteki olası sunucu hatalarının yokluğu hakkında çıkarım yapılmadı. Kullanıcının ilk gördüğü hata metni/işlemi henüz bildirilmedi; buradaki neden, testlerde somut olarak yeniden üretilen eşitleme sorununun nedenidir.
