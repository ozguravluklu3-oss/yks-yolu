# YKS Yolu — proje çalışma rehberi

Bu rehber, mevcut uygulamayı geliştiren veya projeyi başka bir Cloudflare hesabına kuran kodlama ajanları içindir. Kullanıcının güncel talimatları bu rehberden önceliklidir. Bu dosya hesap erişimi, üretim verilerine müdahale izni veya önceki özel sohbetlerin bilgisini sağlamaz.

## Önce bağlamı belirle

1. `git status --short` ile kullanıcının mevcut değişikliklerini gör ve koru.
2. `README.md`, `DEPLOYMENT.md` ve görev yönetici paneliyle ilgiliyse `ADMIN.md` dosyalarını oku. Önceki doğrulama kapsamı `TEST_REPORT.md` içindedir; bu raporu yeni değişikliklerin test edildiğinin kanıtı sayma.
3. Görevin **mevcut kurulumda geliştirme** mi, **yeni hesaba bağımsız kurulum** mu olduğunu belirle. İstekte ve oturumda yeterli bilgi varsa tekrar sorma; gerçek bir belirsizlik varsa ilgili kısmı netleştirirken bağımsız hazırlıkları sürdür.
4. `package.json`, `wrangler.jsonc`, `cloud-config.js`, ilgili kaynaklar ve testlerden güncel davranışı doğrula. Sohbet geçmişinin veya başka bir bilgisayarın oturum bilgilerinin mevcut olduğunu varsayma.

Kullanıcı yeni özellikleri evet/hayır ve ardından seçeneklerle değerlendirmek istiyorsa bu akışı izle. Onaylanmamış ürün özelliklerini ekleme. Onaylanmış işin rutin uygulama, kontrol ve açıkça yetkilendirilmiş gönderim adımlarında yeniden izin istemeden ilerle; ortamın zorunlu izin mekanizmalarına uy.

## Ürün ve mimari

- Türkçe, mobil uyumlu, YKS ve LGS hazırlığı için bir web uygulaması/PWA. Ana uygulama `/yks-yolu/` yolundadır.
- Ön yüz, bağımsız HTML/CSS ve klasik JavaScript dosyalarından oluşur. İstenen iş gerektirmedikçe yeni framework veya üretim bağımlılığı ekleme.
- Cloudflare Worker, statik uygulamayı ve `/api/` isteklerini aynı kaynakta sunar. Hesaplı ana adres `cloud-config.js` ve proje belgelerinde tanımlıdır.
- GitHub Pages, eski yerel sürümü ve onaylı kayıt aktarımını sunar. GitHub'a push, Cloudflare Worker'ı otomatik dağıtmaz.
- D1 kayıtların asıl kaynağıdır. Hesap başına `SyncRoom` Durable Object, yazmaları sıraya koyar; revizyon ve işlem kimliklerini kaydeder, WebSocket ile değişiklik bildirir.
- `AuthService` Durable Object; Better Auth, parola özetleme, oturumlar, deneme sınırları, kurtarma ve yönetici API işlemlerini yürütür.
- Öğrencinin kendi cihazları arasındaki güncellemeler WebSocket ile gelir. Yönetici ekranı, açık olduğu sürece öğrenci bilgilerini periyodik alır; form taslaklarını korur.

## Dosya haritası

