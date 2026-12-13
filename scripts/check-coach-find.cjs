// Isolated guest browser; program metadata is read-only. No student account is changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const source=fs.readFileSync(path.join(__dirname,'check-browser.cjs'),'utf8').split('const formFill=')[0].replace("process.argv[2]||'https://yks-yolu.yks-yolu.workers.dev'",JSON.stringify(origin));
const {browser,instances}=new Function('require','__dirname',source+';return {browser,instances};')(require,__dirname);
async function main(){
 const b=await browser();
 const type=async(kind,text)=>b.run(`(()=>{const input=document.querySelector('#coach-${kind}-search');input.value=${JSON.stringify(text)};input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 const find=async()=>{await b.run('document.querySelector("#coach-find").click()');await b.wait('!document.querySelector("#coach-find").disabled');};
 const program=()=>b.run(`Boolean(document.querySelector('#coach-program option[value="102210277"]'))`);
 await b.run('location.hash="kocum"');await b.wait('document.querySelector("#coach-university")?.disabled===false');
 // Typing without selecting a suggestion must resolve unique names, including Turkish spelling.
 await type('university','bogazici');await type('group','bilgisayar muhendisligi');await find();assert.equal(await program(),true);
 assert.equal(await b.run('document.querySelector("#coach-university").value'),'105322');
 assert.equal(await b.run('document.querySelector("#coach-group").value'),'2010');
 assert.equal(await b.run('document.activeElement.id'),'coach-program');
 await b.run('document.querySelector("#coach-program").value="102210277";document.querySelector("#coach-target-form").requestSubmit()');
 await b.wait('state.coach.programCode==="102210277"&&document.querySelector("#coach-analysis").textContent.includes("BOĞAZİÇİ")');
 // Empty, ambiguous and unknown names cannot silently pick the first university.
 for(const query of ['', 'a', 'bulunmayan-üniversite-xyz']){
  await type('university',query);await find();assert.equal(await program(),false);
  assert.ok(await b.run('document.querySelector("#coach-status").textContent.includes("Üniversite adını")'));
  assert.equal(await b.run('document.activeElement.id'),'coach-university-search');
 }
 // Explicit suggestions retain their original behavior.
 for(const [kind,query] of [['university','bogazici'],['group','bilgisayar muhendisligi']]){
  await type(kind,query);await b.wait(`Boolean(document.querySelector('#coach-${kind}-suggestions button'))`);await b.run(`document.querySelector('#coach-${kind}-suggestions button').click()`);
 }
 await find();assert.equal(await program(),true);
 // A failed retry must clear old program options and remain retryable.
 await b.run('window.coachRealFetch=window.fetch;window.fetch=(url,options)=>String(url).includes("/api/coach/programs?")?Promise.resolve(new Response(JSON.stringify({error:"Deneme bağlantı hatası"}),{status:503})):coachRealFetch(url,options)');
 await find();assert.equal(await program(),false);assert.equal(await b.run('document.querySelector("#coach-status").textContent'),'Deneme bağlantı hatası');
 await b.run('window.fetch=window.coachRealFetch');await find();assert.equal(await program(),true);
 // A delayed result cannot restore options belonging to an edited search.
 await b.run('window.fetch=(url,options)=>String(url).includes("/api/coach/programs?")?new Promise(resolve=>{window.finishCoachSearch=async()=>resolve(await coachRealFetch(url,options))}):coachRealFetch(url,options);document.querySelector("#coach-find").click()');
 await b.wait('Boolean(window.finishCoachSearch)');await type('group','Hukuk');await b.run('finishCoachSearch()');await b.wait('!document.querySelector("#coach-find").disabled');assert.equal(await program(),false);
 await b.run('window.fetch=window.coachRealFetch');
 for(const width of [1440,390,320]){
  await b.cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<760});
  for(const theme of ['violet','ocean','forest','sunset','coffee','night']){
   await b.run(`state.appearance.theme=${JSON.stringify(theme)};applyTheme()`);assert.equal(await b.run('document.documentElement.scrollWidth<=innerWidth'),true);
  }
 }
 assert.equal(b.errors.length,0,JSON.stringify(b.errors));assert.equal(b.nativeDialogs.length,0);
 console.log('PASS: typed unique names and explicit suggestions find/save a real program; ambiguous/empty/unknown names require selection; failed retry clears options; stale responses ignored; six themes and desktop/320/390 px.');
}
main().catch(error=>{console.error(error.stack);process.exitCode=1}).finally(async()=>{for(const b of instances){try{await b.cdp?.('Browser.close')}catch{}b.socket?.close();b.edge.kill();}});
