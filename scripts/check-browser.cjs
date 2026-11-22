const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
fs.mkdirSync(path.join(__dirname,'../test-results'),{recursive:true});
const origin=process.argv[2]||'https://yks-yolu.yks-yolu.workers.dev',base=origin+'/yks-yolu/';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const instances=[];let email='browser-'+Date.now()+'@example.com',password='Browser-'+require('node:crypto').randomBytes(18).toString('hex');
async function browser(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'yks-cloud-qa-'));
 const edge=spawn(process.env.YKS_BROWSER||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':'chromium'),['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 const item={edge};instances.push(item);let port;
 for(let i=0;i<150;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);break;}catch{}await sleep(100);}
 const tab=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
 const socket=new WebSocket(tab.webSocketDebuggerUrl);item.socket=socket;await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
 let seq=0,loads=0;const pending=new Map(),errors=[],nativeDialogs=[];
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('Timeout: '+method));},30000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Page.loadEventFired')loads++;else if(m.method==='Page.javascriptDialogOpening'){nativeDialogs.push(m.params);cdp('Page.handleJavaScriptDialog',{accept:false});}};
 const run=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const wait=async(expression,ms=25000)=>{const start=Date.now();while(Date.now()-start<ms){try{if(await run(expression))return;}catch{}await sleep(150);}throw Error('Condition: '+expression+'; state='+JSON.stringify(await run('({cloud:window.YKSCloud?.state,error:document.querySelector("#account-error")?.textContent,confirm:document.querySelector("#confirm-title")?.textContent})')));};
 await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Network.enable');await cdp('Page.navigate',{url:base});await wait('window.YKSCloud?.state.ready');
 return Object.defineProperty(Object.assign(item,{cdp,run,wait,errors,nativeDialogs}),'loads',{get:()=>loads});
}
const formFill=async(b,values)=>b.run(`(()=>{for(const [name,value] of Object.entries(${JSON.stringify(values)})){const el=document.querySelector('#account-dialog [name="'+name+'"]');el.value=value;}document.querySelector('#account-dialog form').requestSubmit();})()`);
const task=async(b,title)=>{await b.run(`document.querySelector('[data-action="task"]').click()`);await b.run(`document.querySelector('#modal-form [name=title]').value=${JSON.stringify(title)};document.querySelector('#modal-form').requestSubmit()`);};
const offline=(b,value)=>b.cdp('Network.emulateNetworkConditions',{offline:value,latency:0,downloadThroughput:value?0:-1,uploadThroughput:value?0:-1});
async function main(){
 const a=await browser(),b=await browser();
 await a.run(`mutate(()=>state.tasks.push({id:'guest-qa',exam:'yks',title:'Eski cihaz kaydım',subject:'TYT Matematik',date:Y.day(),minutes:30,done:false,auto:false}));document.querySelector('.avatar').click();document.querySelector('[data-cloud=signup]').click()`);
 await formFill(a,{name:'Öğrenci',email,password});await a.wait('YKSCloud.state.user&&YKSCloud.state.pending===0');await a.wait('Boolean(document.querySelector("#recovery-code"))');await a.run(`document.querySelector('[data-cloud=close]').click()`);
 await b.run(`document.querySelector('.avatar').click()`);await formFill(b,{email,password});await b.wait('YKSCloud.state.user&&YKSCloud.state.pending===0');
 await b.wait('state.tasks.some(t=>t.id==="guest-qa")');
 const initialLoadsA=a.loads,initialLoadsB=b.loads;
 await task(a,'Anlık gelen görev');await b.wait('state.tasks.some(t=>t.title==="Anlık gelen görev")');
 await Promise.all([a.run(`mutate(()=>state.questions.push({id:crypto.randomUUID(),exam:'yks',subject:'TYT Matematik',date:Y.day(),correct:10,wrong:2,blank:0}))`),b.run(`mutate(()=>state.questions.push({id:crypto.randomUUID(),exam:'lgs',subject:'LGS Matematik',date:Y.day(),correct:15,wrong:1,blank:4}))`)]);
 await a.wait('state.questions.length===2&&YKSCloud.state.pending===0');await b.wait('state.questions.length===2&&YKSCloud.state.pending===0');
 await Promise.all([a.run(`location.hash='ayarlar'`),b.run(`location.hash='ayarlar'`)]);await a.wait('Boolean(document.querySelector("#profile-form"))');await b.wait('Boolean(document.querySelector("#profile-form"))');
 await a.run(`document.querySelector('#f-name').value='Ada';document.querySelector('#f-name').dispatchEvent(new Event('input',{bubbles:true}))`);
 await b.run(`document.querySelector('#f-target').value='Hedef lise';document.querySelector('#f-target').dispatchEvent(new Event('input',{bubbles:true}))`);
 await Promise.all([a.run(`document.querySelector('#profile-form').requestSubmit()`),b.run(`document.querySelector('#profile-form').requestSubmit()`)]);
 await a.wait('state.profile.name==="Ada"&&state.profile.target==="Hedef lise"&&YKSCloud.state.pending===0');await b.wait('state.profile.name==="Ada"&&state.profile.target==="Hedef lise"&&YKSCloud.state.pending===0');
 // Keep a form open on B while A creates a record. Text must survive.
 await b.run(`location.hash='yanlislar'`);await b.wait('Boolean(document.querySelector("[data-action=note]"))');await b.run(`document.querySelector('[data-action=note]').click();document.querySelector('#modal-form [name=title]').value='Yarım kalmış yazım'`);
 await a.run(`mutate(()=>state.topics[0].status=2)`);await b.wait('state.topics[0].status===2');assert.equal(await b.run(`document.querySelector('#modal-form [name=title]').value`),'Yarım kalmış yazım');await b.run(`document.querySelector('#modal [data-action=close]').click()`);
 // A conflicting offline edit uses the app confirmation, never a native browser dialog.
 await Promise.all([a.run(`location.hash='ayarlar';render()`),b.run(`location.hash='ayarlar'`)]);await b.wait('Boolean(document.querySelector("#profile-form"))');
 await offline(b,true);
 await a.run(`document.querySelector('#f-name').value='Birinci cihaz';document.querySelector('#profile-form').requestSubmit()`);await a.wait('YKSCloud.state.pending===0&&state.profile.name==="Birinci cihaz"');
 await b.run(`document.querySelector('#f-name').value='İkinci cihaz';document.querySelector('#profile-form').requestSubmit()`);await b.wait('YKSCloud.state.pending===1');
 await offline(b,false);await b.run(`window.dispatchEvent(new Event('online'))`);await b.wait('document.querySelector("#confirm-dialog").open');await b.run(`document.querySelector('#confirm-cancel').click()`);await b.wait('YKSCloud.state.pending===0&&state.profile.name==="Birinci cihaz"');
 // Reload while offline, then reconnect the durable outbox.
 await b.run(`location.hash='panel'`);await b.wait('Boolean(document.querySelector("[data-action=task]"))');await b.wait('Boolean(navigator.serviceWorker.controller)');await offline(b,true);await task(b,'Çevrimdışı görev');await b.wait('YKSCloud.state.pending===1');await sleep(500);
 await b.cdp('Page.reload');await b.wait('YKSCloud.state.ready&&YKSCloud.state.user&&state.tasks.some(t=>t.title==="Çevrimdışı görev")');
 await offline(b,false);await b.run(`window.dispatchEvent(new Event('online'))`);await a.wait('state.tasks.some(t=>t.title==="Çevrimdışı görev")');await b.wait('YKSCloud.state.pending===0');
 assert.equal(a.loads,initialLoadsA,'A never reloads for sync');assert.equal(b.loads,initialLoadsB+1,'B reloads only for explicit offline test');
 // Request-sized weekly plan and data-image uploads pass through the real D1 route.
 await a.run(`mutate(()=>state.tasks=Y.plan(state))`);await a.wait('YKSCloud.state.pending===0');await b.wait('state.tasks.filter(t=>t.auto).length>=28');
 await a.run(`(()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=2;mutate(()=>state.notes.push({id:crypto.randomUUID(),exam:'yks',subject:'TYT Matematik',title:'Görselli soru',question:'',solution:'Örnek',review:Y.day(),done:false,image:canvas.toDataURL('image/png')}));})()`);await b.wait('state.notes.some(n=>n.image?.startsWith("data:image/png"))');
 await b.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await b.run(`location.hash='ayarlar'`);await b.wait('Boolean(document.querySelector("#account-settings"))');assert.equal(await b.run('document.documentElement.scrollWidth<=innerWidth'),true);
 await b.run(`document.querySelector('[data-cloud=devices]').click()`);await b.wait('document.querySelector("#account-dialog").open');assert.equal(await b.run('document.documentElement.scrollWidth<=innerWidth'),true);fs.writeFileSync(path.join(__dirname,'../test-results/cloud-mobile.png'),Buffer.from((await b.cdp('Page.captureScreenshot',{format:'png'})).data,'base64'));await b.run(`document.querySelector('[data-cloud=close]').click()`);
 const cacheKeys=await a.run(`(async()=>{const keys=[];for(const name of await caches.keys())keys.push(...(await (await caches.open(name)).keys()).map(r=>r.url));return keys;})()`);assert.ok(cacheKeys.every(u=>!u.includes('/api/')));
 await a.run(`document.querySelector('[data-cloud=devices]').click()`);await a.wait('Boolean(document.querySelector("[data-session]"))');await a.run(`[...document.querySelectorAll('.device-row')].find(e=>e.querySelector('strong').textContent!=='Bu cihaz').querySelector('[data-session]').click()`);await a.wait('document.querySelector("#confirm-dialog").open');await a.run(`document.querySelector('#confirm-accept').click()`);await b.wait('document.querySelector("#account-dialog").open&&document.querySelector("[data-account-form=signin]")');
 const denied=await b.run(`fetch('/api/state',{cache:'no-store'}).then(r=>r.status)`);assert.equal(denied,401);
 for(const browser of [a,b]){assert.equal(browser.nativeDialogs.length,0);assert.deepEqual(browser.errors,[]);}
 console.log('PASS: two isolated browsers; guest import; instant WebSocket updates without reload; concurrent writes and profile fields; draft preservation; conflict dialog; offline reload/outbox replay; weekly plan; image notes; mobile dialogs; no API caching; live session revoke.');
}
main().catch(async error=>{console.error(error.stack);for(const b of instances){try{console.error('Diagnostic',JSON.stringify(await b.run(`({cloud:YKSCloud.state,tasks:state.tasks.map(t=>t.title),modal:document.querySelector('#modal').open,formError:document.querySelector('#form-error').textContent,invalid:[...document.querySelectorAll('#modal-form :invalid')].map(e=>({name:e.name,validation:e.validationMessage})),errors:[]})`)));console.error('Runtime',JSON.stringify(b.errors));}catch{}}process.exitCode=1;}).finally(async()=>{
 const a=instances[0];if(a?.run){try{const result=await a.run(`(async()=>{document.querySelector('#account-dialog')?.close();const r=await fetch('/api/auth/delete-user',{method:'POST',headers:{'Content-Type':'application/json','X-YKS-Request':'1'},body:JSON.stringify({password:${JSON.stringify(password)}})});return r.status;})()`);if(result!==200)console.error('Test account cleanup status',result);}catch(e){console.error('Test cleanup failed',e.message);}}
 for(const item of instances){try{await item.cdp?.('Browser.close');}catch{}item.socket?.close();item.edge.kill();}
});
