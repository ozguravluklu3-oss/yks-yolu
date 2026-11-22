# Cloudflare sunucu rehberi

Ana adres: https://yks-yolu.yks-yolu.workers.dev/yks-yolu/

## Mimari

- Worker: aynı kaynakta statik uygulama, kimlik doğrulama ve JSON API yönlendirmesi.
- `AuthService`: Better Auth, D1 kullanıcı/hesap/oturum tabloları, parola özetleme, deneme sınırları, kurtarma ve cihaz yönetimi.
- `SyncRoom`: hesap başına SQLite Durable Object. Yazmalar seri yürütülür; değişen kayıtlar, hesap revizyonu ve işlem kimliği aynı D1 batch işlemiyle kaydedilir. Başarılı kayıttan sonra açık WebSocket'lere bildirim gider.
- D1: asıl veri kaynağı. Varsayılan konu kataloğunun yalnızca değişiklikleri ve silme işaretleri saklanır. Eski revizyondan sonra değişen kayıtlar `GET /api/state?since=N` ile alınır.
- Tarayıcı: hesap başına IndexedDB kopyası ve kalıcı işlem kuyruğu. Gönderme tekrarı aynı işlemi iki kez uygulamaz. Form yazıları uzaktan güncellemeyle silinmez; ayarların düzenleme başlangıcı çakışma kontrolüne katılır. Hesap değiştirirken eski işlemler farklı hesaba gönderilmez.
- Alan çakışması: kaydın yalnızca değişen alanları beklenen eski değerle karşılaştırılır. Farklı alanlar birleşir; aynı alanın farklı yeni değerleri 409 döndürür. Kullanıcı diğer cihazdaki değeri veya kendi değişikliğini seçer. İşlemdeki tüm değişiklikler birlikte uygulanır veya reddedilir.

Oturum çerezleri HTTPOnly, HTTPS'te Secure ve SameSite=Lax'tır. JavaScript'e ham oturum tokenı verilmez. Oturumlar sunucudan kontrol edilir, cihaz iptalinde o cihazın WebSocket'i kapatılır. Parolalar rastgele tuzlu scrypt `N=32768, r=8, p=3` ile saklanır. Kurtarma kodunun yalnızca SHA-256 özeti saklanır. Kod yenilendiğinde/kullanıldığında eskisi geçersizleşir. E-posta sağlayıcısı olmadığı için doğrulama veya parola sıfırlama e-postası gönderilmez.

## Yerel geliştirme

Node.js 22+, `npm ci`, Cloudflare hesabında Wrangler oturumu gerekir. `.dev.vars` dosyasına rastgele en az 32 karakterlik `AUTH_SECRET` ekleyin. Yerel anahtarlar, `.wrangler`, `node_modules` ve `public` Git'e alınmaz.

```sh
npx wrangler d1 migrations apply yks-yolu --local
npm run dev
npm test
node scripts/check-cloud.mjs http://localhost:8787
```

Windows'ta Workerd çalışmıyorsa güncel Visual C++ çalışma zamanı ve desteklenen işletim sistemi gereklidir. Bu kurulumda yerel Workerd başlatılamadığı için birim testleri ve gerçek Cloudflare üzerinde ayrı deneme hesaplarıyla API/tarayıcı testleri kullanılmıştır.

## Dağıtım

Önce `npx wrangler whoami` ile hesabı kontrol edin. `wrangler.jsonc` var olan D1 veritabanını ve iki SQLite Durable Object bağlamasını tanımlar. Mevcut üretim `AUTH_SECRET` anahtarını gereksiz yere değiştirmeyin; bu değişiklik oturumları geçersiz kılar. İlk kurulumda `npx wrangler secret put AUTH_SECRET` ile gizli değişken olarak kaydedilir; kaynak koduna yazılmaz.

```sh
npx wrangler d1 migrations apply yks-yolu --remote
npm run deploy
```

