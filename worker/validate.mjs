import '../sync-core.js';
import '../curriculum-data.js';
import '../core.js';
const S=globalThis.YKSSync;
 const allowed={topics:['id','exam','title','subject','status','source'],tasks:['id','exam','title','subject','date','minutes','done','auto'],exams:['id','exam','title','type','date','correct','wrong','blank','sections','scoreType'],questions:['id','exam','subject','date','correct','wrong','blank'],notes:['id','exam','title','subject','question','solution','review','image','done'],sessions:['id','exam','date','minutes'],coachNets:['id','date','recordedAt','tyt','advanced','scoreType'],coach:['programCode'],profile:['name','exam','tracks'],appearance:['theme','largeText','highContrast','colorVision','reminderTime','notifications','examDate'],timer:['focus','break','mode','remaining','end','running','exam'],catalogs:['lgs','iokbs','iokbsTopics','meb2026']};
function safe(value,depth=0){if(depth>8)throw Error('Kayıt çok karmaşık.');if(value&&typeof value==='object'){for(const [k,v] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(k))throw Error('Geçersiz alan.');safe(v,depth+1);}}else if(typeof value==='number'&&!Number.isFinite(value))throw Error('Geçersiz sayı.');}
export function validateDocument(c,id,value){
 if(value===null){if(S.singles.includes(c))throw Error('Ayarlar silinemez.');return;}
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!allowed[c].includes(k)))throw Error('Geçersiz kayıt alanı.');
 if(c==='coach'&&(typeof value.programCode!=='string'||value.programCode!==''&&!/^\d{9}$/.test(value.programCode)))throw Error('Geçersiz Koçum hedefi.');
 if(c==='exams'&&value.scoreType!==undefined&&(value.type!=='AYT'||!['SAY','EA','SÖZ'].includes(value.scoreType)))throw Error('Geçersiz AYT puan türü.');
 safe(value);if(S.arrays.includes(c)&&value.id!==id)throw Error('Kayıt kimliği uyuşmuyor.');
 if(c==='coachNets'&&(!['SAY','EA','SÖZ','DİL','TYT'].includes(value.scoreType)||!/^\d{4}-\d{2}-\d{2}$/.test(value.date)||!Number.isSafeInteger(value.recordedAt)||value.recordedAt<0||typeof value.tyt!=='number'||value.tyt< -30||value.tyt>120||value.advanced!==null&&(typeof value.advanced!=='number'||value.advanced< -20||value.advanced>80)||value.scoreType==='TYT'&&value.advanced!==null))throw Error('Geçersiz güncel net kaydı.');
 const strings={topics:['title','subject'],tasks:['title','subject','date'],exams:['title','type','date'],questions:['subject','date'],notes:['title','subject','question','review'],sessions:['date']}[c]||[];
 for(const k of strings)if(typeof value[k]!=='string'||k!=='question'&&!value[k].trim())throw Error('Kayıt alanları eksik veya geçersiz.');
 if(['tasks','notes'].includes(c)&&typeof value.done!=='boolean')throw Error('Kayıt durumu eksik.');
 if(['tasks','sessions'].includes(c)&&(!Number.isInteger(value.minutes)||value.minutes<1||value.minutes>600))throw Error('Süre 1–600 dakika olmalı.');
 if(['questions','exams'].includes(c)){
  const Y=globalThis.YKS;if(c==='exams'&&!['TYT','AYT','YDT','LGS','IOKBS'].includes(value.type))throw Error('Geçersiz deneme türü.');
  const total=value.correct+value.wrong+value.blank;Y.validateCounts(value.correct,value.wrong,value.blank,c==='exams'?Y.examRule(value.type).total:total);
  if(total>100000)throw Error('Soru sayısı çok büyük.');
  if(c==='exams'&&total!==Y.examRule(value.type).total)throw Error('Deneme toplamı soru sayısına eşit olmalı.');
  if(c==='questions'&&total<1)throw Error('En az bir soru kaydet.');
  if(c==='exams'&&value.type==='LGS'){const result=Y.lgsResult(value.sections);if(['correct','wrong','blank'].some(k=>result[k]!==value[k]))throw Error('Ders toplamları deneme sonucuyla uyuşmuyor.');}
 }
 for(const [k,v] of Object.entries(value)){if(typeof v==='string'&&v.length>(k==='image'?560000:12000))throw Error('Metin veya görsel çok büyük.');}
 if(value.exam&&!globalThis.YKS.examKeys.includes(value.exam))throw Error('Geçersiz sınav.');
 if(['topics','tasks','questions','notes'].includes(c)&&value.exam&&(globalThis.YKS.isScholarship(value.exam)||globalThis.YKS.isScholarship(globalThis.YKS.recordExam({subject:value.subject})))&&!globalThis.YKS.inField(value.subject,'sayisal',value.exam))throw Error('Ders ile bursluluk sınıfı uyuşmuyor.');
 if(c==='exams'&&(value.type==='IOKBS')!==globalThis.YKS.isScholarship(value.exam))throw Error('Deneme türü ile sınıf uyuşmuyor.');
 if(c==='profile'){
  if(typeof value.name!=='string'||value.name.length>40||!globalThis.YKS.examKeys.includes(value.exam))throw Error('Geçersiz profil.');
  if(!value.tracks||!value.tracks.yks||!value.tracks.lgs||!value.tracks[value.exam]||Object.keys(value.tracks).some(k=>!globalThis.YKS.examKeys.includes(k)))throw Error('Geçersiz hedefler.');
  for(const e of Object.keys(value.tracks)){const t=value.tracks[e];if(!t||Object.keys(t).some(k=>!['target','field','minutes'].includes(k))||typeof t.target!=='string'||t.target.length>240||!['sayisal','ea','sozel','dil'].includes(t.field)||!Number.isInteger(t.minutes)||t.minutes<30||t.minutes>600)throw Error('Geçersiz çalışma hedefi.');}
 }
 if(c==='appearance'&&!['violet','ocean','forest','sunset','coffee','night'].includes(value.theme))throw Error('Geçersiz tema.');
 if(c==='topics'&&![0,1,2].includes(value.status))throw Error('Geçersiz konu durumu.');
 if(c==='topics'&&value.source!==undefined&&(typeof value.source!=='string'||!/^https:\/\/(?:ttkb|mufredat|tymm)\.meb\.gov\.tr\//.test(value.source)))throw Error('Geçersiz konu kaynağı.');
 for(const k of ['correct','wrong','blank','minutes','focus','break','remaining'])if(k in value&&(!Number.isFinite(value[k])||value[k]<0||value[k]>100000))throw Error('Geçersiz süre veya sonuç.');
 if(c==='timer'&&(!['focus','break'].includes(value.mode)||typeof value.running!=='boolean'||value.focus<1||value.focus>180||value.break<1||value.break>60||value.end!==null&&(!Number.isFinite(value.end)||value.end<0)))throw Error('Geçersiz sayaç.');
 for(const k of ['done','auto'])if(k in value&&typeof value[k]!=='boolean')throw Error('Geçersiz durum.');
 for(const k of ['date','review'])if(k in value&&!/^\d{4}-\d{2}-\d{2}$/.test(value[k]))throw Error('Geçersiz tarih.');
 if(c==='notes'&&value.image){
  if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value.image))throw Error('Geçersiz görsel.');
  const [header,encoded]=value.image.split(','),bytes=Uint8Array.from(atob(encoded),x=>x.charCodeAt(0));
  if(bytes.length>409600||!(header.includes('png')&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78||header.includes('jpeg')&&bytes[0]===255&&bytes[1]===216||header.includes('webp')&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'))throw Error('Görsel biçimi okunamadı.');
 }
 if(JSON.stringify(value).length>800000)throw Error('Kayıt çok büyük.');
}
export function validateOperation(op){
 if(!op||!/^[\w-]{16,80}$/.test(op.id)||!Array.isArray(op.changes)||op.changes.length<1||op.changes.length>1024)throw Error('Geçersiz değişiklik.');
 const seen=new Set();for(const c of op.changes){if(!c||!Object.hasOwn(allowed,c.collection)||typeof c.id!=='string'||!c.id.length||c.id.length>250||S.singles.includes(c.collection)&&c.id!=='main')throw Error('Geçersiz kayıt.');const k=S.key(c.collection,c.id);if(seen.has(k))throw Error('Tekrarlanan kayıt.');seen.add(k);validateDocument(c.collection,c.id,c.before);validateDocument(c.collection,c.id,c.after);}
}
