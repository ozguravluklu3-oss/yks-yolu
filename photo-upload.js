/* Prepare gallery photos locally; only the bounded result enters the note/outbox. */
(function(root){
'use strict';
const limitBytes=400*1024,maxInputBytes=20*1024*1024,maxEdge=2200,jobs=new WeakMap();
function fitDimensions(width,height,edge=maxEdge){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)throw Error('Fotoğrafın boyutları okunamadı.');
 const scale=Math.min(1,edge/Math.max(width,height));return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
function validate(file){
 if(!file||!file.size)throw Error('Boş bir dosya seçildi. Galeriden bir fotoğraf seç.');
 if(file.size>maxInputBytes)throw Error('Bu fotoğraf 20 MB sınırını aşıyor. Daha küçük bir fotoğraf seç.');
 const type=String(file.type||'').toLowerCase(),name=String(file.name||'');
 if(type==='image/svg+xml'||/\.svgz?$/i.test(name)||!type.startsWith('image/')&&!(type===''||type==='application/octet-stream')||!type.startsWith('image/')&&!/\.(jpe?g|png|webp|avif|heic|heif|gif|bmp)$/i.test(name))throw Error('Galeriden bir fotoğraf veya ekran görüntüsü seç.');
}
const dataURL=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Fotoğraf okunamadı. Yeniden seçmeyi dene.'));reader.readAsDataURL(blob);});
const encode=(canvas,type,quality)=>new Promise((resolve,reject)=>{canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Fotoğraf hazırlanamadı. Başka bir fotoğraf seç.')),type,quality);});
async function prepare(file){
 validate(file);const url=URL.createObjectURL(file),img=new Image();let canvas;
 try{
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Fotoğraf açılamadı. JPEG, PNG veya WebP olarak yeniden seçebilirsin.'));img.src=url;});
  const width=img.naturalWidth,height=img.naturalHeight;if(width*height>80000000)throw Error('Fotoğrafın çözünürlüğü çok yüksek. Daha küçük bir fotoğraf seç.');
  canvas=document.createElement('canvas');const ctx=canvas.getContext('2d');if(!ctx)throw Error('Fotoğraf hazırlanamadı. Tarayıcını güncelleyip tekrar dene.');
  const initialEdge=Math.min(maxEdge,Math.max(width,height));
  for(let attempt=0;attempt<6;attempt++){
   const size=fitDimensions(width,height,Math.round(initialEdge*Math.pow(.8,attempt)));canvas.width=size.width;canvas.height=size.height;
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,size.width,size.height);ctx.drawImage(img,0,0,size.width,size.height);
   // Screenshots and printed text often fit as lossless PNG.
   const png=await encode(canvas,'image/png');if(png.size<=limitBytes)return {url:await dataURL(png),bytes:png.size,...size,converted:true};
   for(const quality of [.9,.82,.74,.66,.58]){const jpeg=await encode(canvas,'image/jpeg',quality);if(jpeg.size<=limitBytes)return {url:await dataURL(jpeg),bytes:jpeg.size,...size,converted:true};}
  }
  throw Error('Fotoğraf kayda uygun boyuta getirilemedi. Soruyu daha yakından çekip yeniden seç.');
 }finally{img.onload=null;img.onerror=null;URL.revokeObjectURL(url);if(canvas){canvas.width=0;canvas.height=0;}}
}
function html(id){return '<div class="photo-upload"><p class="photo-label">Soru fotoğrafı (isteğe bağlı)</p><input id="'+id+'" name="image" type="file" accept="image/*" class="photo-input" data-photo-upload aria-label="Galeriden soru fotoğrafı seç" aria-describedby="'+id+'-help '+id+'-status"><label class="button photo-pick" for="'+id+'">Galeriden fotoğraf seç</label><button class="button ghost" type="button" data-photo-remove="'+id+'" hidden>Seçilen fotoğrafı kaldır</button><p class="form-hint" id="'+id+'-help">Fotoğraf veya ekran görüntüsü seç. Büyük fotoğraflar kaydetmeden önce otomatik küçültülür.</p><p class="form-hint" id="'+id+'-status" role="status" aria-live="polite">Henüz fotoğraf seçilmedi.</p><img id="'+id+'-preview" class="photo-preview" alt="Seçilen soru fotoğrafının önizlemesi" hidden></div>';}
function view(input,job){
 if(jobs.get(input)!==job||!input.isConnected)return;
 const box=input.closest('.photo-upload'),status=box.querySelector('[role="status"]'),preview=box.querySelector('img'),remove=box.querySelector('[data-photo-remove]');
 box.dataset.state=job.error?'error':job.result?'ready':'loading';status.textContent=job.error?.message||(job.result?'Fotoğraf hazır · '+Math.ceil(job.result.bytes/1024)+' KB'+(job.result.converted?' · Kayda uygun boyuta getirildi.':''):'Fotoğraf hazırlanıyor…');
 preview.hidden=!job.result;if(job.result)preview.src=job.result.url;else preview.removeAttribute('src');remove.hidden=false;
}
function begin(input){const file=input.files?.[0];if(!file)return null;const job={file,result:null,error:null};jobs.set(input,job);job.promise=prepare(file);view(input,job);job.promise.then(result=>{job.result=result;view(input,job);},error=>{job.error=error;view(input,job);});return job;}
async function get(input){
 while(input?.files?.[0]){const job=jobs.get(input)?.file===input.files[0]?jobs.get(input):begin(input);let result;try{result=await job.promise;}catch(error){if(jobs.get(input)!==job)continue;throw error;}if(jobs.get(input)===job&&input.files[0]===job.file)return result.url;}
 return '';
}
function clear(input){input.value='';jobs.delete(input);const box=input.closest('.photo-upload');box.dataset.state='empty';box.querySelector('[role="status"]').textContent='Fotoğraf kaldırıldı.';const preview=box.querySelector('img');preview.hidden=true;preview.removeAttribute('src');box.querySelector('[data-photo-remove]').hidden=true;}
if(typeof document!=='undefined'){
 document.addEventListener('change',event=>{if(event.target.matches?.('[data-photo-upload]')){if(event.target.files?.length)begin(event.target);else clear(event.target);}});
 document.addEventListener('click',event=>{const button=event.target.closest?.('[data-photo-remove]');if(!button)return;const input=document.getElementById(button.dataset.photoRemove);if(!input)return;clear(input);input.focus();});
}
root.YKSPhoto={prepare,fitDimensions,get,html,limitBytes,maxInputBytes};if(typeof module==='object')module.exports=root.YKSPhoto;
})(globalThis);
