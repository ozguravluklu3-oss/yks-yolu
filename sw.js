'use strict';

// Yeni uygulama sürümlerinde bu değeri değiştirerek çevrimdışı paketi yenileyin.
const RELEASE='v27';
const ROOT=self.registration.scope;
const CACHE_PREFIX='yks-yolu:'+new URL(ROOT).pathname+':';
const CACHE_NAME=CACHE_PREFIX+RELEASE;
const SHELL=[
 'index.html','style.css','themes.css','glassmorphism.css','glass-init.js','education-lookups.json','curriculum-data.js','core.js','enhancements.js','coach-core.js','target-suggestions.js','coach.js','app.js','appearance-init.js',
 'pwa.js','cloud-config.js','sync-core.js','cloud.js','password-input.js','photo-upload.js','admin.js','manifest.webmanifest','icon.svg','icons/icon-192.png',
 'icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png',
 'icons/book-road-192.png','icons/book-road-512.png','icons/book-road-maskable-512.png','icons/book-road-apple-180.png'
];
const ASSET_URLS=new Set(SHELL.map(file=>new URL(file,ROOT).href));
const INDEX_URL=new URL('index.html',ROOT).href;

self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>
  cache.addAll(SHELL.map(file=>new Request(new URL(file,ROOT),{cache:'reload'})))
 ));
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith(CACHE_PREFIX)&&name!==CACHE_NAME).map(name=>caches.delete(name)));
  await self.clients.claim();
 })());
});

self.addEventListener('message',event=>{
 if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(ROOT))return;
 const canonical=url.origin+url.pathname;
 const navigation=request.mode==='navigate';
 if(!navigation&&!ASSET_URLS.has(canonical))return;
 const key=navigation?INDEX_URL:canonical;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  try{
   const response=await fetch(request);
   if(response.ok){
    try{await cache.put(key,response.clone());}catch{/* Depolama dolsa da çevrimiçi yanıtı kullan. */}
   }
   return response;
  }catch{
   const cached=await cache.match(key);
   return cached||Response.error();
  }
 })());
});
