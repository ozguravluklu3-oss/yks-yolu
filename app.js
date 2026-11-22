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
let state=Y.initial(), storageError=false;
try {const stored=localStorage.getItem(KEY);if(stored){const data=JSON.parse(stored);if(data.version!==1||!Array.isArray(data.topics)||!Array.isArray(data.tasks))throw Error();state={...state,...data,profile:{...state.profile,...data.profile},timer:{...state.timer,...data.timer}};}}catch(e){storageError=true;}
let openSubject='';
let page='panel',topicExam='TYT',topicSearch='',topicStatus='all',examFilter='TYT',planDate=Y.day(),noteFilter='all',modalKind='',lastFocus=null;
const titles={panel:'Öğrenci paneli',plan:'Çalışma planım',konular:'Konu takibi',takip:'Soru & denemeler',yanlislar:'Yanlış defterim',odak:'Odaklanma',ayarlar:'Hedefim ve ayarlar'};
const fieldNames={sayisal:'Sayısal',ea:'Eşit ağırlık',sozel:'Sözel',dil:'Dil'};
const themes={
 violet:{name:'Mor',description:'Sakin ve tanıdık',color:'#615bcd',background:'#f3f1ff'},
 ocean:{name:'Koyu Okyanus',description:'Derin mavi tonlar',color:'#7ab8f5',background:'#10283f'},
 forest:{name:'Orman',description:'Doğadan bir nefes',color:'#167453',background:'#e8f5ed'},
 sunset:{name:'Gün batımı',description:'Sıcak ve enerjik',color:'#b94932',background:'#fff0e8'},
 coffee:{name:'Koyu Kahve',description:'Sıcak ve sakin tonlar',color:'#dba873',background:'#2a1d17'},
 night:{name:'Gece',description:'Koyu görünüm',color:'#b7a7fa',background:'#1b1c2b'}
};
function applyTheme(){
 const theme=themes[state.appearance?.theme]?state.appearance.theme:'violet';
 document.documentElement.dataset.theme=theme;
 document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--hero').trim();
}
function appearanceSection(){
 const selected=themes[state.appearance?.theme]?state.appearance.theme:'violet';
 return '<section class="card settings-card" id="appearance-settings" tabindex="-1"><p class="eyebrow">SANA GÖRE BİR ÇALIŞMA ALANI</p><h2>Arayüz rengini seç</h2><p class="muted">Sana iyi gelen rengi bul. Seçimin anında uygulanır ve bu tarayıcıda hatırlanır.</p><div class="theme-options" role="group" aria-label="Arayüz renk teması">'+Object.entries(themes).map(([key,t])=>'<button type="button" class="theme-choice '+(key===selected?'selected':'')+'" data-action="theme" data-value="'+key+'" data-theme-choice="'+key+'" aria-pressed="'+(key===selected)+'"><span class="theme-preview" style="--preview-bg:'+t.background+';--preview-color:'+t.color+'" aria-hidden="true"><i></i><i></i><i></i></span><span class="theme-name">'+t.name+'</span><span class="theme-description">'+t.description+'</span><span class="theme-check">'+(key===selected?'Seçili':'Seç')+'</span></button>').join('')+'</div></section>';
}
const fmt=n=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(n);
const dateText=d=>new Date(d+'T12:00:00+03:00').toLocaleDateString('tr-TR',{day:'numeric',month:'short'});
const subjectOptions=selected=>Object.keys(Y.subjects).concat(state.topics.map(t=>t.subject)).filter((v,i,a)=>a.indexOf(v)===i&&Y.inField(v,state.profile.field)).map(x=>'<option '+(x===selected?'selected':'')+'>'+esc(x)+'</option>').join('');
const input=(name,label,type='text',value='',extra='')=>'<label for="f-'+name+'">'+label+'</label><input id="f-'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'>';
function toast(msg){$('#toast').textContent=msg;$('#toast').style.display='block';clearTimeout(toast.handle);toast.handle=setTimeout(()=>$('#toast').style.display='none',4500);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch(e){toast('Kayıt yapılamadı. Tarayıcı depolama alanını kontrol et veya görselsiz kaydet.');return false;}}
function mutate(fn){const old=structuredClone(state);fn();if(!save()){state=old;return false;}return true;}
function empty(title,text,action,label){return '<div class="empty"><span class="empty-symbol" aria-hidden="true">✧</span><h3>'+title+'</h3><p>'+text+'</p>'+(action?'<button class="button" data-action="'+action+'">'+label+'</button>':'')+'</div>';}
function heading(title,desc,action,label){return '<div class="heading"><div><p class="eyebrow">SENİN YOLUN, SENİN TEMPON</p><h1>'+title+'</h1><p class="muted">'+desc+'</p></div>'+(action?'<button class="button primary" data-action="'+action+'">'+label+'</button>':'')+'</div>';}
function tasksHTML(tasks){return tasks.length?tasks.map(t=>'<div class="task '+(t.done?'completed':'')+'"><input aria-label="'+esc(t.title)+' tamamlandı" type="checkbox" data-task="'+esc(t.id)+'" '+(t.done?'checked':'')+'><div><strong>'+esc(t.title)+'</strong><span class="muted">'+esc(t.subject)+' · '+t.minutes+' dk</span></div><button class="icon-button" data-action="delete-task" data-id="'+esc(t.id)+'" aria-label="'+esc(t.title)+' görevini sil">×</button></div>').join(''):empty('Bugün için temiz bir sayfa','Bir görev ekle veya hedefine göre haftalık planını oluştur.','task','İlk görevimi ekle');}
function completion(){const a=state.topics.filter(t=>Y.inField(t.subject,state.profile.field));return {all:a.length,done:a.filter(t=>t.status===2).length};}
function weekHTML(){const days=Array.from({length:7},(_,i)=>Y.shift(Y.day(),i-6));const values=days.map(d=>state.sessions.filter(s=>s.date===d).reduce((a,s)=>a+s.minutes,0));const max=Math.max(30,...values);return '<div class="week">'+days.map((d,i)=>'<div class="day"><small>'+values[i]+' dk</small><div class="bar" style="height:'+Math.max(3,values[i]/max*95)+'px"></div><span>'+new Date(d+'T12:00:00+03:00').toLocaleDateString('tr-TR',{weekday:'short'})+'</span></div>').join('')+'</div>';}
function progressHTML(){const subs=[...new Set(state.topics.filter(t=>Y.inField(t.subject,state.profile.field)).map(t=>t.subject))];return subs.slice(0,5).map(sub=>{const all=state.topics.filter(t=>t.subject===sub),done=all.filter(t=>t.status===2).length;return '<div class="progress-row"><div class="row-between">'+esc(sub)+'<span>'+done+' / '+all.length+' konu</span></div><div class="progress"><span style="width:'+Math.round(done/all.length*100)+'%"></span></div></div>';}).join('');}
function dailyMotivationHTML(){
 const quote=Y.dailyQuote();
 return '<section class="card daily-motivation" id="daily-motivation" data-date="'+quote.date+'" aria-labelledby="motivation-title"><div class="motivation-label"><span class="motivation-symbol" aria-hidden="true">✦</span><h2 id="motivation-title">Günün sözü</h2><time datetime="'+quote.date+'">'+dateText(quote.date)+'</time></div><blockquote>'+esc(quote.text)+'</blockquote><p class="muted">Bugün de kendin için bir adım.</p></section>';
}
function updateDailyMotivation(){
 const section=$('#daily-motivation');
 if(page==='panel'&&section&&section.dataset.date!==Y.day())section.outerHTML=dailyMotivationHTML();
}
function dashboard(){
 const today=Y.day(),tasks=state.tasks.filter(t=>t.date===today),done=tasks.filter(t=>t.done).length,c=completion();
 const minutes=state.sessions.filter(s=>s.date===today).reduce((a,s)=>a+s.minutes,0);
 const questions=state.questions.filter(x=>x.date===today).concat(state.exams.filter(x=>x.date===today)).reduce((a,x)=>a+x.correct+x.wrong,0);
 return heading('Merhaba'+(state.profile.name?', '+esc(state.profile.name):'')+' ☀','Küçük adımlar, büyük hedefler. Bugün kendin için bir adım at.','task','+ Görev ekle')+
 '<section class="hero"><div class="hero-text"><p class="eyebrow">HEDEFİNE BİRLİKTE</p><h2>'+esc(state.profile.target||'Geleceğine giden yol, bugünden başlar.')+'</h2><p>'+fieldNames[state.profile.field]+' · Günlük '+state.profile.minutes+' dakika çalışma hedefi. Planını kendine göre şekillendir.</p><button class="button" data-action="go-plan">Çalışma planımı aç</button></div><svg class="hero-art" viewBox="0 0 250 160" aria-hidden="true"><defs><linearGradient id="road"><stop stop-color="#7f79df"/><stop offset="1" stop-color="#b7b0ff"/></linearGradient></defs><circle cx="190" cy="35" r="30" fill="#ffffff08"/><circle cx="70" cy="110" r="65" fill="#ffffff05"/><path d="M25 145 C25 80 160 140 120 80 S180 60 215 20" fill="none" stroke="url(#road)" stroke-width="28" stroke-linecap="round"/><path d="M25 145 C25 80 160 140 120 80 S180 60 215 20" fill="none" stroke="#d9d6ff" stroke-width="2" stroke-dasharray="5 7"/><path d="M212 18v-12m0 0h21l-7 7 7 7h-21" fill="#9cddb9" stroke="#9cddb9" stroke-width="2"/><circle cx="25" cy="140" r="9" fill="#c4bfff"/><circle cx="25" cy="140" r="4" fill="#454175"/></svg></section>'+
 '<div class="stats">'+[['◷',fmt(minutes)+' dk','Bugünkü odak süren'],['✓',done+' / '+tasks.length,'Tamamlanan görev'],['▧',fmt(questions),'Bugün çözülen soru'],['▥',c.all?Math.round(c.done/c.all*100)+'%':'0%','Hedefindeki konu ilerlemesi']].map(x=>'<div class="stat"><span class="stat-icon" aria-hidden="true">'+x[0]+'</span><strong>'+x[1]+'</strong><p class="muted">'+x[2]+'</p></div>').join('')+'</div>'+
 '<div class="grid"><div><section class="card"><div class="card-head"><h2>Bugünün rotası</h2><span class="tag">'+dateText(today)+'</span></div>'+tasksHTML(tasks)+'</section><section class="card"><div class="card-head"><div><h2>Çalışma ritmin</h2><p class="muted">Son 7 günde tamamlanan odak oturumları</p></div><a href="#odak" class="text-link">Odaklan</a></div>'+weekHTML()+'</section></div><div><section class="card"><div class="card-head"><h2>Konularda neredesin?</h2><a class="text-link" href="#konular">Tümü</a></div>'+progressHTML()+'</section><section class="card"><p class="eyebrow">BİR KÜÇÜK HATIRLATMA</p><h2>Her gün mükemmel olmak zorunda değilsin.</h2><p class="muted">Bugün bitirdiğin bir konu, çözdüğün bir soru da ilerlemenin bir parçası.</p><div class="welcome">Kendi yoluna, kendi hızına odaklan.</div></section></div></div>'+
 (state.profile.name?'':'<div class="notice">Seni tanıyalım: <a class="text-link" href="#ayarlar">Adını, hedefini ve günlük çalışma süreni ayarla.</a></div>')+dailyMotivationHTML();
}
function planPage(){const dates=Array.from({length:7},(_,i)=>Y.shift(Y.day(),i));return heading('Çalışma planım','Gününü hafiflet. Ne zaman, ne çalışacağını önceden bil.','generate','Haftalık plan oluştur')+'<div class="notice">'+esc(state.profile.target||'Hedefini ayarlardan ekleyebilirsin.')+' · '+fieldNames[state.profile.field]+' · Günde '+state.profile.minutes+' dk. Plan, tamamlanmamış konularından hazırlanır; elle değiştirebilirsin.</div><div class="toolbar" style="margin-top:22px"><input aria-label="Plan tarihi" id="plan-date" type="date" value="'+planDate+'"><button class="button primary" data-action="task">+ Görev ekle</button><a href="#ayarlar" class="button">Plan ayarları</a></div><div class="tabs" style="max-width:100%;overflow:auto">'+dates.map(d=>'<button class="'+(d===planDate?'active':'')+'" data-action="plan-day" data-date="'+d+'">'+(d===Y.day()?'Bugün':dateText(d))+'</button>').join('')+'</div><section class="card"><div class="card-head"><h2>'+dateText(planDate)+' görevleri</h2><span class="tag">'+state.tasks.filter(t=>t.date===planDate).reduce((a,t)=>a+t.minutes,0)+' dk planlandı</span></div>'+tasksHTML(state.tasks.filter(t=>t.date===planDate))+'</section>';}
function topicsPage(){return heading('Konu takibi','Dersine dokun, konularını gör ve ilerlemeni takip et.','topic','+ Konu ekle')+'<p class="notice">Başlangıç konu listesi düzenlenebilir. Kendi kaynaklarına göre konu ekleyebilir veya silebilirsin. Gösterilen alan: <strong>'+fieldNames[state.profile.field]+'</strong>.</p><div class="tabs">'+(state.profile.field==='dil'?['TYT','YDT']:['TYT','AYT']).map(t=>'<button data-action="topic-exam" data-value="'+t+'" class="'+(topicExam===t?'active':'')+'">'+t+'</button>').join('')+'</div><div class="toolbar"><input id="topic-search" aria-label="Konu veya ders ara" placeholder="Konu veya ders ara…" value="'+esc(topicSearch)+'"><select id="topic-status" aria-label="Konu durumuna göre filtrele"><option value="all">Tüm durumlar</option>'+['Başlanmadı','Çalışılıyor','Tamamlandı'].map((x,i)=>'<option value="'+i+'" '+(topicStatus===String(i)?'selected':'')+'>'+x+'</option>').join('')+'</select></div><section class="card" id="topic-list">'+topicList()+'</section>';}
function topicList(){
 const filtered=state.topics.filter(t=>t.subject.startsWith(topicExam)&&Y.inField(t.subject,state.profile.field)&&(!topicSearch||(t.title+' '+t.subject).toLocaleLowerCase('tr').includes(topicSearch.toLocaleLowerCase('tr')))&&(topicStatus==='all'||t.status===Number(topicStatus)));
 if(!filtered.length)return empty('Bu filtrede konu yok','Farklı bir arama deneyebilir veya yeni konu ekleyebilirsin.','topic','Konu ekle');
 const groups=new Map();
 for(const topic of filtered){if(!groups.has(topic.subject))groups.set(topic.subject,[]);groups.get(topic.subject).push(topic);}
 const expanded=topicSearch?(groups.has(openSubject)?openSubject:groups.keys().next().value):openSubject;
 return '<div class="subject-list">'+[...groups].map(([subject,topics])=>{
  const all=state.topics.filter(t=>t.subject===subject),done=all.filter(t=>t.status===2).length;
  const rows=topics.map(t=>'<div class="topic"><div><p class="muted">'+esc(t.subject)+'</p><strong>'+esc(t.title)+'</strong></div><select aria-label="'+esc(t.title)+' durumu" data-topic="'+esc(t.id)+'">'+['Başlanmadı','Çalışılıyor','Tamamlandı'].map((s,i)=>'<option value="'+i+'" '+(t.status===i?'selected':'')+'>'+s+'</option>').join('')+'</select><button class="icon-button" data-action="delete-topic" data-id="'+esc(t.id)+'" aria-label="'+esc(t.title)+' konusunu sil">×</button></div>').join('');
  return '<details class="subject-group" name="subject-topics" data-subject="'+esc(subject)+'" '+(subject===expanded?'open':'')+'><summary><span class="subject-info"><strong>'+esc(subject)+'</strong><span class="subject-completion">'+done+' / '+all.length+' tamamlandı</span></span><span class="subject-count">'+topics.length+' '+(topicSearch||topicStatus!=='all'?'sonuç':'konu')+'</span><span class="subject-toggle" aria-hidden="true"></span></summary><div class="subject-topics">'+rows+'</div></details>';
 }).join('')+'</div>';
}

