/* Reveal passwords only for the duration of a pointer or keyboard press. */
(()=>{
'use strict';
const enhanced=new WeakSet();let active=null;
function hide(){
 if(!active)return;const {input,button}=active;active=null;input.type='password';button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Basılı tutarak parolayı göster');
}
function show(input,button,trigger){hide();input.type='text';button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Parola gösteriliyor; bırakınca gizlenir');active={input,button,trigger};}
function enhance(input){
 if(enhanced.has(input)||input.type!=='password')return;enhanced.add(input);
 const wrapper=document.createElement('span');wrapper.className='password-control';input.before(wrapper);wrapper.append(input);
 const button=document.createElement('button');button.type='button';button.className='password-reveal';button.setAttribute('aria-label','Basılı tutarak parolayı göster');button.setAttribute('aria-pressed','false');if(input.id)button.setAttribute('aria-controls',input.id);
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
 wrapper.append(button);
 button.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();show(input,button,'pointer');try{button.setPointerCapture(event.pointerId);}catch{}});
 button.addEventListener('pointerleave',()=>{if(active?.button===button)hide();});button.addEventListener('lostpointercapture',hide);
 button.addEventListener('keydown',event=>{if(![' ','Enter'].includes(event.key))return;event.preventDefault();if(!event.repeat)show(input,button,'keyboard');});
 button.addEventListener('click',event=>event.preventDefault());button.addEventListener('blur',hide);
}
function scan(node){if(node.nodeType!==1)return;if(node.matches('input[type="password"]'))enhance(node);for(const input of node.querySelectorAll('input[type="password"]'))enhance(input);}
scan(document.body||document.documentElement);
new MutationObserver(records=>{if(active&&!active.input.isConnected)hide();for(const record of records)for(const node of record.addedNodes)scan(node);}).observe(document.body||document.documentElement,{childList:true,subtree:true});
for(const name of ['pointerup','pointercancel'])document.addEventListener(name,hide,true);
document.addEventListener('keyup',event=>{if(active?.trigger==='keyboard'&&[' ','Enter'].includes(event.key))hide();},true);
for(const name of ['submit','reset','close'])document.addEventListener(name,hide,true);
for(const name of ['blur','pagehide'])window.addEventListener(name,hide);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
})();
