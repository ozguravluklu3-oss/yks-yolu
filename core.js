/* YKS Yolu: tarayıcıdan bağımsız veri ve hesaplama kuralları. */
(function(root) {
'use strict';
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
'YDT İngilizce':['Kelime bilgisi','Dil bilgisi','Cümle tamamlama','Çeviri','Paragraf ve okuduğunu anlama']
};
function initial() {
 return {version:1,profile:{name:'',target:'',field:'sayisal',minutes:180},appearance:{theme:'violet'},topics:Object.entries(subjects).flatMap(([subject,topics])=>topics.map((title,i)=>({id:subject+'-'+i,subject,title,status:0}))),tasks:[],exams:[],questions:[],notes:[],sessions:[],timer:{focus:25,break:5,mode:'focus',remaining:1500,end:null,running:false},created:day()};
}
function inField(subject, field) {
 if(subject.startsWith('TYT'))return true;
 const names = {sayisal:['Matematik','Geometri','Fizik','Kimya','Biyoloji'],ea:['Matematik','Geometri','Edebiyat','Tarih','Coğrafya'],sozel:['Edebiyat','Tarih','Coğrafya','Felsefe Grubu','Din Kültürü'],dil:['İngilizce']};
 return (names[field]||names.sayisal).some(n=>subject===('AYT '+n)||subject===('YDT '+n));
}
function plan(state, start=day()) {
 const minutes=Number(state.profile.minutes);
 if(!Number.isInteger(minutes)||minutes<30||minutes>600)throw Error('Günlük süre 30–600 dakika arasında olmalı.');
 const pending=state.topics.filter(t=>t.status!==2&&inField(t.subject,state.profile.field)).sort((a,b)=>b.status-a.status);
 const groups=new Map();
 for(const topic of pending){if(!groups.has(topic.subject))groups.set(topic.subject,[]);groups.get(topic.subject).push(topic);}
 const basic=[...groups.keys()].filter(s=>s.startsWith('TYT'));
 const advanced=[...groups.keys()].filter(s=>!s.startsWith('TYT'));
 const order=[];
 for(let i=0;i<Math.max(basic.length,advanced.length);i++){if(basic[i])order.push(basic[i]);if(advanced[i])order.push(advanced[i]);}
 const topics=[];
 for(let i=0;i<Math.max(0,...[...groups.values()].map(a=>a.length));i++)for(const subject of order){const topic=groups.get(subject)[i];if(topic)topics.push(topic);}
 if(!topics.length)throw Error('Plan için tamamlanmamış bir konu ekle.');
 const retained=state.tasks.filter(t=>!t.auto||t.done||t.date<start);
 let cursor=0;
 const result=[];
 for(let d=0;d<7;d++) {
  let remaining=minutes;const date=shift(start,d);
  while(remaining>0) {
   const t=topics[cursor++%topics.length], duration=Math.min(45,remaining);
   const title=t.title+' · '+(cursor%2?'Konu çalışması':'Soru çözümü');
   if(!retained.some(x=>x.date===date&&x.title===title))result.push({id:id(),title,subject:t.subject,date,minutes:duration,done:false,auto:true});
   remaining-=duration;
  }
 }
 return [...retained,...result];
}
function validateCounts(correct, wrong, blank, limit) {
 if(![correct,wrong,blank].every(n=>Number.isInteger(n)&&n>=0))throw Error('Soru sayıları sıfır veya pozitif tam sayı olmalı.');
 if(correct+wrong+blank!==limit)throw Error('Doğru, yanlış ve boş toplamı '+limit+' olmalı.');
}
const net = x => x.correct-x.wrong/4;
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
root.YKS={day,shift,id,subjects,initial,inField,plan,net,validateCounts,timerLeft,dailyQuote};
})(globalThis);
