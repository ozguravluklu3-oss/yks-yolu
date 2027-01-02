/* YKS Yolu — bağımlılıksız, tarayıcıda çalışan ilk sürüm. */
'use strict';
/* Tema uyumlu, klavye erişimli uygulama onayları. */
(()=>{
 'use strict';
 const dialog=document.querySelector('#confirm-dialog');
 let pending=null;
 function ask({title,message,acceptLabel='Onayla',danger=false}){
  if(pending)return Promise.resolve(false);
  return new Promise(resolve=>{
   pending={resolve,focus:document.activeElement};
   document.querySelector('#confirm-title').textContent=title;
   document.querySelector('#confirm-description').textContent=message;
   const accept=document.querySelector('#confirm-accept');
   accept.textContent=acceptLabel;
   accept.className='button '+(danger?'danger':'primary');
   dialog.returnValue='cancel';
   dialog.showModal();
   document.querySelector('#confirm-cancel').focus();
  });
 }
 function finish(accepted){
  if(!pending)return;
  const current=pending;pending=null;
  if(current.focus?.isConnected)current.focus.focus({preventScroll:true});
  current.resolve(accepted);
 }
 function close(accepted){
  if(dialog.open)dialog.close(accepted?'confirm':'cancel');
  finish(accepted);
 }
 function cancel(){close(false);}
 dialog.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();close(event.submitter?.value==='confirm');
 });
 dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const buttons=[...dialog.querySelectorAll('button:not([disabled])')];
  const first=buttons[0],last=buttons[buttons.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 });
 dialog.addEventListener('cancel',event=>{event.preventDefault();cancel();});
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const rect=dialog.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)cancel();
 });
 dialog.addEventListener('close',()=>{
  if(!dialog.open)finish(dialog.returnValue==='confirm');
 });
 window.YKSConfirm={ask,cancel};
})();


