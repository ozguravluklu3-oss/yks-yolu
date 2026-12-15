const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const source=fs.readFileSync(path.join(__dirname,'check-browser.cjs'),'utf8').split('const formFill=')[0].replace("process.argv[2]||'https://yks-yolu.yks-yolu.workers.dev'",JSON.stringify(origin));
const {browser,instances,email,password}=new Function('require','__dirname',source+';return {browser,instances,email,password};')(require,__dirname);
let registered=false,a,b;
const fill=async(browser,values)=>browser.run('(()=>{const f=document.querySelector("#account-dialog form");for(const [key,value] of Object.entries('+JSON.stringify(values)+'))f.elements[key].value=value;f.requestSubmit();})()');
async function main(){
 a=await browser();b=await browser();
 await a.run('document.querySelector(".avatar").click();document.querySelector("[data-cloud=signup]").click()');await fill(a,{name:'Koçum tarayıcı',email,password});
 await a.wait('YKSCloud.state.user&&localStorage.getItem("yks-active-account")===YKSCloud.state.user.id');registered=true;await a.run('document.querySelector("#account-dialog").close()');
 await b.run('document.querySelector(".avatar").click()');await fill(b,{email,password});await b.wait('YKSCloud.state.user&&localStorage.getItem("yks-active-account")===YKSCloud.state.user.id');
 await b.run('document.querySelector("#account-dialog").close();location.hash="kocum"');await b.wait('Boolean(document.querySelector("#coach-analysis"))');
 const loadsA=a.loads,loadsB=b.loads;
 assert.equal(await a.run('mutate(()=>state.coach={programCode:"102210277"})'),true);await a.run('location.hash="kocum"');await a.wait('YKSCloud.state.pending===0&&YKSCloud.state.revision>=1');
 await b.wait('state.coach.programCode==="102210277"&&document.querySelector("#coach-analysis")?.textContent.includes("BOĞAZİÇİ")',45000);
 // Actual direct-net form on A, with an unfinished form on B.
 await b.run('document.querySelector("#coach-net-tyt").value="77";document.querySelector("#coach-net-tyt").dispatchEvent(new Event("input",{bubbles:true}))');
 await a.wait('Boolean(document.querySelector("#coach-net-form"))');await a.run('document.querySelector("#coach-net-tyt").value="65.5";document.querySelector("#coach-net-advanced").value="20.25";document.querySelector("#coach-net-form").requestSubmit()');
 await a.wait('document.querySelector("#coach-advice-dialog")?.open');await b.wait('state.coachNets.length===1');assert.equal(await b.run('document.querySelector("#coach-net-tyt").value'),'77');
 await a.run('document.querySelector("[data-coach-close-advice]").click()');
 // Offline entries queue and merge with a concurrent record from the other device.
 await b.cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await b.run('document.querySelector("#coach-net-advanced").value="25";document.querySelector("#coach-net-form").requestSubmit()');await b.wait('document.querySelector("#coach-advice-dialog")?.open&&state.coachNets.length===2');
 await a.run('document.querySelector("#coach-net-tyt").value="70";document.querySelector("#coach-net-advanced").value="30";document.querySelector("#coach-net-form").requestSubmit()');
 await b.cdp('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await a.wait('state.coachNets.length===3&&YKSCloud.state.pending===0');await b.wait('state.coachNets.length===3&&YKSCloud.state.pending===0');
 await a.run('document.querySelector("[data-coach-close-advice]").click()');await b.run('document.querySelector("[data-coach-close-advice]").click()');
 await a.run('mutate(()=>{state.exams.push({id:crypto.randomUUID(),exam:"yks",type:"TYT",title:"Cihazlar arası Koçum denemesi",date:Y.day(),correct:70,wrong:20,blank:30});state.questions.push({id:crypto.randomUUID(),exam:"yks",subject:"TYT Matematik",date:Y.day(),correct:1,wrong:8,blank:1});})');
 await b.wait('document.querySelector("#coach-analysis")?.textContent.includes("Cihazlar arası Koçum denemesi")');
 assert.ok(await b.run('document.querySelector("#coach-analysis .coach-priorities li strong").textContent.includes("Matematik")'));
 assert.equal(a.loads,loadsA);assert.equal(b.loads,loadsB);
 await b.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});assert.equal(await b.run('document.documentElement.scrollWidth<=innerWidth'),true);
 for(const page of [a,b]){assert.equal(page.errors.length,0,JSON.stringify(page.errors));assert.equal(page.nativeDialogs.length,0);}
 console.log('PASS: live two-browser direct nets, target, exam and topic advice update without reload; offline queue merges concurrent net entries; drafts preserved; mobile layout; no runtime errors or native dialogs.');
}
main().catch(error=>{console.error(error.stack);process.exitCode=1}).finally(async()=>{
 if(registered&&a){try{const removed=await a.run('fetch("/api/auth/delete-user",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","X-YKS-Request":"1"},body:JSON.stringify({password:'+JSON.stringify(password)+'})}).then(r=>r.status)');assert.equal(removed,200);console.log('PASS: temporary browser test account removed.');}catch(error){console.error('Test account cleanup failed: '+error.message);process.exitCode=1;}}
 for(const page of instances){try{await page.cdp?.('Browser.close')}catch{}page.socket?.close();page.edge.kill();}
});