function chartHTML(){const rows=state.exams.filter(x=>x.type===examFilter).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)).slice(-10);if(!rows.length)return empty('İlk denemenle başla','Deneme sonuçların burada bir gelişim grafiğine dönüşecek.','exam','Deneme ekle');const max=examFilter==='TYT'?120:80,min=-max/4;const xy=(x,i)=>[45+i*470/Math.max(1,rows.length-1),160-(Y.net(x)-min)/(max-min)*140];return '<svg class="chart" viewBox="0 0 560 200" role="img" aria-label="'+esc(examFilter)+' net gelişimi: '+esc(rows.map(x=>dateText(x.date)+' '+fmt(Y.net(x))+' net').join(', '))+'">'+[max,max/2,0,min].map(n=>{const y=160-(n-min)/(max-min)*140;return '<line x1="40" x2="530" y1="'+y+'" y2="'+y+'"/><text x="4" y="'+(y+4)+'">'+n+'</text>';}).join('')+'<polyline points="'+rows.map((x,i)=>xy(x,i).join(',')).join(' ')+'" fill="none" stroke="#7c73d5" stroke-width="3"/>'+rows.map((x,i)=>{const [cx,cy]=xy(x,i);return '<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="#7c73d5"><title>'+esc(x.title)+': '+fmt(Y.net(x))+' net</title></circle><text x="'+cx+'" y="186" text-anchor="middle">'+dateText(x.date)+'</text>';}).join('')+'</svg>';}
function trackingPage(){const rows=state.exams.filter(x=>x.type===examFilter).sort((a,b)=>b.date.localeCompare(a.date));const qs=state.questions.slice().sort((a,b)=>b.date.localeCompare(a.date));return heading('Soru & denemeler','Rakamları kaydet. Gelişimini kendi sonuçlarınla takip et.','exam','+ Deneme ekle')+'<div class="tabs">'+['TYT','AYT','YDT'].map(t=>'<button class="'+(examFilter===t?'active':'')+'" data-action="exam-filter" data-value="'+t+'">'+t+'</button>').join('')+'</div><section class="card"><div class="card-head"><h2>Netlerinin yolculuğu</h2><span class="muted">'+examFilter+' · Doğru − yanlış / 4</span></div>'+chartHTML()+'</section><section class="card"><div class="card-head"><h2>Deneme kayıtların</h2><span class="tag">'+rows.length+' deneme</span></div>'+(rows.length?'<div class="table-wrap"><table><thead><tr><th>Deneme</th><th>Tarih</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th><th></th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.title)+'</td><td>'+dateText(x.date)+'</td><td>'+x.correct+'</td><td>'+x.wrong+'</td><td>'+x.blank+'</td><td><strong>'+fmt(Y.net(x))+'</strong></td><td><button class="icon-button" data-action="delete-exam" data-id="'+esc(x.id)+'" aria-label="'+esc(x.title)+' denemesini sil">×</button></td></tr>').join('')+'</tbody></table></div>':empty('Henüz deneme kaydı yok','İlk sonucunu ekleyerek gelişimini izlemeye başla.'))+'</section><section class="card"><div class="card-head"><div><h2>Günlük soru takibi</h2><p class="muted">Denemeler dışındaki soru çalışmalarını kaydet.</p></div><button class="button" data-action="question">+ Soru kaydı</button></div>'+(qs.length?'<div class="table-wrap"><table><thead><tr><th>Ders</th><th>Tarih</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th></th></tr></thead><tbody>'+qs.map(x=>'<tr><td>'+esc(x.subject)+'</td><td>'+dateText(x.date)+'</td><td>'+x.correct+'</td><td>'+x.wrong+'</td><td>'+x.blank+'</td><td><button class="icon-button" data-action="delete-question" data-id="'+esc(x.id)+'" aria-label="Soru kaydını sil">×</button></td></tr>').join('')+'</tbody></table></div>':empty('Her soru bir adım','Çözdüğün soruları ders ve tarih bilgisiyle kaydet.'))+'</section>';}
function notesPage(){const ns=state.notes.filter(n=>noteFilter==='all'||(noteFilter==='done'?n.done:!n.done&&n.review<=Y.day()));return heading('Yanlış defterim','Yanlışlarını bir sonraki doğrunun başlangıcına dönüştür.','note','+ Soru ekle')+'<div class="tabs">'+[['all','Tüm sorular'],['due','Tekrar zamanı'],['done','Tekrar edildi']].map(([v,l])=>'<button data-action="note-filter" data-value="'+v+'" class="'+(noteFilter===v?'active':'')+'">'+l+'</button>').join('')+'</div>'+(ns.length?'<div class="note-grid">'+ns.map(n=>'<article class="card note"><div class="row-between"><span class="tag">'+esc(n.subject)+'</span><button class="icon-button" data-action="delete-note" data-id="'+esc(n.id)+'" aria-label="'+esc(n.title)+' sorusunu sil">×</button></div><h3>'+esc(n.title)+'</h3>'+(n.image?'<img src="'+esc(n.image)+'" alt="'+esc(n.title)+' soru görseli" loading="lazy">':'')+'<p class="muted">'+esc(n.question)+'</p><details><summary>Çözüm notunu göster</summary><p>'+esc(n.solution||'Çözüm notu eklenmedi.')+'</p></details><div class="note-actions"><span class="muted">'+(n.done?'Tekrar edildi':'Tekrar: '+dateText(n.review))+'</span><button class="button small '+(n.done?'ghost':'primary')+'" data-action="review-note" data-id="'+esc(n.id)+'">'+(n.done?'Yeniden çalış':'Tekrar ettim')+'</button></div></article>').join('')+'</div>':empty('Yeni bir öğrenme fırsatı','Zorlandığın soruyu ve çözümünü buraya ekle; tekrar zamanı geldiğinde geri dön.','note','İlk sorumu ekle'));}
function timerPage(){return heading('Odaklanma','Bir seferde tek bir iş. Kalan her şey molanı bekleyebilir.')+'<section class="card timer-card"><div class="tabs"><button data-action="timer-mode" data-value="focus" class="'+(state.timer.mode==='focus'?'active':'')+'">Odaklan</button><button data-action="timer-mode" data-value="break" class="'+(state.timer.mode==='break'?'active':'')+'">Mola ver</button></div><div class="timer-ring" id="timer-ring"><div class="timer-face"><strong id="timer-text">25:00</strong><span id="timer-label"></span></div></div><div class="timer-actions"><button class="button primary" id="timer-start" data-action="timer-toggle">Başlat</button><button class="button" data-action="timer-reset">Sıfırla</button></div><p class="muted">Tamamlanan odak oturumları çalışma sürene eklenir.<br>Mola süreleri ve sıfırlanan oturumlar sayılmaz.</p><div class="timer-settings"><div>'+input('focus-minutes','Çalışma (dk)','number',state.timer.focus,'min="1" max="180" step="1" '+(state.timer.running?'disabled':''))+'</div><div>'+input('break-minutes','Mola (dk)','number',state.timer.break,'min="1" max="60" step="1" '+(state.timer.running?'disabled':''))+'</div></div><p class="form-hint">Sayaç sayfa kapalıyken de bitiş saatine göre hesaplanır. Otomatik olarak yeni oturum başlamaz.</p></section><section class="card" style="max-width:690px;margin:22px auto"><div class="card-head"><h2>Son 7 günlük odak süren</h2></div>'+weekHTML()+'</section>';}
function settingsPage(){return heading('Hedefim ve ayarlar','Planın hayatına uyum sağlasın. Hedefini ve zamanını kendine göre belirle.')+'<section class="card settings-card"><form id="profile-form"><h2>Seni tanıyalım</h2>'+input('name','Adın','text',state.profile.name,'maxlength="40" placeholder="Sana nasıl hitap edelim?"')+input('target','Hedefin','text',state.profile.target,'maxlength="120" placeholder="Örn. Hacettepe Üniversitesi · Bilgisayar Mühendisliği"')+'<div class="form-grid"><div><label for="field">Alanım</label><select id="field" name="field">'+Object.entries(fieldNames).map(([v,l])=>'<option value="'+v+'" '+(state.profile.field===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div><div>'+input('minutes','Günlük çalışma süresi (dk)','number',state.profile.minutes,'required min="30" max="600" step="15"')+'</div></div><p class="form-hint">Planlayıcı TYT konularını ve seçtiğin alanın AYT / YDT konularını kullanır. Hedefin bir hatırlatmadır; puan veya sıralama tahmini yapılmaz.</p><button class="button primary" type="submit">Ayarları kaydet</button></form></section>'+appearanceSection()+(window.YKSPWA?.settingsHTML()||'')+'<section class="card settings-card"><h2>Verilerin seninle kalsın</h2><p class="muted">Kayıtların yalnızca bu cihazdaki bu tarayıcıda saklanır. Tarayıcı verilerini silmeden önce yedek indir. Bu sürümde üyelik ve cihazlar arası eşitleme bulunmaz.</p><button class="button" data-action="export">Yedeğimi indir</button></section>';}
function render(){applyTheme();if(state.profile.field==='dil'&&topicExam==='AYT')topicExam='YDT';if(state.profile.field!=='dil'&&topicExam==='YDT')topicExam='AYT';page=location.hash.slice(1)||'panel';if(!titles[page])page='panel';document.querySelectorAll('[data-page]').forEach(a=>{a.classList.toggle('active',a.dataset.page===page);if(a.dataset.page===page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});$('#breadcrumb').textContent='Çalışma alanım / '+titles[page];$('.avatar').textContent=(state.profile.name||'Ö').slice(0,1).toLocaleUpperCase('tr');document.title=titles[page]+' · YKS Yolu';$('#content').innerHTML=({panel:dashboard,plan:planPage,konular:topicsPage,takip:trackingPage,yanlislar:notesPage,odak:timerPage,ayarlar:settingsPage}[page])();window.YKSPWA?.refresh();if(page==='odak')updateTimer();}
function showModal(kind){modalKind=kind;lastFocus=document.activeElement;$('#form-error').textContent='';$('#modal-form').reset();let body='',title='';
 if(kind==='task'){title='Bir adım ekle';body=input('title','Görev','text','','required maxlength="120" placeholder="Örn. Paragraf: 30 soru çöz"')+'<label for="subject">Ders</label><select id="subject" name="subject">'+subjectOptions()+'</select><div class="form-grid"><div>'+input('date','Tarih','date',page==='plan'?planDate:Y.day(),'required')+'</div><div>'+input('minutes','Süre (dk)','number',45,'required min="5" max="600" step="5"')+'</div></div>';}
 if(kind==='topic'){title='Konu ekle';body='<label for="subject">Ders</label><select id="subject" name="subject">'+subjectOptions(topicExam==='TYT'?'TYT Türkçe':state.profile.field==='dil'?'YDT İngilizce':['sayisal','ea'].includes(state.profile.field)?'AYT Matematik':'AYT Edebiyat')+'</select>'+input('title','Konu adı','text','','required maxlength="120"');}
 if(kind==='exam'){title='Deneme sonucu ekle';body=input('title','Deneme adı','text','','required maxlength="100" placeholder="Örn. Haftalık TYT denemesi"')+'<div class="form-grid"><div><label for="exam-type">Sınav</label><select name="type" id="exam-type">'+['TYT','AYT','YDT'].map(t=>'<option '+(examFilter===t?'selected':'')+'>'+t+'</option>').join('')+'</select></div><div>'+input('date','Tarih','date',Y.day(),'required max="'+Y.day()+'"')+'</div></div><div class="form-grid three"><div>'+input('correct','Doğru','number',0,'required min="0" max="120" step="1"')+'</div><div>'+input('wrong','Yanlış','number',0,'required min="0" max="120" step="1"')+'</div><div>'+input('blank','Boş','number',examFilter==='TYT'?120:80,'readonly')+'</div></div><p class="form-hint">Tam deneme: TYT 120, AYT / YDT 80 soru. Boş sayısı otomatik hesaplanır.</p><p class="notice">Netin: <strong id="net-preview">0</strong></p>';}
 if(kind==='question'){title='Soru çalışması ekle';body='<label for="subject">Ders</label><select id="subject" name="subject">'+subjectOptions()+'</select>'+input('date','Tarih','date',Y.day(),'required max="'+Y.day()+'"')+'<div class="form-grid three">'+[['correct','Doğru'],['wrong','Yanlış'],['blank','Boş']].map(([n,l])=>'<div>'+input(n,l,'number',0,'required min="0" max="1000" step="1"')+'</div>').join('')+'</div><p class="form-hint">Buraya deneme dışında çözdüğün soruları ekle.</p>';}
 if(kind==='note'){title='Yanlış defterine ekle';body='<label for="subject">Ders</label><select id="subject" name="subject">'+subjectOptions()+'</select>'+input('title','Konu / soru başlığı','text','','required maxlength="100"')+'<label for="question">Soru veya kaynak notu</label><textarea id="question" name="question" maxlength="3000" placeholder="Soruyu yaz veya kaynak ve sayfa numarasını ekle."></textarea>'+input('image','Soru görseli (isteğe bağlı)','file','','accept="image/png,image/jpeg,image/webp"')+'<p class="form-hint">PNG, JPEG veya WebP; en fazla 400 KB. Çok sayıda görsel tarayıcı alanını doldurabilir.</p><label for="solution">Çözüm notun</label><textarea id="solution" name="solution" maxlength="3000" placeholder="Nerede zorlandın, nasıl çözülüyor?"></textarea>'+input('review','Tekrar tarihi','date',Y.shift(Y.day(),3),'required');}
 $('#modal-title').textContent=title;$('#modal-body').innerHTML=body;$('#modal').showModal();
}
function closeModal(){$('#modal').close();if(lastFocus?.isConnected)lastFocus.focus();}
function updateExam(){if(modalKind!=='exam'||!$('#modal').open)return;const f=$('#modal-form'),c=Number(f.elements.correct.value),w=Number(f.elements.wrong.value),limit=f.elements.type.value==='TYT'?120:80;f.elements.blank.value=limit-c-w;$('#net-preview').textContent=fmt(c-w/4);}
async function handleSubmit(e){
 e.preventDefault();const f=e.currentTarget,fd=new FormData(f),get=n=>String(fd.get(n)||'').trim(),num=n=>Number(get(n));
 try{
 let record={id:Y.id()},collection='';
 if(modalKind==='task'){record={...record,title:get('title'),subject:get('subject'),date:get('date'),minutes:num('minutes'),done:false,auto:false};if(!record.title)throw Error('Görev adını yaz.');collection='tasks';}
 if(modalKind==='topic'){if(!get('title'))throw Error('Konu adını yaz.');record={...record,title:get('title'),subject:get('subject'),status:0};if(state.topics.some(t=>t.subject===record.subject&&t.title.toLocaleLowerCase('tr')===record.title.toLocaleLowerCase('tr')))throw Error('Bu konu zaten listende var.');collection='topics';}
 if(modalKind==='exam'||modalKind==='question'){const correct=num('correct'),wrong=num('wrong'),blank=num('blank');const limit=modalKind==='exam'?(get('type')==='TYT'?120:80):correct+wrong+blank;Y.validateCounts(correct,wrong,blank,limit);if(modalKind==='question'&&limit===0)throw Error('En az bir soru ekle.');if(get('date')>Y.day())throw Error('Gelecekteki bir güne sonuç ekleyemezsin.');record={...record,date:get('date'),correct,wrong,blank};if(modalKind==='exam'){if(!get('title'))throw Error('Deneme adını yaz.');record.type=get('type');record.title=get('title');collection='exams';}else{record.subject=get('subject');collection='questions';}}
 if(modalKind==='note'){if(!get('title'))throw Error('Bir başlık yaz.');let image='';const file=fd.get('image');if(file?.size){if(file.size>400*1024)throw Error('Görsel en fazla 400 KB olabilir.');if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG, JPEG veya WebP görsel seç.');image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Görsel okunamadı.'));reader.readAsDataURL(file);});}if(!get('question')&&!image)throw Error('Bir soru, kaynak notu veya görsel ekle.');record={...record,title:get('title'),subject:get('subject'),question:get('question'),solution:get('solution'),review:get('review'),image,done:false};collection='notes';}
 if(!collection)throw Error('Kayıt türü bulunamadı.');
 if(mutate(()=>state[collection].push(record))){closeModal();render();toast('Kaydedildi. Bir adım daha ilerledin.');}
 }catch(err){$('#form-error').textContent=err.message;}
}
function updateTimer(){
 const t=state.timer,left=Y.timerLeft(t);
 if(page==='odak'&&$('#timer-text')){const total=t[t.mode]*60;$('#timer-text').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');$('#timer-label').textContent=t.mode==='focus'?'Şimdi sadece çalışmana odaklan.':'Bir nefes al, kendine zaman ayır.';$('#timer-start').textContent=t.running?'Duraklat':'Başlat';$('#timer-ring').style.setProperty('--progress',Math.min(100,Math.max(0,(1-left/total)*100))+'%');}
 if(t.running&&left===0){const focus=t.mode==='focus';if(mutate(()=>{if(focus)state.sessions.push({id:'focus-'+t.end,date:Y.day(new Date(t.end)),minutes:t.focus});state.timer.running=false;state.timer.end=null;state.timer.remaining=t[t.mode]*60;})){render();toast(focus?'Odak oturumun tamamlandı ve kaydedildi. Mola verebilirsin.':'Molan bitti. Hazır olduğunda yeni oturuma başla.');}}
}
async function timerAction(action,value){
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
   else{t.end=Date.now()+t.remaining*1000;t.running=true;}
  }else{
   if(action==='timer-mode')t.mode=value;
   t.running=false;t.end=null;t.remaining=t[t.mode]*60;
  }
 });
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
   applyTheme();document.querySelectorAll('[data-theme-choice]').forEach(button=>{const selected=button.dataset.themeChoice===theme;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));button.querySelector('.theme-check').textContent=selected?'Seçili':'Seç';});
   toast(themes[theme].name+' teması kaydedildi.');
  }return;
 }
 if(a==='settings'){location.hash='ayarlar';return;}
 if(a==='go-plan'){location.hash='plan';return;}
 if(a==='generate'){
  try{
   if(state.tasks.some(t=>t.auto&&!t.done&&t.date>=Y.day())&&!await YKSConfirm.ask({title:'Çalışma planı yenilensin mi?',message:'Tamamlanmamış otomatik görevler yeni planla değiştirilecek. Elle eklediğin ve tamamladığın görevler korunur.',acceptLabel:'Planı yenile'}))return;
   const tasks=Y.plan(state);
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
  if(mutate(()=>state[collection]=state[collection].filter(x=>x.id!==id))){render();toast('Kayıt silindi.');}return;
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
 if(e.target.id==='topic-search'){topicSearch=e.target.value;$('#topic-list').innerHTML=topicList();}
 if(e.target.closest('#modal-form'))updateExam();
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.task){mutate(()=>state.tasks.find(t=>t.id===el.dataset.task).done=el.checked);render();}
 if(el.dataset.topic){
  openSubject=el.closest('.subject-group')?.dataset.subject||openSubject;
  if(mutate(()=>state.topics.find(t=>t.id===el.dataset.topic).status=Number(el.value))){
   $('#topic-list').innerHTML=topicList();
   [...document.querySelectorAll('[data-topic]')].find(x=>x.dataset.topic===el.dataset.topic)?.focus({preventScroll:true});
  }
 }
 if(el.id==='topic-status'){topicStatus=el.value;$('#topic-list').innerHTML=topicList();}
 if(el.id==='plan-date'){if(el.value){planDate=el.value;render();}}
 if(el.id==='exam-type')updateExam();
 if(['f-focus-minutes','f-break-minutes'].includes(el.id)){const key=el.id==='f-focus-minutes'?'focus':'break',n=Number(el.value);if(!Number.isInteger(n)||n<1||n>(key==='focus'?180:60)){toast('Geçerli bir tam dakika gir.');render();return;}const t=state.timer;if(!t.running)mutate(()=>{t[key]=n;if(t.mode===key)t.remaining=n*60;});render();}
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='profile-form')return;e.preventDefault();const fd=new FormData(e.target),minutes=Number(fd.get('minutes'));if(!Number.isInteger(minutes)||minutes<30||minutes>600){toast('Günlük süre 30–600 dakika arasında olmalı.');return;}if(mutate(()=>state.profile={name:String(fd.get('name')).trim(),target:String(fd.get('target')).trim(),field:String(fd.get('field')),minutes})){render();toast('Hedefin ve plan ayarların güncellendi.');}
});
$('#modal-form').addEventListener('submit',handleSubmit);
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
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{const updated=JSON.parse(e.newValue);if(updated.version===1){state=updated;applyTheme();if(!$('#modal').open&&page!=='ayarlar')render();}}catch(err){toast('Diğer sekmedeki kayıt okunamadı.');}}});
const mobileHeader=window.matchMedia('(max-width:760px)');
function positionBreadcrumb(){
 const breadcrumb=$('#breadcrumb');
 const tools=$('.topbar-tools');
 if(mobileHeader.matches){$('#mobile-location').appendChild(breadcrumb);$('#mobile-header-tools').appendChild(tools);}
 else{$('.topbar').prepend(breadcrumb);$('.topbar').appendChild(tools);}
}
mobileHeader.addEventListener('change',positionBreadcrumb);
positionBreadcrumb();
render();updateTimer();setInterval(updateTimer,1000);setInterval(updateDailyMotivation,1000);
if(storageError)toast('Önceki kayıtlar okunamadı. Verileri silmeden önce tarayıcı depolamasını kontrol et.');