const $=s=>document.querySelector(s), Y=YKS, KEY='yks-yolu-v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// The nested curriculum is the normal view. Add ?topics=classic only for the legacy flat list.
const compactTopicsPreview=new URLSearchParams(location.search).get('topics')!=='classic';
let state=Y.initial(), storageError=false;
try {const stored=localStorage.getItem(KEY);if(stored)state=Y.upgrade(JSON.parse(stored));}catch(e){storageError=true;}
let openSubject='';
let page='panel',topicExam='TYT',topicSearch='',topicStatus='all',examFilter='TYT',planDate=Y.day(),noteFilter='all',modalKind='',lastFocus=null,modalExam='yks';
let profileDrafts={},profileBase=null,profileDirty=false,remoteRenderPending=false;
const inputAnchors=new WeakMap();
function compactTopicIds(){
 const ids=new Set();
 for(const [subject,topics] of Object.entries(Y.subjects||{}))for(let i=0;i<topics.length;i++)ids.add(subject+(subject.startsWith('İOKBS ')?'-iokbs-topics-':'-')+i);
 return ids;
}
function visibleTopics(){
 if(!compactTopicsPreview)return state.topics.filter(topic=>!isSubtopicRecord(topic));
 const ids=compactTopicIds();
 return state.topics.filter(topic=>ids.has(topic.id)||isSubtopicRecord(topic)||(!topic.id.startsWith('meb-2026-')&&topic.subject in (Y.subjects||{})));
}
function planState(){return compactTopicsPreview?{...state,topics:studyTopics()}:state;}
const titles={panel:'Öğrenci paneli',plan:'Çalışma planım',konular:'Konu takibi',takip:'Soru & denemeler',yanlislar:'Yanlış defterim',odak:'Odaklanma',ayarlar:'Hedefim ve ayarlar',kocum:'Koçum',yonetim:'Yönetici paneli'};
const fieldNames={sayisal:'Sayısal',ea:'Eşit ağırlık',sozel:'Sözel',dil:'Dil'};
const themes={
 violet:{name:'Mor',description:'Sakin ve tanıdık',color:'#615bcd',background:'#f3f1ff'},
 ocean:{name:'Koyu Okyanus',description:'Derin mavi tonlar',color:'#7ab8f5',background:'#10283f'},
 forest:{name:'Orman',description:'Doğadan bir nefes',color:'#167453',background:'#e8f5ed'},
 sunset:{name:'Gün batımı',description:'Sıcak ve enerjik',color:'#b94932',background:'#fff0e8'},
 coffee:{name:'Koyu Kahve',description:'Sıcak ve sakin tonlar',color:'#dba873',background:'#2a1d17'},
 night:{name:'Gece',description:'Tam siyah görünüm',color:'#ffffff',background:'#000000'}
};
let initialThemePending=true;
function applyTheme(){
 if(window.YKSCloud?.state.ready)initialThemePending=false;
 const selected=initialThemePending&&window.YKSAppearance?window.YKSAppearance.theme:state.appearance?.theme;
 const theme=themes[selected]?selected:'violet';
 window.YKSAppearance?.apply(theme);
 document.documentElement.dataset.theme=theme;
 applyAccessibility();
 document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--hero').trim();
}
function appearanceSection(){
 const selected=themes[state.appearance?.theme]?state.appearance.theme:'violet';
 return '<section class="card settings-card" id="appearance-settings" tabindex="-1"><p class="eyebrow">SANA GÖRE BİR ÇALIŞMA ALANI</p><h2>Arayüz rengini seç</h2><p class="muted">Sana iyi gelen rengi bul. Seçimin anında uygulanır; hesabın açıksa diğer cihazlarına da yansır.</p><div class="theme-options" role="group" aria-label="Arayüz renk teması">'+Object.entries(themes).map(([key,t])=>'<button type="button" class="theme-choice '+(key===selected?'selected':'')+'" data-action="theme" data-value="'+key+'" data-theme-choice="'+key+'" aria-pressed="'+(key===selected)+'"><span class="theme-preview" style="--preview-bg:'+t.background+';--preview-color:'+t.color+'" aria-hidden="true"><i></i><i></i><i></i></span><span class="theme-name">'+t.name+'</span><span class="theme-description">'+t.description+'</span><span class="theme-check">'+(key===selected?'Seçili':'Seç')+'</span></button>').join('')+'</div></section>';
}
const studyLabel=()=>Y.isScholarship(state.profile.exam)?Y.examLabel(state.profile.exam):state.profile.exam==='lgs'?'LGS · 8. sınıf':fieldNames[state.profile.field];
const scholarshipOptions=selected=>Y.scholarshipExams.map(exam=>'<option value="'+exam+'" '+(exam===selected?'selected':'')+'>'+Y.gradeLabel(exam)+'</option>').join('');
const selectedProfileExam=form=>form.elements.exam.value==='iokbs'?form.elements.scholarshipExam.value:form.elements.exam.value;
const studyTypes=()=>Y.isScholarship(state.profile.exam)?['IOKBS']:state.profile.exam==='lgs'?['LGS']:['TYT','AYT','YDT'];
const scoped=collection=>state[collection].filter(record=>Y.recordExam(record)===state.profile.exam);
const targetPlaceholder=exam=>Y.isScholarship(exam)?'Örn. Düzenli çalışmak ve bursluluk hedefime yaklaşmak':exam==='lgs'?'Örn. Hedeflediğin fen lisesi veya Anadolu lisesi':'Örn. Hacettepe Üniversitesi · Bilgisayar Mühendisliği';
const studyHint=exam=>Y.isScholarship(exam)?'Seçilen sınıfın bursluluk dersleri gösterilir. Derslere dokunarak sınıfına uygun konuları açabilir ve ilerlemeni işaretleyebilirsin. İstersen kendi konularını da ekleyebilirsin. Ders kapsamı: MEB 2026 İOKBS kılavuzu. 8. sınıf ve hazırlık için 8. sınıf; 9, 10 ve 11 için kılavuzda belirtilen 9. sınıf programları esas alınmıştır. Yeni yılın kılavuzu yayımlanınca kapsamı kontrol et.':exam==='lgs'?'Planın Türkçe, Matematik, Fen Bilimleri, İnkılap Tarihi, Din Kültürü ve İngilizce konularından hazırlanır.':'Planlayıcı TYT konularını ve seçtiğin alanın AYT / YDT konularını kullanır.';
function lgsSectionsHTML(record){
 if(record.type!=='LGS'||!Array.isArray(record.sections))return '';
 return '<details class="lgs-exam-detail"><summary>Ders netlerini gör</summary><dl>'+record.sections.map(s=>'<div><dt>'+esc(s.subject.replace(/^LGS /,''))+'</dt><dd>'+fmt(Y.net({...s,type:'LGS'}))+' net</dd></div>').join('')+'</dl></details>';
}
function lgsExamInputs(){
 return '<div class="lgs-exam-inputs">'+Y.lgsTests.map((test,i)=>'<fieldset class="lgs-test-input"><legend>'+esc(test.subject.replace(/^LGS /,''))+' · '+test.count+' soru</legend><div class="form-grid three"><div>'+input('lgs-c-'+i,'Doğru','number',0,'required min="0" max="'+test.count+'" step="1"')+'</div><div>'+input('lgs-w-'+i,'Yanlış','number',0,'required min="0" max="'+test.count+'" step="1"')+'</div><div>'+input('lgs-b-'+i,'Boş','number',test.count,'readonly')+'</div></div></fieldset>').join('')+'</div>';
}
const fmt=n=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(n);
const dateText=d=>new Date(d+'T12:00:00+03:00').toLocaleDateString('tr-TR',{day:'numeric',month:'short'});
const subjectOptions=selected=>Object.keys(Y.subjects).concat(visibleTopics().map(t=>t.subject)).filter((v,i,a)=>a.indexOf(v)===i&&Y.inField(v,state.profile.field,state.profile.exam)).map(x=>'<option '+(x===selected?'selected':'')+'>'+esc(x)+'</option>').join('');
const input=(name,label,type='text',value='',extra='')=>'<label for="f-'+name+'">'+label+'</label><input id="f-'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'>';
function toast(msg){$('#toast').textContent=msg;$('#toast').style.display='block';clearTimeout(toast.handle);toast.handle=setTimeout(()=>$('#toast').style.display='none',4500);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch(e){toast('Kayıt yapılamadı. Tarayıcı depolama alanını kontrol et veya görselsiz kaydet.');return false;}}
function mutate(fn,anchor){const old=structuredClone(state);fn();const cloud=window.YKSCloud?.commit(old,state,anchor);if(cloud===false){state=old;return false;}if(cloud===true)return true;if(!save()){state=old;return false;}return true;}
function empty(title,text,action,label){return '<div class="empty"><span class="empty-symbol" aria-hidden="true">✧</span><h3>'+title+'</h3><p>'+text+'</p>'+(action?'<button class="button" data-action="'+action+'">'+label+'</button>':'')+'</div>';}
function heading(title,desc,action,label){return '<div class="heading"><div><p class="eyebrow">SENİN YOLUN, SENİN TEMPON</p><h1>'+title+'</h1><p class="muted">'+desc+'</p></div>'+(action?'<button class="button primary" data-action="'+action+'">'+label+'</button>':'')+'</div>';}
function tasksHTML(tasks){return tasks.length?tasks.map(t=>'<div class="task '+(t.done?'completed':'')+'"><input aria-label="'+esc(t.title)+' tamamlandı" type="checkbox" data-task="'+esc(t.id)+'" '+(t.done?'checked':'')+'><div><strong>'+esc(t.title)+'</strong><span class="muted">'+esc(t.subject)+' · '+t.minutes+' dk</span></div><button class="icon-button" data-action="delete-task" data-id="'+esc(t.id)+'" aria-label="'+esc(t.title)+' görevini sil">×</button></div>').join(''):empty('Bugün için temiz bir sayfa','Bir görev ekle veya hedefine göre haftalık planını oluştur.','task','İlk görevimi ekle');}
function completion(){const topics=studyTopics(),a=topics.filter(t=>Y.inField(t.subject,state.profile.field,state.profile.exam));return {all:a.length,done:a.filter(t=>t.status===2).length};}
function weekHTML(){const days=Array.from({length:7},(_,i)=>Y.shift(Y.day(),i-6));const values=days.map(d=>scoped('sessions').filter(s=>s.date===d).reduce((a,s)=>a+s.minutes,0));const max=Math.max(30,...values);return '<div class="week">'+days.map((d,i)=>'<div class="day"><small>'+values[i]+' dk</small><div class="bar" style="height:'+Math.max(3,values[i]/max*95)+'px"></div><span>'+new Date(d+'T12:00:00+03:00').toLocaleDateString('tr-TR',{weekday:'short'})+'</span></div>').join('')+'</div>';}
function progressHTML(){const topics=studyTopics(),subs=[...new Set(topics.filter(t=>Y.inField(t.subject,state.profile.field,state.profile.exam)).map(t=>t.subject))];return subs.slice(0,state.profile.exam!=='yks'?8:5).map(sub=>{const all=topics.filter(t=>t.subject===sub),done=all.filter(t=>t.status===2).length;return '<div class="progress-row"><div class="row-between">'+esc(sub)+'<span>'+done+' / '+all.length+' konu</span></div><div class="progress"><span style="width:'+Math.round(done/all.length*100)+'%"></span></div></div>';}).join('');}
function reviewCardHTML(){
 const q=window.YKSEnhancements.reviewQueue(state);
 return '<section class="card enhancement-card"><div class="card-head"><div><p class="eyebrow">AKILLI TEKRAR</p><h2>Bugün yeniden bakabileceklerin</h2></div><span class="tag">'+q.total+' öneri</span></div><p class="muted">Yanlış defterindeki zamanı gelen sorular ve tamamlanmamış konular plana öncelikli eklenir.</p>'+(q.total?'<div class="review-preview">'+q.notes.slice(0,3).map(n=>'<span class="tag">'+esc(n.subject)+' · '+esc(n.title)+'</span>').concat(q.topics.slice(0,3).map(t=>'<span class="tag">'+esc(t.subject)+' · '+esc(t.title)+'</span>')).join('')+'</div><button class="button" data-action="smart-review">Tekrarları haftalık plana ekle</button>':'<p class="success">Bugün için bekleyen akıllı tekrarın yok.</p>')+'</section>';
}
function badgesHTML(){
 const b=window.YKSEnhancements.badges(state);
 return '<section class="card enhancement-card"><div class="card-head"><div><p class="eyebrow">İLERLEME ROZETLERİ</p><h2>Küçük adımların</h2></div><span class="tag">'+b.earned+'/'+b.checks.length+' kazanıldı</span></div><div class="badge-grid">'+b.checks.map(x=>'<div class="badge-item '+(x[3]?'earned':'locked')+'" title="'+esc(x[2])+'"><span aria-hidden="true">'+(x[3]?'★':'○')+'</span><strong>'+esc(x[1])+'</strong><small>'+esc(x[2])+'</small></div>').join('')+'</div></section>';
}
function countdownHTML(){
 const c=window.YKSEnhancements.countdown(state.appearance?.examDate);
 return '<section class="card countdown-card"><div><p class="eyebrow">SINAV GERİ SAYIMI</p><h2>'+(c?(c.days===0?'Sınav günü geldi!':c.days+' gün kaldı'):'Sınav tarihini belirle')+'</h2><p class="muted">'+(c?dateText(c.date)+' tarihindeki hedefin için kalan süre.':'Ayarlar bölümünden kendi sınav tarihini kaydedebilirsin.')+'</p></div><a class="button" href="#ayarlar">'+(c?'Tarihi değiştir':'Tarih ekle')+'</a></section>';
}
function analysisHTML(){
 const rows=window.YKSEnhancements.analysis(state);
 if(!rows.length)return '<section class="card"><div class="card-head"><h2>Ders bazlı analiz</h2></div><p class="muted">Ders önerilerini görmek için soru veya deneme kaydı ekle.</p></section>';
 const weakest=rows[0];
 return '<section class="card analysis-card"><div class="card-head"><div><h2>Ders bazlı analiz</h2><p class="muted">En yüksek yanlış oranından başlayarak çalışmanı yönlendir.</p></div><span class="tag">'+esc(weakest.subject)+' öncelikli</span></div><div class="analysis-grid">'+rows.map(r=>{const rate=Math.round(r.wrong/Math.max(1,r.total)*100);return '<div class="analysis-row"><div class="row-between"><strong>'+esc(r.subject)+'</strong><span>'+fmt(r.net)+' net</span></div><div class="progress"><span style="width:'+Math.max(3,100-rate)+'%"></span></div><small class="muted">'+r.correct+' doğru · '+r.wrong+' yanlış · '+r.blank+' boş · '+rate+'% yanlış oranı</small></div>';}).join('')+'</div><p class="notice">Tavsiyem: <strong>'+esc(weakest.subject)+'</strong> dersinde yanlışlarının nedenini çıkarıp bugün bir tekrar görevi ekle.</p></section>';
}
function accessibilitySection(){
 const a=state.appearance||{};
 return '<section class="card settings-card"><p class="eyebrow">HERKES İÇİN ÇALIŞMA ALANI</p><h2>Erişilebilirlik</h2><p class="muted">Görünümü gözlerine ve okuma biçimine göre ayarla.</p><div class="accessibility-options"><label class="cloud-check"><input type="checkbox" data-access="largeText" '+(a.largeText?'checked':'')+'> Yazıları büyüt</label><label class="cloud-check"><input type="checkbox" data-access="highContrast" '+(a.highContrast?'checked':'')+'> Yüksek kontrast</label><label for="access-color">Renk görme desteği</label><select id="access-color" data-access="colorVision"><option value="normal" '+(a.colorVision==='normal'||!a.colorVision?'selected':'')+'>Standart</option><option value="protanopia" '+(a.colorVision==='protanopia'?'selected':'')+'>Kırmızı ton desteği</option><option value="deuteranopia" '+(a.colorVision==='deuteranopia'?'selected':'')+'>Yeşil ton desteği</option><option value="tritanopia" '+(a.colorVision==='tritanopia'?'selected':'')+'>Mavi ton desteği</option></select></div></section>';
}
function reminderSection(){
 const a=state.appearance||{};
 return '<section class="card settings-card"><p class="eyebrow">İSTEĞE BAĞLI HATIRLATICI</p><h2>Çalışma hatırlatması</h2><p class="muted">Bildirim izni verirsen uygulama açıkken seçtiğin saatte küçük bir hatırlatma gösterir.</p><div class="form-grid"><div><label for="reminder-time">Hatırlatma saati</label><input id="reminder-time" type="time" value="'+esc(a.reminderTime||'')+'"></div><div><label for="exam-date">Sınav tarihi</label><input id="exam-date" type="date" value="'+esc(a.examDate||'')+'"></div></div><button class="button" data-action="notifications">'+(a.notifications?'Bildirimler açık':'Bildirimleri aç')+'</button></section>';
}
function backupSection(){
 return '<section class="card settings-card"><p class="eyebrow">YEDEK VE GERİ YÜKLEME</p><h2>Çalışmalarını taşı</h2><p class="muted">İndirdiğin YKS Yolu JSON yedeğini bu cihazda veya hesabında geri yükleyebilirsin. Mevcut kayıtların yedeğinle değişir.</p><button class="button" data-action="import-backup">JSON yedeği yükle</button></section>';
}
function applyAccessibility(){
 const a=state.appearance||{},root=document.documentElement;
 root.classList.toggle('large-text',Boolean(a.largeText));root.classList.toggle('high-contrast',Boolean(a.highContrast));root.dataset.colorVision=a.colorVision||'normal';
}
function maybeReminder(){
 const a=state.appearance||{};if(!a.notifications||!a.reminderTime||!('Notification' in window)||Notification.permission!=='granted')return;
 const now=new Date(),at=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),key='yks-reminder-'+Y.day();
 if(at!==a.reminderTime||localStorage.getItem(key))return;localStorage.setItem(key,'1');new Notification('YKS Yolu',{body:'Bugünkü küçük adımını atma zamanı.'});
}
function mountEnhancements(){
 if(page==='panel')$('#content').insertAdjacentHTML('beforeend',countdownHTML()+reviewCardHTML()+badgesHTML());
 if(page==='takip')$('#content').insertAdjacentHTML('beforeend',analysisHTML());
 if(page==='ayarlar')$('#content').insertAdjacentHTML('beforeend',accessibilitySection()+reminderSection()+backupSection());
}
function dailyMotivationHTML(){
 const quote=Y.dailyQuote();
 return '<section class="card daily-motivation" id="daily-motivation" data-date="'+quote.date+'" aria-labelledby="motivation-title"><div class="motivation-label"><span class="motivation-symbol" aria-hidden="true">✦</span><h2 id="motivation-title">Günün sözü</h2><time datetime="'+quote.date+'">'+dateText(quote.date)+'</time></div><blockquote>'+esc(quote.text)+'</blockquote><p class="muted">Bugün de kendin için bir adım.</p></section>';
}
function updateDailyMotivation(){
 const section=$('#daily-motivation');
 if(page==='panel'&&section&&section.dataset.date!==Y.day())section.outerHTML=dailyMotivationHTML();
}
function dashboard(){
 const today=Y.day(),tasks=scoped('tasks').filter(t=>t.date===today),done=tasks.filter(t=>t.done).length,c=completion();
 const minutes=scoped('sessions').filter(s=>s.date===today).reduce((a,s)=>a+s.minutes,0);
 const questions=scoped('questions').filter(x=>x.date===today).concat(scoped('exams').filter(x=>x.date===today)).reduce((a,x)=>a+x.correct+x.wrong,0);
 return heading('Merhaba'+(state.profile.name?', '+esc(state.profile.name):'')+' ☀','Küçük adımlar, büyük hedefler. Bugün kendin için bir adım at.','task','+ Görev ekle')+'<div class="study-context"><span class="tag">'+(Y.isScholarship(state.profile.exam)?Y.examLabel(state.profile.exam):state.profile.exam==='lgs'?'LGS hazırlığı':'YKS hazırlığı')+'</span><a class="text-link" href="#ayarlar">Sınavımı değiştir</a></div>'+
 '<section class="hero"><div class="hero-text"><p class="eyebrow">HEDEFİNE BİRLİKTE</p><h2>'+esc(state.profile.target||(state.profile.exam==='lgs'?'Hedefindeki liseye giden yol, bugünden başlar.':'Geleceğine giden yol, bugünden başlar.'))+'</h2><p>'+studyLabel()+' · Günlük '+state.profile.minutes+' dakika çalışma hedefi. Planını kendine göre şekillendir.</p><button class="button" data-action="go-plan">Çalışma planımı aç</button></div><svg class="hero-art" viewBox="0 0 250 160" aria-hidden="true"><defs><linearGradient id="road"><stop stop-color="#7f79df"/><stop offset="1" stop-color="#b7b0ff"/></linearGradient></defs><circle cx="190" cy="35" r="30" fill="#ffffff08"/><circle cx="70" cy="110" r="65" fill="#ffffff05"/><path d="M25 145 C25 80 160 140 120 80 S180 60 215 20" fill="none" stroke="url(#road)" stroke-width="28" stroke-linecap="round"/><path d="M25 145 C25 80 160 140 120 80 S180 60 215 20" fill="none" stroke="#d9d6ff" stroke-width="2" stroke-dasharray="5 7"/><path d="M212 18v-12m0 0h21l-7 7 7 7h-21" fill="#9cddb9" stroke="#9cddb9" stroke-width="2"/><circle cx="25" cy="140" r="9" fill="#c4bfff"/><circle cx="25" cy="140" r="4" fill="#454175"/></svg></section>'+
 '<div class="stats">'+[['◷',fmt(minutes)+' dk','Bugünkü odak süren'],['✓',done+' / '+tasks.length,'Tamamlanan görev'],['▧',fmt(questions),'Bugün çözülen soru'],['▥',c.all?Math.round(c.done/c.all*100)+'%':'0%','Hedefindeki konu ilerlemesi']].map(x=>'<div class="stat"><span class="stat-icon" aria-hidden="true">'+x[0]+'</span><strong>'+x[1]+'</strong><p class="muted">'+x[2]+'</p></div>').join('')+'</div>'+
 '<div class="grid"><div><section class="card"><div class="card-head"><h2>Bugünün rotası</h2><span class="tag">'+dateText(today)+'</span></div>'+tasksHTML(tasks)+'</section><section class="card"><div class="card-head"><div><h2>Çalışma ritmin</h2><p class="muted">Son 7 günde tamamlanan odak oturumları</p></div><a href="#odak" class="text-link">Odaklan</a></div>'+weekHTML()+'</section></div><div><section class="card"><div class="card-head"><h2>Konularda neredesin?</h2><a class="text-link" href="#konular">Tümü</a></div>'+progressHTML()+'</section><section class="card"><p class="eyebrow">BİR KÜÇÜK HATIRLATMA</p><h2>Her gün mükemmel olmak zorunda değilsin.</h2><p class="muted">Bugün bitirdiğin bir konu, çözdüğün bir soru da ilerlemenin bir parçası.</p><div class="welcome">Kendi yoluna, kendi hızına odaklan.</div></section></div></div>'+
 (state.profile.name?'':'<div class="notice">Seni tanıyalım: <a class="text-link" href="#ayarlar">Sınavını, adını, hedefini ve günlük çalışma süreni ayarla.</a></div>')+dailyMotivationHTML();
}
function planPage(){const dates=Array.from({length:7},(_,i)=>Y.shift(Y.day(),i));return heading('Çalışma planım','Gününü hafiflet. Ne zaman, ne çalışacağını önceden bil.','generate','Haftalık plan oluştur')+'<div class="notice">'+esc(state.profile.target||'Hedefini ayarlardan ekleyebilirsin.')+' · '+studyLabel()+' · Günde '+state.profile.minutes+' dk. Plan, tamamlanmamış konularından hazırlanır; elle değiştirebilirsin.</div><div class="toolbar" style="margin-top:22px"><input aria-label="Plan tarihi" id="plan-date" type="date" value="'+planDate+'"><button class="button primary" data-action="task">+ Görev ekle</button><a href="#ayarlar" class="button">Plan ayarları</a></div><div class="tabs" style="max-width:100%;overflow:auto">'+dates.map(d=>'<button class="'+(d===planDate?'active':'')+'" data-action="plan-day" data-date="'+d+'">'+(d===Y.day()?'Bugün':dateText(d))+'</button>').join('')+'</div><section class="card"><div class="card-head"><h2>'+dateText(planDate)+' görevleri</h2><span class="tag">'+scoped('tasks').filter(t=>t.date===planDate).reduce((a,t)=>a+t.minutes,0)+' dk planlandı</span></div>'+tasksHTML(scoped('tasks').filter(t=>t.date===planDate))+'</section>';}
function topicsPage(){return heading('Konu takibi','Dersine dokun, konularını gör ve ilerlemeni takip et.','topic','+ Konu ekle')+'<p class="notice">'+(compactTopicsPreview?'Konu hiyerarşisi açık: MEB kapsamındaki başlıklar anlamlı alt konulara ayrıldı.':'Klasik düz konu görünümü açık.')+' Eski ve özel konuların korunur. Gösterilen alan: <strong>'+studyLabel()+'</strong>.</p><div class="tabs">'+(Y.isScholarship(state.profile.exam)?['IOKBS']:state.profile.exam==='lgs'?['LGS']:state.profile.field==='dil'?['TYT','YDT']:['TYT','AYT']).map(t=>'<button data-action="topic-exam" data-value="'+t+'" aria-pressed="'+(topicExam===t)+'" class="'+(topicExam===t?'active':'')+'">'+t+'</button>').join('')+'</div><div class="toolbar"><input id="topic-search" aria-label="Konu veya ders ara" placeholder="Konu veya ders ara…" value="'+esc(topicSearch)+'"><select id="topic-status" aria-label="Konu durumuna göre filtrele"><option value="all">Tüm durumlar</option>'+['Başlanmadı','Çalışılıyor','Tamamlandı'].map((x,i)=>'<option value="'+i+'" '+(topicStatus===String(i)?'selected':'')+'>'+x+'</option>').join('')+'</select></div><section class="card" id="topic-list">'+topicList()+'</section>';}
const compactSubtopicMap={
 'TYT Matematik':{
  'temel kavramlar':['Sayı kümeleri ve sayı doğrusu','Tek-çift, pozitif-negatif sayılar','Ardışık sayılar ve işlem önceliği','Mutlak değer'],
  'sayı basamakları':['Basamak ve sayı değeri','Sayı oluşturma','Çözümleme ve taban aritmetiği'],
  'bölme ve bölünebilme':['Bölme algoritması','Bölünebilme kuralları','EBOB ve EKOK'],
  'rasyonel sayılar':['Kesirlerde dört işlem','Ondalık gösterim','Sıralama ve sayı doğrusu'],
  'üslü ve köklü ifadeler':['Üslü ifadelerin kuralları','Köklü ifadelerde işlemler','Ondalık ve bilimsel gösterim'],
  'denklemler ve eşitsizlikler':['Birinci dereceden denklemler','Eşitsizlikler ve sayı aralıkları','Mutlak değerli denklemler'],
  'oran ve orantı':['Doğru ve ters orantı','Oran-orantı problemleri','Birim oran'],
  'problemler':['Sayı ve kesir problemleri','Yaş, yüzde, kâr-zarar ve faiz problemleri','Hareket ve işçi problemleri','Karışım, grafik ve günlük hayat problemleri'],
  'kümeler':['Küme gösterimi ve alt kümeler','Kümelerde birleşim, kesişim, fark ve tümleme','Kartezyen çarpım ve uygulamaları'],
  'fonksiyonlar':['Fonksiyon kavramı ve tanım kümesi','Fonksiyonlarda işlemler ve bileşke','Grafik, tablo ve fonksiyon yorumlama'],
  'olasılık':['Örnek uzay ve olay','Basit olasılık','Sayma ilkeleri ve problem uygulamaları']
 },
 'TYT Türkçe':{
  'sözcükte anlam':['Gerçek, mecaz ve terim anlam','Eş, zıt ve yakın anlam','Deyim ve atasözleri'],
  'cümlede anlam':['Neden-sonuç, amaç-sonuç ve koşul','Öznel-nesnel yargı','Çıkarım ve cümle yorumu'],
  'paragrafta anlam':['Konu, ana düşünce ve yardımcı düşünce','Paragrafın yapısı ve akışı','Anlatım teknikleri','Düşünceyi geliştirme yolları'],
  'sözcük türleri':['İsim, sıfat ve zamir','Zarf, edat, bağlaç ve ünlem','Fiil ve fiilimsi'],
  'cümlenin ögeleri':['Yüklem ve özne','Nesne, dolaylı tümleç ve zarf tümleci','Öge bulma uygulamaları'],
  'yazım kuralları':['Büyük harflerin kullanımı','Birleşik kelimeler ve ayrı yazım','Sayıların ve kısaltmaların yazımı'],
  'noktalama işaretleri':['Virgül, nokta ve noktalı virgül','İki nokta, tırnak ve parantez','Noktalama uygulamaları'],
  'anlatım bozuklukları':['Anlama dayalı bozukluklar','Yapıya dayalı bozukluklar','Cümle düzeltme ve anlatım uygulamaları']
 },
 'TYT Geometri':{
  'doğruda ve üçgende açılar':['Açı çeşitleri ve açı ölçüsü','Doğruda açılar','Üçgende açı özellikleri'],
  'üçgenler':['Üçgende kenar ve açı bağıntıları','Eşlik ve benzerlik','Üçgende yardımcı elemanlar','Üçgende alan'],
  'çokgenler ve dörtgenler':['Çokgenlerde açı','Dörtgenlerin özellikleri','Paralelkenar, dikdörtgen ve kare'],
  'çember ve daire':['Çemberde açı ve uzunluk','Dairede alan ve çevre','Teğet ve kiriş'],
  'katı cisimler':['Prizma ve küp','Silindir ve koni','Küre','Alan ve hacim uygulamaları']
 },
 'AYT Matematik':{
  'fonksiyonlar':['Fonksiyon çeşitleri ve dönüşümler','Bileşke ve ters fonksiyon','Fonksiyon grafikleri ve uygulamaları'],
  'polinomlar':['Polinom kavramı ve işlemler','Polinomlarda bölme','Çarpanlara ayırma ve kalan teoremi'],
  'ikinci dereceden denklemler':['Kökler ve diskriminant','Kök-katsayı ilişkileri','İkinci dereceden eşitsizlikler'],
  'trigonometri':['Yönlü açılar ve birim çember','Trigonometrik fonksiyonlar ve grafikler','Toplam-fark ve iki kat açı','Trigonometrik denklemler'],
  'logaritma':['Üstel fonksiyon ve logaritma','Logaritma kuralları','Logaritmik denklemler'],
  'diziler':['Dizi kavramı','Aritmetik ve geometrik diziler','Seriler'],
  'limit':['Limit kavramı','Süreklilik','Belirsizlikler'],
  'türev':['Türev tanımı ve kuralları','Artan-azalan fonksiyonlar','Maksimum-minimum problemleri'],
  'integral':['Belirsiz integral','Belirli integral','Alan uygulamaları','Hacim ve dönüşüm uygulamaları']
 },
 'TYT Fizik':{
  'fizik bilimine giriş':['Fiziğin alt dalları ve uygulama alanları','Fiziksel nicelikler ve birimler','Bilimsel araştırma merkezleri'],
  'madde ve özellikleri':['Özkütle ve dayanıklılık','Katı, sıvı ve gazlarda basınç','Kaldırma kuvveti'],
  'hareket ve kuvvet':['Vektörler ve bağıl hareket','Hareket türleri ve grafikler','Newton yasaları ve sürtünme','Denge ve basit makineler'],
  'iş, güç ve enerji':['İş, güç ve mekanik enerji','Enerji korunumu ve dönüşümleri','Verim ve günlük hayat uygulamaları'],
  'ısı ve sıcaklık':['Isı, sıcaklık ve öz ısı','Hâl değişimi ve ısı alışverişi','Genleşme ve ısı yalıtımı'],
  'elektrik':['Elektrik yükleri ve elektrostatik','Elektrik akımı, direnç ve devreler','Manyetik alan ve elektromanyetik etkiler'],
  'optik':['Aydınlanma ve gölge','Yansıma ve aynalar','Kırılma, mercekler ve görüntü']
 },
 'AYT Fizik':{
  'vektörler ve kuvvet':['Vektörler ve kuvvet dengesi','Tork ve denge','Kütle merkezi ve basit makineler'],
  'hareket ve enerji':['Bir ve iki boyutta hareket','İş, enerji ve momentum','Çembersel hareket','Kütle çekim ve Kepler yasaları'],
  'elektrik ve manyetizma':['Elektrik alan ve potansiyel','Elektrik akımı ve devreler','Manyetik alan ve manyetik kuvvet','İndüksiyon, alternatif akım ve transformatörler'],
  'dalgalar':['Dalgaların temel özellikleri','Yay ve su dalgaları','Ses dalgaları ve Doppler','Elektromanyetik dalgalar'],
  'modern fizik':['Özel görelilik','Kuantum ve fotoelektrik olay','Atom fiziği ve enerji düzeyleri','Nükleer fizik ve radyoaktivite']
 },
 'TYT Kimya':{
  'kimya bilimi':['Kimyanın temel kavramları ve alt disiplinleri','Laboratuvar güvenliği ve kimyasal maddeler','Kimyasal ölçme ve semboller'],
  'atom ve periyodik sistem':['Atomun yapısı ve izotoplar','Elektron dizilimi ve orbitaller','Periyodik tablo ve periyodik özellikler'],
  'kimyasal türler arası etkileşimler':['İyonik, kovalent ve metalik bağlar','Moleküller arası etkileşimler','Lewis yapıları ve polarite'],
  'maddenin hâlleri':['Katılar ve sıvıların özellikleri','Gazlar ve gaz yasaları','Hâl değişimleri ve buhar basıncı'],
  'karışımlar':['Homojen ve heterojen karışımlar','Çözünürlük ve derişim','Karışımları ayırma yöntemleri'],
  'asit, baz ve tuz':['Asit ve bazların özellikleri','pH, indikatörler ve nötrleşme','Tuzlar ve günlük hayat uygulamaları']
 },
 'TYT Biyoloji':{
  'canlıların ortak özellikleri':['Hücresel yapı ve organizasyon','Metabolizma ve enerji kullanımı','Homeostazi, büyüme ve üreme'],
  'hücre':['Hücrenin temel yapısı','Organeller ve görevleri','Hücre zarından madde geçişleri'],
  'canlıların sınıflandırılması':['Sınıflandırma ölçütleri','Üç üst âlem ve canlı grupları','Biyoçeşitlilik ve canlıların özellikleri'],
  'hücre bölünmeleri':['Hücre döngüsü ve mitoz','Mayoz ve eşeyli üreme','Eşeysiz üreme ve büyüme'],
  'kalıtım':['DNA, gen ve kromozom','Mendel ilkeleri ve çaprazlamalar','Mutasyon, modifikasyon ve biyoteknoloji'],
  'ekoloji':['Ekosistem bileşenleri ve besin zinciri','Madde döngüleri ve enerji akışı','Popülasyon, komünite ve çevre sorunları']
 },
 'TYT Tarih':{
  'tarih ve zaman':['Tarih biliminin yöntemi','Takvimler ve kronoloji','Tarihî kaynakları değerlendirme'],
  'ilk ve orta çağ uygarlıkları':['İlk Çağ medeniyetleri','İslamiyet öncesi Türkler','Orta Çağ devletleri ve kültürleri'],
  'türk tarihi':['İlk Türk devletleri','Türklerin İslamiyet’i kabulü','Türk-İslam devletleri ve kültür'],
  'osmanlı tarihi':['Osmanlı kuruluşu ve yükselişi','Osmanlı devlet teşkilatı ve kültürü','Değişim, duraklama ve dağılma'],
  'millî mücadele':['Mondros ve işgaller','Kongreler, TBMM ve cepheler','Antlaşmalar ve bağımsızlık'],
  'atatürk ilkeleri':['Atatürk ilkeleri','İnkılaplar ve yenilikler','Cumhuriyet dönemi dış politika']
 },
 'TYT Coğrafya':{
  'harita bilgisi':['Harita türleri ve ölçek','Koordinat sistemi ve konum','Harita okuma ve grafikler'],
  'iklim bilgisi':['Atmosfer ve hava olayları','İklim elemanları ve iklim tipleri','Türkiye’nin iklimi ve bitki örtüsü'],
  'yer şekilleri':['İç ve dış kuvvetler','Kayaçlar, toprak ve akarsular','Türkiye’nin yer şekilleri'],
  'nüfus ve yerleşme':['Nüfusun özellikleri ve dağılışı','Göçler ve nüfus politikaları','Yerleşme türleri ve şehirleşme'],
  'doğal afetler':['Deprem, heyelan ve kaya düşmesi','Sel, taşkın ve kuraklık','Afet yönetimi ve çevre bilinci']
 },
 'TYT Felsefe':{
  'felsefeye giriş':['Felsefenin anlamı ve özellikleri','Felsefi düşüncenin özellikleri','Felsefenin bilim ve dinle ilişkisi'],
  'bilgi felsefesi':['Bilginin imkânı ve kaynağı','Doğruluk, gerçeklik ve temellendirme','Bilgi türleri ve görüşler'],
  'varlık felsefesi':['Varlık ve oluş problemi','Varlığın yapısı hakkındaki görüşler','Bilim ve felsefede varlık'],
  'ahlak felsefesi':['İyi, kötü ve özgürlük','Evrensel ahlak yasası','Sorumluluk, erdem ve mutluluk']
 },
 'TYT Din Kültürü':{
  'bilgi ve inanç':['Bilgi kaynakları ve iman','İman-İslam ilişkisi','Allah’ın varlığı ve birliği'],
  'din ve islam':['İslam’ın inanç, ibadet ve ahlak boyutu','İbadetlerin amacı ve temel ilkeleri','Kur’an ve sünnet'],
  'ahlak ve değerler':['Ahlaki tutum ve davranışlar','İslam’da adalet ve sorumluluk','Değerlerin birey ve toplum hayatı']
 },
 'AYT Geometri':{
  'analitik geometri':['Doğrunun analitik incelenmesi','Çemberin analitik incelenmesi','Koordinat düzleminde dönüşümler'],
  'çember ve daire':['Çemberde açı ve uzunluk','Dairede alan ve çevre','Teğet, kiriş ve kesen'],
  'dönüşüm geometrisi':['Öteleme ve yansıma','Dönme ve simetri','Dönüşümlerin koordinat gösterimi'],
  'katı cisimler':['Prizma ve piramit','Silindir ve koni','Küre, alan ve hacim']
 },
 'AYT Kimya':{
  'modern atom teorisi':['Atom modelleri ve kuantum sayıları','Elektron dizilimi ve periyodik özellikler','Gazların kinetik teorisi'],
  'gazlar':['Gaz yasaları ve ideal gaz','Kinetik teori ve gerçek gazlar','Gaz karışımları ve kısmi basınç'],
  'çözeltiler':['Çözücü-çözünen ve çözünürlük','Derişim hesapları','Koligatif özellikler'],
  'kimyasal tepkimelerde enerji ve hız':['Tepkime entalpisi','Tepkime hızı ve hız bağıntısı','Aktivasyon enerjisi ve katalizör'],
  'kimyasal denge':['Denge sabiti ve dengeye etki edenler','Asit-baz dengesi','Çözünürlük dengesi'],
  'elektrokimya':['Redoks ve yükseltgenme basamakları','Galvanik ve elektrolitik hücreler','Elektroliz ve pil uygulamaları'],
  'organik kimya':['Organik bileşiklerin yapısı','Hidrokarbonlar ve fonksiyonel gruplar','Organik tepkimeler ve polimerler']
 },
 'AYT Biyoloji':{
  'insan fizyolojisi':['Sinir ve endokrin sistem','Destek-hareket ve sindirim sistemleri','Dolaşım, solunum ve boşaltım'],
  'komünite ve popülasyon ekolojisi':['Popülasyon dinamikleri','Komünite ilişkileri ve süksesyon','Ekosistem ve biyomlar'],
  'genden proteine':['DNA’nın eşlenmesi ve RNA','Protein sentezi ve genetik şifre','Gen mühendisliği ve biyoteknoloji'],
  'canlılarda enerji dönüşümleri':['Fotosentez','Kemosentez','Hücresel solunum ve fermantasyon'],
  'bitki biyolojisi':['Bitkisel dokular ve organlar','Bitkilerde taşıma ve beslenme','Bitkilerde üreme ve büyüme']
 },
 'AYT Edebiyat':{
  'şiir bilgisi':['Nazım biçimleri ve türleri','Ahenk, ölçü ve kafiye','Şiir yorumlama'],
  'edebî sanatlar':['Söz sanatları','Edebî akımlar ve anlayışlar','Metin türlerinde anlatım'],
  'islamiyet öncesi edebiyat':['Sözlü dönem ürünleri','Geçiş dönemi eserleri','Destanlar ve yazıtlar'],
  'divan edebiyatı':['Divan şiirinin özellikleri','Nazım şekilleri ve mazmunlar','Divan nesri ve sanatçıları'],
  'halk edebiyatı':['Anonim halk edebiyatı','Âşık ve tekke edebiyatı','Halk şiiri biçimleri'],
  'tanzimat edebiyatı':['Tanzimat dönemi özellikleri','Birinci ve ikinci dönem sanatçıları','Roman, tiyatro ve şiir'],
  'cumhuriyet dönemi edebiyatı':['Cumhuriyet şiiri ve hikâyesi','Cumhuriyet romanı ve tiyatrosu','Edebî topluluklar ve sanatçılar']
 },
 'AYT Tarih':{
  'osmanlı tarihi':['Kuruluş, yükseliş ve klasik dönem','Değişim ve ıslahatlar','Dağılma dönemi ve savaşlar'],
  'millî mücadele':['Mondros’tan kongrelere','TBMM ve Kurtuluş Savaşı','Lozan ve Cumhuriyet’e geçiş'],
  'türk inkılabı':['Siyasi ve hukuki inkılaplar','Eğitim, kültür ve toplumsal inkılaplar','Atatürk ilkeleri ve dış politika'],
  'çağdaş türk ve dünya tarihi':['İki dünya savaşı arası dönem','II. Dünya Savaşı ve sonrası','Türkiye ve dünyada güncel gelişmeler']
 },
 'AYT Coğrafya':{
  'doğal sistemler':['Doğal kaynaklar ve arazi kullanımı','Ekosistemler ve biyoçeşitlilik','Türkiye’nin doğal sistemleri'],
  'beşerî sistemler':['Nüfus, göç ve yerleşme','Ekonomik faaliyetler ve sektörler','Türkiye’nin beşerî özellikleri'],
  'küresel ortam':['Bölgeler ve ülkeler','Küresel ticaret ve ulaşım','Jeopolitik ve enerji kaynakları'],
  'çevre ve toplum':['Çevre sorunları','Doğal afetler ve sürdürülebilirlik','Planlama ve çevre politikaları']
 },
 'AYT Felsefe Grubu':{
  'psikoloji':['Psikolojinin konusu ve yöntemleri','Gelişim, öğrenme ve bellek','Kişilik, ruh sağlığı ve sosyal davranış'],
  'sosyoloji':['Toplum ve kültür','Toplumsal yapı ve değişme','Kurumlar, tabakalaşma ve iletişim'],
  'mantık':['Kavram ve terim','Önerme ve akıl yürütme','Kıyas, safsata ve sembolik mantık']
 },
 'AYT Din Kültürü':{
  'inanç':['İslam’da varlık ve bilgi','İman esasları','Düşünce ekolleri'],
  'islam düşüncesi':['İslam düşüncesinde yorumlar','Tasavvuf ve ahlak','İslam medeniyetinde bilim ve sanat'],
  'dinler tarihi':['Yahudilik ve Hristiyanlık','İslam ve diğer dinlerle ilişkiler','Dinlerde ibadet ve ahlak']
 },
 'YDT İngilizce':{
  'kelime bilgisi':['Sözcük anlamı ve eş anlam','Bağlamdan kelime çıkarımı','Kalıp ifadeler ve phrasal verbs'],
  'dil bilgisi':['Zamanlar ve yardımcı fiiller','Cümle yapıları ve bağlaçlar','Modals, conditionals ve passive'],
  'cümle tamamlama':['Bağlama uygun cümle seçimi','Neden-sonuç ve karşıtlık','Cümle akışı ve anlam bütünlüğü'],
  'çeviri':['Türkçeden İngilizceye çeviri','İngilizceden Türkçeye çeviri','Yapı ve anlam eşdeğerliği'],
  'paragraf ve okuduğunu anlama':['Ana fikir ve yardımcı fikir','Çıkarım, referans ve bağlam','Paragraf tamamlama ve akış']
 },
 'LGS Türkçe':{
  'sözcükte anlam':['Gerçek, mecaz ve terim anlam','Söz grupları ve deyimler','Sözcükler arası anlam ilişkileri'],
  'cümlede anlam':['Neden-sonuç, amaç-sonuç ve koşul','Öznel-nesnel ve duygu anlamı','Cümle yorumu ve çıkarım'],
  'paragrafta anlam':['Konu, ana fikir ve yardımcı fikir','Paragraf yapısı ve akışı','Anlatım biçimleri ve düşünceyi geliştirme'],
  'sözel mantık ve görsel okuma':['Tablo ve grafik yorumlama','Sıralama ve eşleştirme','Görselden çıkarım yapma'],
  'fiilimsiler':['İsim-fiil, sıfat-fiil ve zarf-fiil','Fiilimsi ekleri','Fiilimsi ve cümle ilişkisi'],
  'cümlenin ögeleri':['Yüklem ve özne','Nesne ve tümleçler','Öge bulma uygulamaları'],
  'fiilde çatı':['Özne-yüklem ilişkisi','Nesne-yüklem ilişkisi','Çatı özelliklerini yorumlama'],
  'cümle türleri':['Yapısına göre cümleler','Yüklemin türüne göre cümleler','Anlamına göre cümleler'],
  'yazım kuralları':['Büyük harf ve birleşik kelimeler','Eklerin ve sayıların yazımı','Kısaltmaların yazımı'],
  'noktalama işaretleri':['Nokta, virgül ve noktalı virgül','İki nokta, tırnak ve parantez','Noktalama uygulamaları'],
  'metin türleri':['Hikâye edici metinler','Bilgilendirici metinler','Şiir ve günlük metinler'],
  'söz sanatları':['Benzetme ve kişileştirme','Konuşturma, abartma ve karşıtlık','Metinde söz sanatını bulma']
 },
 'LGS Fen Bilimleri':{
  'mevsimler ve iklim':['Dünya’nın hareketleri ve mevsimler','İklim ve hava olayları','İklim değişikliği'],
  'dna ve genetik kod':['DNA’nın yapısı ve eşlenmesi','Kalıtım ve çaprazlamalar','Mutasyon, modifikasyon ve biyoteknoloji'],
  'basınç':['Katı basıncı','Sıvı basıncı','Gaz basıncı ve günlük hayat'],
  'madde ve endüstri':['Periyodik sistem','Kimyasal tepkimeler','Asit, baz ve kimyasal değişim'],
  'basit makineler':['Kaldıraç ve makara','Eğik düzlem ve çıkrık','Basit makinelerde iş ve kuvvet'],
  'enerji dönüşümleri ve çevre bilimi':['Besin zinciri ve enerji akışı','Madde döngüleri','Sürdürülebilir çevre'],
  'elektrik yükleri ve elektrik enerjisi':['Elektriklenme ve yükler','Elektrik devreleri','Elektrik enerjisinin dönüşümü']
 },
 'LGS T.C. İnkılap Tarihi ve Atatürkçülük':{
  'bir kahraman doğuyor':['Mustafa Kemal’in çocukluğu ve eğitimi','Fikir hayatının oluşumu','Askerlik hayatı ve kişiliği'],
  'millî uyanış: bağımsızlık yolunda atılan adımlar':['I. Dünya Savaşı ve Mondros','İşgaller ve cemiyetler','Kongreler ve millî irade'],
  'millî bir destan: ya istiklal ya ölüm!':['TBMM’nin açılması','Kurtuluş Savaşı cepheleri','Antlaşmalar ve bağımsızlık'],
  'atatürkçülük ve çağdaşlaşan türkiye':['Atatürk ilkeleri','İnkılaplar','Cumhuriyetin kazanımları'],
  'demokratikleşme çabaları':['Çok partili hayata geçiş','Demokratikleşme adımları','İç politika gelişmeleri'],
  'atatürk dönemi türk dış politikası':['Millî dış politika','Musul ve Hatay meseleleri','Balkan ve Sadabat paktları'],
  'atatürk’ün ölümü ve sonrası':['Atatürk’ün vefatı','II. Dünya Savaşı yılları','Türkiye’de çok partili dönem']
 },
 'LGS Din Kültürü ve Ahlak Bilgisi':{
  'kader inancı':['Kader ve kaza','İrade, sorumluluk ve tevekkül','Kaderle ilgili yanlış anlayışlar'],
  'zekât ve sadaka':['Zekâtın şartları','Sadaka ve infak','Paylaşma ve sosyal dayanışma'],
  'din ve hayat':['Din, birey ve toplum','İslam’da ibadet ve ahlak','Haramlar ve helaller'],
  'hz. muhammed’in örnekliği':['Peygamberimizin hayatı','Merhamet, adalet ve güven','Sünnet ve örneklik'],
  'kur’an-ı kerim ve özellikleri':['Kur’an’ın ana konuları','Kur’an’ın korunması ve anlaşılması','Kur’an’ı okuma adabı']
 },
 'LGS İngilizce':{
  'friendship':['Describing friends and relationships','Accepting and refusing','Making invitations'],
  'teen life':['Daily routines and preferences','Activities and frequency','Comparing teen lives'],
  'in the kitchen':['Food and cooking verbs','Recipes and instructions','Quantity and preferences'],
  'on the phone':['Phone conversations','Making and changing plans','Leaving messages'],
  'the internet':['Online activities and safety','Following and giving instructions','Digital communication'],
  'adventures':['Past experiences','Travel and adventure activities','Narrating an event'],
  'tourism':['Places and directions','Travel arrangements','Describing a holiday'],
  'chores':['Household responsibilities','Requests and obligations','Routines at home'],
  'science':['Scientific discoveries','Processes and experiments','Explaining cause and result'],
  'natural forces':['Weather and natural events','Predictions and precautions','Disasters and safety']
 },
 'LGS Matematik':{
  'çarpanlar ve katlar':['Çarpan ve kat','EBOB-EKOK ve aralarında asal sayılar'],
  'üslü ifadeler':['Üslü ifadelerin kuralları','Ondalık ve bilimsel gösterim'],
  'kareköklü ifadeler':['Karekök kavramı','Köklü ifadelerde işlemler','Gerçek sayılar'],
  'veri analizi':['Sütun, daire ve çizgi grafiği','Veri yorumlama','Ortalama, açıklık ve karşılaştırma'],
  'cebirsel ifadeler ve özdeşlikler':['Cebirsel ifadeler','Özdeşlikler','Çarpanlara ayırma'],
  'doğrusal denklemler':['Bir bilinmeyenli denklemler','Koordinat sistemi','Doğrusal ilişki ve grafik'],
  'eşitsizlikler':['Eşitsizlik kurma','Sayı doğrusu','Problem uygulamaları'],
  'basit olayların olma olasılığı':['Olasılık kavramı','Basit olayların olasılığı','Olasılık deneyleri ve problem uygulamaları'],
  'üçgenler':['Üçgende açı ve kenar','Pisagor bağıntısı ve benzerlik','Üçgen alanı ve problem uygulamaları'],
  'eşlik ve benzerlik':['Üçgenlerde eşlik','Üçgenlerde benzerlik','Benzerlik oranı ve uygulamaları'],
  'dönüşüm geometrisi':['Öteleme ve yansıma','Dönme ve simetri','Dönüşüm uygulamaları'],
  'geometrik cisimler':['Prizma ve küp','Silindir ve koni','Alan ve hacim uygulamaları']
 }
};
const isSubtopicRecord=topic=>topic?.id?.includes('--subtopic-');
function compactSubtopicLabels(topic){
 if(!compactTopicsPreview||isSubtopicRecord(topic))return [];
 const subject=compactSubtopicMap[topic.subject],title=topic.title.toLocaleLowerCase('tr');
 return subject?.[title]||subject?.[topic.title.toLowerCase()]||[];
}
function subtopicId(topic,index){return topic.id+'--subtopic-'+index;}
function compactSubtopics(topic){
 return compactSubtopicLabels(topic).map((label,index)=>state.topics.find(child=>child.id===subtopicId(topic,index))||{id:subtopicId(topic,index),subject:topic.subject,title:label,status:0});
}
function ensureCompactSubtopicRecords(){
 if(!compactTopicsPreview)return;
 const additions=[],updates=[];
 for(const topic of state.topics.filter(topic=>!isSubtopicRecord(topic))){
  compactSubtopicLabels(topic).forEach((label,index)=>{const existing=state.topics.find(child=>child.id===subtopicId(topic,index));if(!existing)additions.push({id:subtopicId(topic,index),subject:topic.subject,title:label,status:0});else if(existing.title!==label)updates.push([existing,label]);});
 }
 if(additions.length||updates.length){
  const apply=()=>{state.topics.push(...additions);for(const [topic,label] of updates)topic.title=label;};
  if(window.YKSCloud?.state?.ready)mutate(apply);
  else{apply();save();}
 }
}
function studyTopics(){
 if(compactTopicsPreview)ensureCompactSubtopicRecords();
 const all=visibleTopics(),parents=all.filter(topic=>!isSubtopicRecord(topic));
 return parents.filter(topic=>!compactSubtopicLabels(topic).length).concat(all.filter(isSubtopicRecord));
}
function topicAggregateStatus(topic){
 const children=compactSubtopics(topic);if(!children.length)return topic.status;
 if(children.every(child=>child.status===2))return 2;
 return children.some(child=>child.status>0)?1:0;
}
function syncParentTopicStatus(childId){
 const marker='--subtopic-',index=childId.indexOf(marker);if(index<1)return;
 const parent=state.topics.find(topic=>topic.id===childId.slice(0,index));if(!parent)return;
 const children=state.topics.filter(topic=>topic.id.startsWith(parent.id+marker));
 parent.status=children.length&&children.every(child=>child.status===2)?2:children.some(child=>child.status>0)?1:0;
}
function topicStatusControl(topic){return '<select aria-label="'+esc(topic.title)+' durumu" data-topic="'+esc(topic.id)+'">'+['Başlanmadı','Çalışılıyor','Tamamlandı'].map((s,i)=>'<option value="'+i+'" '+(topic.status===i?'selected':'')+'>'+s+'</option>').join('')+'</select>';}
function topicRow(topic){return '<div class="topic"><div><p class="muted">'+esc(topic.subject)+'</p><strong>'+esc(topic.title)+'</strong>'+(compactSubtopicLabels(topic).length?'<p class="form-hint">'+compactSubtopicLabels(topic).length+' alt başlık</p>':'')+'</div>'+topicStatusControl(topic)+'<button class="icon-button" data-action="delete-topic" data-id="'+esc(topic.id)+'" aria-label="'+esc(topic.title)+' konusunu sil">×</button></div>';}
function topicRows(topics){return topics.map(topic=>{const children=compactSubtopics(topic);if(!children.length)return topicRow(topic);return '<details class="topic-group" data-topic-group="'+esc(topic.id)+'"><summary><span><strong>'+esc(topic.title)+'</strong><span class="muted">'+children.length+' alt başlık</span></span><span class="topic-summary-status">'+(topicAggregateStatus(topic)===2?'Tamamlandı':topicAggregateStatus(topic)===1?'Çalışılıyor':'Başlanmadı')+'</span></summary><div class="subtopic-list">'+children.map((child,index)=>'<div class="subtopic"><span class="subtopic-index">'+(index+1)+'</span><span>'+esc(child.title)+'</span>'+topicStatusControl(child)+'</div>').join('')+'</div><div class="topic-parent-controls"><span class="muted">Alt başlıkların genel durumu</span><button class="icon-button" data-action="delete-topic" data-id="'+esc(topic.id)+'" aria-label="'+esc(topic.title)+' konusunu sil">×</button></div></details>';}).join('');}
function topicList(){
 if(compactTopicsPreview)ensureCompactSubtopicRecords();
 const topics=visibleTopics();
 const filtered=topics.filter(t=>!isSubtopicRecord(t)&&(Y.isScholarship(state.profile.exam)||t.subject.startsWith(topicExam))&&Y.inField(t.subject,state.profile.field,state.profile.exam)&&(!topicSearch||(t.title+' '+t.subject).toLocaleLowerCase('tr').includes(topicSearch.toLocaleLowerCase('tr')))&&(topicStatus==='all'||t.status===Number(topicStatus)));
 if(!filtered.length)return empty('Bu filtrede konu yok','Farklı bir arama deneyebilir veya yeni konu ekleyebilirsin.','topic','Konu ekle');
 const groups=new Map();
 for(const topic of filtered){if(!groups.has(topic.subject))groups.set(topic.subject,[]);groups.get(topic.subject).push(topic);}
 const expanded=topicSearch?(groups.has(openSubject)?openSubject:groups.keys().next().value):openSubject;
 return '<div class="subject-list">'+[...groups].map(([subject,topics])=>{
  const all=topics.filter(t=>t.subject===subject),done=all.filter(t=>t.status===2).length;
  const rows=compactTopicsPreview?topicRows(topics):topics.map(t=>'<div class="topic"><div><p class="muted">'+esc(t.subject)+'</p><strong>'+esc(t.title)+'</strong>'+(/^https:\/\/(?:ttkb|mufredat|tymm)\.meb\.gov\.tr\//.test(t.source||'')?'<p><a class="text-link" href="'+esc(t.source)+'" target="_blank" rel="noopener noreferrer">MEB kaynak belgesi</a></p>':'')+'</div><select aria-label="'+esc(t.title)+' durumu" data-topic="'+esc(t.id)+'">'+['Başlanmadı','Çalışılıyor','Tamamlandı'].map((s,i)=>'<option value="'+i+'" '+(t.status===i?'selected':'')+'>'+s+'</option>').join('')+'</select><button class="icon-button" data-action="delete-topic" data-id="'+esc(t.id)+'" aria-label="'+esc(t.title)+' konusunu sil">×</button></div>').join('');
  return '<details class="subject-group" name="subject-topics" data-subject="'+esc(subject)+'" '+(subject===expanded?'open':'')+'><summary><span class="subject-info"><strong>'+esc(subject)+'</strong><span class="subject-completion">'+done+' / '+all.length+' tamamlandı</span></span><span class="subject-count">'+topics.length+' '+(topicSearch||topicStatus!=='all'?'sonuç':'konu')+'</span><span class="subject-toggle" aria-hidden="true"></span></summary><div class="subject-topics">'+rows+'</div></details>';
 }).join('')+'</div>';
}

function chartHTML(){const rows=scoped('exams').filter(x=>x.type===examFilter).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)).slice(-10);if(!rows.length)return empty('İlk denemenle başla','Deneme sonuçların burada bir gelişim grafiğine dönüşecek.','exam','Deneme ekle');const rule=Y.examRule(examFilter),max=rule.total,min=-max/rule.divisor;const xy=(x,i)=>[45+i*470/Math.max(1,rows.length-1),160-(Y.net(x)-min)/(max-min)*140];return '<svg class="chart" viewBox="0 0 560 200" role="img" aria-label="'+esc(examFilter)+' net gelişimi: '+esc(rows.map(x=>dateText(x.date)+' '+fmt(Y.net(x))+' net').join(', '))+'">'+[max,max/2,0,min].map(n=>{const y=160-(n-min)/(max-min)*140;return '<line x1="40" x2="530" y1="'+y+'" y2="'+y+'"/><text x="4" y="'+(y+4)+'">'+n+'</text>';}).join('')+'<polyline points="'+rows.map((x,i)=>xy(x,i).join(',')).join(' ')+'" fill="none" stroke="#7c73d5" stroke-width="3"/>'+rows.map((x,i)=>{const [cx,cy]=xy(x,i);return '<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="#7c73d5"><title>'+esc(x.title)+': '+fmt(Y.net(x))+' net</title></circle><text x="'+cx+'" y="186" text-anchor="middle">'+dateText(x.date)+'</text>';}).join('')+'</svg>';}
function trackingPage(){const rows=scoped('exams').filter(x=>x.type===examFilter).sort((a,b)=>b.date.localeCompare(a.date));const qs=scoped('questions').slice().sort((a,b)=>b.date.localeCompare(a.date));return heading('Soru & denemeler','Rakamları kaydet. Gelişimini kendi sonuçlarınla takip et.','exam','+ Deneme ekle')+'<div class="tabs">'+studyTypes().map(t=>'<button class="'+(examFilter===t?'active':'')+'" data-action="exam-filter" data-value="'+t+'">'+t+'</button>').join('')+'</div><section class="card"><div class="card-head"><h2>Netlerinin yolculuğu</h2><span class="muted">'+examFilter+' · Doğru − yanlış / '+Y.examRule(examFilter).divisor+'</span></div>'+chartHTML()+'</section><section class="card"><div class="card-head"><h2>Deneme kayıtların</h2><span class="tag">'+rows.length+' deneme</span></div>'+(rows.length?'<div class="table-wrap"><table><thead><tr><th>Deneme</th><th>Tarih</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th><th></th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.title)+lgsSectionsHTML(x)+'</td><td>'+dateText(x.date)+'</td><td>'+x.correct+'</td><td>'+x.wrong+'</td><td>'+x.blank+'</td><td><strong>'+fmt(Y.net(x))+'</strong></td><td><button class="icon-button" data-action="delete-exam" data-id="'+esc(x.id)+'" aria-label="'+esc(x.title)+' denemesini sil">×</button></td></tr>').join('')+'</tbody></table></div>':empty('Henüz deneme kaydı yok','İlk sonucunu ekleyerek gelişimini izlemeye başla.'))+'</section><section class="card"><div class="card-head"><div><h2>Günlük soru takibi</h2><p class="muted">Denemeler dışındaki soru çalışmalarını kaydet.</p></div><button class="button" data-action="question">+ Soru kaydı</button></div>'+(qs.length?'<div class="table-wrap"><table><thead><tr><th>Ders</th><th>Tarih</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th></th></tr></thead><tbody>'+qs.map(x=>'<tr><td>'+esc(x.subject)+'</td><td>'+dateText(x.date)+'</td><td>'+x.correct+'</td><td>'+x.wrong+'</td><td>'+x.blank+'</td><td><button class="icon-button" data-action="delete-question" data-id="'+esc(x.id)+'" aria-label="Soru kaydını sil">×</button></td></tr>').join('')+'</tbody></table></div>':empty('Her soru bir adım','Çözdüğün soruları ders ve tarih bilgisiyle kaydet.'))+'</section>';}
function notesPage(){const ns=scoped('notes').filter(n=>noteFilter==='all'||(noteFilter==='done'?n.done:!n.done&&n.review<=Y.day()));return heading('Yanlış defterim','Yanlışlarını bir sonraki doğrunun başlangıcına dönüştür.','note','+ Soru ekle')+'<div class="tabs">'+[['all','Tüm sorular'],['due','Tekrar zamanı'],['done','Tekrar edildi']].map(([v,l])=>'<button data-action="note-filter" data-value="'+v+'" class="'+(noteFilter===v?'active':'')+'">'+l+'</button>').join('')+'</div>'+(ns.length?'<div class="note-grid">'+ns.map(n=>'<article class="card note"><div class="row-between"><span class="tag">'+esc(n.subject)+'</span><button class="icon-button" data-action="delete-note" data-id="'+esc(n.id)+'" aria-label="'+esc(n.title)+' sorusunu sil">×</button></div><h3>'+esc(n.title)+'</h3>'+(n.image?'<img src="'+esc(n.image)+'" alt="'+esc(n.title)+' soru görseli" loading="lazy">':'')+'<p class="muted">'+esc(n.question)+'</p><details><summary>Çözüm notunu göster</summary><p>'+esc(n.solution||'Çözüm notu eklenmedi.')+'</p></details><div class="note-actions"><span class="muted">'+(n.done?'Tekrar edildi':'Tekrar: '+dateText(n.review))+'</span><button class="button small '+(n.done?'ghost':'primary')+'" data-action="review-note" data-id="'+esc(n.id)+'">'+(n.done?'Yeniden çalış':'Tekrar ettim')+'</button></div></article>').join('')+'</div>':empty('Yeni bir öğrenme fırsatı','Zorlandığın soruyu ve çözümünü buraya ekle; tekrar zamanı geldiğinde geri dön.','note','İlk sorumu ekle'));}
function timerPage(){return heading('Odaklanma','Bir seferde tek bir iş. Kalan her şey molanı bekleyebilir.')+'<section class="card timer-card"><div class="tabs"><button data-action="timer-mode" data-value="focus" class="'+(state.timer.mode==='focus'?'active':'')+'">Odaklan</button><button data-action="timer-mode" data-value="break" class="'+(state.timer.mode==='break'?'active':'')+'">Mola ver</button></div><div class="timer-ring" id="timer-ring"><div class="timer-face"><strong id="timer-text">25:00</strong><span id="timer-label"></span></div></div><div class="timer-actions"><button class="button primary" id="timer-start" data-action="timer-toggle">Başlat</button><button class="button" data-action="timer-reset">Sıfırla</button></div><p class="muted">Tamamlanan odak oturumları çalışma sürene eklenir.<br>Mola süreleri ve sıfırlanan oturumlar sayılmaz.</p><div class="timer-settings"><div>'+input('focus-minutes','Çalışma (dk)','number',state.timer.focus,'min="1" max="180" step="1" '+(state.timer.running?'disabled':''))+'</div><div>'+input('break-minutes','Mola (dk)','number',state.timer.break,'min="1" max="60" step="1" '+(state.timer.running?'disabled':''))+'</div></div><p class="form-hint">Sayaç sayfa kapalıyken de bitiş saatine göre hesaplanır. Otomatik olarak yeni oturum başlamaz.</p></section><section class="card" style="max-width:690px;margin:22px auto"><div class="card-head"><h2>Son 7 günlük odak süren</h2></div>'+weekHTML()+'</section>';}
function settingsPage(){
 profileBase=structuredClone(state.profile);profileDirty=false;
 profileDrafts={yks:Y.profileForExam(state.profile,'yks'),lgs:Y.profileForExam(state.profile,'lgs')};
 const exam=state.profile.exam;
 return heading('Hedefim ve ayarlar','Sınavını seç. Planın hedefine ve günlük zamanına uyum sağlasın.')+'<section class="card settings-card"><form id="profile-form" data-exam="'+exam+'"><h2>Senin hazırlık yolun</h2><label for="study-exam">Hazırlandığım sınav</label><select id="study-exam" name="exam"><option value="yks" '+(exam==='yks'?'selected':'')+'>YKS · Üniversiteye hazırlık</option><option value="lgs" '+(exam==='lgs'?'selected':'')+'>LGS · 8. sınıf / Liseye hazırlık</option><option value="iokbs" '+(Y.isScholarship(exam)?'selected':'')+'>Bursluluk · MEB İOKBS</option></select><div id="scholarship-class-wrap" '+(Y.isScholarship(exam)?'':'hidden')+'><label for="scholarship-class">Sınıfım</label><select id="scholarship-class" name="scholarshipExam">'+scholarshipOptions(exam)+'</select><p class="form-hint">Her sınıfın hedefi ve kayıtları ayrı saklanır.</p><a class="text-link" href="https://ttkb.meb.gov.tr/www/2026-ilkogretim-ve-ortaogretim-kurumlari-bursluluk-sinavi-kapsami-belirlendi/icerik/866/tr" target="_blank" rel="noopener noreferrer">MEB 2026 İOKBS konu kapsamı</a></div>'+input('name','Adın','text',state.profile.name,'maxlength="40" placeholder="Sana nasıl hitap edelim?"')+input('target','Hedefin','text',state.profile.target,'maxlength="240" data-education-suggest="target" data-education-browse="true" placeholder="'+targetPlaceholder(exam)+'"')+'<div class="form-grid profile-grid" data-exam="'+exam+'"><div id="profile-field-wrap" '+(exam!=='yks'?'hidden':'')+'><label for="field">Alanım</label><select id="field" name="field" '+(exam!=='yks'?'disabled':'')+'>'+Object.entries(fieldNames).map(([v,l])=>'<option value="'+v+'" '+(state.profile.field===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div><div>'+input('minutes','Günlük çalışma süresi (dk)','number',state.profile.minutes,'required min="30" max="600" step="15"')+'</div></div><p class="form-hint" id="study-hint">'+studyHint(exam)+'</p><p class="form-hint">YKS, LGS ve bursluluk sınıflarının hedefleri ile çalışma kayıtları ayrı tutulur. Konu listesini kendi kaynaklarına göre düzenleyebilirsin.</p><button class="button primary" type="submit">Ayarları kaydet</button></form></section>'+(window.YKSCloud?.accountHTML()||'')+appearanceSection()+(window.YKSPWA?.settingsHTML()||'')+'<section class="card settings-card"><h2>Verilerin seninle kalsın</h2><p class="muted">Hesabına giriş yaptığında kayıtların cihazların arasında eşitlenir. Hesapsız çalışmalar yalnızca bu tarayıcıda kalır. Her zaman kendi yedeğini de indirebilirsin.</p><button class="button" data-action="export">Yedeğimi indir</button></section>';
}
function refreshProfileFields(exam){
 const form=$('#profile-form'),previous=form.dataset.exam;
 profileDrafts[previous]={target:form.elements.target.value,field:form.elements.field.value,minutes:Number(form.elements.minutes.value)};
 const draft=profileDrafts[exam]||Y.profileForExam(state.profile,exam);
 form.dataset.exam=exam;form.querySelector('.profile-grid').dataset.exam=exam;
 form.elements.target.value=draft.target;form.elements.target.placeholder=targetPlaceholder(exam);
 form.elements.field.value=draft.field;form.elements.field.disabled=exam!=='yks';
 $('#scholarship-class-wrap').hidden=!Y.isScholarship(exam);$('#profile-field-wrap').hidden=exam!=='yks';form.elements.minutes.value=draft.minutes;$('#study-hint').textContent=studyHint(exam);
}

function render(){remoteRenderPending=false;applyTheme();if(Y.isScholarship(state.profile.exam)){topicExam='IOKBS';examFilter='IOKBS';}else if(state.profile.exam==='lgs'){topicExam='LGS';examFilter='LGS';}else{if(['LGS','IOKBS'].includes(topicExam))topicExam='TYT';if(['LGS','IOKBS'].includes(examFilter))examFilter='TYT';}if(state.profile.field==='dil'&&topicExam==='AYT')topicExam='YDT';if(state.profile.field!=='dil'&&topicExam==='YDT')topicExam='AYT';page=location.hash.slice(1)||'panel';if(!titles[page])page='panel';document.querySelectorAll('[data-page]').forEach(a=>{a.classList.toggle('active',a.dataset.page===page);if(a.dataset.page===page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});$('#breadcrumb').textContent='Çalışma alanım / '+titles[page];$('.avatar').textContent=(state.profile.name||'Ö').slice(0,1).toLocaleUpperCase('tr');document.title=titles[page]+' · YKS Yolu';$('#content').innerHTML=({panel:dashboard,plan:planPage,konular:topicsPage,takip:trackingPage,yanlislar:notesPage,odak:timerPage,ayarlar:settingsPage,kocum:()=>window.YKSCoach.html(state),yonetim:()=>window.YKSAdmin.html()}[page])();window.YKSAdmin?.syncLinks();if(page==='yonetim')window.YKSAdmin.mount();window.YKSPWA?.refresh();if(page==='kocum')window.YKSCoach.mount({getState:()=>state,mutate,toast});if(page==='odak')updateTimer();}
const baseRender=render;
render=()=>{baseRender();mountEnhancements();};
let modalGeneration=0,modalSaving=false;
function showModal(kind){modalGeneration++;modalSaving=false;$('#modal-form [type=submit]').disabled=false;modalKind=kind;modalExam=state.profile.exam;lastFocus=document.activeElement;$('#form-error').textContent='';$('#modal-form').reset();let body='',title='';
 if(kind==='task'){title='Bir adım ekle';body=input('title','Görev','text','','required maxlength="120" placeholder="Örn. Paragraf: 30 soru çöz"')+'<label for="subject">Ders</label><select id="subject" name="subject">'+subjectOptions()+'</select><div class="form-grid"><div>'+input('date','Tarih','date',page==='plan'?planDate:Y.day(),'required')+'</div><div>'+input('minutes','Süre (dk)','number',45,'required min="1" max="600" step="1"')+'</div></div>';}
 if(kind==='topic'){title='Konu ekle';body='<label for="subject">Ders</label><select id="subject" name="subject">'+subjectOptions(Y.isScholarship(state.profile.exam)?Y.scholarshipPrefix(state.profile.exam)+'Türkçe':state.profile.exam==='lgs'?'LGS Türkçe':topicExam==='TYT'?'TYT Türkçe':state.profile.field==='dil'?'YDT İngilizce':['sayisal','ea'].includes(state.profile.field)?'AYT Matematik':'AYT Edebiyat')+'</select>'+input('title','Konu adı','text','','required maxlength="120"');}
 if(kind==='exam'){
  title='Deneme sonucu ekle';const lgs=state.profile.exam==='lgs';
  body=input('title','Deneme adı','text','','required maxlength="100" placeholder="Örn. Haftalık '+(Y.isScholarship(state.profile.exam)?'İOKBS':lgs?'LGS':'TYT')+' denemesi"')+'<div class="form-grid"><div><label for="exam-type">Sınav</label><select name="type" id="exam-type">'+studyTypes().map(t=>'<option '+(examFilter===t?'selected':'')+'>'+t+'</option>').join('')+'</select><div id="exam-score-wrap" '+(examFilter==='AYT'?'':'hidden')+'><label for="exam-score-type">AYT puan türü</label><select id="exam-score-type" name="scoreType">'+[['SAY','sayisal'],['EA','ea'],['SÖZ','sozel']].map(([value,field])=>'<option value="'+value+'" '+(state.profile.field===field?'selected':'')+'>'+value+'</option>').join('')+'</select></div></div><div>'+input('date','Tarih','date',Y.day(),'required max="'+Y.day()+'"')+'</div></div>'+(lgs?lgsExamInputs()+'<h3 class="subheading">Deneme toplamı</h3>':'')+'<div class="form-grid three"><div>'+input('correct','Doğru','number',0,lgs?'readonly':'required min="0" max="120" step="1"')+'</div><div>'+input('wrong','Yanlış','number',0,lgs?'readonly':'required min="0" max="120" step="1"')+'</div><div>'+input('blank','Boş','number',Y.examRule(examFilter).total,'readonly')+'</div></div><p class="form-hint">'+(lgs?'LGS: 90 soru. Net = doğru − yanlış / 3. Ders toplamları otomatik hesaplanır.':Y.isScholarship(state.profile.exam)?'İOKBS: 80 soru. Net = doğru − yanlış / 3. Bu değer resmî bursluluk puanı değildir.':'Tam deneme: TYT 120, AYT / YDT 80 soru. Boş sayısı otomatik hesaplanır.')+'</p><p class="notice">Netin: <strong id="net-preview">0</strong></p>';
 }
 if(kind==='question'){title='Soru çalışması ekle';body='<label for="subject">Ders</label><select id="subject" name="subject">'+subjectOptions()+'</select>'+input('date','Tarih','date',Y.day(),'required max="'+Y.day()+'"')+'<div class="form-grid three">'+[['correct','Doğru'],['wrong','Yanlış'],['blank','Boş']].map(([n,l])=>'<div>'+input(n,l,'number',0,'required min="0" max="1000" step="1"')+'</div>').join('')+'</div><p class="form-hint">Buraya deneme dışında çözdüğün soruları ekle.</p>';}
 if(kind==='note'){title='Yanlış defterine ekle';body='<label for="subject">Ders</label><select id="subject" name="subject">'+subjectOptions()+'</select>'+input('title','Konu / soru başlığı','text','','required maxlength="100"')+'<label for="question">Soru veya kaynak notu</label><textarea id="question" name="question" maxlength="3000" placeholder="Soruyu yaz veya kaynak ve sayfa numarasını ekle."></textarea>'+YKSPhoto.html('f-image')+'<label for="solution">Çözüm notun</label><textarea id="solution" name="solution" maxlength="3000" placeholder="Nerede zorlandın, nasıl çözülüyor?"></textarea>'+input('review','Tekrar tarihi','date',Y.shift(Y.day(),3),'required');}
 $('#modal-title').textContent=title;$('#modal-body').innerHTML=body;$('#modal').showModal();
}
function closeModal(){modalGeneration++;modalSaving=false;$('#modal').close();if(lastFocus?.isConnected)lastFocus.focus();}
function updateExam(){
 if(modalKind!=='exam'||!$('#modal').open)return;
 const f=$('#modal-form'),type=f.elements.type.value;
 if($('#exam-score-wrap'))$('#exam-score-wrap').hidden=type!=='AYT';
 if(type==='LGS'){
  let correct=0,wrong=0,blank=0;
  Y.lgsTests.forEach((test,i)=>{const c=Number(f.elements['lgs-c-'+i].value),w=Number(f.elements['lgs-w-'+i].value),b=test.count-c-w;f.elements['lgs-b-'+i].value=b;correct+=c;wrong+=w;blank+=b;});
  f.elements.correct.value=correct;f.elements.wrong.value=wrong;f.elements.blank.value=blank;
 }else f.elements.blank.value=Y.examRule(type).total-Number(f.elements.correct.value)-Number(f.elements.wrong.value);
 $('#net-preview').textContent=fmt(Y.net({type,correct:Number(f.elements.correct.value),wrong:Number(f.elements.wrong.value)}));
}

async function handleSubmit(e){
 e.preventDefault();if(modalSaving)return;modalSaving=true;const generation=modalGeneration,submit=$('#modal-form [type=submit]');submit.disabled=true;const f=e.currentTarget,fd=new FormData(f),get=n=>String(fd.get(n)||'').trim(),num=n=>Number(get(n));
 try{
 let record={id:Y.id(),exam:modalExam},collection='';
 if(modalKind==='task'){record={...record,title:get('title'),subject:get('subject'),date:get('date'),minutes:num('minutes'),done:false,auto:false};if(!record.title)throw Error('Görev adını yaz.');collection='tasks';}
 if(modalKind==='topic'){if(!get('title'))throw Error('Konu adını yaz.');record={...record,title:get('title'),subject:get('subject'),status:0};if(state.topics.some(t=>t.subject===record.subject&&t.title.toLocaleLowerCase('tr')===record.title.toLocaleLowerCase('tr')))throw Error('Bu konu zaten listende var.');collection='topics';}
 if(modalKind==='exam'||modalKind==='question'){
  let correct=num('correct'),wrong=num('wrong'),blank=num('blank');
  if(modalKind==='exam'&&get('type')==='LGS'){
   const result=Y.lgsResult(Y.lgsTests.map((test,i)=>({subject:test.subject,correct:num('lgs-c-'+i),wrong:num('lgs-w-'+i),blank:test.count-num('lgs-c-'+i)-num('lgs-w-'+i)})));
   ({correct,wrong,blank}=result);record.sections=result.sections;
  }
  const limit=modalKind==='exam'?Y.examRule(get('type')).total:correct+wrong+blank;
  Y.validateCounts(correct,wrong,blank,limit);
  if(modalKind==='question'&&limit===0)throw Error('En az bir soru ekle.');
  if(get('date')>Y.day())throw Error('Gelecekteki bir güne sonuç ekleyemezsin.');
  record={...record,date:get('date'),correct,wrong,blank};
  if(modalKind==='exam'){if(!get('title'))throw Error('Deneme adını yaz.');record.type=get('type');if(record.type==='AYT')record.scoreType=get('scoreType');record.title=get('title');collection='exams';}
  else{record.subject=get('subject');collection='questions';}
 }
 if(modalKind==='note'){if(!get('title'))throw Error('Bir başlık yaz.');const image=await YKSPhoto.get(f.elements.image);if(!get('question')&&!image)throw Error('Bir soru, kaynak notu veya görsel ekle.');record={...record,title:get('title'),subject:get('subject'),question:get('question'),solution:get('solution'),review:get('review'),image,done:false};collection='notes';}
 if(generation!==modalGeneration||!$('#modal').open)return;
 if(!collection)throw Error('Kayıt türü bulunamadı.');
 if(mutate(()=>state[collection].push(record))){closeModal();render();toast('Kaydedildi. Bir adım daha ilerledin.');}
 }catch(err){if(generation===modalGeneration)$('#form-error').textContent=err.message;}finally{if(generation===modalGeneration){modalSaving=false;submit.disabled=false;}}
}
function updateTimer(){
 const t=state.timer,left=Y.timerLeft(t);
 if(page==='odak'&&$('#timer-text')){const total=t[t.mode]*60;$('#timer-text').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');$('#timer-label').textContent=t.mode==='focus'?'Şimdi sadece çalışmana odaklan.':'Bir nefes al, kendine zaman ayır.';$('#timer-start').textContent=t.running?'Duraklat':'Başlat';$('#timer-ring').style.setProperty('--progress',Math.min(100,Math.max(0,(1-left/total)*100))+'%');}
 if(t.running&&left===0){const focus=t.mode==='focus';if(mutate(()=>{if(focus)state.sessions.push({id:'focus-'+t.end,exam:t.exam||state.profile.exam,date:Y.day(new Date(t.end)),minutes:t.focus});state.timer.running=false;state.timer.end=null;state.timer.remaining=t[t.mode]*60;})){if(page!=='yonetim')render();toast(focus?'Odak oturumun tamamlandı ve kaydedildi. Mola verebilirsin.':'Molan bitti. Hazır olduğunda yeni oturuma başla.');}}
}
async function timerAction(action,value){
 const timerAnchor=structuredClone(state.timer);
 if(action==='timer-mode'&&!['focus','break'].includes(value))return;
 const timer=state.timer;
 if(action!=='timer-toggle'&&(timer.running||timer.remaining!==timer[timer.mode]*60)){
  const changingMode=action==='timer-mode';
  const title=changingMode?(value==='break'?'Molaya geçilsin mi?':'Çalışmaya dönülsün mü?'):'Oturum sıfırlansın mı?';
  const acceptLabel=changingMode?(value==='break'?'Molaya geç':'Çalışmaya dön'):'Sıfırla';
  if(!await YKSConfirm.ask({title,message:'Mevcut oturum sonlandırılacak. Tamamlanmamış süre çalışma kaydına eklenmez.',acceptLabel}))return;
 }
 mutate(()=>{
  const t=state.timer;
  if(action==='timer-toggle'){
   if(t.running){t.remaining=Y.timerLeft(t);t.running=false;t.end=null;}
   else{t.exam=state.profile.exam;t.end=Date.now()+t.remaining*1000;t.running=true;}
  }else{
   if(action==='timer-mode')t.mode=value;
   t.running=false;t.end=null;t.remaining=t[t.mode]*60;
  }
 },{collection:'timer',id:'main',before:timerAnchor});
 render();
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;
 if(['task','topic','exam','question','note'].includes(a)){showModal(a);return;}
 if(a==='close')return closeModal();
 if(a==='appearance'){
  if(page!=='ayarlar'){location.hash='ayarlar';setTimeout(()=>$('#appearance-settings')?.focus(),30);}else $('#appearance-settings')?.focus();
  return;
 }
 if(a==='theme'){
  const theme=b.dataset.value;if(!themes[theme])return;
  if(mutate(()=>state.appearance={...state.appearance,theme})){
   initialThemePending=false;applyTheme();document.querySelectorAll('[data-theme-choice]').forEach(button=>{const selected=button.dataset.themeChoice===theme;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));button.querySelector('.theme-check').textContent=selected?'Seçili':'Seç';});
   toast(themes[theme].name+' teması kaydedildi.');
  }return;
 }
 if(a==='smart-review'){
  const q=window.YKSEnhancements.reviewQueue(state),items=[...q.notes.map(n=>({subject:n.subject,title:'Tekrar: '+n.title})),...q.topics.map(t=>({subject:t.subject,title:t.title+' · Akıllı tekrar'}))].slice(0,14);
  if(!items.length){toast('Bekleyen tekrar bulunamadı.');return;}
  const start=Y.day(),old=structuredClone(state);
  const additions=items.map((item,i)=>({id:Y.id(),exam:state.profile.exam,title:item.title,subject:item.subject,date:Y.shift(start,Math.floor(i/2)),minutes:Math.min(45,Number(state.profile.minutes)||45),done:false,auto:true}));
  if(mutate(()=>{state.tasks=state.tasks.filter(t=>!(t.auto&&!t.done&&t.date>=start));state.tasks.push(...additions);}, {collection:'tasks',id:additions[0].id,before:old.tasks[0]||null})){render();toast('Akıllı tekrarlar haftalık planına eklendi.');}
  return;
 }
 if(a==='notifications'){
  if(!('Notification' in window)){toast('Bu tarayıcı bildirimleri desteklemiyor.');return;}
  const permission=await Notification.requestPermission();
  if(permission==='granted'){mutate(()=>state.appearance={...state.appearance,notifications:true});render();toast('Bildirimler açıldı. Saatini ayarlayabilirsin.');}else toast('Bildirim izni verilmedi.');
  return;
 }
 if(a==='import-backup'){
  const picker=document.createElement('input');picker.type='file';picker.accept='application/json,.json';picker.onchange=async()=>{
   const file=picker.files?.[0];if(!file)return;
   if(file.size>30*1024*1024){toast('Yedek dosyası 30 MB sınırını aşamaz.');return;}
   try{
    const incoming=Y.upgrade(JSON.parse(await file.text()));
    if(!await YKSConfirm.ask({title:'Yedek geri yüklensin mi?',message:'Mevcut çalışma kayıtların seçtiğin JSON yedeğiyle değiştirilecek. Bu işlem hesaplıysan diğer cihazlarına da eşitlenir.',acceptLabel:'Yedeği yükle'}))return;
    const before=structuredClone(state);
    if(mutate(()=>{state=incoming;},{collection:'profile',id:'main',before:YKSSync.documents(before).get(YKSSync.key('profile','main'))})){render();toast('Yedeğin geri yüklendi.');}
   }catch(error){toast(error.message||'Yedek dosyası okunamadı.');}
  };picker.click();return;
 }
 if(a==='settings'){location.hash='ayarlar';return;}
 if(a==='go-plan'){location.hash='plan';return;}
 if(a==='generate'){
  try{
   if(scoped('tasks').some(t=>t.auto&&!t.done&&t.date>=Y.day())&&!await YKSConfirm.ask({title:'Çalışma planı yenilensin mi?',message:'Tamamlanmamış otomatik görevler yeni planla değiştirilecek. Elle eklediğin ve tamamladığın görevler korunur.',acceptLabel:'Planı yenile'}))return;
   const tasks=Y.plan(planState());
   if(mutate(()=>state.tasks=tasks)){render();toast('7 günlük planın hazır.');}
  }catch(err){toast(err.message);}return;
 }
 if(a==='plan-day'){planDate=b.dataset.date;render();return;}
 if(a==='topic-exam'){openSubject='';topicExam=b.dataset.value;render();return;}
 if(a==='exam-filter'){examFilter=b.dataset.value;render();return;}
 if(a==='note-filter'){noteFilter=b.dataset.value;render();return;}
 if(a==='review-note'){mutate(()=>{const n=state.notes.find(n=>n.id===id);n.done=!n.done;});render();return;}
 if(a.startsWith('delete-')){
  const types={task:['tasks','Görev','Görevi sil'],topic:['topics','Konu','Konuyu sil'],exam:['exams','Deneme','Denemeyi sil'],question:['questions','Soru kaydı','Kaydı sil'],note:['notes','Soru','Soruyu sil']};
  const type=types[a.slice(7)];if(!type)return;
  const [collection,label,acceptLabel]=type,record=state[collection].find(x=>x.id===id);if(!record)return;
  if(!await YKSConfirm.ask({title:label+' silinsin mi?',message:'“'+(record.title||record.subject||'Bu kayıt')+'” kalıcı olarak silinecek.',acceptLabel,danger:true}))return;
  if(mutate(()=>state[collection]=state[collection].filter(x=>x.id!==id),{collection,id,before:structuredClone(record)})){render();toast('Kayıt silindi.');}return;
 }
 if(a.startsWith('timer-')){await timerAction(a,b.dataset.value);return;}
 if(a==='export'){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='yks-yolu-yedek-'+Y.day()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Veri yedeğin indiriliyor.');}
});
document.addEventListener('toggle',e=>{
 const group=e.target;if(!group.matches?.('.subject-group'))return;
 if(group.open){openSubject=group.dataset.subject;document.querySelectorAll('.subject-group[open]').forEach(other=>{if(other!==group)other.open=false;});}
 else if(openSubject===group.dataset.subject)openSubject='';
},true);
document.addEventListener('input',e=>{
 if(e.target.closest('#profile-form'))profileDirty=true;
 if(e.target.id==='topic-search'){topicSearch=e.target.value;$('#topic-list').innerHTML=topicList();}
 if(e.target.closest('#modal-form'))updateExam();
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.access){const key=el.dataset.access,value=el.type==='checkbox'?el.checked:el.value;if(mutate(()=>state.appearance={...state.appearance,[key]:value})){applyAccessibility();toast('Erişilebilirlik ayarın kaydedildi.');}return;}
 if(el.id==='reminder-time'||el.id==='exam-date'){const key=el.id==='reminder-time'?'reminderTime':'examDate';if(mutate(()=>state.appearance={...state.appearance,[key]:el.value})){toast(key==='examDate'?'Sınav tarihi kaydedildi.':'Hatırlatma saati kaydedildi.');}return;}
 if(['study-exam','scholarship-class'].includes(el.id)){profileDirty=true;refreshProfileFields(selectedProfileExam($('#profile-form')));return;}
 if(el.dataset.task){mutate(()=>state.tasks.find(t=>t.id===el.dataset.task).done=el.checked);render();}
 if(el.dataset.topic){
  openSubject=el.closest('.subject-group')?.dataset.subject||openSubject;
  const openTopicGroups=[...document.querySelectorAll('.topic-group[open]')].map(group=>group.dataset.topicGroup);
  if(mutate(()=>{const topic=state.topics.find(t=>t.id===el.dataset.topic);if(!topic)return;topic.status=Number(el.value);if(isSubtopicRecord(topic))syncParentTopicStatus(topic.id);},inputAnchors.get(el))){
   $('#topic-list').innerHTML=topicList();
   openTopicGroups.forEach(id=>{const group=[...document.querySelectorAll('.topic-group')].find(item=>item.dataset.topicGroup===id);if(group)group.open=true;});
   [...document.querySelectorAll('[data-topic]')].find(x=>x.dataset.topic===el.dataset.topic)?.focus({preventScroll:true});
  }
 }
 if(el.id==='topic-status'){topicStatus=el.value;$('#topic-list').innerHTML=topicList();}
 if(el.id==='plan-date'){if(el.value){planDate=el.value;render();}}
 if(el.id==='exam-type')updateExam();
 if(['f-focus-minutes','f-break-minutes'].includes(el.id)){const key=el.id==='f-focus-minutes'?'focus':'break',n=Number(el.value);if(!Number.isInteger(n)||n<1||n>(key==='focus'?180:60)){toast('Geçerli bir tam dakika gir.');render();return;}const t=state.timer;if(!t.running)mutate(()=>{t[key]=n;if(t.mode===key)t.remaining=n*60;});render();}
});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='profile-form')return;e.preventDefault();
 const fd=new FormData(e.target),minutes=Number(fd.get('minutes')),exam=selectedProfileExam(e.target);
 if(!Y.examKeys.includes(exam))return;
 if(!Number.isInteger(minutes)||minutes<30||minutes>600){toast('Günlük süre 30–600 dakika arasında olmalı.');return;}
 const switching=exam!==profileBase.exam,t=state.timer;
 if(switching&&(t.running||t.remaining!==t[t.mode]*60)&&!await YKSConfirm.ask({title:'Hazırlık sınavı değiştirilsin mi?',message:'Açık odak oturumu sıfırlanacak. Tamamlanan çalışmaların ve diğer sınava ait kayıtların korunur.',acceptLabel:'Sınavı değiştir'}))return;
 if(mutate(()=>{
  state.profile=Y.changeProfile(profileBase,{exam,name:String(fd.get('name')).trim(),target:String(fd.get('target')).trim(),field:fd.get('field'),minutes});
  if(switching){state.timer.running=false;state.timer.end=null;state.timer.mode='focus';state.timer.remaining=state.timer.focus*60;}
  if(switching)state.timer.exam=exam;
 },{collection:'profile',id:'main',before:YKSSync.documents({...state,profile:profileBase}).get(YKSSync.key('profile','main'))})){openSubject='';topicSearch='';topicStatus='all';render();toast(Y.examLabel(exam)+' hazırlık ayarların kaydedildi.');}
});

