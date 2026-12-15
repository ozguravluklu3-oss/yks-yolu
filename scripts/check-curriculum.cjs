// Guest-only UI catalog checks; no account or student records are changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const source=fs.readFileSync(path.join(__dirname,'check-browser.cjs'),'utf8').split('const formFill=')[0].replace("process.argv[2]||'https://yks-yolu.yks-yolu.workers.dev'",JSON.stringify(origin));
const {browser,instances}=new Function('require','__dirname',source+';return {browser,instances};')(require,__dirname);
async function main(){const b=await browser();await b.run('location.hash="konular"');await b.wait('Boolean(document.querySelector("#topic-list"))');
 const exams=await b.run('YKS.examKeys');for(const exam of exams){
  await b.run(`mutate(()=>state.profile=YKS.changeProfile(state.profile,{exam:${JSON.stringify(exam)},name:'Konu kontrolü',target:'',field:'sayisal',minutes:180}));render()`);
  assert.ok(await b.run('Boolean(document.querySelector(".subject-group"))'),exam);
  await b.run('document.querySelector(".subject-group").open=true');
  assert.ok(await b.run('document.querySelector(".subject-group a")?.href.includes("ttkb.meb.gov.tr")'),exam);
  for(const width of [1440,390,320]){await b.cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<760});assert.equal(await b.run('document.documentElement.scrollWidth<=innerWidth'),true,exam+' '+width);}
 }
 // Mark a new sourced topic and check it remains after reopening the application.
 const id=await b.run('state.topics.find(t=>t.source&&YKS.recordExam(t)===state.profile.exam).id');
 await b.run(`mutate(()=>state.topics.find(t=>t.id===${JSON.stringify(id)}).status=2)`);await b.cdp('Page.reload');await b.wait('YKSCloud.state.ready&&Boolean(document.querySelector("#topic-list"))');assert.equal(await b.run(`state.topics.find(t=>t.id===${JSON.stringify(id)}).status`),2);
 assert.equal(b.errors.length,0,JSON.stringify(b.errors));assert.equal(b.nativeDialogs.length,0);console.log('PASS: YKS/LGS and all eight İOKBS classes show sourced detailed topics; desktop/390/320 px; progress retained after reload; no runtime errors.');
}
main().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(async()=>{for(const b of instances){try{await b.cdp?.('Browser.close')}catch{}b.socket?.close();b.edge.kill();}});
