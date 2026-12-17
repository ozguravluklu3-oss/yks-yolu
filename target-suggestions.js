/* Shared university/department suggestions for editable education targets. */
(()=>{
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=s=>String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();
let data=null,promise=null,networkTask=null,active=null,ticket=0,selecting=false;
const cacheKey='yks-public-education-lookups-v1';
function valid(value){return value?.source==='https://yokatlas.yok.gov.tr'&&Number.isFinite(Date.parse(value.checkedAt))&&['universities','groups'].every(key=>Array.isArray(value[key])&&value[key].length>0&&value[key].length<10000&&value[key].every(item=>Number.isSafeInteger(item.id)&&item.id>0&&typeof item.name==='string'&&item.name.length>0&&item.name.length<=240));}
async function load(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
 try{const response=await fetch(url,{cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('Liste alınamadı.');const value=await response.json();if(!valid(value))throw Error('Liste okunamadı.');return value;}finally{clearTimeout(timer);}
}
function accept(value,cached){
 if(cached&&data&&!data.cached)return data;
 data={...value,cached,loadedAt:Date.now()};try{localStorage.setItem(cacheKey,JSON.stringify(value));}catch{}
 if(!cached)document.querySelectorAll('[data-education-cache-note]').forEach(note=>note.remove());return data;
}
async function lookups({refresh=false}={}){
 if(data&&!refresh&&Date.now()-data.loadedAt<30*60*1000)return data;if(promise)return promise;
 promise=(async()=>{
  let saved;try{const value=JSON.parse(localStorage.getItem(cacheKey));if(valid(value))saved=value;}catch{}
  const network=networkTask||(networkTask=load('/api/coach/lookups').then(value=>accept(value,false)).finally(()=>networkTask=null));
  if(saved||data){const previous=data||accept(saved,true);previous.loadedAt=Date.now();network.catch(()=>{});return previous;}
  const packaged=load(new URL('education-lookups.json',document.baseURI).href).then(value=>accept(value,true));
  try{return await Promise.any([network,packaged]);}catch{throw Error('Öneriler yüklenemedi. Bağlantını kontrol edip tekrar dene.');}
 })().finally(()=>promise=null);return promise;
}
function kind(input){
 const value=input?.dataset?.educationSuggest;if(!value)return null;
 if(value==='target'){const form=input.closest('form'),exam=form?.dataset.exam||form?.querySelector('[name="exam"]')?.value;if(exam!=='yks')return null;}
 return value;
}
function close(){ticket++;if(active){active.box.hidden=true;active=null;}}
function queryOf(input,type){const value=input.value;if(type!=='target')return {query:fold(value),prefix:''};const split=value.lastIndexOf(' · ');return {query:fold(split<0?value:value.slice(split+3)),prefix:split<0?'':value.slice(0,split+3)};}
function boxFor(input){const id=input.id.replace(/-search$/,'')+'-suggestions';let box=document.getElementById(id);if(!box){box=document.createElement('div');box.id=id;box.className='coach-suggestions';input.after(box);}input.setAttribute('aria-controls',id);input.autocomplete='off';return box;}
async function show(input,browse=false){
 const type=kind(input),browsable=input.dataset.educationBrowse==='true',query=browse&&browsable?'':queryOf(input,type).query;if(!type||!query&&!browsable){close();return;}
 close();const version=++ticket,box=boxFor(input);active={input,box,matches:[]};box.hidden=false;box.innerHTML='<p class="form-hint" role="status">Öneriler yükleniyor…</p>';
 try{
  const all=await lookups();if(ticket!==version||!input.isConnected||!kind(input))return;
  const items=[...(type!=='group'?all.universities.map(item=>({...item,type:'university'})):[]),...(type!=='university'?all.groups.map(item=>({...item,type:'group'})):[])];
  const matches=items.filter(item=>query.split(/\s+/).every(term=>fold(item.name).includes(term))).sort((a,b)=>Number(!fold(a.name).startsWith(query))-Number(!fold(b.name).startsWith(query)));
  active.matches=browsable?matches:matches.slice(0,8);
  box.innerHTML=(all.cached?'<p class="form-hint" data-education-cache-note>Son doğrulanan liste ('+esc(new Date(all.checkedAt).toLocaleDateString('tr-TR'))+'). Program ayrıntıları için internet gerekir.</p>':'')+(matches.length?'<ul aria-label="Üniversite ve bölüm önerileri">'+active.matches.map((item,index)=>'<li><button type="button" data-education-suggestion="'+index+'"><span>'+esc(item.name)+'</span><small>'+ (item.type==='university'?'Üniversite':'Bölüm'+(item.scoreType?' · '+esc(item.scoreType):''))+'</small></button></li>').join('')+'</ul>':'<p class="form-hint" role="status">Eşleşen üniversite veya bölüm bulunamadı.</p>');
 }catch(error){if(ticket===version)box.innerHTML='<p class="form-hint" role="status">'+esc(error.message)+' Elle yazmaya devam edebilirsin.</p>';}
}
function choose(index){
 if(!active)return;const {input,matches}=active,item=matches[index],type=kind(input);if(!item||!type)return;
 const {prefix}=queryOf(input,type);close();selecting=true;
 try{
  input.value=type==='target'?prefix+item.name+(item.type==='university'?' · ':''):item.name;
  input.dispatchEvent(new Event('input',{bubbles:true}));
  if(type!=='target'){
   const select=document.querySelector(type==='university'?'#coach-university':'#coach-group');
   if(select){if(select.tagName==='SELECT'&&![...select.options].some(option=>option.value===String(item.id)))select.add(new Option(item.name,item.id));select.value=String(item.id);select.dispatchEvent(new Event('change',{bubbles:true}));}
  }
  input.focus();input.setSelectionRange?.(input.value.length,input.value.length);
 }finally{selecting=false;}
}
document.addEventListener('input',event=>{if(selecting)return;if(event.target.matches('[data-education-suggest]'))show(event.target);});
document.addEventListener('focusin',event=>{if(!selecting&&event.target.dataset.educationBrowse==='true')show(event.target,true);});
document.addEventListener('click',event=>{const button=event.target.closest('[data-education-suggestion]');if(button&&active?.box.contains(button)){choose(Number(button.dataset.educationSuggestion));return;}if(event.target.dataset.educationBrowse==='true'){if(active?.input!==event.target)show(event.target,true);return;}if(active&&event.target!==active.input&&!active.box.contains(event.target))close();});
document.addEventListener('change',event=>{if(['study-exam','scholarship-class','ad-exam'].includes(event.target.id))close();});
document.addEventListener('keydown',event=>{
 if(!active||active.box.hidden)return;const {input,box}=active,buttons=[...box.querySelectorAll('button')],index=buttons.indexOf(event.target);
 if(event.target!==input&&index<0)return;
 if(event.key==='Escape'){event.preventDefault();close();selecting=true;input.focus();selecting=false;}
 else if(['ArrowDown','ArrowUp'].includes(event.key)&&buttons.length){event.preventDefault();buttons[index<0?(event.key==='ArrowDown'?0:buttons.length-1):(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();}
 else if(event.key==='Enter'&&event.target===input&&buttons.length){event.preventDefault();choose(0);}
});
window.addEventListener('hashchange',close);window.addEventListener('yks-identity',close);
window.YKSTargetSuggestions={lookups};
})();