`scripts/build-site.mjs` yalnızca izin verilen uygulama dosyalarını `public/yks-yolu/` altına kopyalar. Sunucu kodu, veritabanı, bağımlılıklar ve yerel anahtarlar statik sunucuya yüklenmez. Adres değişirse `cloud-config.js` içindeki ana adresi ve eski sitenin aktarım adresini güncelleyin. API, POST isteklerinde doğru Origin ve özel JSON başlığı ister. WebSocket için de Origin kontrol edilir.

GitHub'a push yalnızca Pages sürümünü günceller. Cloudflare için yukarıdaki dağıtım komutu ayrıca çalıştırılır. Cloudflare otomatik dağıtımı için GitHub'a ilave bir erişim anahtarı eklenmemiştir.

## Kontrol ve işletim

```sh
npm test
node scripts/check-cloud.mjs https://yks-yolu.yks-yolu.workers.dev
node scripts/check-browser.cjs https://yks-yolu.yks-yolu.workers.dev
```

API ve tarayıcı komutları yalnızca kendisinin oluşturduğu rastgele deneme hesaplarında test yapar ve bunları sonunda siler. İki oturum, eşzamanlı yazma, çakışma atomikliği, işlem tekrarı, delta okuma, kullanıcı yalıtımı, CSRF, cihaz iptali, kurtarma ve silmeyi denetler. Tarayıcı testlerinde iki bağımsız tarayıcı, yenilemeden eşitleme, form taslağının korunması, çevrimdışı yeniden açma/kuyruk, mobil görünüm ve API önbellek kontrolü ayrıca uygulanmıştır.

Cloudflare panelinde D1 boyutunu ve Worker/Durable Object kullanımını takip edin. Ücretsiz kotalar sınırsız kullanım değildir. Hesap başına uygulama sınırı 25 MB, tek görsel 400 KB'dır. Tarayıcı depolamasını temizlemeden önce bekleyen işlemleri eşitleyin veya kullanıcı yedeğini indirin. Çıkış, sunucudaki kayıtları silmez; hesap silme D1'de ilişkili kullanıcı kayıtlarını da siler.

Veritabanı kurtarma için Cloudflare D1 Time Travel kullanılabilir; saklama süresi hesaptaki plana bağlıdır. Geri yükleme yapmadan önce zamanı ve etkilenen kullanıcıları doğrulayın. Kullanıcının uygulama içinden indirdiği JSON yedeği ek bir korumadır.

Kaynaklar: [D1 batch atomikliği](https://developers.cloudflare.com/d1/worker-api/d1-database/), [D1 kotaları](https://developers.cloudflare.com/d1/platform/limits/), [Durable Objects WebSocket hibernation](https://developers.cloudflare.com/durable-objects/examples/websocket-hibernation-server/), [Better Auth](https://www.better-auth.com/docs).

## Yönetici sürümü

`0003_admin.sql` ile `user.admin`, `user.suspended` ve `admin_audit` eklendi. Geçiş mevcut hesaplara varsayılan `admin=0`, `suspended=0` verir. İlk yetkili hesap D1'den açıkça seçilir. Better Auth ek rol alanlarını kullanıcı girdisi olarak kabul etmez; sunucu her yönetici isteğinde gerçek D1 rolünü doğrular. [Yönetici rehberi](ADMIN.md) kullanım, güvenlik sınırları ve canlı test komutlarını içerir.

Yönetici öğrenci kayıtlarını da `SyncRoom` üzerinden değiştirir. Böylece D1, bellekteki kopya, revizyon, idempotent işlem kimliği ve WebSocket bildirimleri aynı akışta kalır. Yönetici yazmaları işlem geçmişiyle aynı batch içinde kaydedilir. Öğrenci oturumlarını kapatan işlemler D1 oturumlarını siler ve ilgili odadaki bağlantıları kapatır. Yönetici panelinin öğrenci verileri çevrimdışı hesaba kopyalanmaz.

Tarayıcı kontrolü Windows üzerinde Edge kullanır. Farklı bir Chromium tarayıcı için `YKS_BROWSER` ortam değişkenine çalıştırılabilir dosya yolunu verin. Ekran görüntüsü `test-results/` altına kaydedilir.
