/* Kurulum, çevrimdışı hazırlık ve kullanıcı onaylı sürüm güncellemesi. */
(()=>{
 'use strict';
 let installPrompt=null,registration=null,offlineReady=false,reloadOnUpdate=false;
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const ios=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 function notify(message){if(typeof window.toast==='function')window.toast(message);}
 function settingsHTML(){
  return '<section class="card settings-card" id="pwa-settings"><h2>YKS Yolu yanında olsun</h2><p class="muted">Ana ekranına ekle, çalışma alanını tek dokunuşla aç. İlk çevrimiçi açılıştan sonra internet olmadan da kullanabilirsin.</p><p id="pwa-status" class="form-hint" role="status"></p><button type="button" class="button primary" data-pwa="install">Uygulamayı yükle</button><p id="pwa-install-guide" class="notice" hidden></p></section>';
 }
 function refresh(){
  const section=document.querySelector('#pwa-settings');if(!section)return;
  const status=section.querySelector('#pwa-status'),button=section.querySelector('[data-pwa="install"]');
  const supported='serviceWorker' in navigator&&window.isSecureContext&&/^https?:$/.test(location.protocol);
  status.textContent=standalone()?'Uygulama olarak açık.'+(offlineReady?' Çevrimdışı kullanıma hazır.':''):offlineReady?'Çevrimdışı kullanıma hazır.':supported?'Çevrimdışı kullanım hazırlanıyor.':'Kurulum için uygulamayı web adresinden aç.';
  button.hidden=standalone()||!supported;
  button.textContent=installPrompt?'Uygulamayı yükle':'Ana ekrana nasıl eklenir?';
 }
 function showUpdate(){
  if(!registration?.waiting)return;
  let banner=document.querySelector('#pwa-update');
  if(!banner){
   banner=document.createElement('aside');banner.id='pwa-update';banner.className='pwa-update';banner.setAttribute('aria-label','Uygulama güncellemesi');
   banner.innerHTML='<span>Yeni sürüm hazır.</span><button type="button" class="button primary small" data-pwa="update">Güncelle</button><button type="button" class="button small" data-pwa="later">Sonra</button>';
   document.body.appendChild(banner);
  }
  banner.hidden=false;
 }
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;refresh();});
 window.addEventListener('appinstalled',()=>{installPrompt=null;refresh();notify('YKS Yolu ana ekranına eklendi.');});
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-pwa]');if(!button)return;
  if(button.dataset.pwa==='install'){
   if(installPrompt){
    const prompt=installPrompt;installPrompt=null;
    try{await prompt.prompt();await prompt.userChoice;}catch{notify('Kurulum penceresi açılamadı. Tarayıcı menüsünden ana ekrana ekleyebilirsin.');}
    refresh();
   }else{
    const guide=document.querySelector('#pwa-install-guide');
    guide.textContent=ios()?'Safari’de Paylaş menüsünü aç, “Ana Ekrana Ekle” seçeneğine ve ardından “Ekle”ye dokun.':'Tarayıcı menüsünü açıp “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğini kullan. Bilgisayarda adres çubuğundaki yükleme simgesini de kullanabilirsin.';
    guide.hidden=!guide.hidden;
   }
  }
  if(button.dataset.pwa==='later')document.querySelector('#pwa-update').hidden=true;
  if(button.dataset.pwa==='update'&&registration?.waiting){
   reloadOnUpdate=true;button.disabled=true;registration.waiting.postMessage({type:'SKIP_WAITING'});
  }
 });
 if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloadOnUpdate)location.reload();});
 }
 async function register(){
  if(!('serviceWorker' in navigator)||!window.isSecureContext||!/^https?:$/.test(location.protocol)){refresh();return;}
  try{
   const base=new URL('.',new URL(document.querySelector('link[rel="manifest"]').href));
   registration=await navigator.serviceWorker.register(new URL('sw.js',base),{scope:base.href,updateViaCache:'none'});
   showUpdate();
   registration.addEventListener('updatefound',()=>{
    const worker=registration.installing;
    worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)showUpdate();});
   });
   await navigator.serviceWorker.ready;offlineReady=true;refresh();
  }catch{
   const status=document.querySelector('#pwa-status');if(status)status.textContent='Çevrimdışı hazırlık tamamlanamadı. İnternet bağlantınla yeniden açmayı dene.';
  }
 }
 window.YKSPWA={settingsHTML,refresh};
 window.addEventListener('load',register,{once:true});
 matchMedia('(display-mode: standalone)').addEventListener('change',refresh);
})();
