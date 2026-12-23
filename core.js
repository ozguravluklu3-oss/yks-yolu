/* YKS Yolu: tarayıcıdan bağımsız veri ve hesaplama kuralları. */
(function(root) {
/* Runtime bundle marker: v24-core. */
'use strict';
if(typeof module==='object'&&!root.YKSCurriculum)require('./curriculum-data.js');
const mebTopics=()=>structuredClone(root.YKSCurriculum?.items||[]);

const day = (date = new Date()) => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
const shift = (date, n) => { const d = new Date(date+'T12:00:00+03:00'); d.setUTCDate(d.getUTCDate()+n); return day(d); };
const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
const subjects = {
'TYT Türkçe':['Sözcükte anlam','Cümlede anlam','Paragrafta anlam','Sözcük türleri','Cümlenin ögeleri','Yazım kuralları','Noktalama işaretleri','Anlatım bozuklukları'],
'TYT Matematik':['Temel kavramlar','Sayı basamakları','Bölme ve bölünebilme','Rasyonel sayılar','Üslü ve köklü ifadeler','Denklemler ve eşitsizlikler','Oran ve orantı','Problemler','Kümeler','Fonksiyonlar','Olasılık'],
'TYT Geometri':['Doğruda ve üçgende açılar','Üçgenler','Çokgenler ve dörtgenler','Çember ve daire','Katı cisimler'],
'TYT Fizik':['Fizik bilimine giriş','Madde ve özellikleri','Hareket ve kuvvet','İş, güç ve enerji','Isı ve sıcaklık','Elektrik','Optik'],
'TYT Kimya':['Kimya bilimi','Atom ve periyodik sistem','Kimyasal türler arası etkileşimler','Maddenin hâlleri','Karışımlar','Asit, baz ve tuz'],
'TYT Biyoloji':['Canlıların ortak özellikleri','Hücre','Canlıların sınıflandırılması','Hücre bölünmeleri','Kalıtım','Ekoloji'],
'TYT Tarih':['Tarih ve zaman','İlk ve Orta Çağ uygarlıkları','Türk tarihi','Osmanlı tarihi','Millî Mücadele','Atatürk ilkeleri'],
'TYT Coğrafya':['Harita bilgisi','İklim bilgisi','Yer şekilleri','Nüfus ve yerleşme','Doğal afetler'],
'TYT Felsefe':['Felsefeye giriş','Bilgi felsefesi','Varlık felsefesi','Ahlak felsefesi'],
'TYT Din Kültürü':['Bilgi ve inanç','Din ve İslam','Ahlak ve değerler'],
'AYT Matematik':['Fonksiyonlar','Polinomlar','İkinci dereceden denklemler','Trigonometri','Logaritma','Diziler','Limit','Türev','İntegral'],
'AYT Geometri':['Analitik geometri','Çember ve daire','Dönüşüm geometrisi','Katı cisimler'],
'AYT Fizik':['Vektörler ve kuvvet','Hareket ve enerji','Elektrik ve manyetizma','Dalgalar','Modern fizik'],
'AYT Kimya':['Modern atom teorisi','Gazlar','Çözeltiler','Kimyasal tepkimelerde enerji ve hız','Kimyasal denge','Elektrokimya','Organik kimya'],
'AYT Biyoloji':['İnsan fizyolojisi','Komünite ve popülasyon ekolojisi','Genden proteine','Canlılarda enerji dönüşümleri','Bitki biyolojisi'],
'AYT Edebiyat':['Şiir bilgisi','Edebî sanatlar','İslamiyet öncesi edebiyat','Divan edebiyatı','Halk edebiyatı','Tanzimat edebiyatı','Cumhuriyet dönemi edebiyatı'],
'AYT Tarih':['Osmanlı tarihi','Millî Mücadele','Türk inkılabı','Çağdaş Türk ve dünya tarihi'],
'AYT Coğrafya':['Doğal sistemler','Beşerî sistemler','Küresel ortam','Çevre ve toplum'],
'AYT Felsefe Grubu':['Psikoloji','Sosyoloji','Mantık'],
'AYT Din Kültürü':['İnanç','İslam düşüncesi','Dinler tarihi'],
'YDT İngilizce':['Kelime bilgisi','Dil bilgisi','Cümle tamamlama','Çeviri','Paragraf ve okuduğunu anlama'],
'LGS Türkçe':['Sözcükte anlam','Cümlede anlam','Paragrafta anlam','Sözel mantık ve görsel okuma','Fiilimsiler','Cümlenin ögeleri','Fiilde çatı','Cümle türleri','Yazım kuralları','Noktalama işaretleri','Metin türleri','Söz sanatları'],
'LGS Matematik':['Çarpanlar ve katlar','Üslü ifadeler','Kareköklü ifadeler','Veri analizi','Basit olayların olma olasılığı','Cebirsel ifadeler ve özdeşlikler','Doğrusal denklemler','Eşitsizlikler','Üçgenler','Eşlik ve benzerlik','Dönüşüm geometrisi','Geometrik cisimler'],
'LGS Fen Bilimleri':['Mevsimler ve iklim','DNA ve genetik kod','Basınç','Madde ve endüstri','Basit makineler','Enerji dönüşümleri ve çevre bilimi','Elektrik yükleri ve elektrik enerjisi'],
'LGS T.C. İnkılap Tarihi ve Atatürkçülük':['Bir Kahraman Doğuyor','Millî Uyanış: Bağımsızlık Yolunda Atılan Adımlar','Millî Bir Destan: Ya İstiklal Ya Ölüm!','Atatürkçülük ve Çağdaşlaşan Türkiye','Demokratikleşme Çabaları','Atatürk Dönemi Türk Dış Politikası','Atatürk’ün Ölümü ve Sonrası'],
'LGS Din Kültürü ve Ahlak Bilgisi':['Kader inancı','Zekât ve sadaka','Din ve hayat','Hz. Muhammed’in örnekliği','Kur’an-ı Kerim ve özellikleri'],
'LGS İngilizce':['Friendship','Teen Life','In the Kitchen','On the Phone','The Internet','Adventures','Tourism','Chores','Science','Natural Forces']
};
const lgsTests=Object.keys(subjects).filter(subject=>subject.startsWith('LGS ')).map((subject,index)=>({subject,count:index<3?20:10}));
const scholarshipGrades=['5','6','7','8','hazirlik','9','10','11'];
const scholarshipExams=scholarshipGrades.map(grade=>'iokbs-'+grade);
const isScholarship=exam=>scholarshipExams.includes(exam);
const gradeLabel=exam=>exam==='iokbs-hazirlik'?'Hazırlık':exam.slice(6)+'. sınıf';
const scholarshipPrefix=exam=>'İOKBS '+gradeLabel(exam)+' ';
const examLabel=exam=>isScholarship(exam)?'Bursluluk · '+gradeLabel(exam):exam==='lgs'?'LGS':'YKS';
// Concise study topics based on the four TTKB 2026 scope documents linked in SCHOLARSHIP.md.
// Topic indexes below form persistent IDs. Append new entries; never reorder existing entries.
const scholarshipTopics={
 '5':{
  'Türkçe':['Kelime anlamını bağlamdan çıkarma','Deyim ve atasözlerini yorumlama','Metnin konusu ve ana düşüncesi','Metinde açık ve örtülü anlam','Hikâye unsurları ve metin türleri','Görsel ve tablo okuma','Yazım ve noktalama','Oyun, Atatürk, duygular ve gelenekler temaları'],
  'Matematik':['Çok basamaklı doğal sayılar','Doğal sayılarla işlem problemleri','Kesir, ondalık ve yüzde gösterimleri','Kesirleri karşılaştırma','Doğru, doğru parçası ve ışın','Açıları ölçme ve çizme','Çokgenler ve çember','Dikdörtgenin çevresi ve alanı'],
  'Fen Bilimleri':['Güneş, Dünya ve Ay','Ay’ın hareketleri ve evreleri','Kuvvet ölçümü ve dinamometre','Kütle, ağırlık ve sürtünme','Hücrenin yapısı ve organizasyon','Destek ve hareket sistemi','Işığın yayılması ve tam gölge','Maddenin tanecikli yapısı','Isı, sıcaklık ve ısı alışverişi'],
  'Sosyal Bilgiler':['Gruplar, roller ve sorumluluklar','Kültürel farklılıklar ve dayanışma','Yaşadığımız yerin konumu','Doğal ve beşerî çevrede değişim','Afetler ve çevre sorunları','Ortak kültürel miras','Anadolu ve Mezopotamya uygarlıkları','Demokrasi ve etkin vatandaşlık'],
  'Din Kültürü ve Ahlak Bilgisi':['Allah inancı ve evrendeki düzen','Allah’ın isimleri','Namazın önemi ve kılınışı','Namaza hazırlık ve temizlik','Kur’an’ın iç düzeni','Kur’an’ın temel özellikleri']
 },
 '6':{
  'Türkçe':['Sözcük ve söz gruplarında anlam','Metinde ana düşünce ve yardımcı düşünceler','Metinler arasında karşılaştırma','Metin yapısı ve hikâye unsurları','Görsel, grafik ve tablo yorumlama','Söz sanatları ve anlatım yolları','Yazım kuralları ve noktalama','Dil, bağımsızlık, farklı dünyalar ve iletişim temaları'],
  'Matematik':['Çarpanlar ve katlar','Bölünebilme ve asal çarpanlar','Ortak kat ve ortak bölen problemleri','Kesirler, ondalık gösterimler ve yüzdeler','Uzunluk ölçme ve birim dönüşümleri','Cebirsel ifadeler ve örüntüler','Paralel doğrular ve açılar','Üçgen ve dörtgenlerin açıları','İstatistiksel araştırma ve veri yorumlama','Deneysel olasılık'],
  'Fen Bilimleri':['Güneş sistemi ve tutulmalar','Bileşke kuvvet ve kuvvet dengesi','Sürat ve hız','Bitki ve hayvanlarda üreme ve gelişme','İnsanda üreme ve ergenlik','Sinir sistemi ve iç salgı bezleri','Işığın yansıması ve renkler','Maddenin ayırt edici özellikleri'],
  'Sosyal Bilgiler':['Değişen roller ve toplumsal birliktelik','Millî değerler ve toplumsal sorunlar','Türkiye’nin konumu ve doğal çevresi','Türk dünyası ile ilişkiler','İlk Türk devletleri ve kültürü','İslamiyet’in doğuşu ve Türklerin İslamiyet’i kabulü','Demokratik yönetim ve vatandaşlık'],
  'Din Kültürü ve Ahlak Bilgisi':['Peygamberlik ve vahiy','İlahî kitaplar','Ramazan ve oruç','Orucun bireysel ve toplumsal katkıları','Güzel ahlak ve davranışlar','Hz. Muhammed’in peygamberlik öncesi hayatı']
 },
 '7':{
  'Türkçe':['Sözcükte ve cümlede anlam','Paragrafın konusu ve ana fikri','Metin türleri ve anlatım biçimleri','Söz sanatları','Fiillerde anlam, kip ve kişi','Ek fiil ve zarflar','Fiillerde yapı','Anlam yönünden anlatım bozuklukları','Yazım kuralları ve noktalama'],
  'Matematik':['Tam sayılarla işlemler','Rasyonel sayılar ve karşılaştırma','Rasyonel sayılarla işlemler','Oran ve orantı problemleri','Yüzde problemleri','Cebirsel ifadeler','Birinci dereceden denklemler','Doğrular ve açılar'],
  'Fen Bilimleri':['Uzay araştırmaları ve gök cisimleri','Hücre ve organeller','Mitoz ve mayoz bölünme','Kütle, ağırlık ve kütle çekimi','İş, enerji ve enerji dönüşümleri','Atomlar, elementler ve bileşikler','Karışımlar ve ayırma yöntemleri','Işığın soğurulması ve aynalar','Işığın kırılması ve mercekler'],
  'Sosyal Bilgiler':['İletişim ve medya','Osmanlı Devleti’nin kuruluşu ve fetihleri','Avrupa’daki gelişmeler ve Osmanlı','Yerleşme, nüfus ve göç','Bilim, teknoloji ve düşünce özgürlüğü','Üretim, ekonomi ve meslekler'],
  'Din Kültürü ve Ahlak Bilgisi':['Melek ve ahiret inancı','Hac ve umre','Kurban ibadeti','Güzel ahlaki tutum ve davranışlar','Hz. Muhammed’in insani ve peygamberlik yönü']
 },
 '8':{
  'Türkçe':['Sözcükte ve cümlede anlam','Paragrafta anlam ve çıkarım','Söz sanatları ve metin türleri','Fiilimsiler','Cümlenin ögeleri','Cümle türleri ve fiilde çatı','Anlatım bozuklukları','Grafik, tablo ve görsel yorumlama','Yazım ve noktalama'],
  'Matematik':['Çarpanlar ve katlar','Üslü ifadeler','Kareköklü ifadeler','Cebirsel ifadeler ve özdeşlikler','Doğrusal denklemler','Basit olayların olasılığı'],
  'Fen Bilimleri':['Mevsimler ve iklim','DNA, kalıtım ve genetik kod','Mutasyon, modifikasyon ve adaptasyon','Katı, sıvı ve gaz basıncı','Periyodik sistem ve kimyasal değişimler','Asitler, bazlar ve madde-ısı ilişkisi','Basit makineler','Enerji dönüşümleri ve çevre'],
  'T.C. İnkılap Tarihi ve Atatürkçülük':['Mustafa Kemal’in çocukluğu ve eğitimi','Birinci Dünya Savaşı ve Mondros','Millî Mücadele’ye hazırlık','TBMM ve millî egemenlik','Kurtuluş Savaşı’nın cepheleri','Antlaşmalar ve bağımsızlık','Atatürk ilkeleri ve inkılaplar'],
  'Din Kültürü ve Ahlak Bilgisi':['Kader ve kaza','İrade ve sorumluluk','Zekât ve sadaka','Din ve toplumsal hayat','Hz. Muhammed’in örnek davranışları']
 },
 '9':{
  'Türk Dili ve Edebiyatı':['Sözün inceliği ve metinde anlam','Şiir dili ve söz sanatları','Anlam arayışı ve metin yorumlama','Metnin yapı unsurları','Anlatıcı, bakış açısı ve üslup'],
  'Matematik':['Gerçek sayılar ve sayı aralıkları','Üslü ve köklü gösterimler','Doğrusal fonksiyonlar','Denklemler ve eşitsizlikler','Algoritmalar ve mantıksal akıl yürütme','Üçgende açı ve kenar ilişkileri','Üçgenlerde eşlik ve benzerlik'],
  'Fizik':['Fiziğin alanları ve bilimsel araştırma','Temel ve türetilmiş nicelikler','Skaler ve vektörel büyüklükler','Kuvvet ve hareket','Basınç ve sıvı basıncı','Açık hava basıncı ve kaldırma kuvveti'],
  'Kimya':['Kimyanın günlük yaşamdaki yeri ve güvenlik','Atom modelleri ve orbitaller','Elektron dizilimi ve iyon oluşumu','Periyodik tablo ve özellikler','Metalik, iyonik ve kovalent bağlar','Lewis yapıları ve molekül polarlığı','Bileşikleri adlandırma','Moleküller arası etkileşimler','Katılar, buhar basıncı ve kaynama'],
  'Biyoloji':['Biyoloji bilimi ve bilimsel araştırma','Canlıların ortak özellikleri','Sınıflandırma ve üç üst âlem sistemi','Biyoçeşitlilik','İnorganik bileşikler','Organik bileşikler ve besinlerin yapısı'],
  'Tarih':['Tarih öğrenmenin önemi ve tarihî bilgi','Tarih araştırmalarında kaynaklar ve dijitalleşme','Tarım devrimi ve ilk uygarlıklar','Eski Çağ’da yönetim, hukuk ve kültür','Türklerde konargöçer yaşam','Orta Çağ’da göçler ve medeniyetler'],
  'Coğrafya':['Coğrafyanın konusu ve gelişimi','Harita okuma ve Türkiye’nin konumu','Mekânsal bilgi teknolojileri','Hava olayları ve iklim','İklim sisteminin bileşenleri ve değişkenleri'],
  'Din Kültürü ve Ahlak Bilgisi':['İnsanın özellikleri ve bilgiye ulaşma','Vahiy, ibadet ve dua','İman ve inanç esasları','İbadetlerin önemi ve temel ilkeleri']
 },
 '11':{
  'Türk Dili ve Edebiyatı':['Edebiyat, dil ve metin sınıfları','Hikâye ve anlatım unsurları','Şiir ve ahenk unsurları','Masal ve fabl','Roman','Tiyatro','Biyografi ve otobiyografi','Mektup, e-posta, günlük ve blog','Yazım, noktalama ve dil bilgisi'],
  'Matematik':['Önermeler ve mantık','Kümeler ve küme işlemleri','Sayı kümeleri ve bölünebilme','Birinci dereceden denklemler ve eşitsizlikler','Üslü ifadeler ve denklemler','Denklem ve eşitsizlik problemleri','Üçgenler, eşlik ve benzerlik','Dik üçgen ve trigonometri','Üçgende alan','Veri, grafikler ve merkezî eğilim'],
  'Fizik':['Fizik bilimi ve fiziksel nicelikler','Madde, özkütle ve dayanıklılık','Adezyon, kohezyon ve yüzey gerilimi','Hareket, kuvvet ve Newton yasaları','İş, güç, enerji ve verim','Isı, sıcaklık ve hâl değişimi','Isıl denge, ısı iletimi ve genleşme','Elektrik yükleri ve elektrostatik'],
  'Kimya':['Kimya bilimi ve laboratuvar güvenliği','Atomun yapısı ve periyodik sistem','Kimyasal türler ve etkileşimleri','Maddenin hâlleri','Su, çevre ve kimya'],
  'Biyoloji':['Biyoloji ve canlıların ortak özellikleri','İnorganik ve organik bileşikler','Hücre zarı ve madde geçişleri','Hücrenin yapısı ve organeller','Canlıların sınıflandırılması','Canlı âlemleri ve biyoçeşitlilik'],
  'Tarih':['Tarih bilimi ve zaman','İlk uygarlıklar','Orta Çağ’da dünya','İlk Türk devletleri','İslam medeniyetinin doğuşu','Türklerin İslamiyet’i kabulü ve ilk Türk İslam devletleri'],
  'Coğrafya':['Doğa, insan ve coğrafya','Dünya’nın şekli ve hareketleri','Koordinatlar, konum ve haritalar','Atmosfer ve iklim elemanları','İklim tipleri ve Türkiye’nin iklimi','Yerleşmeler','Bölgeler ve ülkeler','Doğal çevre ve insan etkisi'],
  'Din Kültürü ve Ahlak Bilgisi':['Bilgi kaynakları ve iman','Din ve İslam','İbadet ve sorumluluk','Gençlik ve değerler','İslam kültürünün coğrafyası']
 }
};
scholarshipTopics.hazirlik={...scholarshipTopics['8'],
 'Matematik':[...scholarshipTopics['8'].Matematik,'Üçgenler','Dönüşüm geometrisi','Eşlik ve benzerlik','Geometrik cisimler','Veri analizi'],
 'Fen Bilimleri':[...scholarshipTopics['8']['Fen Bilimleri'],'Elektrik yükleri ve elektrik enerjisi'],
 'T.C. İnkılap Tarihi ve Atatürkçülük':[...scholarshipTopics['8']['T.C. İnkılap Tarihi ve Atatürkçülük'],'Demokratikleşme çabaları','Atatürk dönemi dış politika','Atatürk’ün ölümü ve sonrası'],
 'Din Kültürü ve Ahlak Bilgisi':[...scholarshipTopics['8']['Din Kültürü ve Ahlak Bilgisi'],'Kur’an ve özellikleri']
};
scholarshipTopics['10']={...scholarshipTopics['9'],
 'Türk Dili ve Edebiyatı':[...scholarshipTopics['9']['Türk Dili ve Edebiyatı'],'Dilin zenginliği ve edebî anlatım'],
 'Matematik':[...scholarshipTopics['9'].Matematik,'İstatistiksel araştırma ve veri analizi','Olasılık'],
 'Fizik':[...scholarshipTopics['9'].Fizik,'İş, enerji ve güç','Enerji dönüşümleri ve verim'],
 'Kimya':[...scholarshipTopics['9'].Kimya,'Sürdürülebilirlik ve çevre kimyası'],
 'Biyoloji':[...scholarshipTopics['9'].Biyoloji,'Hücre ve organeller','Hücre zarından madde geçişleri'],
 'Coğrafya':[...scholarshipTopics['9'].Coğrafya,'Nüfus ve nüfusun dağılışı','Ekonomik faaliyetler','Afetler ve sürdürülebilir çevre','Bölgeler ve küresel bağlantılar'],
 'Din Kültürü ve Ahlak Bilgisi':[...scholarshipTopics['9']['Din Kültürü ve Ahlak Bilgisi'],'İslam’da ahlak ilkeleri','Kur’an’a göre Hz. Muhammed']
};
for(const exam of scholarshipExams){
 for(const [course,topics] of Object.entries(scholarshipTopics[exam.slice(6)]))subjects[scholarshipPrefix(exam)+course]=topics;
}
const defaultTracks={yks:{target:'',field:'sayisal',minutes:180},lgs:{target:'',field:'sayisal',minutes:90},...Object.fromEntries(scholarshipExams.map(exam=>[exam,{target:'',field:'sayisal',minutes:90}]))};
const examKeys=Object.keys(defaultTracks);
function initial() {
 return {version:1,coachNets:[],catalogs:{lgs:true,iokbs:true,iokbsTopics:true,meb2026:true},profile:{name:'',exam:'yks',...defaultTracks.yks,tracks:structuredClone(defaultTracks)},appearance:{theme:'violet'},coach:{programCode:''},topics:Object.entries(subjects).flatMap(([subject,topics])=>topics.map((title,i)=>({id:subject+(subject.startsWith('İOKBS ')?'-iokbs-topics-':'-')+i,subject,title,status:0}))).concat(mebTopics()),tasks:[],exams:[],questions:[],notes:[],sessions:[],timer:{focus:25,break:5,mode:'focus',remaining:1500,end:null,running:false,exam:'yks'},created:day()};
}
function recordExam(record){return isScholarship(record.exam)?record.exam:scholarshipExams.find(exam=>record.subject?.startsWith(scholarshipPrefix(exam)))||(record.exam==='lgs'||record.type==='LGS'||record.subject?.startsWith('LGS ')?'lgs':'yks');}
function upgrade(data){
 const base=initial();if(!data)return base;
 if(data.version!==1||!Array.isArray(data.topics)||!Array.isArray(data.tasks))throw Error('Kayıt biçimi okunamadı.');
 const state={...base,...data,profile:{...base.profile,...data.profile},timer:{...base.timer,...data.timer},catalogs:{...data.catalogs}};
 state.profile.exam=examKeys.includes(state.profile.exam)?state.profile.exam:'yks';
 state.profile.tracks={...structuredClone(defaultTracks),...data.profile?.tracks};
 state.profile.tracks[state.profile.exam]={target:state.profile.target,field:state.profile.field,minutes:state.profile.minutes};
 if(!state.catalogs.lgs){
  const ids=new Set(state.topics.map(topic=>topic.id));
  state.topics=[...state.topics,...base.topics.filter(topic=>topic.subject.startsWith('LGS ')&&!ids.has(topic.id))];
  state.catalogs.lgs=true;
 }
 // New catalog entries are merged once; existing statuses and deleted topics remain intact.
 if(!state.catalogs.iokbs){
  const ids=new Set(state.topics.map(topic=>topic.id));
  state.topics.push(...base.topics.filter(topic=>isScholarship(recordExam(topic))&&!ids.has(topic.id)));
  state.catalogs.iokbs=true;
 }
 if(!state.catalogs.iokbsTopics){
  const legacy=['Konu çalışması','Soru çözümü','Yanlışları tekrar et'];
  state.topics=state.topics.filter(t=>!(isScholarship(recordExam(t))&&t.status===0&&legacy.some((title,i)=>t.title===title&&t.id===t.subject+'-'+i)));
  const ids=new Set(state.topics.map(t=>t.id));
  state.topics.push(...base.topics.filter(t=>isScholarship(recordExam(t))&&!ids.has(t.id)));
  state.catalogs.iokbsTopics=true;
 }
 if(!state.catalogs.meb2026){const ids=new Set(state.topics.map(t=>t.id));state.topics.push(...mebTopics().filter(t=>!ids.has(t.id)));state.catalogs.meb2026=true;}
 state.coachNets=Array.isArray(state.coachNets)?state.coachNets:[];
 return state;
}
function profileForExam(profile,exam){
 const saved=profile.tracks?.[exam]||{};
 return {...defaultTracks[exam],...saved,...(profile.exam===exam?{target:profile.target,field:profile.field,minutes:profile.minutes}:{})};
}
function changeProfile(profile,values){
 const exam=examKeys.includes(values.exam)?values.exam:'yks';
 const tracks={...structuredClone(defaultTracks),...profile.tracks};
 tracks[profile.exam||'yks']={target:profile.target,field:profile.field,minutes:profile.minutes};
 const active={target:values.target,field:values.field||tracks[exam].field,minutes:values.minutes};
 tracks[exam]=active;
 return {name:values.name,exam,...active,tracks};
}
function inField(subject, field, exam='yks') {
 if(isScholarship(exam))return subject.startsWith(scholarshipPrefix(exam));
 if(subject.startsWith('İOKBS '))return false;
 if(exam==='lgs')return subject.startsWith('LGS ');
 if(subject.startsWith('LGS '))return false;
 if(subject.startsWith('TYT'))return true;
 const names = {sayisal:['Matematik','Geometri','Fizik','Kimya','Biyoloji'],ea:['Matematik','Geometri','Edebiyat','Tarih','Coğrafya'],sozel:['Edebiyat','Tarih','Coğrafya','Felsefe Grubu','Din Kültürü'],dil:['İngilizce']};
 return (names[field]||names.sayisal).some(n=>subject===('AYT '+n)||subject===('YDT '+n));
}
function plan(state, start=day()) {
 const minutes=Number(state.profile.minutes);
 if(!Number.isInteger(minutes)||minutes<30||minutes>600)throw Error('Günlük süre 30–600 dakika arasında olmalı.');
 const exam=state.profile.exam||'yks';
 const pending=state.topics.filter(t=>t.status!==2&&inField(t.subject,state.profile.field,exam)).sort((a,b)=>b.status-a.status);
 const groups=new Map();
 for(const topic of pending){if(!groups.has(topic.subject))groups.set(topic.subject,[]);groups.get(topic.subject).push(topic);}
 const basic=[...groups.keys()].filter(s=>s.startsWith('TYT'));
 const advanced=[...groups.keys()].filter(s=>!s.startsWith('TYT'));
 const order=[];
 for(let i=0;i<Math.max(basic.length,advanced.length);i++){if(basic[i])order.push(basic[i]);if(advanced[i])order.push(advanced[i]);}
 const topics=[];
 for(let i=0;i<Math.max(0,...[...groups.values()].map(a=>a.length));i++)for(const subject of order){const topic=groups.get(subject)[i];if(topic)topics.push(topic);}
 if(!topics.length)throw Error('Plan için tamamlanmamış bir konu ekle.');
 const retained=state.tasks.filter(t=>recordExam(t)!==exam||!t.auto||t.done||t.date<start);
 let cursor=0;
 const result=[];
 for(let d=0;d<7;d++) {
  let remaining=minutes;const date=shift(start,d);
  while(remaining>0) {
   const t=topics[cursor++%topics.length], duration=Math.min(exam!=='yks'?25:45,remaining);
   const title=isScholarship(exam)?t.subject.replace(scholarshipPrefix(exam),'')+' · '+t.title:t.title+' · '+(cursor%2?'Konu çalışması':'Soru çözümü');
   if(!retained.some(x=>recordExam(x)===exam&&x.date===date&&x.title===title))result.push({id:id(),exam,title,subject:t.subject,date,minutes:duration,done:false,auto:true});
   remaining-=duration;
  }
 }
 return [...retained,...result];
}
function validateCounts(correct, wrong, blank, limit) {
 if(![correct,wrong,blank].every(n=>Number.isInteger(n)&&n>=0))throw Error('Soru sayıları sıfır veya pozitif tam sayı olmalı.');
 if(correct+wrong+blank!==limit)throw Error('Doğru, yanlış ve boş toplamı '+limit+' olmalı.');
}
function examRule(type='TYT'){return {total:type==='LGS'?90:type==='TYT'?120:80,divisor:['LGS','IOKBS'].includes(type)?3:4};}
const net = x => x.correct-x.wrong/examRule(x.type).divisor;
function lgsResult(sections){
 if(!Array.isArray(sections)||sections.length!==lgsTests.length)throw Error('Altı LGS dersinin sonuçlarını gir.');
 const result={correct:0,wrong:0,blank:0,sections:[]};
 for(const test of lgsTests){
  const matches=sections.filter(section=>section.subject===test.subject);
  if(matches.length!==1)throw Error('Her LGS dersi bir kez yer almalı.');
  const section=matches[0];
  try{validateCounts(section.correct,section.wrong,section.blank,test.count);}catch{throw Error(test.subject+': doğru, yanlış ve boş toplamı '+test.count+' olmalı.');}
  const clean={subject:test.subject,correct:section.correct,wrong:section.wrong,blank:section.blank};
  result.sections.push(clean);for(const key of ['correct','wrong','blank'])result[key]+=clean[key];
 }
 return result;
}
const dailyQuotes=[
 'Zorlandığın bir sorunun başında verdiğin emek, sonraki soruyu daha iyi anlamanın temelini atar. Bugün öğrenmek için gösterdiğin sabır değerlidir.',
 'Büyük bir hedefe her gün küçük bir yerinden yaklaşabilirsin. Bugün ayırdığın yarım saat de bu yolun gerçek bir parçasıdır.',
 'Bir denemeden sonra eksiklerini görebilmek, bir sonraki çalışmana yön verir. Kendine kızmak yerine bugün düzeltebileceğin tek bir noktayı seç.',
 'Her şeyi aynı gün bitirmek zorunda değilsin. Bugünün işini seç, elinden geldiğince çalış ve yarın devam edebilmek için kendine alan bırak.',
 'Geçmişte zorlandığın ama bugün çözebildiğin bir soruyu hatırla. Öğrenme bazen yavaş görünür; biriken emek zamanla kendini gösterir.',
 'Başlamak için tamamen hazır hissetmeyi beklemene gerek yok. Masaya oturup ilk soruyu okumak, bugünkü yolculuğunun yeterli bir başlangıcı olabilir.',
 'Kendi ilerlemeni görmek için dün neyi bilmediğine, bugün neyi anlayabildiğine bak. Senin yolun, kendi adımlarınla şekillenir.',
 'Bir yanlışın nedenini anlayarak ilerlemek, çalışmana derinlik katar. Bugün çözdüğün kadar, üzerinde düşündüğün sorulara da değer ver.',
 'Yorulduğunda kısa bir mola ver. Dinlenmeye ayırdığın zaman, dikkatini toplamana ve çalışmana daha iyi dönmene yardımcı olabilir.',
 'Bugün planın aksadıysa kalan zamana küçük bir görev sığdırabilirsin. Yeniden başlamak için yarını beklemek zorunda değilsin.',
 'Emek bazen netlerine hemen yansımaz. Bir konuyu biraz daha iyi anlaman, soruya daha sakin yaklaşman ve düzen kurman da ilerlemedir.',
 'Kendine verdiğin küçük sözleri tutarak bir çalışma düzeni kurabilirsin. Bugün tamamlayabileceğin gerçekçi bir hedef seç ve onunla başla.',
 'Bir konuyu ikinci kez çalışmak, ona yeni bir gözle bakma fırsatıdır. Tekrar ettikçe bağlantıları görmen ve bilgiyi kullanman kolaylaşabilir.',
 'Uzak görünen bir hedefi bugünün küçük işlerine böl. Bir paragraf, bir konu özeti, bir yanlışın çözümü: bugün atabileceğin bir adım mutlaka vardır.',
 'Yavaş ilerlediğin günlerde de kendine nazik davran. Devam edebilmek için bazen hızını azaltmak ve programını yeniden düzenlemek gerekir.',
 'Anlamadığın yeri sormak, kaynak değiştirmek veya yeniden denemek öğrenmenin doğal parçalarıdır. Bir konuyu anlayabilmek için kendine farklı yollar aç.',
 'Bugünkü denemeni dikkatle incele. Hangi soruda acele ettiğini ve hangi konuda desteğe ihtiyaç duyduğunu görmek, yarının planını daha anlamlı yapar.',
 'Her gün kusursuz bir program uygulaman gerekmez. Hayatına uyan bir düzen kurmak ve aksadığında yeniden dönmek, sürdürülebilir bir yol açar.',
 'Küçük bir konuyu gerçekten anlamaya ayırdığın zaman değerlidir. Bugünkü çalışmanın sonunda kendine ne öğrendiğini anlatmayı dene.',
 'Hedefini düşünürken bugünkü ihtiyacını da duy. Bazen bir soru daha çözmek, bazen yardım istemek, bazen de dinlenmek doğru sonraki adımdır.',
 'Bugünün sonunda yalnızca kalan işlerine bakma. Çözdüğün soruları, öğrendiğin bilgileri ve yeniden denediğin anları da hatırla; hepsi emeğinin bir parçası.'
];
function dailyQuote(date=day()){
 const index=Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
 return {date,text:dailyQuotes[((index%dailyQuotes.length)+dailyQuotes.length)%dailyQuotes.length]};
}
function timerLeft(timer, now=Date.now()) {return timer.running?Math.max(0,Math.ceil((timer.end-now)/1000)):timer.remaining;}
root.YKS={day,shift,id,subjects,lgsTests,scholarshipGrades,scholarshipExams,isScholarship,gradeLabel,scholarshipPrefix,examLabel,examKeys,initial,upgrade,recordExam,profileForExam,changeProfile,inField,plan,net,examRule,lgsResult,validateCounts,timerLeft,dailyQuote};
})(globalThis);
