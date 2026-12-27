/* Student administration uses fresh server authorization and never stores student data offline. */
(()=>{
'use strict';
const S=YKSSync,Y=YKS,$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={coachNets:'Güncel netler',profile:'Profil ve hedef',tasks:'Görevler',topics:'Konular',questions:'Soru kayıtları',exams:'Denemeler',notes:'Yanlış defteri',sessions:'Odak kayıtları',appearance:'Görünüm',timer:'Sayaç',catalogs:'Konu listesi'};
const sections=[['summary','Özet ve hedef'],['tasks','Görevler'],['topics','Konular'],['results','Soru ve denemeler'],['notes','Yanlış defteri'],['sessions','Odak kayıtları'],['account','Hesap']];
let epoch=0,active=false,mode='students',page=1,query='',exam='all',status='all',selected=null,study=null,revision=0,tab='summary',scope='yks',subject='',draft=false,editing=null,busy=false,polling=false,lastRefresh=0;
let searchTimer=null,pollTimer=null,listRequest=0;
const time=value=>value?new Date(value).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'}):'Henüz çalışma yok';
const number=n=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(n||0);
function root(){return $('#admin-root');}
function addModeTabs(){const tabs=document.querySelector('.admin-main-tabs');if(tabs&&!tabs.querySelector('[data-mode="admins"]'))tabs.insertAdjacentHTML('beforeend','<button data-admin="mode" data-mode="admins" class="'+(mode==='admins'?'active':'')+'">Yöneticiler</button>');}
function setBusy(value){busy=value;root()?.setAttribute('aria-busy',String(value));if(value)message('İşlem yapılıyor…');else if($('#admin-message')?.textContent==='İşlem yapılıyor…')clearMessage();}
function message(text){const el=$('#admin-message');if(el){el.textContent=text;el.hidden=false;}}
function clearMessage(){const el=$('#admin-message');if(el){el.textContent='';el.hidden=true;}}
async function api(path,body){
 const current=epoch;
 const headers=body===undefined?{}:{'Content-Type':'application/json','X-YKS-Request':'1'};const owner=window.YKSCloud?.state.user?.id;if(owner)headers['X-YKS-Owner']=owner;
 const r=await fetch('/api/admin/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers,body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json();if(current!==epoch)throw Object.assign(Error('Ekran değişti.'),{stale:true});
 if(!r.ok){const error=Object.assign(Error(data.error||'İşlem tamamlanamadı.'),{status:r.status});if(r.status===401||r.status===403&&!body?.adminPassword)deny(error.message);throw error;}return data;
}
function deny(text){epoch++;active=false;selected=null;study=null;editing=null;draft=false;setBusy(false);const dialog=$('#admin-edit-dialog');if(dialog?.open)dialog.close();if(root())root().innerHTML='<section class="card admin-access"><h2>Yönetici erişimi gerekli</h2><p>'+esc(text)+'</p><p class="muted">Bu sayfayı yalnızca yönetici yetkisi olan hesaplar açabilir.</p><a href="#ayarlar" class="button">Hesap ayarları</a></section>';window.YKSCloud?.refreshIdentity?.().catch(()=>{});}
function syncLinks(){
 const permitted=window.YKSCloud?.state.user?.admin===1&&!window.YKSCloud?.state.authNeeded;
 document.querySelectorAll('[data-admin-link]').forEach(e=>e.hidden=!permitted);
 const box=$('#account-settings .cloud-actions');if(box&&!box.querySelector('[data-admin-link]')&&permitted)box.insertAdjacentHTML('afterbegin','<a href="#yonetim" class="button primary" data-admin-link>Yönetici paneli</a>');
}
function shell(){
 return '<div class="heading"><div><p class="eyebrow">YÖNETİM</p><h1>Öğrencilerin hazırlık yolculuğu</h1><p class="muted">İlerlemeyi takip et, hedefleri ve çalışma kayıtlarını düzenle.</p></div><button class="button" data-admin="refresh">Yenile</button></div><div class="tabs admin-main-tabs"><button data-admin="mode" data-mode="students" class="'+(mode==='students'?'active':'')+'">Öğrenciler</button><button data-admin="mode" data-mode="audit" class="'+(mode==='audit'?'active':'')+'">İşlem geçmişi</button></div><p id="admin-message" class="notice" role="status" hidden></p><p class="muted admin-refresh" id="admin-refresh-time">Yükleniyor…</p><div id="admin-view"></div>';
}
function stamp(){lastRefresh=Date.now();const el=$('#admin-refresh-time');if(el)el.textContent='Son güncelleme: '+time(lastRefresh)+' · Açık ekranda otomatik güncellenir.';}
function pager(total,limit){return '<div class="admin-pagination"><button class="button" data-admin="prev" '+(page<=1?'disabled':'')+'>Önceki</button><span>'+page+' / '+Math.max(1,Math.ceil(total/limit))+' · '+total+' kayıt</span><button class="button" data-admin="next" '+(page*limit>=total?'disabled':'')+'>Sonraki</button></div>';}
function statsHTML(stats){return '<div class="stats admin-stats">'+[[stats.students,'Öğrenci'],[stats.activeWeek,'Son 7 günde güncellenen'],[stats.suspended,'Dondurulmuş hesap']].map(([v,label])=>'<div class="stat"><strong>'+number(v)+'</strong><p class="muted">'+label+'</p></div>').join('')+'</div>';}
function listShell(){
 $('#admin-view').innerHTML='<div id="admin-stats"></div><section class="card"><div class="admin-filters"><label>Öğrenci ara<input id="admin-search" type="search" maxlength="120" placeholder="Ad veya e-posta" value="'+esc(query)+'"></label><label>Sınav<select id="admin-exam"><option value="all">Tüm sınavlar</option>'+examOptions(exam)+'</select></label><label>Hesap durumu<select id="admin-status">'+[['all','Tümü'],['active','Açık'],['suspended','Dondurulmuş']].map(([v,l])=>'<option value="'+v+'" '+(status===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div><div id="admin-students" aria-live="polite">Öğrenciler yükleniyor…</div></section>';
}
async function loadList(){
 const current=++listRequest,search=new URLSearchParams({q:query,exam,status,page:String(page)}),data=await api('students?'+search);if(current!==listRequest||selected||mode!=='students')return;
 $('#admin-stats').innerHTML=statsHTML(data.stats);
 $('#admin-students').innerHTML=data.students.length?'<div class="admin-students">'+data.students.map(s=>'<article class="admin-student"><div class="row-between"><span class="tag">'+Y.examLabel(s.exam)+'</span><span class="admin-account-state '+(s.suspended?'suspended':'')+'">'+(s.suspended?'Dondurulmuş':'Açık')+'</span></div><h2>'+esc(s.name||'İsimsiz öğrenci')+'</h2><p class="muted admin-email">'+esc(s.email)+'</p><dl><div><dt>Tamamlanan konu</dt><dd>'+s.completedTopics+'</dd></div><div><dt>Son kayıt güncellemesi</dt><dd>'+time(s.lastActivity)+'</dd></div><div><dt>Katılım</dt><dd>'+time(s.createdAt)+'</dd></div></dl><button class="button primary" data-admin="student" data-id="'+esc(s.id)+'">Öğrenciyi aç</button></article>').join('')+'</div>'+pager(data.total,data.limit):'<div class="empty"><h3>Öğrenci bulunamadı</h3><p>Aramanı veya filtrelerini değiştirebilirsin.</p></div>'+pager(data.total,data.limit);stamp();
}
async function loadAdmins(){
 const data=await api('admins');if(mode!=='admins')return;
 $('#admin-view').innerHTML='<section class="card"><div class="card-head"><div><h2>Yönetici hesapları</h2><p class="muted">Yalnızca gerekli kişilere yönetici yetkisi ver.</p></div><span class="tag">'+data.admins.length+' yönetici</span></div><div class="admin-records">'+data.admins.map(a=>'<article class="admin-record"><div><h3>'+esc(a.name||'İsimsiz yönetici')+'</h3><p class="muted">'+esc(a.email)+'</p><small>'+ (a.suspended?'Dondurulmuş':'Aktif') +' · Katılım: '+time(a.createdAt)+'</small></div>'+ (a.id===window.YKSCloud?.state.user?.id?'<span class="tag">Bu hesap</span>':'<button class="button danger" data-admin="demote-admin" data-id="'+esc(a.id)+'" data-expected="'+esc(a.updatedAt)+'">Yetkiyi kaldır</button>')+'</article>').join('')+'</div></section>';stamp();
}
function studentHeader(){
 return '<div class="admin-detail-head"><button class="button" data-admin="back">Öğrencilere dön</button><div><h2>'+esc(study.profile.name||selected.name)+'</h2><p class="muted admin-email">'+esc(selected.email)+'</p></div><span class="tag">'+(selected.suspended?'Hesap dondurulmuş':'Hesap açık')+'</span></div><div class="tabs admin-detail-tabs">'+sections.map(([key,label])=>'<button data-admin="tab" data-tab="'+key+'" class="'+(tab===key?'active':'')+'">'+label+'</button>').join('')+'</div><div id="admin-detail-body"></div>';
}
async function loadStudent(id,force=false){
 const same=selected?.id===id&&study;
 const data=await api('students/'+encodeURIComponent(id)+(same&&!force?'?since='+revision:''));
 if(selected&&selected.id!==id)return;
 if(same&&data.revision<revision)return;
 selected={...data.student,lastActivity:data.lastActivity,openSessions:data.openSessions};
 if(data.state)study=data.state;else if(study){const docs=S.documents(study);for(const r of data.records)docs.set(S.key(r.collection,r.id),r.value);study=S.materialize(docs,study);}
 revision=data.revision;stamp();
 if(!force&&(draft||editing||document.querySelector('dialog[open]')||document.activeElement?.closest('#admin-profile-form,#admin-email-form,#admin-password-form'))){if(data.state||data.records?.length)message('Öğrencide yeni değişiklikler var. Formundaki yazılar korunuyor.');return;}
 paintStudent();
}
function paintStudent(){if(!selected||!study||!$('#admin-view'))return;$('#admin-view').innerHTML=studentHeader();$('#admin-detail-body').innerHTML=detailHTML();}
const basePaintStudent=paintStudent;
paintStudent=()=>{basePaintStudent();if(tab==='account'&&selected?.admin===0)$('#admin-detail-body')?.insertAdjacentHTML('beforeend','<section class="card"><h2>Yönetici yetkisi</h2><p class="muted">Bu hesabı yönetici yaparsan öğrenci paneli ve yönetici paneline erişebilir.</p><button class="button primary" data-admin="promote-admin">Yönetici yap</button></section>');};
function currentRecords(collection){return study[collection].filter(r=>Y.recordExam(r)===scope);}
const examOptions=selected=>Y.examKeys.map(e=>'<option value="'+e+'" '+(selected===e?'selected':'')+'>'+Y.examLabel(e)+'</option>').join('');
function examPicker(){return '<div class="toolbar"><label>Gösterilen hazırlık<select id="admin-scope">'+examOptions(scope)+'</select></label></div>';}
function field(name,label,type,value,extra=''){const id=name==='target'?'student-target':'ad-'+name;return '<label for="'+id+'">'+label+'</label><input id="'+id+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'>';}
function bool(name,label,checked){return '<label class="admin-check"><input name="'+name+'" type="checkbox" '+(checked?'checked':'')+'> '+label+'</label>';}
function profileFields(profile){
 const e=profile.exam;return '<label for="ad-exam">Hazırlandığı sınav</label><select id="ad-exam" name="exam">'+examOptions(e)+'</select>'+field('name','Öğrencinin adı','text',profile.name,'required maxlength="40"')+field('target','Hedefi','text',profile.target,'maxlength="240" data-education-suggest="target" data-education-browse="true"')+'<div id="ad-field-wrap" '+(e!=='yks'?'hidden':'')+'><label for="ad-field">Alanı</label><select id="ad-field" name="field">'+[['sayisal','Sayısal'],['ea','Eşit ağırlık'],['sozel','Sözel'],['dil','Dil']].map(([v,l])=>'<option value="'+v+'" '+(profile.field===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div>'+field('minutes','Günlük çalışma hedefi (dk)','number',profile.minutes,'required min="30" max="600" step="15"');
}
function recordButtons(collection,record){return '<div class="cloud-actions"><button class="button small" data-admin="edit" data-collection="'+collection+'" data-id="'+esc(record.id)+'">Düzenle</button><button class="button small danger" data-admin="remove" data-collection="'+collection+'" data-id="'+esc(record.id)+'">Sil</button></div>';}
function recordList(collection){
 let records=currentRecords(collection).slice().sort((a,b)=>String(b.date||b.review||'').localeCompare(String(a.date||a.review||'')));
 if(collection==='topics'){
  const subjects=[...new Set(records.map(r=>r.subject))];if(!subjects.includes(subject))subject=subjects[0]||'';
  records=records.filter(r=>r.subject===subject);
  return '<label for="admin-subject">Ders</label><select id="admin-subject">'+subjects.map(s=>'<option '+(s===subject?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select>'+recordCards(collection,records);
 }
 return recordCards(collection,records);
}
function recordCards(collection,records){
 if(!records.length)return '<div class="empty"><h3>Henüz kayıt yok</h3><p>Bu hazırlık alanına yeni kayıt ekleyebilirsin.</p></div>';
 return '<div class="admin-records">'+records.map(r=>{
  let description='';
  if(collection==='topics')description=['Başlanmadı','Çalışılıyor','Tamamlandı'][r.status];
  if(collection==='tasks')description=time(r.date+'T12:00:00+03:00')+' · '+r.minutes+' dk · '+(r.done?'Tamamlandı':'Bekliyor');
  if(collection==='sessions')description=time(r.date+'T12:00:00+03:00')+' · '+r.minutes+' dk';
  if(collection==='questions'||collection==='exams')description=time(r.date+'T12:00:00+03:00')+' · '+r.correct+' doğru · '+r.wrong+' yanlış · '+r.blank+' boş'+(collection==='exams'?' · '+number(Y.net(r))+' net':'');
  if(collection==='notes')description=(r.done?'Tekrar edildi':'Tekrar: '+time(r.review+'T12:00:00+03:00'));
  return '<article class="admin-record"><div><p class="muted">'+esc(r.subject||r.type||'Odak çalışması')+'</p><h3>'+esc(r.title||r.subject||'Odak oturumu')+'</h3><p>'+esc(description)+'</p>'+(collection==='notes'?'<p class="admin-note-text">'+esc(r.question||'')+'</p>'+(r.image?'<details><summary>Soru görseli</summary><img class="admin-note-image" src="'+esc(r.image)+'" alt="Soru görseli" loading="lazy"></details>':'')+'<details><summary>Çözüm notu</summary><p class="admin-note-text">'+esc(r.solution||'Çözüm notu yok.')+'</p></details>':'')+'</div>'+recordButtons(collection,r)+'</article>';
 }).join('')+'</div>';
}
function collectionSection(collection){return '<section class="card"><div class="card-head"><h2>'+labels[collection]+'</h2><button class="button primary" data-admin="add" data-collection="'+collection+'">Kayıt ekle</button></div>'+recordList(collection)+'</section>';}
let profileAnchor=null,accountAnchor=null;
function detailHTML(){
 if(tab==='summary'){
  profileAnchor=structuredClone(study);const scoped=Y.recordExam;
  const minutes=study.sessions.reduce((n,r)=>n+r.minutes,0),questions=[...study.questions,...study.exams].reduce((n,r)=>n+r.correct+r.wrong,0),done=study.topics.filter(r=>r.status===2).length;
  return '<div class="stats admin-stats">'+[[number(minutes)+' dk','Toplam odak süresi'],[number(questions),'Çözülen soru'],[number(done),'Tamamlanan konu']].map(([v,l])=>'<div class="stat"><strong>'+v+'</strong><p class="muted">'+l+'</p></div>').join('')+'</div><div class="admin-overview"><section class="card"><h2>Profil ve çalışma hedefi</h2><form id="admin-profile-form">'+profileFields(study.profile)+'<button class="button primary" type="submit">Hedefi ve profili kaydet</button></form></section><section class="card"><h2>Çalışma özeti</h2><dl class="admin-summary"><div><dt>Son kayıt güncellemesi</dt><dd>'+time(selected.lastActivity)+'</dd></div><div><dt>Açık cihaz oturumu</dt><dd>'+selected.openSessions+'</dd></div>'+Y.examKeys.filter(e=>e===study.profile.exam||['yks','lgs'].includes(e)).map(e=>'<div><dt>'+Y.examLabel(e)+' tamamlanan görev</dt><dd>'+study.tasks.filter(r=>scoped(r)===e&&r.done).length+' / '+study.tasks.filter(r=>scoped(r)===e).length+'</dd></div>').join('')+'<div><dt>Yanlış defterindeki soru</dt><dd>'+study.notes.length+'</dd></div></dl><p class="muted">Kayıt değişiklikleri öğrencinin açık cihazlarına eşitlenir. Öğrenci aynı alanı değiştirirse güncel kayıtları tekrar incelemen istenir.</p><button class="button" data-admin="student-audit">Bu öğrencinin işlem geçmişi</button></section></div>';
 }
 if(tab==='account'){accountAnchor=structuredClone(selected);return '<div class="admin-overview"><section class="card"><h2>Hesap bilgileri</h2><p>'+esc(selected.email)+'</p><p class="muted">Katılım: '+time(selected.createdAt)+'</p><form id="admin-email-form">'+field('email','E-posta adresi','email',selected.email,'required maxlength="254" autocomplete="off"')+'<p class="form-hint">Adres değiştiğinde öğrencinin mevcut oturumları kapanır.</p><button class="button" type="submit">E-postayı güncelle</button></form></section><section class="card"><h2>Yeni parola belirle</h2><form id="admin-password-form">'+field('password','Öğrencinin yeni parolası','password','','required minlength="6" maxlength="128" autocomplete="new-password"')+field('adminPassword','Kendi yönetici parolan','password','','required maxlength="128" autocomplete="current-password"')+'<p class="form-hint">Öğrencinin tüm oturumları kapanır. Eski kurtarma kodu geçersizleşir; öğrenci giriş yaptıktan sonra yeni kod oluşturabilir.</p><button class="button primary" type="submit">Parolayı değiştir</button></form></section><section class="card"><h2>Hesap erişimi</h2><p>'+ (selected.suspended?'Öğrencinin hesabı dondurulmuş. Giriş yapabilmesi için hesabı yeniden aç.':'Hesabı dondurduğunda açık oturumları kapanır ve yeniden giriş yapamaz. Çalışma kayıtları korunur.')+'</p><button class="button '+(selected.suspended?'primary':'danger')+'" data-admin="suspend" data-value="'+(selected.suspended?0:1)+'" data-expected="'+esc(selected.updatedAt)+'">'+(selected.suspended?'Hesabı yeniden aç':'Hesabı dondur')+'</button></section></div>';}
 return examPicker()+(tab==='results'?collectionSection('questions')+collectionSection('exams'):collectionSection(tab));
}
function auditText(entry){if(entry.action==='admin.role')return entry.details?.admin?'YÃ¶netici yetkisi verildi':'YÃ¶netici yetkisi kaldÄ±rÄ±ldÄ±';
 const names={'student.email':'E-posta adresi değiştirildi','student.password':'Parola yenilendi; oturumlar kapatıldı','student.suspend':'Hesap donduruldu','student.restore':'Hesap yeniden açıldı','student.records':'Çalışma kayıtları düzenlendi'};
 return (names[entry.action]||'Yönetici işlemi')+(entry.action==='student.records'?' · '+entry.details.count+' kayıt · '+entry.details.collections.map(c=>labels[c]||c).join(', '):'');
}
let auditStudent='';
async function loadAudit(){const data=await api('audit?'+new URLSearchParams({page:String(page),...(auditStudent?{student:auditStudent}:{})}));if(mode!=='audit')return;$('#admin-view').innerHTML='<section class="card"><div class="card-head"><h2>Yönetici işlem geçmişi</h2>'+(auditStudent?'<button class="button" data-admin="all-audit">Tüm işlemler</button>':'')+'</div><p class="muted">Kim, hangi öğrenci için, ne zaman değişiklik yaptı. Parolalar geçmişe kaydedilmez.</p>'+(data.entries.length?'<div class="admin-audit">'+data.entries.map(e=>'<article><time>'+time(e.created_at)+'</time><div><strong>'+esc(auditText(e))+'</strong><p>'+esc(e.target_label)+'</p><small class="muted">İşlemi yapan: '+esc(e.actor_name)+'</small></div></article>').join('')+'</div>':'<div class="empty"><p>Henüz yönetici işlemi yok.</p></div>')+pager(data.total,data.limit)+'</section>';stamp();}
function editor(){let el=$('#admin-edit-dialog');if(!el){el=document.createElement('dialog');el.id='admin-edit-dialog';el.setAttribute('aria-labelledby','admin-edit-title');document.body.appendChild(el);el.addEventListener('cancel',()=>{editing=null;draft=false;});}return el;}
function closeEditor(){if(editor().open)editor().close();editing=null;draft=false;paintStudent();}
function subjectSelect(selectedSubject,e){const subjects=Object.keys(Y.subjects).filter(s=>Y.recordExam({subject:s})===e);if(selectedSubject&&!subjects.includes(selectedSubject))subjects.push(selectedSubject);return '<label for="ad-subject">Ders</label><select id="ad-subject" name="subject">'+subjects.map(s=>'<option '+(s===selectedSubject?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select>';}
function lgsFields(record){return '<div class="admin-lgs-tests">'+Y.lgsTests.map((test,i)=>{const existing=record.sections?.find(s=>s.subject===test.subject)||{correct:0,wrong:0};return '<fieldset><legend>'+esc(test.subject.replace('LGS ',''))+' · '+test.count+' soru</legend><div class="form-grid">'+field('correct-'+i,'Doğru','number',existing.correct,'required min="0" max="'+test.count+'" step="1"')+field('wrong-'+i,'Yanlış','number',existing.wrong,'required min="0" max="'+test.count+'" step="1"')+'</div></fieldset>';}).join('')+'</div>';}
function examCountFields(type,record){return type==='LGS'?lgsFields(record):'<div class="form-grid three">'+[['correct','Doğru'],['wrong','Yanlış'],['blank','Boş']].map(([k,l])=>'<div>'+field(k,l,'number',record[k]??(k==='blank'?Y.examRule(type).total:0),'required min="0" max="120" step="1"'+(k==='blank'?' readonly':''))+'</div>').join('')+'</div><p class="form-hint">Toplam: '+Y.examRule(type).total+' soru.</p>';}
function openEditor(collection,id){
 const source=id?study[collection].find(r=>r.id===id):null;if(id&&!source)return;
 const e=source?Y.recordExam(source):scope,record=source||{id:crypto.randomUUID(),exam:e,date:Y.day(),review:Y.shift(Y.day(),3),minutes:25,done:false,status:0,auto:false};
 editing={collection,record:structuredClone(record),before:source?structuredClone(source):null,studentId:selected.id};draft=false;
 let html='';
 if(['tasks','topics','exams','notes'].includes(collection))html+=field('title','Başlık','text',record.title||'','required maxlength="120"');
 if(['tasks','topics','questions','notes'].includes(collection))html+=subjectSelect(record.subject||'',e);
 if(['tasks','exams','questions','sessions'].includes(collection))html+=field('date','Tarih','date',record.date,'required');
 if(['tasks','sessions'].includes(collection))html+=field('minutes','Süre (dk)','number',record.minutes,'required min="1" max="600" step="1"');
 if(['tasks','notes'].includes(collection))html+=bool('done',collection==='notes'?'Tekrar edildi':'Tamamlandı',record.done);
 if(collection==='topics')html+='<label for="ad-status">Durum</label><select id="ad-status" name="status">'+['Başlanmadı','Çalışılıyor','Tamamlandı'].map((s,i)=>'<option value="'+i+'" '+(record.status===i?'selected':'')+'>'+s+'</option>').join('')+'</select>';
 if(collection==='questions')html+='<div class="form-grid three">'+[['correct','Doğru'],['wrong','Yanlış'],['blank','Boş']].map(([k,l])=>'<div>'+field(k,l,'number',record[k]||0,'required min="0" max="1000" step="1"')+'</div>').join('')+'</div>';
 if(collection==='exams'){const type=record.type||(Y.isScholarship(e)?'IOKBS':e==='lgs'?'LGS':'TYT');html+='<label for="ad-type">Deneme türü</label><select id="ad-type" name="type">'+(Y.isScholarship(e)?['IOKBS']:['TYT','AYT','YDT','LGS']).map(t=>'<option '+(type===t?'selected':'')+'>'+t+'</option>').join('')+'</select><div id="admin-exam-counts">'+examCountFields(type,record)+'</div>';}
 if(collection==='notes')html+='<label for="ad-question">Soru veya kaynak notu</label><textarea id="ad-question" name="question" maxlength="3000">'+esc(record.question||'')+'</textarea><label for="ad-solution">Çözüm notu</label><textarea id="ad-solution" name="solution" maxlength="3000">'+esc(record.solution||'')+'</textarea>'+field('review','Tekrar tarihi','date',record.review,'required')+YKSPhoto.html('ad-image')+(record.image?'<img class="admin-note-image" src="'+esc(record.image)+'" alt="Mevcut soru görseli">'+bool('removeImage','Mevcut görseli kaldır',false):'');
 const el=editor();el.innerHTML='<form id="admin-record-form"><div class="dialog-top"><h2 id="admin-edit-title">'+labels[collection]+(source?' · Düzenle':' · Yeni kayıt')+'</h2><button type="button" class="icon-button" data-admin="close-editor" aria-label="Pencereyi kapat">×</button></div>'+html+'<p id="admin-editor-error" class="error" role="alert"></p><div class="dialog-actions"><button type="button" class="button" data-admin="close-editor">Vazgeç</button><button class="button primary" type="submit">Kaydet</button></div></form>';el.showModal();
}
async function changeRecords(changes,title){
 if(!changes.length){message('Değiştirilecek yeni bilgi yok.');return false;}
 const id=selected.id;
 if(!await YKSConfirm.ask({title,message:(study.profile.name||selected.name)+' için yaptığın değişiklik kaydedilecek ve öğrencinin cihazlarına yansıyacak.',acceptLabel:'Değişikliği kaydet'}))return false;
 const operation={id:crypto.randomUUID(),changes};await api('students/'+encodeURIComponent(id)+'/changes',operation);draft=false;editing=null;editor().close();await loadStudent(id,true);message('Değişiklik kaydedildi ve öğrenciye eşitlendi.');return true;
}
async function errorMessage(error){if(error.stale)return;if(error.status===409){message('Öğrenci veya başka bir yönetici aynı alanı değiştirdi. Yazdıkların korunuyor; güncel bilgiyi açıp karşılaştır.');if(selected)await loadStudent(selected.id).catch(()=>{});}else message(error.message);const box=$('#admin-editor-error');if(box&&editor().open)box.textContent=error.message;}
async function navigate(confirm=true){if(confirm&&draft&&!await YKSConfirm.ask({title:'Kaydedilmemiş değişiklikler bırakılsın mı?',message:'Bu formdaki değişiklikler kaydedilmedi.',acceptLabel:'Kaydetmeden devam et'}))return false;draft=false;return true;}
async function refresh(){if(polling||busy||!active||!root()||document.hidden||location.hash!=='#yonetim')return;polling=true;try{if(mode==='audit')await loadAudit();else if(selected)await loadStudent(selected.id);else await loadList();}catch(e){await errorMessage(e);}finally{polling=false;}}
const baseRefresh=refresh;
refresh=async()=>{if(mode==='admins'){addModeTabs();if(!$('#admin-view'))root().insertAdjacentHTML('beforeend','<div id="admin-view"></div>');if(polling||busy||!active||!root()||document.hidden||location.hash!=='#yonetim')return;polling=true;try{await loadAdmins();}catch(e){await errorMessage(e);}finally{polling=false;}return;}return baseRefresh();};
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-admin]');if(!button||busy)return;const action=button.dataset.admin;
 try{
  clearMessage();
  if(action==='promote-admin'){
   if(!selected||selected.admin!==0)return;
   if(!await YKSConfirm.ask({title:'YÃ¶netici yapÄ±lsÄ±n mÄ±?',message:'Bu hesap yÃ¶netici panelindeki tÃ¼m Ã¶ÄŸrenci yÃ¶netim iÅŸlemlerine eriÅŸebilecek.',acceptLabel:'YÃ¶netici yap'}))return;
   setBusy(true);await api('admins/'+encodeURIComponent(selected.id)+'/role',{admin:1,expectedUpdatedAt:selected.updatedAt});message('Hesap yÃ¶netici yapÄ±ldÄ±.');selected=null;study=null;mode='admins';root().innerHTML=shell();addModeTabs();await refresh();return;
  }
  if(action==='demote-admin'){
   if(!await YKSConfirm.ask({title:'YÃ¶netici yetkisi kaldÄ±rÄ±lsÄ±n mÄ±?',message:'Bu hesap artÄ±k yÃ¶netici paneline eriÅŸemeyecek. HesabÄ±n Ã§alÄ±ÅŸma kayÄ±tlarÄ± korunur.',acceptLabel:'Yetkiyi kaldÄ±r',danger:true}))return;
   setBusy(true);await api('admins/'+encodeURIComponent(button.dataset.id)+'/role',{admin:0,expectedUpdatedAt:button.dataset.expected});message('YÃ¶netici yetkisi kaldÄ±rÄ±ldÄ±.');await loadAdmins();return;
  }
  if(action==='refresh'){if(!await navigate())return;await refresh();return;}
  if(action==='mode'){if(!await navigate())return;mode=button.dataset.mode;selected=null;study=null;page=1;auditStudent='';root().innerHTML=shell();if(mode==='students')listShell();await refresh();return;}
  if(action==='student'){if(!await navigate())return;selected={id:button.dataset.id};study=null;tab='summary';await loadStudent(selected.id,true);scope=study.profile.exam;paintStudent();return;}
  if(action==='back'){if(!await navigate())return;selected=null;study=null;page=1;listShell();await refresh();return;}
  if(action==='tab'){if(!await navigate())return;tab=button.dataset.tab;paintStudent();return;}
  if(action==='prev'||action==='next'){page+=action==='next'?1:-1;await refresh();return;}
  if(action==='student-audit'){auditStudent=selected.id;selected=null;study=null;mode='audit';page=1;root().innerHTML=shell();await refresh();return;}
  if(action==='all-audit'){auditStudent='';page=1;await refresh();return;}
  if(action==='edit'||action==='add'){openEditor(button.dataset.collection,button.dataset.id);return;}
  if(action==='close-editor'){closeEditor();return;}
  if(action==='remove'){
   const collection=button.dataset.collection,record=study[collection].find(r=>r.id===button.dataset.id);if(!record)return;
   const before=structuredClone(record),id=selected.id;
   if(!await YKSConfirm.ask({title:'Öğrencinin kaydı silinsin mi?',message:'“'+(record.title||record.subject||'Odak oturumu')+'” kaydı öğrencinin tüm cihazlarından kaldırılacak.',acceptLabel:'Kaydı sil',danger:true}))return;
   setBusy(true);await api('students/'+encodeURIComponent(id)+'/changes',{id:crypto.randomUUID(),changes:[{collection,id:record.id,before,after:null}]});await loadStudent(id,true);message('Kayıt silindi.');return;
  }
  if(action==='suspend'){
   const suspended=Number(button.dataset.value),id=selected.id,expectedUpdatedAt=button.dataset.expected;
   if(!await YKSConfirm.ask({title:suspended?'Öğrencinin hesabı dondurulsun mu?':'Öğrencinin hesabı açılsın mı?',message:suspended?'Açık cihaz oturumları kapatılır. Hesap yeniden açılana kadar öğrenci giriş yapamaz. Çalışma kayıtları korunur.':'Öğrenci mevcut parolasıyla yeniden giriş yapabilecek.',acceptLabel:suspended?'Hesabı dondur':'Hesabı aç',danger:!!suspended}))return;
   setBusy(true);await api('students/'+encodeURIComponent(id)+'/suspension',{suspended,expectedUpdatedAt});draft=false;await loadStudent(id,true);message(suspended?'Hesap donduruldu.':'Hesap yeniden açıldı.');return;
  }
 }catch(error){await errorMessage(error);}finally{setBusy(false);}
});
document.addEventListener('input',event=>{
 const el=event.target;
 if(el.id==='admin-search'){query=el.value;page=1;clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadList().catch(errorMessage),300);return;}
 if(el.closest('#admin-profile-form,#admin-email-form,#admin-password-form,#admin-record-form'))draft=true;
 if(editing?.collection==='exams'&&['ad-correct','ad-wrong'].includes(el.id)){const form=$('#admin-record-form');if(form.elements.type.value!=='LGS')form.elements.blank.value=Y.examRule(form.elements.type.value).total-Number(form.elements.correct.value)-Number(form.elements.wrong.value);}
});
document.addEventListener('change',async event=>{
 const el=event.target;
 if(['admin-exam','admin-status'].includes(el.id)){exam=$('#admin-exam').value;status=$('#admin-status').value;page=1;await loadList().catch(errorMessage);}
 if(el.id==='admin-scope'){scope=el.value;subject='';paintStudent();}
 if(el.id==='admin-subject'){subject=el.value;$('#admin-detail-body').innerHTML=detailHTML();}
 if(el.id==='ad-type'&&editing?.collection==='exams')$('#admin-exam-counts').innerHTML=examCountFields(el.value,editing.record.type===el.value?editing.record:{});
 if(el.id==='ad-exam'&&profileAnchor){const values=Y.profileForExam(profileAnchor.profile,el.value),form=$('#admin-profile-form');form.elements.target.value=values.target;form.elements.field.value=values.field;form.elements.minutes.value=values.minutes;$('#ad-field-wrap').hidden=el.value!=='yks';draft=true;}
});
document.addEventListener('submit',async event=>{
 const form=event.target;if(!['admin-profile-form','admin-record-form','admin-email-form','admin-password-form'].includes(form.id))return;event.preventDefault();if(busy||!selected)return;clearMessage();setBusy(true);const submit=form.querySelector('[type=submit]');submit.disabled=true;const fd=new FormData(form),get=n=>String(fd.get(n)||'').trim(),num=n=>Number(fd.get(n));
 try{
  if(form.id==='admin-profile-form'){
   const after=structuredClone(profileAnchor);after.profile=Y.changeProfile(profileAnchor.profile,{exam:get('exam'),name:get('name'),target:get('target'),field:get('field'),minutes:num('minutes')});
   if(after.profile.exam!==profileAnchor.profile.exam){after.timer={...after.timer,running:false,end:null,mode:'focus',remaining:after.timer.focus*60,exam:after.profile.exam};}
   await changeRecords(S.diff(profileAnchor,after),'Öğrencinin profili güncellensin mi?');
  }else if(form.id==='admin-record-form'){
   const current=editing;if(!current||current.studentId!==selected.id)throw Error('Öğrenci kaydını yeniden aç.');
   const {collection,before}=current;let record={...current.record};
   if(['tasks','topics','exams','notes'].includes(collection))record.title=get('title');
   if(['tasks','topics','questions','notes'].includes(collection)){record.subject=get('subject');record.exam=Y.recordExam({subject:record.subject});}
   if(['tasks','exams','questions','sessions'].includes(collection))record.date=get('date');
   if(['tasks','sessions'].includes(collection))record.minutes=num('minutes');
   if(['tasks','notes'].includes(collection))record.done=fd.has('done');
   if(collection==='topics')record.status=num('status');
   if(collection==='questions'||collection==='exams'){
    if(collection==='exams'){record.type=get('type');record.exam=record.type==='IOKBS'?(Y.isScholarship(current.record.exam)?current.record.exam:scope):record.type==='LGS'?'lgs':'yks';}
    if(record.type==='LGS'&&collection==='exams'){
     const result=Y.lgsResult(Y.lgsTests.map((test,i)=>({subject:test.subject,correct:num('correct-'+i),wrong:num('wrong-'+i),blank:test.count-num('correct-'+i)-num('wrong-'+i)})));Object.assign(record,result);
    }else{record.correct=num('correct');record.wrong=num('wrong');record.blank=num('blank');delete record.sections;Y.validateCounts(record.correct,record.wrong,record.blank,collection==='exams'?Y.examRule(record.type).total:record.correct+record.wrong+record.blank);if(collection==='exams'&&record.correct+record.wrong+record.blank!==Y.examRule(record.type).total)throw Error('Doğru, yanlış ve boş toplamı denemenin soru sayısına eşit olmalı.');}
   }
   if(collection==='notes'){
    record.question=get('question');record.solution=get('solution');record.review=get('review');if(fd.has('removeImage'))record.image='';
    const image=await YKSPhoto.get(form.elements.image);if(image)record.image=image;
    if(editing!==current||selected?.id!==current.studentId)return;
    if(!record.question&&!record.image)throw Error('Bir soru notu veya görsel ekle.');
   }
   // New records only receive fields belonging to their collection.
   const keys={topics:['id','exam','title','subject','status'],tasks:['id','exam','title','subject','date','minutes','done','auto'],questions:['id','exam','subject','date','correct','wrong','blank'],exams:['id','exam','title','type','date','correct','wrong','blank','sections'],notes:['id','exam','title','subject','question','solution','review','image','done'],sessions:['id','exam','date','minutes']}[collection];record=Object.fromEntries(Object.entries(record).filter(([k])=>keys.includes(k)));
   await changeRecords([{collection,id:record.id,before,after:record}],(before?'Öğrencinin kaydı güncellensin mi?':'Öğrenciye yeni kayıt eklensin mi?'));
  }else{
   const password=form.id==='admin-password-form',id=selected.id,expectedUpdatedAt=accountAnchor.updatedAt;
   if(!await YKSConfirm.ask({title:password?'Öğrencinin parolası değiştirilsin mi?':'Öğrencinin e-postası değiştirilsin mi?',message:'Öğrencinin açık oturumları kapanacak. Yeni giriş bilgilerini öğrenciyle paylaşman gerekecek.',acceptLabel:password?'Parolayı değiştir':'E-postayı değiştir'}))return;
   await api('students/'+encodeURIComponent(id)+'/'+(password?'password':'email'),password?{password:String(fd.get('password')),adminPassword:String(fd.get('adminPassword')),expectedUpdatedAt}:{email:get('email'),expectedUpdatedAt});form.reset();draft=false;await loadStudent(id,true);message(password?'Yeni parola kaydedildi. Öğrenci yeni parolasıyla giriş yapabilir.':'E-posta adresi güncellendi.');
  }
 }catch(error){await errorMessage(error);}finally{setBusy(false);submit.disabled=false;}
});
window.addEventListener('yks-identity',syncLinks);
window.addEventListener('hashchange',()=>{if(location.hash!=='#yonetim'){epoch++;active=false;selected=null;study=null;editing=null;draft=false;const el=$('#admin-edit-dialog');if(el?.open)el.close();}});
window.YKSAdmin={html:()=>'<div id="admin-root" aria-live="polite"><p>Yönetici yetkisi kontrol ediliyor…</p></div>',get hasDraft(){return active&&draft;},async mount(){
 epoch++;active=true;selected=null;study=null;editing=null;draft=false;mode='students';page=1;query='';exam='all';status='all';polling=false;setBusy(false);
 if(location.origin===window.YKS_CLOUD?.legacyOrigin){active=false;root().innerHTML='<section class="card"><h2>Hesaplı sürümün yönetici paneli</h2><p>Öğrencilerini yönetmek için hesabınla ana adreste giriş yap.</p><a class="button primary" href="'+esc(window.YKS_CLOUD.origin)+'/yks-yolu/#yonetim">Yönetici panelini aç</a></section>';return;}
 root().innerHTML=shell();addModeTabs();listShell();syncLinks();await refresh();clearInterval(pollTimer);pollTimer=setInterval(refresh,15000);
},syncLinks,reset(){epoch++;active=false;selected=null;study=null;editing=null;draft=false;const el=$('#admin-edit-dialog');if(el?.open)el.close();if(root())root().innerHTML='<p>Hesap kontrol ediliyor…</p>';syncLinks();}};
})();
