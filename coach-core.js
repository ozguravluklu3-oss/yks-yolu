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
root.YKSCoachCore={history,comparison,recommendations,fields};
if(typeof module==='object')module.exports=root.YKSCoachCore;
})(globalThis);