| Dosya/klasör | Görevi |
| --- | --- |
| `index.html`, `app.js` | Öğrenci ekranları, gezinme, formlar ve uygulama içi onaylar. |
| `core.js` | YKS/LGS katalogları, veri yükseltme, hedefler, plan, net hesabı ve sayaç kuralları. |
| `curriculum-data.js`, `CURRICULUM.md`, `CURRICULUM_SOURCES.json` | MEB kapsamı, kaynak/yıl bilgisi ve eklenen sabit konu kimlikleri. Kaynak yılını sonraki yılın kesin kapsamı gibi sunmayın. |
| `coach.js`, `coach-core.js`, `worker/coach.mjs` | Koçum arayüzü, deneme/konu analizi ve resmî YÖK Atlas veri bağlantısı. [COACH.md](COACH.md) veri sınırlarını ve doğrulama adımlarını açıklar. |
| `target-suggestions.js` | Koçum, YKS profil hedefi ve yönetici hedef alanlarındaki ortak üniversite/bölüm önerileri. |
| `education-lookups.json` | Kaynak kesintisi için doğrulama tarihiyle paketlenen herkese açık üniversite/bölüm listesi. Öğrenci verisi veya net referansı içermez. |
| `password-input.js` | Dinamik parola alanlarında fare/dokunma/klavye basılı tutma süresince gösterme; bırakma, odak kaybı ve kapanışta gizleme. |
| `sync-core.js` | Sunucu ve tarayıcının paylaştığı belge dönüşümü, alan bazlı fark ve çakışma işlemleri. |
| `cloud.js` | Hesap arayüzü, IndexedDB kopyası/kuyruğu, bağlantı ve eski site aktarımı. |
| `admin.js` | Öğrenci yönetimi; incelenen öğrenci verileri yalnızca ekran belleğinde tutulur. |
| `photo-upload.js` | Ortak galeri seçimi, yerel görsel hazırlama, önizleme ve 400 KB kayıt sınırına uyarlama. |
| `style.css`, `themes.css`, `appearance-init.js` | Duyarlı düzen, altı tema ve ilk tema uygulaması. |
| `pwa.js`, `sw.js`, `manifest.webmanifest`, `icons/` | Kurulum, kullanıcı seçimiyle güncelleme ve uygulama dosyalarının çevrimdışı paketi. |
| `worker/index.mjs` | API yönlendirme, kaynak/istek kontrolü ve güvenlik başlıkları. |
| `worker/auth.mjs`, `worker/password.mjs` | Kimlik doğrulama, oturum ve parola işlemleri. |
| `worker/room.mjs` | Kullanıcıya ait kayıtların D1'e tutarlı yazılması ve bağlantı bildirimleri. |
| `worker/admin.mjs`, `worker/validate.mjs` | Yönetici işlemleri, atomik işlem geçmişi ve kayıt doğrulaması. |
| `migrations/` | Sıralı D1 şema geçişleri. |
| `scripts/build-site.mjs` | Yalnızca izin verilen uygulama dosyalarını `public/yks-yolu/` altına kopyalar. |
| `tests/`, `scripts/check-*.mjs`, `scripts/check-*.cjs` | Birim, API ve tarayıcı kontrolleri. |

## Değişikliklerde korunacak davranışlar

