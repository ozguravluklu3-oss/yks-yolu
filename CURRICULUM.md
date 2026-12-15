# MEB konu ve kazanım kataloğu — 15 Aralık 2026

`curriculum-data.js`, resmî belgelerden alınan 3.364 ayrıntılı konu/kazanım kaydı ekler. Her kayıtta MEB belgesinin ilgili sayfasına bağlantı bulunur. Mevcut kısa konu başlıkları, işaretlenmiş ilerlemeler ve öğrencinin eklediği konular korunur. Dersler açılır başlıklar altında kalır.

## Kaynak ve kapsam

- [TTKB YKS 2026 duyurusu](https://ttkb.meb.gov.tr/www/osym-tarafindan-2026-yilinda-gerceklestirilecek-quotyuksekogretim-kurumlari-sinavi-yksquotna-esas-derslere-ait-konu-ve-kazanimlar/icerik/831) ve [asıl ortak ders kazanım belgesi](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2025_11/26164023_2026_yks.pdf).
- [TTKB İOKBS 2026 duyurusu](https://ttkb.meb.gov.tr/www/2026-ilkogretim-ve-ortaogretim-kurumlari-bursluluk-sinavi-kapsami-belirlendi/icerik/866/tr): [5/6/9](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2026_02/6984cc9a31c7d662825043_5_6_9_bursluluk_2026.pdf), [10](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2026_02/6984cc968227a429189637_10_bursluluk_2026.pdf), [7/8/11](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2026_02/6984cc98eae0b504720995_7_8_11_bursluluk_2026.pdf) ve [hazırlık](https://ttkb.meb.gov.tr/meb_iys_dosyalar/2026_02/6984cc98194dc695241524_hazirlik_bursluluk_2026.pdf) ayrı belgelerinden sınıfa uygun kayıtlar.
- LGS'nin Türkçe, matematik, fen, inkılap ve din dersleri için hazırlık belgesindeki tam 8. sınıf programı kullanılır; bunu 8. sınıf İOKBS'nin daha dar sınav kapsamıyla karıştırmayın. LGS İngilizce'nin mevcut on ünite başlığı korunur; dayanak [MEB İngilizce 2–8 programıdır](https://mufredat.meb.gov.tr/Dosyalar/201812411191321-%C4%B0NG%C4%B0L%C4%B0ZCE%20%C3%96%C4%9ERET%C4%B0M%20PROGRAMI%20Klas%C3%B6r%C3%BC.pdf).

Bu güncellemede doğrulanan sınav kapsamı **2026** belgeleridir. 2027 için kesin kapsam ilanı doğrulanamadı; arayüzde kaynak yılı ve kontrol tarihi açıkça yazılır. Yeni Maarif programının tüm sınıflara yayımlanmış olması, her sınıfta aynı anda uygulandığı veya sonraki sınav kapsamının kesinleştiği anlamına gelmez. Sonraki resmî sınav belgesi yayımlandığında yeniden karşılaştırılmalıdır.

MEB'in YKS belgesi ortak ders programlarını verir; TYT/AYT arayüzündeki çalışma gruplaması uygulamaya aittir. Matematik ve fenin 9–10. sınıf başlıkları TYT, üst sınıflar AYT altında; ortak okuma başlıkları Türkçe ve edebiyatta; geometri başlıkları geometri altında gösterilir. YDT İngilizce için yayımlanmış lise tema başlıkları eklenir. Bunlar her kazanımdan soru çıkacağı veya birebir sınav sorusu dağılımı iddiası değildir. PDF tablo ve açıklama metinlerinin tamamı kopyalanmaz; asıl belge bağlantısı ayrıntıları korur.

## Veri koruma ve bakım

Yeni kimlikler `meb-2026-` ile başlar, kaynağın ders/kod/başlık bileşiminden üretilmiştir. Eski indeksli kimlikler yeniden kullanılmaz. `catalogs.meb2026` eski yerel kayıtları bir kez genişletir; sonrasında silinen yeni konuları geri getirmez. Sunucu yeni varsayılanları mevcut D1 ilerlemeleri ve silme işaretlerinin altına uygular. SQL geçişi yoktur.

`CURRICULUM_SOURCES.json` indirilen asıl PDF'lerin SHA-256 özetlerini ve kaynaklarını kaydeder. `scripts/import-meb-curriculum.cjs <metin-klasörü>` her PDF'den sayfa ayrımları `PAGE N` olarak çıkarılan `scope-yks.txt`, `scope-burs569.txt`, `scope-burs10.txt`, `scope-burs7811.txt`, `scope-burshaz.txt` dosyalarını okur. Font eşlemesi bozuk eski PDF bölümleri için dönüşüm ve okunamayan tablo parçası filtresi vardır. İçe aktarım çıktısı yayımdan önce asıl PDF sayfalarıyla kontrol edilmelidir; otomatik ayrıştırıcıyı resmî programın yerine koymayın. Yeni sürümde mevcut kayıt kimliklerini değiştirmeyin; metin düzeltmesini aynı kimlikte yapın, yeni kapsamı yeni katalog sürümüyle ekleyin.

Kontroller: `node --test tests/curriculum.test.cjs` ve `node scripts/check-curriculum.cjs <uygulama-adresi>`. Kapsam, kaynağın güvenli bağlantısı, sınıf yalıtımı, özel/eski konu koruması, silme işaretleri ve mobil/masaüstü görünümü doğrulanır.
