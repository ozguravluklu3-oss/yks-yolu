# Yönetici paneli

Yeni parolalar 6–128 karakterdir; öğrenci kayıt/kurtarma/değiştirme akışlarıyla aynı sınır uygulanır. Parola alanlarındaki göz düğmesi yalnızca basılı tutulduğu sürece gösterir. Öğrenci parolasını yenileme yine yöneticinin mevcut parolasını doğrular ve öğrencinin oturumlarını/kurtarma kodunu geçersiz kılar.

[Yönetici panelini aç](https://yks-yolu.yks-yolu.workers.dev/yks-yolu/#yonetim)

Uygulamadaki hesabınla giriş yap. D1 `user` tablosunda `admin=1` olan ve dondurulmamış hesaplar yönetici panelini açabilir. Menüde ve üst çubukta yönetici bağlantısı görünür; Ayarlar'dan da ulaşılır. Yeni hesaplar her zaman `admin=0` olarak açılır. Kayıt isteğine eklenen yönetici/dondurma alanları yok sayılır. Yetki yalnızca veritabanından verilir; panelden başka yönetici atanmaz.

## Kullanım

Hedef alanının kimliği `student-target`'tır. Eski `ad-target` kimliği [EasyList reklam gizleme kuralıyla](https://github.com/easylist/easylist/blob/master/easylist/easylist_general_hide.txt) çakıştığı için bazı tarayıcılarda kutu görünmeyebiliyordu. Formdaki `name="target"`, kayıt biçimi ve yetki kontrolleri aynıdır. Üniversite/bölüm önerileri YKS hedefinde, serbest hedef yazımı diğer sınavlarda çalışır. `node scripts/check-admin-target.cjs <uygulama-kök-adresi>` gerçek yönetici API isteklerini bellekteki örnek öğrenciyle karşılayarak görünüm, öneri ve onaylı form kaydını test eder; hiçbir hesaba yetki vermez ve gerçek öğrenci verisini değiştirmez.

- **Öğrenciler:** ada/e-postaya göre arama, YKS/LGS ve hesap durumu filtreleri, sayfalama, kayıt güncelleme zamanı ve tamamlanan konu sayısı. Yönetici hesapları öğrenci listesine dahil edilmez.
- **Özet ve hedef:** öğrencinin YKS/LGS hedeflerini, adını, alanını, günlük süresini ve toplam çalışma sonuçlarını incele; profilini düzenle. Hazırlık sınavı değiştirilirse açık odak sayacı sıfırlanır; diğer sınavın kayıtları korunur.
- **Görevler ve konular:** ekle, düzenle veya tek kaydı sil. Konular ders seçimiyle açılır. Düzenlemeler öğrencinin açık cihazlarına mevcut eşitleme kanalıyla bildirilir.
- **Soru ve denemeler:** doğru/yanlış/boş kayıtları; LGS için altı ders ve 90 soru doğrulaması. Net hesabında YKS için 4, LGS için 3 yanlış kullanılır.
- **Yanlış defteri:** soru, kaynak, çözüm notu, tekrar tarihi ve görseli düzenle. Görsel başına 400 KB sınırı devam eder.
- **Odak kayıtları:** tamamlanan çalışma sürelerini incele ve düzelt.
- **Hesap:** e-posta adresini güncelle, yeni parola belirle, hesabı dondur veya yeniden aç. Öğrenci hesabını kalıcı silme işlemi bu panele eklenmemiştir.
- **İşlem geçmişi:** panelden yapılan değişikliğin yöneticisi, öğrencisi, zamanı ve türü. Öğrenci detayından yalnızca o öğrencinin geçmişi de açılabilir. Parolalar veya soru/görsel içerikleri bu geçmişe kopyalanmaz.

Öğrenci ekranında yeni bilgiler WebSocket ile yenilemeden eşitlenir. Açık yönetici ekranı 15 saniyede bir güncel bilgileri alır. Yazılan bir form otomatik yenilemeyle silinmez. Aynı alan öğrenci veya başka yönetici tarafından değiştirilirse eski form reddedilir; taslağı karşılaştırıp güncel kaydı yeniden açın. Farklı alanlar birleştirilebilir.

Yeni parola belirlerken yönetici kendi parolasını da doğrular. Öğrencinin mevcut parolası hiçbir zaman görüntülenmez. Parola değişikliğinde tüm öğrenci oturumları kapanır ve eski kurtarma kodu geçersizleşir. Öğrenci yeni parolayla giriş yaptıktan sonra Ayarlar'dan kurtarma kodunu yenileyebilir. Uygulama e-posta göndermez; yeni giriş bilgisini öğrenciye yönetici iletir.

Hesap dondurulunca mevcut oturumlar kapanır ve yeniden giriş engellenir. Çalışma kayıtları korunur. Hesabı yeniden açmak eski oturumları geri getirmez; öğrenci tekrar giriş yapar.

## Yetki ve kayıt güvenliği

Her yönetici API isteğinde oturum ve D1 yetkisi yeniden kontrol edilir. Tarayıcıdaki menüyü veya önbellekteki rolü değiştirmek erişim vermez. Yazma işlemlerinde yetki ve hedef hesap kontrolü işlem içinde de uygulanır. Öğrenci kayıtları kullanıcı başına aynı Durable Object sırasından geçirilir; doğrudan D1 yazarak eşitleme kopyası eskide bırakılmaz.

Kayıt güncellemesi ve yönetici işlem geçmişi aynı D1 batch işleminde kaydedilir. Aynı işlemin yeniden gönderimi ikinci değişiklik/geçmiş kaydı oluşturmaz. Başarısız veya çakışan bir işlem geçmişe başarı gibi yazılmaz. E-posta/dondurma/parola formları hesap güncelleme sürümünü kontrol eder. Yönetici hesapları bu öğrenci işlemlerinin hedefi olamaz; son yönetici kendi hesabını uygulamadan silemez.

Yönetici tarafından incelenen öğrenci kayıtları IndexedDB veya localStorage'a kaydedilmez. API yanıtları Service Worker önbelleğine alınmaz. Oturum değiştiğinde veya erişim reddedildiğinde öğrenci görünümü temizlenir.

## İşletim

`0003_admin.sql` mevcut kullanıcıları öğrenci olarak bırakır ve yönetici/dondurma alanlarını, işlem geçmişi tablosunu ekler. İlk yönetici yetkisi Cloudflare D1 konsolundan, uygulamada önceden açılmış ve sahibi doğrulanmış belirli hesaba verilir:

```sql
UPDATE user SET admin=1 WHERE email='yonetici@example.com';
```

Bu örnekteki adresi kendi hesabınla değiştir. Uygulama giriş ekranından kendine yetki verilemez. D1'den rol kaldırıldığında sonraki yönetici API isteği reddedilir; menüdeki rol kontrolü de en geç 30 saniyede yenilenir. D1 konsolunda elle yapılan işlemler panelin işlem geçmişine eklenmez.

## Testler

```sh
npm test
node scripts/check-admin.mjs https://yks-yolu.yks-yolu.workers.dev
node scripts/check-admin.mjs https://yks-yolu.yks-yolu.workers.dev --browser
```

Canlı testler Wrangler yetkisiyle yalnızca kendi açtığı rastgele `@example.com` deneme hesaplarından birini geçici yönetici yapar. Gerçek öğrencilerin verilerini değiştirmez. Test tamamlanınca kendi hesapları ve oluşturduğu yönetici geçmişi temizlenir. Tarayıcı testi Windows'ta Edge kullanır; başka Chromium için `YKS_BROWSER` çalıştırılabilir dosya yoludur. Parolalar süreçler arasında stdin ile aktarılır; komut satırına veya kaynak koduna yazılmaz.