- YKS/LGS hedefleri ve kayıtları ayrı tutulur. Mod değiştirmek diğer modun kayıtlarını silmez. Eski kayıtlarda sınav etiketi bulunmayabilir; `core.js` yükseltme/sınıflandırma kurallarını kullan.
- Bursluluk sınıfları `iokbs-5` … `iokbs-11` ve `iokbs-hazirlik` sınav anahtarlarıyla ayrıdır; modeli, MEB kapsamını ve katalog kurallarını [SCHOLARSHIP.md](SCHOLARSHIP.md) açıklar. Yeni özelliklerde sınavları yalnızca YKS/LGS olarak sabitleme; `YKS.examKeys`, `isScholarship` ve `recordExam` kullan. `IOKBS` denemesi 80 soru ve üç yanlış düzeltmesi kullanır.
- LGS tam denemesi altı dersten ve toplam 90 sorudan oluşur; ders sınırları ayrı doğrulanır. LGS netinde üç, YKS netinde dört yanlış bir doğruyu götürür.
- Yerel hesapsız kayıt anahtarı `yks-yolu-v1`'dir. Hesaplı veriler ve bekleyen işlemler kullanıcı kimliğine göre ayrı IndexedDB alanlarında tutulur. Birini diğerinin üzerine yazma.
- Eşitlemeyi tüm veri dosyasını son yazan kazanır biçimine dönüştürme. Farklı alanlar birleşmeli, aynı alandaki çakışma açıkça ele alınmalı; aynı işlem tekrar gönderildiğinde iki kez uygulanmamalı.
- Koçum hedefi `coach/main.programCode` ile eşitlenir; resmî referans netleri öğrenci ayarlarından kabul edilmez. AYT karşılaştırması yalnızca eşleşen `scoreType` (SAY/EA/SÖZ) olan denemeleri kullanır. Eski puan türü belirsiz denemeleri otomatik sınıflandırma. Geçmiş netleri kesin giriş eşiği veya kazanma garantisi olarak gösterme.
- Profilin düz hedef/alan/süre değerleri aktif sınavın `tracks` değerlerinden türetilir. `sync-core.js` belge dönüşümünü ve fark işlemlerini kullan; diğer sınavın hedefini yanlışlıkla değiştirme.
- Uzak güncellemeler açık formun yazılarını silmemeli. Düzenleme başlangıcı ve güncel sunucu kaydı arasındaki çakışmayı koru.
- Hesap değişiminde bekleyen işlemler eski sahibinde kalmalı. Okuma/yazma ve bağlantı isteklerinde beklenen hesap ile oturumu eşleştiren kontrolleri koru.
- Öğrenci kayıtlarını yönetici değiştirirken de `SyncRoom` yolunu kullan. Doğrudan D1 yazıp bellekteki kopyayı ve WebSocket bildirimini eski durumda bırakma.
- Parola ve oturum tokenlarını JavaScript'e, loglara, Git'e veya kullanıcıya açık dosyalara çıkarma. HTTPOnly/Secure/SameSite çerezlerini, parola özetleme gücünü ve kaynak/CSRF kontrollerini koru.
- Yönetici yetkisini her API isteğinde D1'den doğrula: `user.admin=1`, hesap dondurulmamış olmalı. Menü veya tarayıcı önbelleği yetki kaynağı değildir. Kayıt isteğiyle yönetici olunamaz.
- Yönetici değişikliği ile işlem geçmişini aynı D1 batch içinde tut. Geçmişe parola veya soru/görsel içeriği kopyalama. İncelenen öğrencinin verisini yöneticinin çevrimdışı hesabına kaydetme.
- Parola yenileme/dondurma oturum iptalini ve mevcut kurtarma kodu davranışını korumalı. E-posta servisi kurulmadığı için e-posta gönderilmiş gibi mesaj verme.
- Tüm onaylar uygulamanın kendi pencereleriyle yapılır. `window.confirm`, `prompt` veya `alert` ekleme. Mobil/masaüstü ortak ikonları, klavye erişimini ve mevcut temaları koru.
- Görsel başına 400 KB ve hesap başına 25 MB sınırlarını koru; kota/bağlantı hatasında bekleyen işlemleri sessizce silme.
- Fotoğraf seçimi öğrenci ve yönetici formlarında `photo-upload.js` üzerinden yapılır. Büyük galeri fotoğraflarını doğrudan reddetme veya ham dosyayı kuyruğa yazma; önce cihazda hazırla. Dosya seçiminde kamerayı zorlayan `capture` ekleme. Hazırlama sürerken form kapatılmışsa eski gönderimi yeni forma kaydetme.
- Service Worker yalnızca uygulama dosyalarını önbelleğe alır. `/api/` yanıtlarını veya oturum bilgilerini önbelleğe alma. Uygulama paketini değiştirdiğinde `sw.js` içindeki `RELEASE` değerini artır; yeni dosyaları gerekli yapı/önbellek listelerine ekle.

## Mevcut kurulumda geliştirme

- `wrangler.jsonc` içindeki hesap/veritabanı kimlikleri ve `cloud-config.js` adresleri mevcut yayına aittir. Kullanıcının istediği değişiklik gerektirmedikçe bunları değiştirme.
- `npx wrangler whoami` ve gerektiğinde salt okunur kaynak sorgularıyla hangi hesapta çalıştığını doğrula. Kimliklerin kaynakta bulunması erişim yetkisi sağlamaz.
- Var olan `AUTH_SECRET` değerini yeniden üretme; değiştirmek oturumları geçersiz kılar. Yetkili ortamın mevcut oturumunu kullan; kullanıcıdan parolasını veya gizli anahtarını sohbete yazmasını isteme.
- Uygulanmış D1 geçişlerini ve Durable Object geçiş etiketlerini yeniden yazma. Şema değişikliğini yeni, sıralı bir geçiş olarak ekle; veri korumasını incele. Var olan Durable Object sınıflarını/binding adlarını gelişigüzel değiştirme.
- Gerçek öğrenci kayıtlarını test verisi olarak değiştirme. Veritabanı sıfırlama, tablo silme, geri yükleme veya veri kaybettiren dönüşüm görevde açıkça yetkilendirilmemişse uygulama; önce somut etkiyi açıkla ve gerekli kararı al.
- Yalnızca belge değişikliği için üretim veritabanına geçiş uygulama veya Worker dağıtımı yapma. İstenen commit/push işlemini tamamla.

