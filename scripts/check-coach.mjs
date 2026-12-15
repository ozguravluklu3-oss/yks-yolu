// Isolated live check. Only its own temporary account is created/removed.
import assert from 'node:assert/strict';import {randomUUID,randomBytes} from 'node:crypto';
import '../core.js';import '../sync-core.js';
const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const S=globalThis.YKSSync,Y=globalThis.YKS,email='coach-'+Date.now()+'@example.com',password='Qa-'+randomBytes(20).toString('hex');
function client(){const cookies=new Map();return {async request(path,body){
 const r=await fetch(origin+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(body===undefined?{}:{Origin:origin,'X-YKS-Request':'1','Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});
 for(const cookie of r.headers.getSetCookie()){const pair=cookie.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return {status:r.status,data:await r.json()};
}};}
const a=client(),b=client();let registered=false;
const ok=async promise=>{const r=await promise;assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
try{
 const lookups=await ok(a.request('coach/lookups'));assert.ok(lookups.universities.length>100);assert.ok(lookups.groups.length>100);
 assert.equal((await a.request('coach/program?code=bad')).status,400);
 const target=await ok(a.request('coach/program?code=102210277'));assert.equal(target.program.code,'102210277');assert.ok(target.reference.years.length);assert.ok(target.reference.tyt.min>0);
 const programs=await ok(a.request('coach/programs?university='+target.program.universityId+'&group='+target.program.groupId));assert.ok(programs.programs.some(p=>p.code==='102210277'));
 assert.equal((await a.request('coach/program',{code:'102210277'})).status,405);
 await ok(a.request('auth/sign-up/email',{name:'Koçum test',email,password}));registered=true;await ok(b.request('auth/sign-in/email',{email,password}));
 const state=(await ok(a.request('state'))).state,one=structuredClone(state),two=structuredClone(state);
 one.coach={programCode:'102210277'};two.exams.push({id:randomUUID(),exam:'yks',type:'AYT',scoreType:'SAY',title:'Koçum denemesi',date:Y.day(),correct:50,wrong:4,blank:26});
 one.coachNets.push({id:randomUUID(),date:Y.day(),recordedAt:Date.now(),tyt:65.5,advanced:20.25,scoreType:'SAY'});
 two.coachNets.push({id:randomUUID(),date:Y.day(),recordedAt:Date.now(),tyt:70,advanced:30,scoreType:'SAY'});
 const topic=one.topics.find(t=>t.source);assert.ok(topic);topic.status=2;
 await Promise.all([ok(a.request('sync',{id:randomUUID(),changes:S.diff(state,one)})),ok(b.request('sync',{id:randomUUID(),changes:S.diff(state,two)}))]);
 const saved=(await ok(b.request('state'))).state;assert.equal(saved.coach.programCode,'102210277');assert.equal(saved.exams.at(-1).scoreType,'SAY');
 assert.equal(saved.coachNets.length,2);assert.equal(saved.topics.find(t=>t.id===topic.id).status,2);
 const badNet=structuredClone(saved);badNet.coachNets[0].tyt=121;assert.equal((await a.request('sync',{id:randomUUID(),changes:S.diff(saved,badNet)})).status,400);
 const invalid=structuredClone(saved);invalid.coach={programCode:'102210277',guaranteedNet:100};assert.equal((await a.request('sync',{id:randomUUID(),changes:S.diff(saved,invalid)})).status,400);
 console.log('PASS: live official lookups and exact references; concurrent direct-net entries and sourced-topic progress persisted in D1; invalid nets and forged references rejected.');
}finally{if(registered){await ok(a.request('auth/sign-in/email',{email,password}));await ok(a.request('auth/delete-user',{password}));console.log('PASS: temporary Koçum test account removed.');}}
