/* Account transport, durable offline outbox and same-origin live synchronization. */
(()=>{
'use strict';
const S=YKSSync,C=window.YKS_CLOUD||{},guestKey='yks-yolu-v1',activeKey='yks-active-account';
const legacy=location.origin===C.legacyOrigin;
let hooks,user=null,base=null,docs=null,revision=0,pending=[],socket=null,db=null,working=false,ready=false,notice='Hesap kontrol ediliyor…',retry=null,pulling=null,conflictOpen=false,stopped=false,offlineAccount=false,generation=0,authNeeded=false;
const $=s=>document.querySelector(s),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuid=()=>crypto.randomUUID();
async function database(){if(db)return db;db=await new Promise((resolve,reject)=>{const r=indexedDB.open('yks-cloud-v1',1);r.onupgradeneeded=()=>{r.result.createObjectStore('cache');r.result.createObjectStore('outbox',{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});return db;}
async function storage(store,method,...args){const d=await database();return new Promise((resolve,reject)=>{const tx=d.transaction(store,method==='get'||method==='getAll'?'readonly':'readwrite');let result;const r=tx.objectStore(store)[method](...args);r.onsuccess=()=>{result=r.result;};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Cihaz kaydı yapılamadı.'));});}
async function api(path,body){const headers=body===undefined?{}:{'Content-Type':'application/json','X-YKS-Request':'1'};if(user&&(path.startsWith('state')||path.startsWith('account/')&&path!=='account/recover'))headers['X-YKS-Owner']=user.id;const r=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers,body:body===undefined?undefined:JSON.stringify(body)});const data=await r.json();if(!r.ok){const e=Error(data.error||'İşlem tamamlanamadı.');e.status=r.status;e.data=data;throw e;}return data;}
function status(text){notice=text;document.querySelectorAll('[data-sync-status]').forEach(e=>e.textContent=notice);const top=$('#cloud-status');if(top)top.dataset.state=user?'signed-in':'guest';}
function cache(){return storage('cache','put',{user,base,records:[...docs],revision},user.id);}
function optimistic(){let result=docs;for(const op of pending)result=S.apply(result,op.changes,true).docs;return S.materialize(result,base);}
function publish(){if(docs&&hooks)hooks.receive(optimistic());}
function accountHTML(){
 if(legacy)return '<section class="card settings-card" id="account-settings"><h2>Hesabınla her cihazda</h2><p>Yeni hesaplı sürümde çalışmalarını telefonun ve bilgisayarında eşitle.</p><a class="button primary" href="'+escape(C.origin||'#')+'/yks-yolu/">Hesaplı sürüme geç</a><p class="muted">Buradaki kayıtlarını yeni sürümdeki “Eski siteden aktar” seçeneğiyle taşıyabilirsin.</p></section>';
 if(!user)return '<section class="card settings-card" id="account-settings"><h2>Çalışmaların her cihazında</h2><p>Hesabına giriş yap; planın, konuların ve yanlış defterin cihazların arasında eşitlensin.</p><button class="button primary" data-cloud="signin">Giriş yap / Hesap oluştur</button><p class="muted" data-sync-status>'+escape(notice)+'</p></section>';
 return '<section class="card settings-card" id="account-settings"><h2>Hesabım</h2><p>'+escape(user.name)+' · '+escape(user.email)+'</p><p class="sync-message" data-sync-status>'+escape(notice)+'</p><div class="cloud-actions">'+(authNeeded?'<button class="button primary" data-cloud="signin">Yeniden giriş yap</button>':'')+'<button class="button" data-cloud="devices">Cihazlarım</button><button class="button" data-cloud="password">Parolamı değiştir</button><button class="button" data-cloud="recovery">Kurtarma kodunu yenile</button><button class="button" data-cloud="import">Bu cihazdaki kayıtları aktar</button><button class="button" data-cloud="legacy">Eski siteden aktar</button><button class="button" data-cloud="retry">Eşitlemeyi dene</button><button class="button" data-cloud="logout">Çıkış yap</button><button class="button danger" data-cloud="delete">Hesabımı sil</button></div><p class="muted">Parolanı unutursan kurtarma kodun gerekir. Kodunu güvenli bir yerde sakla. Çıkış yaptığında cihazdaki hesapsız çalışma alanına dönersin.</p></section>';
}
function dialog(){let el=$('#account-dialog');if(!el){el=document.createElement('dialog');el.id='account-dialog';el.setAttribute('aria-labelledby','account-title');document.body.appendChild(el);el.addEventListener('click',e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();}});}return el;}
function show(title,html){const el=dialog();el.innerHTML='<div class="dialog-top"><h2 id="account-title">'+title+'</h2><button class="icon-button" data-cloud="close" aria-label="Pencereyi kapat">×</button></div>'+html+'<p id="account-error" class="error" role="alert"></p>';if(!el.open)el.showModal();return el;}
function field(name,label,type='text',extra=''){return '<label for="cloud-'+name+'">'+label+'</label><input id="cloud-'+name+'" name="'+name+'" type="'+type+'" required '+extra+'>';}
function authForm(kind='signin'){
 const signup=kind==='signup',recover=kind==='recover';
 show(signup?'Hesap oluştur':recover?'Hesabını kurtar':'Tekrar hoş geldin','<form data-account-form="'+kind+'">'+(signup?field('name','Adın','text','maxlength="40" autocomplete="given-name"'):'')+field('email','E-posta adresin','email','autocomplete="email" maxlength="254"')+(recover?field('code','Kurtarma kodun','text','autocomplete="off"'):'')+field('password',recover?'Yeni parolan':'Parolan','password','minlength="12" maxlength="128" autocomplete="'+(signup||recover?'new-password':'current-password')+'"')+(signup?'<p class="form-hint">En az 12 karakter kullan. E-posta doğrulama mesajı gönderilmez; parolanı sıfırlamak için kurtarma kodun gerekir.</p><label class="cloud-check"><input type="checkbox" name="import" checked> Bu cihazdaki hesapsız çalışmalarımı hesabıma aktar.</label>':'')+'<button class="button primary" type="submit">'+(signup?'Hesabımı oluştur':recover?'Parolamı yenile':'Giriş yap')+'</button></form><div class="cloud-actions">'+(signup||recover?'<button class="button ghost" data-cloud="signin">Girişe dön</button>':'<button class="button ghost" data-cloud="signup">Hesap oluştur</button><button class="button ghost" data-cloud="recover">Parolamı unuttum</button>')+'</div>');
}
function showCode(code){show('Kurtarma kodunu sakla','<p>Parolanı unutursan hesabına bu kodla dönebilirsin. Yeni kod oluşturduğunda önceki kod geçersiz olur.</p><textarea id="recovery-code" readonly aria-label="Kurtarma kodu">'+escape(code)+'</textarea><div class="cloud-actions"><button class="button primary" data-cloud="download-code">Kodu indir</button><button class="button" data-cloud="close">Sakladım</button></div>');}
async function pull(full=false,minimumRevision=0){
 const current=generation;
 if(pulling){await pulling;if(current!==generation)return;if(full||revision<minimumRevision)return pull(full,minimumRevision);return;}
 pulling=(async()=>{const data=await api('state'+(!full&&docs?'?since='+revision:''));if(current!==generation)return;if(data.state){base=data.state;docs=S.documents(data.state);}else for(const r of data.records)docs.set(S.key(r.collection,r.id),r.value);revision=data.revision;await cache();if(current===generation)publish();})();
 try{await pulling;}finally{pulling=null;}
 if(current===generation&&revision<minimumRevision)throw Object.assign(Error('Güncel kayıtlar henüz alınamadı. Eşitleme yeniden denenecek.'),{status:503});
}
function connect(){
 if(!user||stopped||socket||!navigator.onLine)return;
 const owner=user.id,ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/live?owner='+encodeURIComponent(owner));socket=ws;
 ws.onopen=()=>{if(socket!==ws||user?.id!==owner){ws.close();return;}offlineAccount=false;status(pending.length?'Değişiklikler eşitleniyor…':'Tüm cihazların güncel.');flush();};
 ws.onmessage=e=>{if(socket!==ws||user?.id!==owner||e.data==='pong')return;try{const event=JSON.parse(e.data);if(event.type==='changed'&&Number.isSafeInteger(event.revision)&&event.revision>=0)pull(false,event.revision).then(()=>{if(!pending.length)status('Tüm cihazların güncel.');}).catch(handleNetwork);}catch{}};
 ws.onclose=e=>{if(socket!==ws)return;socket=null;if(e.code===4001){authNeeded=true;window.YKSAdmin?.reset();window.dispatchEvent(new Event('yks-identity'));status('Oturumun kapatıldı. Yeniden giriş yap.');stopped=true;authForm();return;}if(!stopped){status('Bağlantı bekleniyor. Kayıtların bu cihazda korunuyor.');schedule();}};
 ws.onerror=()=>ws.close();
}
function schedule(){clearTimeout(retry);if(!stopped)retry=setTimeout(()=>{connect();flush();},5000+Math.random()*2000);}
function handleNetwork(e){if(e.status===401||e.data?.code==='ACCOUNT_CHANGED'){const first=!authNeeded;authNeeded=true;stopped=true;socket?.close();window.YKSAdmin?.reset();window.dispatchEvent(new Event('yks-identity'));status('Oturumun sona erdi. Giriş yapınca kayıtların eşitlenecek.');if(first&&!dialog().open)authForm();}else{status(e.status&&e.status<500?e.message:'Çevrimdışısın. Değişikliklerin bu cihazda bekliyor.');schedule();}}
async function resolveConflict(op){
 if(conflictOpen)return false;conflictOpen=true;
 try{
  await pull();status('Bir kayıt için seçimin bekleniyor.');
  const keep=await YKSConfirm.ask({title:'Bu kayıt diğer cihazında değişti',message:'Aynı alan için iki farklı değişiklik var. “Benim değişikliğim” ile bu cihazda yaptığını uygula. “Vazgeç” ile diğer cihazdaki güncel kaydı kullan.',acceptLabel:'Benim değişikliğim'});
  if(keep){const changes=S.rebase(docs,op.changes);if(changes.length){const replacement={id:uuid(),userId:user.id,changes,created:Date.now()};await storage('outbox','put',replacement);pending.splice(pending.indexOf(op),1,replacement);}else pending.splice(pending.indexOf(op),1);}
  else pending.splice(pending.indexOf(op),1);
  await storage('outbox','delete',op.id);publish();return true;
 }finally{conflictOpen=false;}
}
async function flush(){
 if(working||!user||!ready||stopped)return;working=true;let failed=false;const current=generation;
 try{
  for(const op of pending){if(!op.durable)await storage('outbox','put',{...op,durable:true});op.durable=true;}
  while(pending.length&&!stopped&&current===generation){const op=pending[0];if(op.userId!==user.id)throw Error('Kayıt farklı bir hesaba ait.');status('Değişiklikler eşitleniyor…');try{const acknowledged=await api('sync',{id:op.id,owner:op.userId,changes:op.changes});if(current!==generation)return;await pull(false,acknowledged.revision);await storage('outbox','delete',op.id);if(current!==generation)return;pending.splice(pending.indexOf(op),1);publish();}catch(e){if(current!==generation)return;if(e.status===409){if(!await resolveConflict(op))break;continue;}throw e;}}
  if(current!==generation||stopped)return;
  await pull();offlineAccount=false;status(pending.length?'Değişiklikler eşitleniyor…':'Tüm cihazların güncel.');connect();
 }catch(e){failed=true;handleNetwork(e);}finally{working=false;if(pending.length&&!stopped){if(failed)schedule();else setTimeout(flush,0);}}
}
function commit(before,after,anchor){
 if(!ready){hooks.toast('Hesabın yükleniyor. Birkaç saniye sonra tekrar dene.');return false;}
 if(!user)return null;
 let changes=S.diff(before,after);
 if(anchor){const match=changes.find(c=>c.collection===anchor.collection&&c.id===anchor.id);if(match)match.before=S.clone(anchor.before);}
 changes=changes.filter(c=>!S.equal(c.before,c.after));if(!changes.length){publish();return true;}
 const op={id:uuid(),userId:user.id,created:Date.now(),changes,durable:false};pending.push(op);status('Bu cihaza kaydediliyor…');publish();
 storage('outbox','put',{...op,durable:true}).then(()=>{op.durable=true;flush();}).catch(()=>{status('Cihaz depolaması dolu. Sayfayı kapatmadan yedek indir.');hooks.toast('Değişiklik henüz kalıcı kaydedilemedi. Yedek indir; depolamayı kontrol et.');});return true;
}
async function establish(identity){
 const oldUser=user?.id;window.YKSAdmin?.reset();generation++;ready=false;user=identity.user;authNeeded=false;stopped=false;offlineAccount=false;
 const cached=await storage('cache','get',user.id);pending=(await storage('outbox','getAll')).filter(op=>op.userId===user.id);
 base=cached?.base||null;docs=cached?new Map(cached.records):null;revision=cached?.revision||0;
 try{await pull(true);}catch(e){if(!cached||e.status===401){user=null;throw e;}offlineAccount=true;publish();handleNetwork(e);}
 localStorage.setItem(activeKey,user.id);ready=true;window.dispatchEvent(new Event('yks-identity'));hooks.repaint();if(oldUser!==user.id)socket?.close();socket=null;connect();flush();
}
function guest(){try{return YKS.upgrade(JSON.parse(localStorage.getItem(guestKey)));}catch{return YKS.initial();}}
async function importState(data){
 if(!user)throw Error('Önce giriş yap.');
 const incoming=YKS.upgrade(data),defaults=YKS.initial();const imported=S.diff(defaults,incoming);
 const changes=[];for(const c of imported){const current=docs.get(S.key(c.collection,c.id))??null;
  // Import only non-default local choices. New cloud records remain untouched.
  if(c.collection==='timer')continue;
  if(c.collection==='profile'&&!incoming.profile.name)c.after={...c.after,name:user.name};
  const value=S.apply(new Map([[S.key(c.collection,c.id),current]]),[c],true).docs.get(S.key(c.collection,c.id));
  if(!S.equal(current,value))changes.push({...c,before:S.clone(current),after:value});
 }
 if(!changes.length){hooks.toast('Aktarılacak yeni kayıt bulunamadı.');return;}
 // Keep photo uploads below a single request's size limit.
 let chunk=[],size=0;for(const c of changes){const length=JSON.stringify(c).length;if(chunk.length&&(size+length>1500000||chunk.length>=500)){await enqueue(chunk);chunk=[];size=0;}chunk.push(c);size+=length;}if(chunk.length)await enqueue(chunk);
 publish();hooks.repaint();hooks.toast('Kayıtların aktarım kuyruğuna alındı.');flush();
}
async function enqueue(changes){const op={id:uuid(),userId:user.id,created:Date.now(),changes,durable:true};await storage('outbox','put',op);pending.push(op);}
async function leave(){
 if(pending.length){await flush();if(pending.length)throw Error('Eşitlenmemiş kayıtların var. Bağlantı gelince tekrar dene; önce yedeğini de indirebilirsin.');}
 const id=user.id;await api('auth/sign-out',{});stopped=true;generation++;socket?.close();socket=null;localStorage.removeItem(activeKey);try{await storage('cache','delete',id);}catch{}user=null;docs=null;pending=[];window.YKSAdmin?.reset();window.dispatchEvent(new Event('yks-identity'));hooks.receive(guest());hooks.repaint();status('Hesapsız kullanıyorsun. Kayıtların bu cihazda.');
}
let transfer=null;
async function legacyImport(){
 if(!C.legacyOrigin)throw Error('Eski site bağlantısı ayarlanmamış.');
 const nonce=uuid(),popup=window.open(C.legacyOrigin+C.legacyPath+'?transfer='+nonce,'yks-transfer','width=600,height=720');if(!popup)throw Error('Aktarım için açılır pencereye izin ver.');transfer={nonce,popup};hooks.toast('Eski site penceresinden aktarımı onayla.');
}
window.addEventListener('message',async e=>{
 if(!transfer||e.origin!==C.legacyOrigin||e.source!==transfer.popup||e.data?.nonce!==transfer.nonce||e.data?.type!=='yks-transfer')return;
 transfer.popup.close();transfer=null;
 try{if(await YKSConfirm.ask({title:'Eski çalışmaların aktarılsın mı?',message:'Eski sitedeki ilerlemen bu hesaba eklenecek. Aynı kayıtlarda eski sitedeki seçimler kullanılacak.',acceptLabel:'Çalışmalarımı aktar'}))await importState(e.data.state);}catch(error){hooks.toast(error.message);}
});
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-cloud]');if(!button)return;const action=button.dataset.cloud;
 try{
  if(action==='close')return dialog().close();
  if(action==='account'){if(user&&!authNeeded){location.hash='ayarlar';setTimeout(()=>$('#account-settings')?.scrollIntoView({behavior:'smooth'}),60);return;}if(legacy){location.href=C.origin+'/yks-yolu/';return;}return authForm();}
  if(['signin','signup','recover'].includes(action))return authForm(action);
  if(action==='download-code'){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['YKS Yolu kurtarma kodun\n'+$('#recovery-code').value+'\nBunu kimseyle paylaşma.'],{type:'text/plain'}));link.download='yks-yolu-kurtarma-kodu.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return;}
  if(action==='retry'){stopped=false;await flush();return;}
  if(action==='logout'){if(await YKSConfirm.ask({title:'Hesabından çıkılsın mı?',message:'Bu cihazdaki oturumun kapatılır. Hesabındaki çalışmalar diğer cihazlarında kalır.',acceptLabel:'Çıkış yap'}))await leave();return;}
  if(action==='import'){if(await YKSConfirm.ask({title:'Bu cihazdaki çalışmalar aktarılsın mı?',message:'Hesapsız çalışma alanındaki kayıtlar hesabına eklenir. Ortak kayıtların yerel seçimleri kullanılır.',acceptLabel:'Aktar'}))await importState(guest());return;}
  if(action==='legacy')return await legacyImport();
  if(action==='devices'){
   const data=await api('account/devices');show('Açık cihaz oturumların','<p class="muted">Her giriş ayrı bir oturum oluşturur.</p>'+data.devices.map(d=>'<div class="device-row"><div><strong>'+escape(d.current?'Bu cihaz':/android|iphone|ipad/i.test(d.userAgent||'')?'Telefon / tablet':'Bilgisayar / tarayıcı')+'</strong><p class="muted">'+escape((d.userAgent||'Bilinmeyen tarayıcı').slice(0,160))+'</p><small>Giriş: '+escape(new Date(d.createdAt).toLocaleString('tr-TR'))+'</small></div><button class="button" data-cloud="revoke" data-session="'+escape(d.id)+'">Oturumu kapat</button></div>').join(''));return;
  }
  if(action==='revoke'){if(await YKSConfirm.ask({title:'Cihazın oturumu kapatılsın mı?',message:'Bu cihaz yeniden giriş yapmadan hesabına ulaşamaz.',acceptLabel:'Oturumu kapat'})){await api('account/revoke',{id:button.dataset.session});button.closest('.device-row').remove();}return;}
  if(['password','recovery','delete'].includes(action)){
   show(action==='password'?'Parolanı değiştir':action==='recovery'?'Kurtarma kodunu yenile':'Hesabını sil','<form data-account-form="'+action+'">'+field('password','Mevcut parolan','password','maxlength="128" autocomplete="current-password"')+(action==='password'?field('newPassword','Yeni parolan','password','minlength="12" maxlength="128" autocomplete="new-password"'):'')+(action==='delete'?'<p class="error">Hesabın ve sunucudaki tüm çalışmaların kalıcı olarak silinir. Önce ayarlardan yedek indirebilirsin.</p>':'')+'<button class="button '+(action==='delete'?'danger':'primary')+'" type="submit">'+(action==='delete'?'Hesabımı kalıcı sil':'Kaydet')+'</button></form>');return;
  }
 }catch(e){const box=$('#account-error');if(dialog().open&&box)box.textContent=e.message;else hooks?.toast(e.message);}
});
document.addEventListener('submit',async event=>{
 const form=event.target;if(!form.matches('[data-account-form]'))return;event.preventDefault();const kind=form.dataset.accountForm,fd=new FormData(form),button=form.querySelector('[type=submit]');button.disabled=true;$('#account-error').textContent='';
 try{
  const password=String(fd.get('password')),email=String(fd.get('email')||'').trim().toLowerCase();let result;
  if(kind==='signup'||kind==='signin'){
   stopped=true;socket?.close();socket=null;YKSConfirm.cancel();while(working||pulling)await new Promise(resolve=>setTimeout(resolve,50));
   result=await api('auth/'+(kind==='signup'?'sign-up':'sign-in')+'/email',{email,password,...(kind==='signup'?{name:String(fd.get('name')).trim()}:{} )});
   await establish(await api('me'));dialog().close();if(kind==='signup'&&fd.get('import'))await importState(guest());if(result.recoveryCode)showCode(result.recoveryCode);
  }else if(kind==='recover'){result=await api('account/recover',{email,password,code:fd.get('code')});showCode(result.recoveryCode);hooks.toast('Parolan yenilendi. Yeni parolanla giriş yapabilirsin.');}
  else if(kind==='recovery'){result=await api('account/recovery',{password});showCode(result.recoveryCode);}
  else if(kind==='password'){await api('auth/change-password',{currentPassword:password,newPassword:fd.get('newPassword'),revokeOtherSessions:true});dialog().close();stopped=false;socket?.close();socket=null;await establish(await api('me'));hooks.toast('Parolan değiştirildi. Diğer cihazlarından yeniden giriş yap.');}
  else if(kind==='delete'){
   if(pending.length)throw Error('Önce bekleyen kayıtları eşitle veya yedek indir.');
   if(!await YKSConfirm.ask({title:'Son kez: hesabın silinsin mi?',message:'Sunucudaki çalışma kayıtların kalıcı olarak silinecek. Bu işlem geri alınamaz.',acceptLabel:'Kalıcı olarak sil',danger:true}))return;
   const id=user.id;await api('auth/delete-user',{password});stopped=true;socket?.close();socket=null;await storage('cache','delete',id);localStorage.removeItem(activeKey);user=null;docs=null;pending=[];dialog().close();hooks.receive(guest());hooks.repaint();status('Hesabın silindi.');
  }
 }catch(e){if($('#account-error'))$('#account-error').textContent=e.message;}finally{button.disabled=false;if(user&&!authNeeded&&['signup','signin'].includes(kind)){stopped=false;connect();flush();}}
});
window.addEventListener('online',()=>{if(user){stopped=false;connect();flush();}});
window.addEventListener('offline',()=>status(user?'Çevrimdışısın. Değişikliklerin bu cihazda bekliyor.':'Hesapsız kullanıyorsun.'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&user&&!stopped){connect();flush();}});
setInterval(()=>{if(socket?.readyState===1)socket.send('ping');},25000);
async function refreshIdentity(){if(!user||legacy||!navigator.onLine)return;try{const identity=await api('me');if(identity.user.id!==user.id){handleNetwork({status:401});status('Hesabın başka bir sekmede değişmiş. Yeniden giriş yap.');return;}const changed=user.admin!==identity.user.admin;user=identity.user;window.dispatchEvent(new Event('yks-identity'));if(changed&&user.admin!==1)window.YKSAdmin?.reset();}catch(error){if(error.status===401){window.YKSAdmin?.reset();handleNetwork(error);}throw error;}}
setInterval(()=>{if(!document.hidden)refreshIdentity().catch(()=>{});},30000);
window.YKSCloud={commit,accountHTML,refreshIdentity,get signedIn(){return !!user;},get state(){return {user,revision,pending:pending.length,ready,notice,offlineAccount,authNeeded};},async init(app){
 hooks=app;
 const bar=document.createElement('button');bar.id='cloud-status';bar.className='cloud-status';bar.dataset.cloud='account';bar.innerHTML='<span aria-hidden="true">☁</span> <span data-sync-status>'+escape(notice)+'</span>';$('#content').before(bar);
 if(legacy){ready=true;status('Hesaplı sürüm hazır · Kayıtlarını taşı');
  const nonce=new URLSearchParams(location.search).get('transfer');if(nonce&&window.opener&&C.origin){if(await YKSConfirm.ask({title:'Çalışmaların yeni siteye gönderilsin mi?',message:'Bu tarayıcıdaki eski çalışma kayıtların hesaplı sürüme gönderilecek.',acceptLabel:'Kayıtlarımı gönder'}))window.opener.postMessage({type:'yks-transfer',nonce,state:guest()},C.origin);}
  return;
 }
 try{const identity=await api('me');await establish(identity);}catch(e){
  if(!e.status){try{const id=localStorage.getItem(activeKey),cached=id&&await storage('cache','get',id);if(cached){user=cached.user;base=cached.base;docs=new Map(cached.records);revision=cached.revision;pending=(await storage('outbox','getAll')).filter(op=>op.userId===id);offlineAccount=true;publish();}}catch{}}
  status(user?'Çevrimdışısın. Değişikliklerin bu cihazda bekliyor.':'Hesapsız kullanıyorsun. Kayıtların bu cihazda.');ready=true;hooks.repaint();
 }
}};
})();