## Başka bir Cloudflare hesabına yeni kurulum

Bu yol yeni kullanıcıya ait bağımsız kaynaklar içindir; mevcut yayının kimlikleri kurulum şablonu değildir. Yeni hesap mevcut öğrencilerin verilerini, oturumlarını veya yönetici yetkisini devralmaz.

1. Node.js 22+ ve npm kullan. Kilit dosyasından bağımlılıkları `npm ci` ile kur. Windows PowerShell yürütme ilkesi `npm.ps1` dosyasını engellerse `npm.cmd`/`npx.cmd` kullan; makinenin güvenlik ilkesini değiştirme.
2. Kullanıcının kendi Cloudflare hesabında Wrangler oturumunu aç ve `npx wrangler whoami` ile hedefi doğrula. Kaynak oluşturmadan önce `wrangler.jsonc` içindeki `account_id` değerini bu hesaba ait kimlikle değiştir. Oturum açma ve gereken hizmet izinleri o kullanıcı tarafından sağlanır; başka bilgisayarın girişini varsayma.
3. Kullanıcının hesabında yeni D1 veritabanı oluştur; örneğin `npx wrangler d1 create yks-yolu`. Ad zaten kullanılıyorsa mevcut veritabanını silme veya otomatik olarak yeniden kullanma; hedefi belirle.
4. `wrangler.jsonc` içindeki `account_id`, D1 `database_id`/`database_name` ve gerekiyorsa Worker adını yeni kaynaklarla eşleştir. `DB`, `ROOMS`, `AUTH`, `SyncRoom`, `AuthService` ve SQLite Durable Object tanımlarını kodla tutarlı bırak.
5. Yerel çalışma için rastgele, güçlü bir `AUTH_SECRET` değerini Git'e alınmayan `.dev.vars` dosyasına yaz. Üretim için ayrı bir anahtarı `npx wrangler secret put AUTH_SECRET` ile gizli değişken olarak kaydet. Anahtarı komut satırına, rapora veya kaynak dosyasına yazma.
6. Önce yerel şemayı kur ve uygulamayı kontrol et:

   ```sh
   npx wrangler d1 migrations apply yks-yolu --local
   npm run dev
   npm test
   ```

7. Yeni hesaba ait doğru uzak veritabanında geçişleri uygula, ardından derleyip dağıt:

   ```sh
   npx wrangler d1 migrations apply yks-yolu --remote
   npm run deploy
   ```

   Veritabanı adı değiştiyse komutlarda yeni adı kullan. CLI'nin döndürdüğü gerçek yayın adresini kaydet; adres tahmin etme.

8. `cloud-config.js` içindeki ana adresi yeni yayınla güncelle ve yeniden dağıt. Eski site aktarım adreslerini, yeni kurulumun gerçekten kullanacağı kaynaklara göre ele al; mevcut projenin GitHub/Cloudflare adreslerini yeni kullanıcının aktarım hedefi olarak varsayma. `/yks-yolu/` yolunu değiştiriyorsan manifest, Service Worker kapsamı, yapı çıktısı ve yönlendirmeleri birlikte güncelle.
9. Yeni kurulumda ilk yönetici olacak kullanıcı uygulamadan hesabını açmalı. Kullanıcının açıkça seçtiği, sahipliği doğrulanmış hesap için yalnızca yeni D1 veritabanında `admin=1` ver. Bütün hesapları yönetici yapma; varsayılan/parolası herkese açık bir yönetici oluşturma.
10. Yeni adresi testlere açıkça ver. Yönetici entegrasyon testinin D1 hedefi de URL ile aynı kuruluma ait olmalı. Veritabanı adı farklıysa `scripts/check-admin.mjs` içindeki sabit `yks-yolu` hedefini de uyumlu hale getir; yalnızca URL'yi değiştirmek CLI veritabanı hedefini değiştirmez.
11. Yeni yayın adreslerini ve kullanıcıya özgü kurulum adımlarını belgelerde düzelt. Gizli dosyaların Git'e girmediğini doğrula; kullanıcı isterse kaynakları kendi deposuna gönder. Kaynak depoya push yetkisini varsayma.