$('#modal-form').addEventListener('submit',handleSubmit);
$('#modal').addEventListener('cancel',()=>{modalGeneration++;modalSaving=false;});
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
document.querySelector('.mobile-nav').addEventListener('click',e=>{
 const link=e.target.closest('a[data-page]');
 if(link&&location.hash===link.getAttribute('href')){
  e.preventDefault();$('#content').focus({preventScroll:true});window.scrollTo(0,0);
 }
});
window.addEventListener('hashchange',()=>{YKSConfirm.cancel();render();$('#content').focus({preventScroll:true});window.scrollTo(0,0);});
window.addEventListener('pageshow',()=>{updateTimer();updateDailyMotivation();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateTimer();updateDailyMotivation();}});
window.addEventListener('storage',e=>{if(!window.YKSCloud?.signedIn&&e.key===KEY&&e.newValue){try{const updated=JSON.parse(e.newValue);if(updated.version===1){state=Y.upgrade(updated);applyTheme();if(!$('#modal').open&&page!=='ayarlar')render();}}catch(err){toast('Diğer sekmedeki kayıt okunamadı.');}}});
const mobileHeader=window.matchMedia('(max-width:760px)');
function positionBreadcrumb(){
 const breadcrumb=$('#breadcrumb');
 const tools=$('.topbar-tools');
 if(mobileHeader.matches){$('#mobile-location').appendChild(breadcrumb);$('#mobile-header-tools').appendChild(tools);}
 else{$('.topbar').prepend(breadcrumb);$('.topbar').appendChild(tools);}
}
mobileHeader.addEventListener('change',positionBreadcrumb);
positionBreadcrumb();
render();updateTimer();setInterval(updateTimer,1000);setInterval(updateDailyMotivation,1000);setInterval(()=>{maybeReminder();if(page==='panel'){const card=$('.countdown-card');if(card)card.outerHTML=countdownHTML();}},30000);
if(storageError)toast('Önceki kayıtlar okunamadı. Verileri silmeden önce tarayıcı depolamasını kontrol et.');

// Remote updates change data immediately; preserve open forms until the user finishes.
function cloudReceive(next){
 initialThemePending=false;state=next;applyTheme();window.YKSCoach?.refresh(state);
 if(page==='yonetim')return;
 if(!document.querySelector('dialog[open]')&&!profileDirty&&!window.YKSCoach?.hasDraft&&!document.activeElement?.matches('input,select,textarea'))render();else remoteRenderPending=true;
}
document.addEventListener('focusin',e=>{
 const el=e.target;if(el.dataset.topic){const record=state.topics.find(x=>x.id===el.dataset.topic);if(record)inputAnchors.set(el,{collection:'topics',id:record.id,before:structuredClone(record)});}
});
document.addEventListener('focusout',()=>setTimeout(()=>{if(remoteRenderPending&&!profileDirty&&!window.YKSCoach?.hasDraft&&!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,select,textarea'))render();},120));
window.YKSCloud?.init({receive:cloudReceive,repaint:()=>render(),toast});
