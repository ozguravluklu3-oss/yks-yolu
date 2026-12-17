// Isolated guest browser. Simulates lookup outages without changing accounts or upstream data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const source=fs.readFileSync(path.join(__dirname,'check-browser.cjs'),'utf8').split('const formFill=')[0].replace("process.argv[2]||'https://yks-yolu.yks-yolu.workers.dev'",JSON.stringify(origin));
const {browser,instances}=new Function('require','__dirname',source+';return {browser,instances};')(require,__dirname);
async function main(){
 const b=await browser();
 await b.run('localStorage.removeItem("yks-public-education-lookups-v1");window.realLookupFetch=window.fetch;window.lookupCalls=0;window.fetch=(url,options)=>String(url).includes("/api/coach/lookups")?(lookupCalls++,Promise.resolve(Response.json({error:"Kaynak geçici olarak kapalı"},{status:503}))):realLookupFetch(url,options);location.hash="kocum"');
 await b.wait('document.querySelector("#coach-university")?.disabled===false');
 const type=async(kind,value)=>b.run(`(()=>{const input=document.querySelector('#coach-${kind}-search');input.value=${JSON.stringify(value)};input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await type('university','ank');await b.wait('Boolean(document.querySelector("#coach-university-suggestions button"))');
 assert.ok(await b.run('document.querySelector("#coach-university-suggestions").textContent.includes("ANKARA")'));assert.ok(await b.run('Boolean(document.querySelector("[data-education-cache-note]"))'));
 for(const width of [1920,1440,1024,390,320]){
  await b.cdp('Emulation.setDeviceMetricsOverride',{width,height:1080,deviceScaleFactor:1,mobile:width<760});
  for(const theme of ['violet','ocean','forest','sunset','coffee','night']){
   await b.run(`state.appearance.theme=${JSON.stringify(theme)};applyTheme()`);
   const result=await b.run('(()=>{const input=document.querySelector("#coach-university-search").getBoundingClientRect(),arrow=document.querySelector(".coach-picker>span").getBoundingClientRect(),box=document.querySelector("#coach-university-suggestions").getBoundingClientRect(),content=document.querySelector("#content"),status=document.querySelector("#cloud-status").getBoundingClientRect();return {center:Math.abs((input.y+input.height/2)-(arrow.y+arrow.height/2)),boxBelow:box.y>=input.bottom+4,aligned:Math.abs(status.x-(content.getBoundingClientRect().x+parseFloat(getComputedStyle(content).paddingLeft)))<2,overflow:document.documentElement.scrollWidth>innerWidth}})()');
   assert.ok(result.center<2,JSON.stringify({width,theme,...result}));assert.equal(result.boxBelow,true);assert.equal(result.aligned,true);assert.equal(result.overflow,false);
  }
 }
 // No repeated upstream calls on every keystroke; saved public list is reused.
 await type('university','bogazici');await b.wait('Boolean(document.querySelector("#coach-university-suggestions button"))');await b.run('document.querySelector("#coach-university-suggestions button").click()');
 await type('group','bilgisayar muhendisligi');await b.wait('Boolean(document.querySelector("#coach-group-suggestions button"))');await b.run('document.querySelector("#coach-group-suggestions button").click()');
 assert.equal(await b.run('document.querySelector("#coach-university").value'),'105322');assert.equal(await b.run('document.querySelector("#coach-group").value'),'2010');assert.equal(await b.run('lookupCalls'),1);
 assert.ok(await b.run('document.querySelector("#coach-find").getBoundingClientRect().top>=document.querySelector("#coach-group-search").getBoundingClientRect().bottom+12'));
 // Recovery refresh can replace the saved snapshot with a fresh response.
 await b.run('window.freshList=JSON.parse(localStorage.getItem("yks-public-education-lookups-v1"));freshList.checkedAt=new Date().toISOString();window.fetch=(url,options)=>String(url).includes("/api/coach/lookups")?Promise.resolve(Response.json(freshList)):realLookupFetch(url,options)');await b.run('YKSTargetSuggestions.lookups({refresh:true})');
 await b.wait('JSON.parse(localStorage.getItem("yks-public-education-lookups-v1")).checkedAt===freshList.checkedAt');
 await type('university','ank');await b.wait('Boolean(document.querySelector("#coach-university-suggestions button"))');assert.equal(await b.run('Boolean(document.querySelector("[data-education-cache-note]"))'),false);
 // A later visit still works if both source and packaged-file network requests fail.
 await b.cdp('Page.addScriptToEvaluateOnNewDocument',{source:'const originalEducationFetch=window.fetch;window.fetch=(url,options)=>String(url).includes("/api/coach/lookups")||String(url).includes("education-lookups.json")?Promise.resolve(Response.json({error:"offline list"},{status:503})):originalEducationFetch(url,options);'});
 await b.cdp('Page.reload');await b.wait('document.querySelector("#coach-university")?.disabled===false');await type('university','ank');await b.wait('Boolean(document.querySelector("#coach-university-suggestions button"))');
 assert.equal(b.errors.length,0,JSON.stringify(b.errors));assert.equal(b.nativeDialogs.length,0);
 console.log('PASS: first-visit source outage falls back to verified packaged suggestions; Turkish search and selection; one upstream request; centered arrows and aligned status; separated buttons; six themes, desktop/tablet/mobile.');
}
main().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(async()=>{for(const b of instances){try{await b.cdp?.('Browser.close')}catch{}b.socket?.close();b.edge.kill();}});
