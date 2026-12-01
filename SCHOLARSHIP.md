# Bursluluk hazırlığı — 1 Aralık 2026

Ayarlar'da Bursluluk · MEB İOKBS seçilince sınıf seçimi açılır. 5, 6, 7, 8, hazırlık, 9, 10 ve 11. sınıf desteklenir. Her sınıfın dersleri, konu durumları, hedefi, planı, soru/deneme kayıtları, yanlışları ve odak oturumları ayrı tutulur. Yönetici filtrelerinde ve kayıt düzenlemede aynı sınıflar bulunur.

Dersler [MEB 2026 İOKBS kılavuzuna](https://mevzuat.meb.gov.tr/dosyalar/2302.pdf) dayanır: ortaokulda Türkçe, matematik, fen ve ilgili sosyal dersler; lisede edebiyat, matematik, fizik, kimya, biyoloji, tarih, coğrafya ve din kültürü. Hazırlığın kapsamı 8. sınıftır; 9, 10 ve 11 için kılavuzun belirttiği 9. sınıf programları geçerlidir. Bu, sonraki yılın kesin kapsamı olduğu anlamına gelmez. Yeni kılavuz çıktığında ders kapsamı gözden geçirilmelidir.

Her dersin altında gerçek konu başlıkları bulunur. Başlıklar TTKB'nin yayımladığı 2026 sınav kapsamından çalışma takibi için özetlenmiştir; kazanım metinlerinin birebir kopyası veya sonraki yılın kesin kapsamı değildir. Öğrenci ek konu oluşturabilir. Tam deneme 80 sorudur, net doğru − yanlış / 3 olarak hesaplanır; resmî bursluluk puanı hesaplanmaz.

Konu kaynakları: [TTKB duyurusu](https://ttkb.meb.gov.tr/www/2026-ilkogretim-ve-ortaogretim-kurumlari-bursluluk-sinavi-kapsami-belirlendi/icerik/866/tr), [5, 6 ve 9. sınıf](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2026_02/6984cc9a31c7d662825043_5_6_9_bursluluk_2026.pdf), [10. sınıf](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2026_02/6984cc968227a429189637_10_bursluluk_2026.pdf), [7, 8 ve 11. sınıf](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2026_02/6984cc98eae0b504720995_7_8_11_bursluluk_2026.pdf), [hazırlık](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2026_02/6984cc98194dc695241524_hazirlik_bursluluk_2026.pdf). 10. sınıf ve hazırlığın ayrı belgelerindeki kapsam, 9. ve 8. sınıf listeleriyle aynı kabul edilmez.

## Veri modeli

`core.js` içindeki `scholarshipExams` listesi `iokbs-5` … `iokbs-11` ve `iokbs-hazirlik` anahtarlarını kullanır. `profile.exam`, `profile.tracks` ve kayıtların `exam` alanı sınıfı birlikte tanımlar. Deneme türü `IOKBS`'dir. Ders adındaki sınıf öneki varsayılan konuların sınıflandırılmasını sağlar. YKS ve LGS anahtarları değişmez.

Yeni sınıflar mevcut D1 kayıt şemasında saklanır; SQL geçişi gerekmez. Yeni varsayılan katalog sunucu başlangıç verisine eklenir; mevcut ilerlemeler ve silme işaretleri onun üzerine uygulanır. Eski hesapsız kayıtların yükseltmesi `catalogs.iokbs` işaretiyle bir kez yapılır. Başka sınıfa geçmek önceki kayıtları silmez. Yeni sınıf hedefleri `changeProfile` ile oluşturulur, `sync-core.js` alan bazlı birleştirmeyi sürdürür.

Gerçek konuların kimliklerinde `-iokbs-topics-` öneki kullanılır; önceki üç genel çalışma başlığının kimlikleri yeni anlamlara atanmaz. `catalogs.iokbsTopics` eski hesapsız kayıtlara konu listesini bir kez ekler. Yalnızca değiştirilmemiş ve başlanmamış genel başlıklar temizlenir; işaretlenmiş eski başlıklar ve özel konular korunur. Sunucunun yeni varsayılan kataloğu mevcut D1 ilerlemeleri ve silme işaretleriyle birleştirilir. Konu sırası mevcut kimliklerin parçası olduğu için eski başlıkları yeniden sıralamayın; yeni başlık ekleyin.

`tests/scholarship.test.cjs` ders yalıtımı, sınıf değişimi, plan koruma, eşzamanlı farklı sınıf hedefleri, eski katalog ve sunucu doğrulamasını kapsar.

## Doğrulama — 1 Aralık 2026

Gerçek konu listesi düzeltmesi (`v13`): 39 birim/SQLite testi geçti. Sekiz sınıfın dersleri mobil/masaüstü tarayıcıda açılarak gerçek konu başlıkları ve durum seçimi kontrol edildi; PWA kurulum, çevrimdışı yedi sayfa ve güncelleme akışı geçti. Canlı API testinde iki cihazın farklı sınıflardaki konu durumları ve hedef değişiklikleri korundu; deneme/plan kalıcılığı geçti, geçici hesap silindi. Eski genel başlıkların ilerlemesi, özel konular ve silme işaretleri için ayrı geçiş testleri eklendi. Worker: `1214cb7e-6b1b-45db-ad99-ac6f6354086c`.

Aşağıdaki sonuçlar ilk bursluluk sürümünün tarihsel doğrulamasıdır:

- 37 birim/SQLite testi geçti.
- Yerel tarayıcıda sekiz sınıf seçimi, sınıfa göre derslerin açılması, plan, 80 soruluk deneme, yeniden açılışta kayıt koruma, masaüstü ve 390 px mobil görünüm geçti. PWA kurulum koşulları, yedi çevrimdışı sayfa ve kullanıcı onaylı güncelleme geçti.
- `node scripts/check-scholarship.mjs https://yks-yolu.yks-yolu.workers.dev`: canlı D1 üzerinde geçici hesapla sekiz sınıfın hedefleri, iki oturumun eşzamanlı hedef düzenlemesi, plan/deneme kalıcılığı, geçersiz sınıf reddi ve YKS'ye dönüşte kayıt koruma geçti; test hesabı silindi.
- `node scripts/check-admin.mjs https://yks-yolu.yks-yolu.workers.dev --browser`: yönetici API ve tarayıcı kontrolleri geçti. Yeni kapsamda yöneticinin 6. sınıfa konu ve İOKBS denemesi eklemesi, denemeyi sınıfını koruyarak düzenlemesi ve öğrencinin açık ekranına eşitlenmesi de doğrulandı.
- Paket `v12`, Worker `c894af60-657a-49ce-acdd-8b85ad02a5d6`. Yerel boş `style.css` değiştirilmedi; paket, canlı yayınla özeti eşleşen HEAD stil dosyasıyla ayrı dizinde hazırlandı. Veritabanı şeması ve gerçek öğrenci kayıtları değiştirilmedi.
