/* Koçum: official program lookup and local analysis. Student study data stays on this origin. */
(()=>{
'use strict';
const C=YKSCoachCore,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n===null||n===undefined?'—':new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(n);
let bridge=null,lookups=null,reference=null,loadingCode='',generation=0,draft=false,netDraft=false,anchor={programCode:''};
const current=()=>bridge?.getState(),code=()=>current()?.coach?.programCode||'';
const htmlLink=code=>'https://yokatlas.yok.gov.tr/detay/'+code;
async function request(path){const r=await fetch('/api/coach/'+path,{cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.error||'Resmî veriye ulaşılamadı.');return data;}
function status(message){const e=document.querySelector('#coach-status');if(e)e.textContent=message;}
function resolveChoice(value,items,selectedId){
 const fold=s=>String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim(),query=fold(value);
 if(!query)return null;
 const selected=items.find(item=>String(item.id)===selectedId&&fold(item.name)===query);if(selected)return selected;
 const exact=items.filter(item=>fold(item.name)===query);if(exact.length)return exact.length===1?exact[0]:null;
 const matches=items.filter(item=>query.split(/\s+/).every(term=>fold(item.name).includes(term)));
 return matches.length===1?matches[0]:null;
}
function panel(title,content){return '<section class="card coach-card"><h2>'+title+'</h2>'+content+'</section>';}
const scoreType=state=>reference?.program.code===state.coach?.programCode?reference.program.scoreType:({sayisal:'SAY',ea:'EA',sozel:'SÖZ',dil:'DİL'}[state.profile.field]||'SAY');
function netForm(state){
 const type=scoreType(state),saved=C.netHistory(state,type);
 return panel('Güncel netlerim','<p>Deneme ayrıntısı girmeden şu anki netlerini yaz. Her kaydın saklanır ve hedefinle karşılaştırılır.</p><form id="coach-net-form"><label for="coach-net-type">Alan netimin puan türü</label><select id="coach-net-type" name="scoreType">'+[['SAY','Sayısal · AYT'],['EA','Eşit ağırlık · AYT'],['SÖZ','Sözel · AYT'],['DİL','Dil · YDT'],['TYT','Yalnız TYT']].map(([v,l])=>'<option value="'+v+'" '+(v===type?'selected':'')+'>'+l+'</option>').join('')+'</select><div class="coach-net-inputs"><div><label for="coach-net-tyt">Güncel TYT netim</label><input id="coach-net-tyt" name="tyt" type="number" inputmode="decimal" min="-30" max="120" step="any" required placeholder="Örn. 65,5" value="'+esc(saved.tyt?.tyt??'')+'"></div><div id="coach-net-advanced-wrap" '+(type==='TYT'?'hidden':'')+'><label for="coach-net-advanced">Güncel '+(type==='DİL'?'YDT':'AYT')+' netim</label><input id="coach-net-advanced" name="advanced" type="number" inputmode="decimal" min="-20" max="80" step="any" '+(type==='TYT'?'disabled':'required')+' placeholder="Örn. 35,25" value="'+esc(saved.advanced?.advanced??'')+'"></div></div><p class="form-hint">TYT en fazla 120, alan neti en fazla 80 olabilir. Alan netini seçtiğin puan türüne göre yaz.</p><p id="coach-net-error" role="alert"></p><button type="submit" class="button primary">Netlerimi kaydet ve tavsiyemi gör</button></form>');
}
function netResult(state){
 const type=scoreType(state),ref=reference?.program.code===state.coach?.programCode?reference.reference:null,a=C.netAdvice(state,type,ref),target=reference?.program.code===state.coach?.programCode?reference.program:null;
 const metric=(name,value,range,gap)=>'<div><h3>'+name+'</h3><p>Güncel netin: <strong>'+fmt(value)+'</strong></p><p>Geçmiş yerleşen aralığı: <strong>'+(range?fmt(range.min)+'–'+fmt(range.max):'Veri yok')+'</strong></p><p>'+(gap?(gap.low>0?'Alt sınıra '+fmt(gap.low)+', üst sınıra '+fmt(gap.high)+' net daha.':'Alt sınıra ulaştın. Üst sınıra kalan fark: '+fmt(gap.high)+' net.'):'Karşılaştırma için güncel net ve hedef verisi gerekiyor.')+'</p></div>';
 return (target?'<p><strong>'+esc(target.university)+' · '+esc(target.department)+'</strong></p>':'<p>Üniversite ve program hedefini kaydettiğinde kalan net farkını burada görebilirsin.</p>')+'<div class="coach-net-inputs">'+metric('TYT',a.records.tyt?.tyt,ref?.tyt,a.tyt)+(type==='TYT'?'':metric(type==='DİL'?'YDT':'AYT · '+type,a.records.advanced?.advanced,ref?.advanced,a.advanced))+'</div><h3>Çalışma tavsiyen</h3><p>'+esc(a.message)+'</p>'+(a.topics.length?'<ol class="coach-priorities">'+a.topics.map(t=>'<li><strong>'+esc(t.subject)+' · '+esc(t.title)+'</strong><p>'+esc(t.reason)+'</p></li>').join('')+'</ol>':'<p>Ders önceliği için eksik konu ve yanlış kayıtlarını güncel tut.</p>')+'<p class="form-hint">Bu farklar geçmiş yerleşen sonuçlarına dayanır; kesin kazanma neti değildir. Yalnızca toplam netten hangi derste hata yaptığın çıkarılamaz.</p><p class="coach-motivation">'+esc(C.motivation((state.coachNets||[]).length-1))+'</p>';
}
function netHistoryHTML(state){const rows=C.netHistory(state,scoreType(state)).rows;return rows.length?'<details class="coach-net-history"><summary>Girdiğim tüm netler ('+rows.length+')</summary><div class="table-wrap"><table><thead><tr><th>Tarih</th><th>Alan</th><th>TYT</th><th>AYT/YDT</th></tr></thead><tbody>'+rows.slice().reverse().map(r=>'<tr><td>'+esc(r.date)+'</td><td>'+esc(r.scoreType)+'</td><td>'+fmt(r.tyt)+'</td><td>'+fmt(r.advanced)+'</td></tr>').join('')+'</tbody></table></div></details>':'';}
function showNetAdvice(){
 let dialog=document.querySelector('#coach-advice-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='coach-advice-dialog';dialog.className='coach-advice-dialog';dialog.setAttribute('aria-labelledby','coach-advice-title');document.body.append(dialog);}
 dialog.innerHTML='<div class="row-between"><h2 id="coach-advice-title">Netlerin ve sıradaki adımın</h2><button type="button" class="button" data-coach-close-advice aria-label="Tavsiye ekranını kapat">Kapat</button></div><div id="coach-advice-body">'+netResult(current())+'</div>';dialog.showModal();dialog.querySelector('button').focus();
}
function historyHTML(state,type,scoreType,range){
 const history=C.history(state,type,scoreType),gap=C.comparison(history,range);
 const name=type==='AYT'?'AYT · '+scoreType:type;
 let message=!range?'Bu test için resmî net referansı bulunamadı.':!history.latest?'Karşılaştırmak için bu türde bir deneme kaydet.':gap.low>0?'Son denemene göre geçmiş referans aralığına ulaşmak için yaklaşık '+fmt(gap.low)+'–'+fmt(gap.high)+' net farkın var.':'Son denemen geçmiş referans aralığının alt sınırında veya üzerinde. Üst sınıra kalan fark: '+fmt(gap.high)+' net.';
 if(gap&&history.average!==null)message+=' Son '+Math.min(3,history.rows.length)+' deneme ortalamana göre fark: '+fmt(gap.averageLow)+'–'+fmt(gap.averageHigh)+' net.';
 let output='<h3>'+name+'</h3><dl class="coach-metrics"><div><dt>Geçmiş yerleşen referans aralığı</dt><dd>'+ (range?fmt(range.min)+'–'+fmt(range.max):'Veri yok')+'</dd></div><div><dt>Son denemen</dt><dd>'+fmt(history.latest?.net)+' net</dd></div><div><dt>Son 3 deneme ortalaması</dt><dd>'+fmt(history.average)+' net</dd></div><div><dt>En iyi denemen</dt><dd>'+fmt(history.best)+' net</dd></div></dl><p class="notice">'+message+'</p>';
 if(history.rows.length){
  const max=type==='TYT'?120:80;
  output+='<div class="coach-trend" role="img" aria-label="'+name+' son 10 deneme netleri"><span class="muted">Son 10 denemen</span>'+history.rows.slice(-10).map(row=>'<div><span>'+esc(row.date)+'</span><progress max="'+max+'" value="'+Math.max(0,row.net)+'" aria-label="'+esc(row.date)+' neti"></progress><strong>'+fmt(row.net)+'</strong></div>').join('')+'</div>';
  output+='<details><summary>Tüm '+history.rows.length+' denemeyi gör</summary><div class="table-wrap"><table><thead><tr><th>Tarih</th><th>Deneme</th><th>Net</th></tr></thead><tbody>'+history.rows.slice().reverse().map(row=>'<tr><td>'+esc(row.date)+'</td><td>'+esc(row.title)+'</td><td>'+fmt(row.net)+'</td></tr>').join('')+'</tbody></table></div></details>';
 }
 if(history.unknown.length)output+='<details class="coach-unknown"><summary>Puan türü belirtilmemiş '+history.unknown.length+' AYT denemesi</summary><p class="muted">Bu kayıtları doğru alanla etiketledikten sonra karşılaştırmaya katabiliriz.</p>'+history.unknown.map(row=>'<label>'+esc(row.date)+' · '+esc(row.title)+'<select data-coach-exam="'+esc(row.id)+'"><option value="">Puan türünü seç</option>'+['SAY','EA','SÖZ'].map(t=>'<option>'+t+'</option>').join('')+'</select></label>').join('')+'</details>';
 return panel(name+' net gelişimin',output);
}
function analysis(state){
 if(!state.coach?.programCode)return panel('Hedefini belirle','<p>Üniversiteni ve bölümünü seçerek başlayalım. Kayıtlı hedefin: '+esc(state.profile.target||'Henüz yazılmadı')+'.</p>');
 if(!reference||reference.program.code!==state.coach.programCode)return panel('Hedef araştırılıyor','<p>Programın güncel bilgileri için internet bağlantısı gerekiyor. Deneme geçmişin ve kayıtların korunuyor.</p>');
 const {program:p,reference:r,checkedAt}=reference,type=p.scoreType==='TYT'?null:p.scoreType==='DİL'?'YDT':'AYT';
 let output=panel('Üniversite ve bölüm hedefin','<h3>'+esc(p.university)+'</h3><p>'+esc(p.department)+' · '+esc(p.faculty)+'</p><p>'+esc(p.scoreType)+' · '+esc(p.language)+' · Program kodu '+esc(p.code)+'</p><dl class="coach-metrics"><div><dt>Taban başarı sırası ('+esc(p.year)+')</dt><dd>'+fmt(p.rank)+'</dd></div><div><dt>Taban puan ('+esc(p.year)+')</dt><dd>'+fmt(p.score)+'</dd></div></dl><p class="muted">Net verisi yılları: '+(r.years.map(y=>y.year).join(', ')||'Yayımlanmış net verisi bulunamadı')+'. Sorgu zamanı: '+esc(new Date(checkedAt).toLocaleString('tr-TR'))+'.</p><a class="text-link" href="'+htmlLink(p.code)+'" target="_blank" rel="noopener noreferrer">YÖK Atlas’ta programı aç</a><p class="form-hint">Referanslar son yerleşen adayların geçmiş sonuçlarıdır. OBP, sınavın güçlüğü, sıralama ve kontenjan değişir; bu aralık kesin kazanma sınırı değildir.</p>');
 output+=historyHTML(state,'TYT',p.scoreType,r.tyt);
 if(type)output+=historyHTML(state,type,p.scoreType,r.advanced);
 output+=panel('Yıllara göre resmî net referansları',r.years.length?'<div class="table-wrap"><table><thead><tr><th>Yıl</th><th>TYT</th>'+(type?'<th>'+type+'</th>':'')+'<th>OBP</th></tr></thead><tbody>'+r.years.map(y=>'<tr><td>'+y.year+'</td><td>'+fmt(y.tyt)+'</td>'+(type?'<td>'+fmt(y.advanced)+'</td>':'')+'<td>'+fmt(y.obp)+'</td></tr>').join('')+'</tbody></table></div>':'<p>Resmî net verisi yok. Tahminî net üretmiyoruz.</p>');
 const recommendations=C.recommendations(state,p.scoreType);
 output+=panel('Önce hangi konulara çalışmalısın?','<p class="muted">Öneriler, hedefinin puan türü, konu durumların, son 30 günlük soru kayıtların ve bekleyen yanlışların üzerinden hazırlanır. Toplam deneme netinden ders veya konu hatası çıkarılmaz.</p>'+(recommendations.length?'<ol class="coach-priorities">'+recommendations.map(t=>'<li><strong>'+esc(t.subject)+' · '+esc(t.title)+'</strong><p>'+esc(t.reason)+'</p></li>').join('')+'</ol>':'<p>Önceliklendirilecek eksik konu yok. Konu durumlarını ve soru kayıtlarını güncel tut.</p>')+'<a class="button" href="#konular">Konu takibine git</a> <a class="button" href="#takip">Deneme ekle</a>');
 return output;
}
function html(state){
 if(state.profile.exam!=='yks')return '<div class="heading"><div><h1>Koçum</h1><p class="muted">Üniversite ve bölüm hedefine giden yol.</p></div></div>'+panel('YKS hedefinle devam et','<p>Üniversite karşılaştırması YKS denemelerini kullanır. Ayarlar’dan YKS hazırlığını seçerek Koçum’u açabilirsin.</p><a class="button primary" href="#ayarlar">Sınav ayarlarını aç</a>');
 return '<div class="heading"><div><p class="eyebrow">HEDEFİNE GÖRE ÇALIŞ</p><h1>Koçum</h1><p class="muted">Hedefini araştır, net gelişimini gör, sıradaki çalışma adımını seç.</p></div></div>'+panel('Üniversite ve bölümünü seç','<form id="coach-target-form"><label for="coach-university-search">Üniversite</label><div class="coach-picker"><input id="coach-university-search" type="search" autocomplete="off" required data-education-suggest="university" data-education-browse="true" placeholder="Üniversite yaz veya listeden seç"><span aria-hidden="true">⌄</span></div><input id="coach-university" type="hidden" disabled><label for="coach-group-search">Bölüm</label><div class="coach-picker"><input id="coach-group-search" data-education-suggest="group" data-education-browse="true" required type="search" placeholder="Bölüm yaz veya listeden seç"><span aria-hidden="true">⌄</span></div><input id="coach-group" type="hidden" disabled><button type="button" class="button" id="coach-find">Programları bul</button><label for="coach-program">Program, öğretim dili ve burs seçeneği</label><select id="coach-program" required><option value="">Önce üniversite ve bölümünü seç</option></select><p class="form-hint">Aynı bölümün dil ve burs seçeneklerinin program kodları farklı olabilir.</p><p id="coach-status" role="status" class="form-hint"></p><button type="submit" class="button primary">Hedefimi kaydet</button> <button type="button" class="button" id="coach-refresh">Güncel veriyi getir</button></form>')+'<div id="coach-net-entry">'+netForm(state)+'</div><div id="coach-net-summary">'+panel('Hedefe ne kadar kaldı?',netResult(state)+netHistoryHTML(state))+'</div><div id="coach-analysis">'+analysis(state)+'</div>';
}
function refresh(state){const advice=document.querySelector('#coach-advice-dialog[open] #coach-advice-body');if(advice)advice.innerHTML=netResult(state);const summary=document.querySelector('#coach-net-summary');if(summary)summary.innerHTML=panel('Hedefe ne kadar kaldı?',netResult(state)+netHistoryHTML(state));const entry=document.querySelector('#coach-net-entry');if(entry&&!netDraft)entry.innerHTML=netForm(state);const node=document.querySelector('#coach-analysis');if(node){node.innerHTML=analysis(state);if(state.coach?.programCode&&reference?.program.code!==state.coach.programCode)loadReference();}}
function populateTarget(){
 if(draft||reference?.program.code!==code())return;
 const p=reference.program,university=document.querySelector('#coach-university'),group=document.querySelector('#coach-group'),program=document.querySelector('#coach-program');
 if(university)university.value=String(p.universityId);if(group)group.value=String(p.groupId);
 const universityText=document.querySelector('#coach-university-search'),groupText=document.querySelector('#coach-group-search');
 if(universityText)universityText.value=p.university;if(groupText)groupText.value=lookups?.groups.find(g=>g.id===p.groupId)?.name||p.department;
 if(program)program.innerHTML='<option value="'+p.code+'">'+esc(p.department+' · '+p.code)+'</option>';
}
async function loadReference(force=false){
 const wanted=code();if(!wanted||(!force&&(loadingCode===wanted||reference?.program.code===wanted)))return;
 const turn=++generation;loadingCode=wanted;status('Resmî program ve net verileri alınıyor…');
 try{const data=await request('program?code='+wanted);if(turn!==generation||code()!==wanted)return;reference=data;refresh(current());populateTarget();status('Hedefin güncel resmî verilerle karşılaştırıldı.');}
 catch(error){if(turn===generation)status(error.message);}
 finally{if(turn===generation)loadingCode='';}
}
async function mount(value){
 bridge=value;if(!document.querySelector('#coach-target-form'))return;draft=false;netDraft=false;anchor=structuredClone(current().coach||{programCode:''});
 try{lookups ||=await window.YKSTargetSuggestions.lookups();if(!document.querySelector('#coach-target-form'))return;document.querySelector('#coach-university').disabled=false;document.querySelector('#coach-group').disabled=false;}
 catch(error){status(error.message);}
 populateTarget();loadReference();
}
document.addEventListener('input',event=>{if(event.target.closest('#coach-net-form')){netDraft=true;return;}if(!event.target.closest('#coach-target-form'))return;draft=true;const kind=event.target.id==='coach-university-search'?'university':event.target.id==='coach-group-search'?'group':null;if(kind){document.querySelector('#coach-'+kind).value='';document.querySelector('#coach-program').innerHTML='<option value="">Programları bul düğmesine bas</option>';}});
document.addEventListener('change',async event=>{
 if(event.target.id==='coach-net-type'){
  netDraft=true;const type=event.target.value,wrap=document.querySelector('#coach-net-advanced-wrap'),input=document.querySelector('#coach-net-advanced');wrap.hidden=type==='TYT';input.disabled=type==='TYT';input.required=type!=='TYT';wrap.querySelector('label').textContent='Güncel '+(type==='DİL'?'YDT':'AYT')+' netim';input.value=C.netHistory(current(),type).advanced?.advanced??'';
 }
 if(event.target.closest('#coach-target-form')){draft=true;if(['coach-university','coach-group'].includes(event.target.id))document.querySelector('#coach-program').innerHTML='<option value="">Programları bul düğmesine bas</option>';}
 if(event.target.dataset.coachExam){
  const row=current()?.exams.find(r=>r.id===event.target.dataset.coachExam),scoreType=event.target.value;if(!row||!['SAY','EA','SÖZ'].includes(scoreType))return;
  const before=structuredClone(row);if(bridge.mutate(()=>row.scoreType=scoreType,{collection:'exams',id:row.id,before})){refresh(current());bridge.toast('Denemenin puan türü kaydedildi.');}
 }
});
document.addEventListener('click',async event=>{
 if(event.target.closest('[data-coach-close-advice]')){event.target.closest('dialog').close();return;}
 if(event.target.id==='coach-refresh'){if(!lookups)await mount(bridge);reference=null;await loadReference(true);return;}
 if(event.target.id!=='coach-find')return;
 const button=event.target,form=button.closest('form'),universityInput=form.querySelector('#coach-university-search'),groupInput=form.querySelector('#coach-group-search'),select=form.querySelector('#coach-program');
 let universityText=universityInput.value,groupText=groupInput.value;
 const unchanged=()=>form.isConnected&&universityInput.value===universityText&&groupInput.value===groupText;
 button.disabled=true;button.setAttribute('aria-busy','true');select.innerHTML='<option value="">Programlar aranıyor…</option>';status('Seçimine uygun programlar aranıyor…');
 try{
  lookups ||=await window.YKSTargetSuggestions.lookups();if(!unchanged())return;
  const university=resolveChoice(universityText,lookups.universities,form.querySelector('#coach-university').value),group=resolveChoice(groupText,lookups.groups,form.querySelector('#coach-group').value);
  if(!university||!group){
   const input=!university?universityInput:groupInput;
   select.innerHTML='<option value="">Önce üniversite ve bölümünü seç</option>';
   status(!university?'Üniversite adını tamamla veya açılan listeden üniversiteni seç.':'Bölüm adını tamamla veya açılan listeden bölümünü seç.');input.focus();input.scrollIntoView({block:'center',behavior:'smooth'});return;
  }
  form.querySelector('#coach-university').value=String(university.id);form.querySelector('#coach-group').value=String(group.id);
  universityInput.value=universityText=university.name;groupInput.value=groupText=group.name;
  const data=await request('programs?university='+university.id+'&group='+group.id);if(!unchanged())return;
  select.innerHTML='<option value="">'+(data.programs.length?'Program seç…':'Bu seçim için program bulunamadı')+'</option>'+data.programs.map(p=>'<option value="'+p.code+'">'+esc(p.department+' · '+p.faculty+' · '+p.language+(p.scholarship?' · '+p.scholarship:'')+' · '+p.code)+'</option>').join('');status(data.programs.length?data.programs.length+' program bulundu. Dil ve burs seçeneğini seçip hedefini kaydet.':'Bu üniversitede seçtiğin bölüm için program bulunamadı. Üniversite veya bölüm seçimini değiştirebilirsin.');
  if(data.programs.length){select.focus();select.scrollIntoView({block:'center',behavior:'smooth'});}
 }catch(error){if(unchanged()){select.innerHTML='<option value="">Arama tamamlanamadı; tekrar deneyebilirsin</option>';status(error.message);}}finally{button.disabled=false;button.removeAttribute('aria-busy');}
});
document.addEventListener('submit',async event=>{
 if(event.target.id==='coach-net-form'){
  event.preventDefault();const form=event.target,fd=new FormData(form),type=String(fd.get('scoreType')),tyt=Number(fd.get('tyt')),advanced=type==='TYT'?null:Number(fd.get('advanced')),error=form.querySelector('#coach-net-error');
  if(!form.checkValidity()||!Number.isFinite(tyt)||tyt< -30||tyt>120||advanced!==null&&(!Number.isFinite(advanced)||advanced< -20||advanced>80)){error.textContent='TYT netini -30–120, alan netini -20–80 arasında yaz.';return;}
  const entry={id:crypto.randomUUID(),date:YKS.day(),recordedAt:Date.now(),tyt,advanced,scoreType:type};
  if(bridge.mutate(()=>{current().coachNets||=[];current().coachNets.push(entry);})){netDraft=false;refresh(current());showNetAdvice();bridge.toast('Güncel netlerin kaydedildi.');}return;
 }
 if(event.target.id!=='coach-target-form')return;event.preventDefault();const programCode=event.target.querySelector('#coach-program').value;
 if(!/^\d{9}$/.test(programCode)){status('Programını seç.');return;}
 if(bridge.mutate(()=>current().coach={programCode},{collection:'coach',id:'main',before:anchor})){anchor={programCode};draft=false;refresh(current());await loadReference();}
});
window.addEventListener('yks-identity',()=>{generation++;reference=null;loadingCode='';draft=false;netDraft=false;document.querySelector('#coach-advice-dialog')?.close();});
window.addEventListener('hashchange',()=>document.querySelector('#coach-advice-dialog')?.close());
window.YKSCoach={html,mount,refresh,get hasDraft(){return location.hash==='#kocum'&&(draft||netDraft);}};
})();
