import {mkdir,copyFile,cp,stat} from 'node:fs/promises';
const files=['index.html','style.css','themes.css','glassmorphism.css','glass-init.js','curriculum-data.js','core.js','enhancements.js','coach-core.js','education-lookups.json','target-suggestions.js','coach.js','app.js','appearance-init.js','pwa.js','sw.js','manifest.webmanifest','icon.svg','cloud-config.js','sync-core.js','cloud.js','password-input.js','photo-upload.js','admin.js'];
const output=new URL('../public/yks-yolu/',import.meta.url);
const sources=await Promise.all(files.map(async file=>{
 const source=new URL('../'+file,import.meta.url),info=await stat(source);
 if(info.isFile()&&info.size>0)return source;
 if(file==='style.css'&&(!info.isFile()||info.size===0)){try{const fallback=new URL('../public/yks-yolu/style.css',import.meta.url),fallbackInfo=await stat(fallback);if(fallbackInfo.isFile()&&fallbackInfo.size>0){console.warn('Yerel style.css boÅŸ; mevcut dolu stil paketi korunuyor.');return fallback;}}catch{}}
 if(!info.isFile()||info.size===0)throw Error('Uygulama dosyası boş veya geçersiz: '+file+'. Kaynak dosyasını düzeltmeden yayınlama.');
}));
await mkdir(output,{recursive:true});
for(const [i,file] of files.entries())await copyFile(sources[i],new URL(file,output));
await cp(new URL('../icons/',import.meta.url),new URL('icons/',output),{recursive:true});
console.log('Yalnızca herkese açık uygulama dosyaları paketlendi.');
