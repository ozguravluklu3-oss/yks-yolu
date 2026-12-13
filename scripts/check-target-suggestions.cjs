// Read-only source lookup with an isolated guest browser. No accounts or real records are changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const source=fs.readFileSync(path.join(__dirname,'check-browser.cjs'),'utf8').split('const formFill=')[0].replace("process.argv[2]||'https://yks-yolu.yks-yolu.workers.dev'",JSON.stringify(origin));
const {browser,instances}=new Function('require','__dirname',source+';return {browser,instances};')(require,__dirname);
async function main(){
 const b=await browser();
 const type=async(selector,value)=>b.run('(()=>{const input=document.querySelector('+JSON.stringify(selector)+');input.value='+JSON.stringify(value)+';input.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await b.run('location.hash="kocum"');await b.wait('document.querySelector("#coach-university")?.disabled===false');
 await b.run('document.querySelector("#coach-university-search").click()');await b.wait('document.querySelectorAll("#coach-university-suggestions button").length>8');assert.equal(await b.run('document.querySelector("#coach-university").type'),'hidden');assert.ok(await b.run('document.querySelector("#coach-university-suggestions").scrollHeight>document.querySelector("#coach-university-suggestions").clientHeight'));
 await type('#coach-university-search','b');await b.wait('Boolean(document.querySelector("#coach-university-suggestions button"))');
 for(const width of [1440,390,320]){await b.cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<760});assert.equal(await b.run('document.documentElement.scrollWidth<=innerWidth'),true);}
 await type('#coach-university-search','bogazici');await b.wait('Boolean(document.querySelector("#coach-university-suggestions button"))');await b.run('document.querySelector("#coach-university-suggestions button").click()');assert.equal(await b.run('document.querySelector("#coach-university").value'),'105322');
 await type('#coach-group-search','bilgisayar muhendisligi');await b.wait('Boolean(document.querySelector("#coach-group-suggestions button"))');await b.run('document.querySelector("#coach-group-suggestions button").click()');assert.equal(await b.run('document.querySelector("#coach-group").value'),'2010');
 await b.run('location.hash="ayarlar"');await b.wait('Boolean(document.querySelector("#f-target"))');
 await type('#f-target','bogazici');await b.wait('Boolean(document.querySelector("#f-target-suggestions button"))');await b.run('document.querySelector("#f-target-suggestions button").click()');
 await b.run('(()=>{const input=document.querySelector("#f-target");input.value+="bilgisayar muhendisligi";input.dispatchEvent(new Event("input",{bubbles:true}));})()');await b.wait('Boolean(document.querySelector("#f-target-suggestions button"))');await b.run('document.querySelector("#f-target-suggestions button").click();document.querySelector("#profile-form").requestSubmit()');
 assert.ok(await b.run('state.profile.target.includes("BOĞAZİÇİ")&&state.profile.target.includes("Bilgisayar Mühendisliği")'));
 await b.run('document.querySelector("#study-exam").value="lgs";document.querySelector("#study-exam").dispatchEvent(new Event("change",{bubbles:true}))');await type('#f-target','b');assert.equal(await b.run('document.querySelector("#f-target-suggestions")?.hidden!==false'),true);
 assert.equal(b.errors.length,0,JSON.stringify(b.errors));assert.equal(b.nativeDialogs.length,0);
 console.log('PASS: live first-letter university and department suggestions, accent-insensitive selection, combined profile goal save, no university suggestions for LGS, 320/390 px and desktop.');
}
main().catch(error=>{console.error(error.stack);process.exitCode=1}).finally(async()=>{for(const b of instances){try{await b.cdp?.('Browser.close')}catch{}b.socket?.close();b.edge.kill();}});
