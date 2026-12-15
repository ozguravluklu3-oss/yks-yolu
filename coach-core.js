/* Deterministic coaching calculations; placement references are not admission guarantees. */
(function(root){
'use strict';
const fields={SAY:'sayisal',EA:'ea','SÖZ':'sozel','DİL':'dil',TYT:'sayisal'};
const net=row=>row.correct-row.wrong/4;
function history(state,type,scoreType){
 const all=(state.exams||[]).filter(row=>(!row.exam||row.exam==='yks')&&row.type===type&&row.date<=root.YKS.day());
 const unknown=type==='AYT'?all.filter(row=>!row.scoreType):[];
 const rows=all.filter(row=>type!=='AYT'||row.scoreType===scoreType).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 const values=rows.map(row=>({...row,net:net(row)})),recent=values.slice(-3);
 return {rows:values,latest:values.at(-1)||null,average:recent.length?recent.reduce((sum,row)=>sum+row.net,0)/recent.length:null,best:values.length?Math.max(...values.map(row=>row.net)):null,unknown};
}
function comparison(history,range){
 const current=history.latest?.net;
 if(current===undefined||!range)return null;
 return {low:Math.max(0,range.min-current),high:Math.max(0,range.max-current),averageLow:history.average===null?null:Math.max(0,range.min-history.average),averageHigh:history.average===null?null:Math.max(0,range.max-history.average),reached:current>=range.min};
}
function recommendations(state,scoreType){
 const Y=root.YKS,start=Y.shift(Y.day(),-30),field=fields[scoreType];if(!field)return [];
 const relevant=subject=>Y.inField(subject,field,'yks')&&(scoreType!=='TYT'||subject.startsWith('TYT '));
 const questions=(state.questions||[]).filter(row=>(!row.exam||row.exam==='yks')&&row.date>=start&&row.date<=Y.day()&&relevant(row.subject));
 const notes=(state.notes||[]).filter(row=>(!row.exam||row.exam==='yks')&&!row.done&&relevant(row.subject));
 const stats=new Map();
 for(const q of questions){const s=stats.get(q.subject)||{correct:0,wrong:0,blank:0};for(const k of ['correct','wrong','blank'])s[k]+=q[k];stats.set(q.subject,s);}
 const ranked=(state.topics||[]).filter(t=>t.status!==2&&relevant(t.subject)).map(t=>{
  const s=stats.get(t.subject),total=s?s.correct+s.wrong+s.blank:0;
  const direct=notes.filter(n=>n.subject===t.subject&&(n.title+' '+n.question).toLocaleLowerCase('tr').includes(t.title.toLocaleLowerCase('tr'))).length;
  const subjectNotes=notes.filter(n=>n.subject===t.subject).length;
  const reason=[t.status===1?'Bu konuyu çalışmaya başlamışsın.':'Bu konu henüz tamamlanmamış.'];
  if(direct)reason.push('Bu konuyla eşleşen '+direct+' bekleyen yanlış kaydın var.');
  if(total)reason.push('Bu derste son 30 günde '+total+' soruda '+s.wrong+' yanlış ve '+s.blank+' boş kaydettin.');
  else if(subjectNotes)reason.push('Bu derste '+subjectNotes+' bekleyen yanlış kaydın var.');
  else reason.push('Bu ders için yakın tarihli soru performansı kaydı yok; öneri konu durumuna dayanıyor.');
  return {id:t.id,subject:t.subject,title:t.title,reason:reason.join(' '),score:direct*40+Math.min(subjectNotes,5)*4+(total?(s.wrong+s.blank)/total*30:0)+(t.status===1?12:5)};
 }).sort((a,b)=>b.score-a.score||a.subject.localeCompare(b.subject,'tr')||a.id.localeCompare(b.id));
 const used=new Map();return ranked.filter(t=>{const n=used.get(t.subject)||0;if(n>=2)return false;used.set(t.subject,n+1);return true;}).slice(0,6);
}
function netHistory(state,scoreType){
 const rows=(state.coachNets||[]).filter(r=>r.date<=root.YKS.day()).slice().sort((a,b)=>a.recordedAt-b.recordedAt||a.id.localeCompare(b.id));
 return {rows,tyt:rows.at(-1)||null,advanced:rows.filter(r=>r.scoreType===scoreType&&r.advanced!==null).at(-1)||null};
}
function netAdvice(state,scoreType,reference){
 const records=netHistory(state,scoreType),gap=(value,range)=>value===undefined||!range?null:{low:Math.max(0,range.min-value),high:Math.max(0,range.max-value)};
 const tyt=gap(records.tyt?.tyt,reference?.tyt),advanced=scoreType==='TYT'?null:gap(records.advanced?.advanced,reference?.advanced);
 let focus='balanced',message='Hedef programını seçip güncel netlerini kaydet; karşılaştırmayı resmî geçmiş netlerle yapalım.';
 if(scoreType==='TYT'&&tyt){focus='TYT';message=tyt.low>0?'Bu hedef için TYT çalışmalarına ağırlık ver.':'TYT referans alt sınırına ulaştın; yanlışlarını azaltıp bu seviyeyi korumaya çalış.';}
 else if(tyt&&advanced){
  const t=tyt.low/120,a=advanced.low/80;
  if(t===0&&a===0)message='Her iki testte de geçmiş referansın alt sınırındasın veya üzerindesin. Düzenli tekrar ve yanlış analiziyle seviyeni koru.';
  else if(Math.abs(t-a)<.02)message='Test uzunluğuna göre kalan farkların yakın. TYT ve alan çalışmalarını dengeli sürdür.';
  else{focus=t>a?'TYT':scoreType==='DİL'?'YDT':'AYT';message='Test uzunluğuna göre hedef aralığına kalan farkın '+focus+' tarafında daha büyük. Çalışmanda bu tarafa daha fazla yer ayır; diğer testi de düzenli tekrar et.';}
 }else if(reference)message='TYT ve hedefinin puan türüne uygun alan netini tamamlayınca hangi tarafa ağırlık vermen gerektiğini karşılaştırabiliriz.';
 const topics=recommendations(focus==='balanced'?state:{...state,topics:(state.topics||[]).filter(t=>t.subject.startsWith(focus+' '))},scoreType);
 return {records,tyt,advanced,focus,message,topics};
}
const motivationLines=['Bugünkü emeğin, yarın çözeceğin bir sorunun anahtarı olabilir.','Bir netlik ilerleme de ilerlemedir; küçük adımları küçümseme.','Sonucun seni tanımlamaz; bir sonraki çalışma adımını gösterir.','Zorlandığın konu, sabırlı bir tekrarın ardından güçlü yanın olabilir.','Her gün mükemmel olmak zorunda değilsin; yeniden başlamak da bir adımdır.','Hedefine giden yol, bugün yapabileceğin küçük bir çalışmayla ilerler.'];
const motivation=index=>motivationLines[Math.max(0,index)%motivationLines.length];
root.YKSCoachCore={history,comparison,recommendations,fields,netHistory,netAdvice,motivation};
if(typeof module==='object')module.exports=root.YKSCoachCore;
})(globalThis);
