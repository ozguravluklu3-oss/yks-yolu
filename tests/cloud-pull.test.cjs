const {test}=require('node:test'),assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{join}=require('node:path'),vm=require('node:vm');
require('../core.js');const S=require('../sync-core.js'),Y=globalThis.YKS;
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
const task=id=>({id,exam:'yks',title:id,subject:'TYT Matematik',date:'2026-11-24',minutes:30,done:false,auto:false});
const row=record=>({collection:'tasks',id:record.id,value:record});
function transport(){
 const source=readFileSync(join(__dirname,'../cloud.js'),'utf8'),end=source.lastIndexOf('\n})();');assert.ok(end>0);
 // Instrument only the isolated test VM: exercise the actual private transport
 // functions without opening browsers, real storage or production connections.
 const probe=`\nwindow.testTransport={pull,flush,seed(id='student',ops=[]){generation++;user={id};base=YKS.initial();docs=YKSSync.documents(base);revision=0;pending=ops;hooks={receive(){},toast(){}};ready=true;stopped=false;},configure(options){if(options.api)api=options.api;if(options.cache)cache=options.cache;if(options.storage)storage=options.storage;connect=()=>{};},snapshot(){return {revision,pending:pending.length,state:YKSSync.materialize(docs,base)}}};\n`;
 const window={addEventListener(){}},document={addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];}};
 vm.runInNewContext(source.slice(0,end)+probe+source.slice(end),{window,document,YKSSync:S,YKS:Y,location:{origin:'https://test.invalid'},navigator:{onLine:true},setInterval(){},setTimeout,clearTimeout,crypto:require('node:crypto'),console});
 const t=window.testTransport;t.seed();t.configure({cache:async()=>{},storage:async()=>{}});return t;
}
test('a newer notification during an in-flight cache write is fetched before the caller resolves',async()=>{
 const t=transport(),entered=deferred(),release=deferred();let requests=0,caches=0;
 t.configure({api:async()=>++requests===1?{revision:1,records:[row(task('first'))]}:{revision:2,records:[row(task('second'))]},cache:async()=>{if(++caches===1){entered.resolve();await release.promise;}}});
 const first=t.pull();await entered.promise;const second=t.pull(false,2);release.resolve();await Promise.all([first,second]);
 assert.equal(requests,2);assert.equal(t.snapshot().revision,2);assert.deepEqual(t.snapshot().state.tasks.map(r=>r.id),['first','second']);
});
test('an acknowledged mutation stays in the outbox until its revision has been read and cached',async()=>{
 const t=transport(),cacheOne=deferred(),releaseOne=deferred(),cacheTwo=deferred(),releaseTwo=deferred();let reads=0,caches=0,deletes=0;
 const record=task('acknowledged');t.seed('student',[{id:'test-operation-12345',userId:'student',durable:true,changes:[{collection:'tasks',id:record.id,before:null,after:record}]}]);
 t.configure({api:async path=>path==='sync'?{ok:true,revision:2}:++reads===1?{revision:1,records:[]}:{revision:2,records:[row(record)]},storage:async(store,method)=>{if(method==='delete')deletes++;},cache:async()=>{caches++;if(caches===1){cacheOne.resolve();await releaseOne.promise;}if(caches===2){cacheTwo.resolve();await releaseTwo.promise;}}});
 const initial=t.pull();await cacheOne.promise;const sending=t.flush();await Promise.resolve();await Promise.resolve();releaseOne.resolve();await cacheTwo.promise;
 const beforeCommit={deletes,pending:t.snapshot().pending};releaseTwo.resolve();await Promise.all([initial,sending]);
 assert.equal(beforeCommit.deletes,0);assert.equal(beforeCommit.pending,1);assert.equal(deletes,1);assert.equal(t.snapshot().pending,0);assert.ok(t.snapshot().state.tasks.some(r=>r.id===record.id));
});
test('an old account notification cannot chase its revision after a different account is loaded',async()=>{
 const t=transport(),entered=deferred(),release=deferred();let calls=0;
 t.configure({api:async()=>{if(++calls===1){entered.resolve();await release.promise;return {revision:10,records:[row(task('old-account'))]};}return {revision:1,state:Y.initial()};}});
 const original=t.pull();await entered.promise;const oldNotification=t.pull(false,10);t.seed('other-student');const newAccount=t.pull(true);release.resolve();await Promise.all([original,oldNotification,newAccount]);
 assert.equal(calls,2);assert.equal(t.snapshot().revision,1);assert.ok(!t.snapshot().state.tasks.some(r=>r.id==='old-account'));
});
test('a fresh read below the promised revision fails without an unbounded retry loop',async()=>{
 const t=transport();let calls=0;t.configure({api:async()=>{calls++;return {revision:1,records:[]};}});
 await assert.rejects(t.pull(false,2),e=>e.status===503);assert.equal(calls,1);assert.equal(t.snapshot().revision,1);
});
