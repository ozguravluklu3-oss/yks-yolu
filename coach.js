/* Koçum: official program lookup and local analysis. Student study data stays on this origin. */
(()=>{
'use strict';
const C=YKSCoachCore,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n===null||n===undefined?'—':new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(n);
let bridge=null,lookups=null,reference=null,loadingCode='',generation=0,draft=false,anchor={programCode:''};
const current=()=>bridge?.getState(),code=()=>current()?.coach?.programCode||'';
const htmlLink=code=>'https://yokatlas.yok.gov.tr/detay/'+code;
async function request(path){const r=await fetch('/api/coach/'+path,{cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.error||'Resmî veriye ulaşılamadı.');return data;}
function status(message){const e=document.querySelector('#coach-status');if(e)e.textContent=message;}
function panel(title,content){return '<section class="card coach-card"><h2>'+title+'</h2>'+content+'</section>';}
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
 return '<div class="heading"><div><p class="eyebrow">HEDEFİNE GÖRE ÇALIŞ</p><h1>Koçum</h1><p class="muted">Hedefini araştır, net gelişimini gör, sıradaki çalışma adımını seç.</p></div></div>'+panel('Üniversite ve bölümünü seç','<form id="coach-target-form"><label for="coach-university-search">Üniversite ara</label><input id="coach-university-search" type="search" autocomplete="off" data-education-suggest="university" placeholder="Üniversite adını yaz"><label for="coach-university">Üniversite</label><select id="coach-university" required disabled><option value="">Liste yükleniyor…</option></select><label for="coach-group-search">Bölüm ara</label><input id="coach-group-search" data-education-suggest="group" type="search" placeholder="Bölüm adını yaz"><label for="coach-group">Bölüm</label><select id="coach-group" required disabled><option value="">Liste yükleniyor…</option></select><button type="button" class="button" id="coach-find">Programları bul</button><label for="coach-program">Program, öğretim dili ve burs seçeneği</label><select id="coach-program" required><option value="">Önce üniversite ve bölümünü seç</option></select><p class="form-hint">Aynı bölümün dil ve burs seçeneklerinin program kodları farklı olabilir.</p><p id="coach-status" role="status" class="form-hint"></p><button type="submit" class="button primary">Hedefimi kaydet</button> <button type="button" class="button" id="coach-refresh">Güncel veriyi getir</button></form>')+'<div id="coach-analysis">'+analysis(state)+'</div>';
}
function refresh(state){const node=document.querySelector('#coach-analysis');if(node){node.innerHTML=analysis(state);if(state.coach?.programCode&&reference?.program.code!==state.coach.programCode)loadReference();}}
function populateTarget(){
 if(draft||reference?.program.code!==code())return;
 const p=reference.program,university=document.querySelector('#coach-university'),group=document.querySelector('#coach-group'),program=document.querySelector('#coach-program');
 if(university)university.value=String(p.universityId);if(group)group.value=String(p.groupId);
 if(program)program.innerHTML='<option value="'+p.code+'">'+esc(p.department+' · '+p.code)+'</option>';
}
async function loadReference(force=false){
 const wanted=code();if(!wanted||(!force&&(loadingCode===wanted||reference?.program.code===wanted)))return;
 const turn=++generation;loadingCode=wanted;status('Resmî program ve net verileri alınıyor…');
 try{const data=await request('program?code='+wanted);if(turn!==generation||code()!==wanted)return;reference=data;refresh(current());populateTarget();status('Hedefin güncel resmî verilerle karşılaştırıldı.');}
 catch(error){if(turn===generation)status(error.message);}
 finally{if(turn===generation)loadingCode='';}
}
function options(select,items,selected){select.innerHTML='<option value="">Seç…</option>'+items.map(item=>'<option value="'+item.id+'" '+(String(selected)===String(item.id)?'selected':'')+'>'+esc(item.name)+'</option>').join('');select.disabled=false;}
const searchText=value=>value.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();
function filterLookup(kind){
 const node=document.querySelector('#coach-'+kind);if(!node||!lookups)return;
 const selected=node.value,search=searchText(document.querySelector('#coach-'+kind+'-search').value),items=kind==='university'?lookups.universities:lookups.groups;
 options(node,items.filter(item=>search.split(/\s+/).every(term=>searchText(item.name).includes(term))||String(item.id)===selected),selected);
}
async function mount(value){
 bridge=value;if(!document.querySelector('#coach-target-form'))return;draft=false;anchor=structuredClone(current().coach||{programCode:''});
 try{lookups ||=await window.YKSTargetSuggestions.lookups();if(!document.querySelector('#coach-target-form'))return;filterLookup('university');filterLookup('group');}
 catch(error){status(error.message);}
 populateTarget();loadReference();
}
document.addEventListener('input',event=>{if(!event.target.closest('#coach-target-form'))return;draft=true;if(event.target.id==='coach-university-search')filterLookup('university');if(event.target.id==='coach-group-search')filterLookup('group');});
document.addEventListener('change',async event=>{
 if(event.target.closest('#coach-target-form')){draft=true;if(['coach-university','coach-group'].includes(event.target.id))document.querySelector('#coach-program').innerHTML='<option value="">Programları bul düğmesine bas</option>';}
 if(event.target.dataset.coachExam){
  const row=current()?.exams.find(r=>r.id===event.target.dataset.coachExam),scoreType=event.target.value;if(!row||!['SAY','EA','SÖZ'].includes(scoreType))return;
  const before=structuredClone(row);if(bridge.mutate(()=>row.scoreType=scoreType,{collection:'exams',id:row.id,before})){refresh(current());bridge.toast('Denemenin puan türü kaydedildi.');}
 }
});
document.addEventListener('click',async event=>{
 if(event.target.id==='coach-refresh'){if(!lookups)await mount(bridge);reference=null;await loadReference(true);return;}
 if(event.target.id!=='coach-find')return;
 const university=document.querySelector('#coach-university').value,group=document.querySelector('#coach-group').value;
 if(!university||!group){status('Üniversite ve bölüm seç.');return;}
 const button=event.target;button.disabled=true;status('Seçimine uygun programlar aranıyor…');
 try{const data=await request('programs?university='+university+'&group='+group),select=document.querySelector('#coach-program');if(!select||document.querySelector('#coach-university').value!==university||document.querySelector('#coach-group').value!==group)return;
  select.innerHTML='<option value="">Program seç…</option>'+data.programs.map(p=>'<option value="'+p.code+'">'+esc(p.department+' · '+p.faculty+' · '+p.language+(p.scholarship?' · '+p.scholarship:'')+' · '+p.code)+'</option>').join('');status(data.programs.length?'Tam programını seçip hedefini kaydet.':'Bu üniversitede seçtiğin bölüm için program bulunamadı.');
 }catch(error){status(error.message);}finally{button.disabled=false;}
});
document.addEventListener('submit',async event=>{
 if(event.target.id!=='coach-target-form')return;event.preventDefault();const programCode=event.target.querySelector('#coach-program').value;
 if(!/^\d{9}$/.test(programCode)){status('Programını seç.');return;}
 if(bridge.mutate(()=>current().coach={programCode},{collection:'coach',id:'main',before:anchor})){anchor={programCode};draft=false;refresh(current());await loadReference();}
});
window.addEventListener('yks-identity',()=>{generation++;reference=null;loadingCode='';draft=false;});
window.YKSCoach={html,mount,refresh,get hasDraft(){return location.hash==='#kocum'&&draft;}};
})();
