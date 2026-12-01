// Creates and removes its own test account only. Pass the deployment origin explicitly.
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import '../core.js';import '../sync-core.js';
const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const Y=globalThis.YKS,S=globalThis.YKSSync;
const email='scholarship-'+Date.now()+'@example.com',password='Qa-'+randomBytes(20).toString('hex');
function client(){const cookies=new Map();return {async request(path,body){
 const response=await fetch(origin+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(body===undefined?{}:{Origin:origin,'Content-Type':'application/json','X-YKS-Request':'1'})},body:body===undefined?undefined:JSON.stringify(body)});
 for(const cookie of response.headers.getSetCookie()){const pair=cookie.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}
 return {status:response.status,data:await response.json()};
}};}
const a=client(),b=client();let registered=false;
const ok=async promise=>{const result=await promise;assert.equal(result.status,200,JSON.stringify(result.data));return result.data;};
const write=(client,before,after)=>ok(client.request('sync',{id:randomUUID(),changes:S.diff(before,after)}));
try{
 await ok(a.request('auth/sign-up/email',{name:'Bursluluk test',email,password}));registered=true;
 await ok(b.request('auth/sign-in/email',{email,password}));
 let state=(await ok(a.request('state'))).state;
 for(const exam of Y.scholarshipExams){
  const topics=state.topics.filter(t=>Y.inField(t.subject,'sayisal',exam));
  assert.ok(topics.length>=25);assert.ok(topics.every(t=>!['Konu çalışması','Soru çözümü','Yanlışları tekrar et'].includes(t.title)));
  const next=structuredClone(state);next.profile=Y.changeProfile(state.profile,{exam,name:state.profile.name,target:exam,minutes:90});
  await write(a,state,next);state=(await ok(b.request('state'))).state;
  assert.equal(state.profile.exam,exam);assert.equal(state.profile.target,exam);
 }
 const baseline=structuredClone(state),one=structuredClone(state),two=structuredClone(state);
 one.profile.tracks['iokbs-5'].target='Ortaokul hedefi';two.profile.target='Lise hedefi';
 const firstTopic=one.topics.find(t=>Y.recordExam(t)==='iokbs-5'),secondTopic=two.topics.find(t=>Y.recordExam(t)==='iokbs-11');
 firstTopic.status=2;secondTopic.status=1;
 await Promise.all([write(a,baseline,one),write(b,baseline,two)]);
 state=(await ok(a.request('state'))).state;
 assert.equal(state.profile.tracks['iokbs-5'].target,'Ortaokul hedefi');assert.equal(state.profile.target,'Lise hedefi');
 assert.equal(state.topics.find(t=>t.id===firstTopic.id).status,2);assert.equal(state.topics.find(t=>t.id===secondTopic.id).status,1);
 const next=structuredClone(state);next.tasks=Y.plan(next);
 next.exams.push({id:randomUUID(),exam:'iokbs-11',type:'IOKBS',title:'Bursluluk denemesi',date:Y.day(),correct:60,wrong:15,blank:5});
 await write(a,state,next);state=(await ok(b.request('state'))).state;
 assert.equal(Y.net(state.exams[0]),55);assert.ok(state.tasks.every(t=>t.exam==='iokbs-11'));
 const retryBase=structuredClone(state),invalid=structuredClone(state);invalid.exams.push({...state.exams[0],id:randomUUID(),exam:'iokbs-12'});
 assert.equal((await a.request('sync',{id:randomUUID(),changes:S.diff(retryBase,invalid)})).status,400);
 const back=structuredClone(state);back.profile=Y.changeProfile(state.profile,{exam:'yks',name:state.profile.name,target:'Üniversite hedefi',minutes:180});
 await write(a,state,back);state=(await ok(b.request('state'))).state;
 assert.equal(state.profile.exam,'yks');assert.equal(state.exams[0].exam,'iokbs-11');
 console.log('PASS: all eight class profiles and catalogs, two-device concurrent targets, D1 plan and exam persistence, invalid class rejection and preserved records on YKS switch.');
}finally{
 if(registered){await ok(a.request('auth/sign-in/email',{email,password}));await ok(a.request('auth/delete-user',{password}));console.log('PASS: temporary scholarship test account removed.');}
}