Bu adımlar mevcut davranışın bir rehberidir; otomatik kurulum betiği bu görev kapsamında eklenmiş değildir. Kurulum komutları ve yapılandırma gerçek araç çıktısına göre uyarlanır.

## Kontrol seçimi

- Belge değişikliği: dosya yollarını, komutları ve hedefleri mevcut kaynaklarla karşılaştır; `git diff --check` çalıştır. Sırf Markdown değişti diye canlı hesaplar oluşturma veya uygulama testlerini tekrar tekrar çalıştırma.
- Veri kuralları/kimlik doğrulama/sunucu değişikliği: `npm test`, ilgili API kontrolleri ve `npm run build`. Değişen davranışa uygun anlamlı bir kontrol ekle/güncelle.
- Eşitleme: farklı kayıtlarda ve aynı kaydın farklı alanlarında eşzamanlı değişiklik, aynı alan çakışması, işlem tekrarı, çevrimdışı yeniden açma ve hesap yalıtımını doğrula.
- Arayüz: ilgili akışı masaüstü ve mobilde, tema ve uygulama içi onaylarla kontrol et. Taslakların uzak güncellemelerden korunmasını incele.
- Yönetici: normal hesabın API erişiminin reddi, güncel yetki kontrolü, parola/oturum iptali, dondurma/açma, işlem geçmişi ve öğrenci verisinin çevrimdışı yönetici kopyasına girmediğini kontrol et.
- PWA değişikliği: kurulum/kapsam, kullanıcı seçimiyle güncelleme, çevrimdışı uygulama ve API önbellek dışlamasını doğrula.

Örnek kontrol komutları:

```sh
npm test
npm run build
node scripts/check-cloud.mjs http://localhost:8787
node scripts/check-browser.cjs http://localhost:8787
node scripts/check-admin.mjs http://localhost:8787 --browser
```

Canlı testlerde `localhost` yerine doğrulanmış, yetkili yayın adresini açıkça ver. Bazı kontrol betikleri varsayılan olarak mevcut üretim adresini kullanır; yeni kurulumda argümansız çalıştırma. Yönetici betiği geçici test hesabına veritabanından yetki verdiği için Wrangler hesabı, veritabanı binding'i ve test URL'sini birlikte doğrula. Kendi oluşturduğun test hesaplarını ve test geçmişini temizle; gerçek hesaplara dokunma.

Yerel Workerd motoru geçmişte bu Windows ortamında başlatılamadı. Bu durum her yeni ortamda geçerli sayılmaz; yerel kurulumu dene. Motor çalışmıyorsa hatayı açıkça bildir, geçebilen kontrolleri tamamla ve yalnızca görevde yetkilendirilmiş ortamda alternatif doğrulama yap. Başarısız testi geçmiş gibi raporlama. Tarayıcı betikleri `YKS_BROWSER` ile Chromium yolunu kabul eder; yerel yardımcı dizinlerin her bilgisayarda bulunacağını varsayma.

## Yayın ve teslim

- GitHub Pages için kaynak kök dizindir. Cloudflare için `npm run deploy` ayrıca gerekir; `public/` yapı çıktısını, bağımlılıkları veya gizli anahtarları Git'e ekleme.
- Üretim geçişi/dağıtımı yetkilendirilmişse hazırlıkları tamamla, hedef hesabı doğrula ve görevi bitir. Oturumda verilmiş yetkileri göz önüne al; bu rehber kendiliğinden yeni bir yayın izni oluşturmaz.
- Commit öncesi diff'i incele, değişiklik kapsamını koru ve uygun kontrolleri tamamla. Kullanıcı push istediyse gönderimi gerçekleştirip sonucu doğrula.
- Son yanıtta değişikliği, yapılan kontrolleri ve varsa somut sınırlamayı kısa Türkçe anlat. Yeni kurulumda gerçek yayın adresini ver. Mevcut uygulamada davranış değiştiyse ilgili belgeleri güncelle; test sonuçlarını eski raporla karıştırma.
