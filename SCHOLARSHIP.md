# Bursluluk hazırlığı — 1 Aralık 2026

Ayarlar'da Bursluluk · MEB İOKBS seçilince sınıf seçimi açılır. 5, 6, 7, 8, hazırlık, 9, 10 ve 11. sınıf desteklenir. Her sınıfın dersleri, konu durumları, hedefi, planı, soru/deneme kayıtları, yanlışları ve odak oturumları ayrı tutulur. Yönetici filtrelerinde ve kayıt düzenlemede aynı sınıflar bulunur.

Dersler [MEB 2026 İOKBS kılavuzuna](https://mevzuat.meb.gov.tr/dosyalar/2302.pdf) dayanır: ortaokulda Türkçe, matematik, fen ve ilgili sosyal dersler; lisede edebiyat, matematik, fizik, kimya, biyoloji, tarih, coğrafya ve din kültürü. Hazırlığın kapsamı 8. sınıftır; 9, 10 ve 11 için kılavuzun belirttiği 9. sınıf programları geçerlidir. Bu, sonraki yılın kesin kapsamı olduğu anlamına gelmez. Yeni kılavuz çıktığında ders kapsamı gözden geçirilmelidir.

Başlangıç listeleri ayrıntılı resmî kazanım listeleri değildir: ders başına konu çalışması, soru çözümü ve yanlış tekrarı için düzenlenebilir çalışma başlıkları sunulur. Öğrenci kendi konularını ekleyebilir. Tam deneme 80 sorudur, net doğru − yanlış / 3 olarak hesaplanır; resmî bursluluk puanı hesaplanmaz.

## Veri modeli

`core.js` içindeki `scholarshipExams` listesi `iokbs-5` … `iokbs-11` ve `iokbs-hazirlik` anahtarlarını kullanır. `profile.exam`, `profile.tracks` ve kayıtların `exam` alanı sınıfı birlikte tanımlar. Deneme türü `IOKBS`'dir. Ders adındaki sınıf öneki varsayılan konuların sınıflandırılmasını sağlar. YKS ve LGS anahtarları değişmez.

Yeni sınıflar mevcut D1 kayıt şemasında saklanır; SQL geçişi gerekmez. Yeni varsayılan katalog sunucu başlangıç verisine eklenir; mevcut ilerlemeler ve silme işaretleri onun üzerine uygulanır. Eski hesapsız kayıtların yükseltmesi `catalogs.iokbs` işaretiyle bir kez yapılır. Başka sınıfa geçmek önceki kayıtları silmez. Yeni sınıf hedefleri `changeProfile` ile oluşturulur, `sync-core.js` alan bazlı birleştirmeyi sürdürür.

`tests/scholarship.test.cjs` ders yalıtımı, sınıf değişimi, plan koruma, eşzamanlı farklı sınıf hedefleri, eski katalog ve sunucu doğrulamasını kapsar.

## Doğrulama — 1 Aralık 2026

- 37 birim/SQLite testi geçti.
- Yerel tarayıcıda sekiz sınıf seçimi, sınıfa göre derslerin açılması, plan, 80 soruluk deneme, yeniden açılışta kayıt koruma, masaüstü ve 390 px mobil görünüm geçti. PWA kurulum koşulları, yedi çevrimdışı sayfa ve kullanıcı onaylı güncelleme geçti.
- `node scripts/check-scholarship.mjs https://yks-yolu.yks-yolu.workers.dev`: canlı D1 üzerinde geçici hesapla sekiz sınıfın hedefleri, iki oturumun eşzamanlı hedef düzenlemesi, plan/deneme kalıcılığı, geçersiz sınıf reddi ve YKS'ye dönüşte kayıt koruma geçti; test hesabı silindi.
- `node scripts/check-admin.mjs https://yks-yolu.yks-yolu.workers.dev --browser`: yönetici API ve tarayıcı kontrolleri geçti. Yeni kapsamda yöneticinin 6. sınıfa konu ve İOKBS denemesi eklemesi, denemeyi sınıfını koruyarak düzenlemesi ve öğrencinin açık ekranına eşitlenmesi de doğrulandı.
- Paket `v12`, Worker `c894af60-657a-49ce-acdd-8b85ad02a5d6`. Yerel boş `style.css` değiştirilmedi; paket, canlı yayınla özeti eşleşen HEAD stil dosyasıyla ayrı dizinde hazırlandı. Veritabanı şeması ve gerçek öğrenci kayıtları değiştirilmedi.
