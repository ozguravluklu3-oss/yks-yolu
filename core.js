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
for(const exam of scholarshipExams){
 const grade=exam.slice(6),middle=['5','6','7'].includes(grade),lower=middle||['8','hazirlik'].includes(grade);
 const courses=lower?['Türkçe','Matematik','Fen Bilimleri',middle?'Sosyal Bilgiler':'T.C. İnkılap Tarihi ve Atatürkçülük','Din Kültürü ve Ahlak Bilgisi']:['Türk Dili ve Edebiyatı','Matematik','Fizik','Kimya','Biyoloji','Tarih','Coğrafya','Din Kültürü ve Ahlak Bilgisi'];
 for(const course of courses)subjects[scholarshipPrefix(exam)+course]=['Konu çalışması','Soru çözümü','Yanlışları tekrar et'];
}
const defaultTracks={yks:{target:'',field:'sayisal',minutes:180},lgs:{target:'',field:'sayisal',minutes:90},...Object.fromEntries(scholarshipExams.map(exam=>[exam,{target:'',field:'sayisal',minutes:90}]))};
const examKeys=Object.keys(defaultTracks);
function initial() {
 return {version:1,catalogs:{lgs:true,iokbs:true},profile:{name:'',exam:'yks',...defaultTracks.yks,tracks:structuredClone(defaultTracks)},appearance:{theme:'violet'},topics:Object.entries(subjects).flatMap(([subject,topics])=>topics.map((title,i)=>({id:subject+'-'+i,subject,title,status:0}))),tasks:[],exams:[],questions:[],notes:[],sessions:[],timer:{focus:25,break:5,mode:'focus',remaining:1500,end:null,running:false,exam:'yks'},created:day()};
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
