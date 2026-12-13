// UI regression with an in-memory student fixture. Every admin request is intercepted;
// no account is promoted and no real student's data is read or changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const source=fs.readFileSync(path.join(__dirname,'check-browser.cjs'),'utf8').split('const formFill=')[0].replace("process.argv[2]||'https://yks-yolu.yks-yolu.workers.dev'",JSON.stringify(origin));
const {browser,instances}=new Function('require','__dirname',source+';return {browser,instances};')(require,__dirname);
async function main(){
 const b=await browser();
 await b.run(`(()=>{
  const realFetch=window.fetch;window.fixtureStudy=YKS.initial();fixtureStudy.profile.name='Örnek öğrenci';window.fixtureWrites=[];
  const student={id:'ui-fixture-student',name:'Örnek öğrenci',email:'fixture@example.com',exam:'yks',suspended:0,createdAt:Date.now(),updatedAt:Date.now(),lastActivity:Date.now(),completedTopics:0};
  window.fetch=async(url,options)=>{
   const route=new URL(url,location.origin);if(!route.pathname.startsWith('/api/admin/'))return realFetch(url,options);
   if(route.pathname==='/api/admin/students')return Response.json({students:[student],stats:{students:1,activeWeek:1,suspended:0},total:1,limit:20});
   if(route.pathname==='/api/admin/students/ui-fixture-student/changes'){
    const operation=JSON.parse(options.body);fixtureWrites.push(operation);
    const result=YKSSync.apply(YKSSync.documents(fixtureStudy),operation.changes);if(result.conflicts.length)throw Error('Fixture conflict');fixtureStudy=YKSSync.materialize(result.docs,fixtureStudy);return Response.json({ok:true});
   }
   if(route.pathname==='/api/admin/students/ui-fixture-student')return Response.json({student,state:fixtureStudy,revision:fixtureWrites.length,lastActivity:Date.now(),openSessions:0});
   throw Error('Unexpected admin fixture request: '+route.pathname);
  };
  const style=document.createElement('style');style.textContent='#ad-target{display:none!important}';document.head.append(style);
  const proof=document.createElement('input');proof.id='ad-target';document.body.append(proof);window.oldTargetHidden=getComputedStyle(proof).display==='none';proof.remove();
  location.hash='yonetim';
 })()`);
 await b.wait('Boolean(document.querySelector("[data-admin=student]"))');await b.run('document.querySelector("[data-admin=student]").click()');await b.wait('Boolean(document.querySelector("#student-target"))');
 assert.equal(await b.run('window.oldTargetHidden'),true);
 assert.equal(await b.run('document.querySelector(\'label[for="student-target"]\').control.id'),'student-target');
 for(const width of [1440,390,320]){
  await b.cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<760});
  for(const theme of ['violet','ocean','forest','sunset','coffee','night']){
   await b.run(`state.appearance.theme=${JSON.stringify(theme)};applyTheme()`);
   assert.ok(await b.run('document.querySelector("#student-target").getBoundingClientRect().height>=40'));
   assert.equal(await b.run('getComputedStyle(document.querySelector("#student-target")).display!=="none"'),true);
   assert.equal(await b.run('document.documentElement.scrollWidth<=innerWidth'),true);
  }
 }
 await b.run('(()=>{const input=document.querySelector("#student-target");input.value="bogazici";input.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await b.wait('Boolean(document.querySelector("#student-target-suggestions button"))');await b.run('document.querySelector("#student-target-suggestions button").click()');
 await b.run('(()=>{const input=document.querySelector("#student-target");input.value+="bilgisayar muhendisligi";input.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await b.wait('Boolean(document.querySelector("#student-target-suggestions button"))');await b.run('document.querySelector("#student-target-suggestions button").click();document.querySelector("#admin-profile-form").requestSubmit()');
 await b.wait('document.querySelector("#confirm-dialog").open');await b.run('document.querySelector("#confirm-accept").click()');await b.wait('fixtureWrites.length===1&&!document.querySelector("#confirm-dialog").open&&document.querySelector("#admin-root").getAttribute("aria-busy")!=="true"');
 assert.ok(await b.run('fixtureStudy.profile.target.includes("BOĞAZİÇİ")&&fixtureStudy.profile.target.includes("Bilgisayar Mühendisliği")'));
 assert.equal(await b.run('document.querySelector("#student-target").value===fixtureStudy.profile.target'),true);
 // Exam changes retain their own goals and disable university suggestions outside YKS.
 await b.run('document.querySelector("#ad-exam").value="lgs";document.querySelector("#ad-exam").dispatchEvent(new Event("change",{bubbles:true}));document.querySelector("#student-target").value="Hedef lise";document.querySelector("#student-target").dispatchEvent(new Event("input",{bubbles:true}))');
 assert.equal(await b.run('document.querySelector("#student-target-suggestions")?.hidden!==false'),true);
 assert.equal(b.errors.length,0,JSON.stringify(b.errors));assert.equal(b.nativeDialogs.length,0);
 console.log('PASS: old ID hidden by cosmetic ad rule; actual admin target stays visible in six themes and desktop/320/390 px; accessible label; university/department suggestions and confirmed fixture save; LGS has no university suggestions. No real admin API calls.');
}
main().catch(error=>{console.error(error.stack);process.exitCode=1}).finally(async()=>{for(const b of instances){try{await b.cdp?.('Browser.close')}catch{}b.socket?.close();b.edge.kill();}});
