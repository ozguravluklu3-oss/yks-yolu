const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function main(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'yks-compact-'));
 const edge=spawn(process.env.YKS_BROWSER||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 let port;for(let i=0;i<150;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);break;}catch{}await sleep(100);}if(!port)throw Error('Edge CDP port not found');
 const tab=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json(),socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 let seq=0;const pending=new Map();socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown'){console.error('runtime',m.params.exceptionDetails?.text,m.params.exceptionDetails?.exception?.description);}const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);};
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 const run=async expression=>(await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value;
 await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Page.navigate',{url:'https://yks-yolu.yks-yolu.workers.dev/yks-yolu/?topics=compact#konular'});
 for(let i=0;i<120;i++){if(await run('document.querySelectorAll(".subject-group").length>0'))break;await sleep(200);} 
 if(!await run('Boolean(document.querySelector(".subject-group"))')){console.error(await run('({href:location.href,title:document.title,text:document.body.innerText.slice(0,500),html:document.body.innerHTML.slice(0,300)})'));throw Error('ders listesi açılmadı');}
 await run('(()=>{const e=[...document.querySelectorAll(".subject-group")].find(x=>x.textContent.includes("TYT Matematik"));e.querySelector("summary").click();})()');
 await sleep(100);await run('(()=>{const e=[...document.querySelectorAll(".topic-group")].find(x=>x.textContent.includes("Temel kavramlar"));e.querySelector("summary").click();})()');
 assert.ok(await run('document.querySelectorAll(".topic-group[open] .subtopic select").length>=3'),'alt başlık durumları açılmadı');
 const done=await run(`(async()=>{for(let i=0;i<20;i++){const group=[...document.querySelectorAll('.topic-group')].find(x=>x.textContent.includes('Temel kavramlar'));if(!group)return false;if(!group.open){group.querySelector('summary').click();await new Promise(r=>setTimeout(r,80));}const e=[...group.querySelectorAll('.subtopic select')].find(x=>x.value!=='2');if(!e)return true;e.value='2';e.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,120));}return false;})()`);
 assert.equal(done,true,'alt başlıklar tamamlanamadı');
 assert.match(await run('([...document.querySelectorAll(".topic-group")].find(x=>x.textContent.includes("Temel kavramlar"))||{}).textContent||""'),/Tamamlandı/,'ana konu otomatik tamamlanmadı');
 console.log('PASS: compact topic hierarchy; subtopic statuses; parent auto-completion.');
 await cdp('Browser.close');socket.close();edge.kill();
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;});
