// Explicit integration test; creates and deletes only its own isolated test accounts.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import '../core.js';import '../sync-core.js';
const origin=process.argv[2]||'http://localhost:8787',S=globalThis.YKSSync;
const password='Test-'+randomBytes(18).toString('hex'),email='yks-qa-'+Date.now()+'@example.com';
function client(){let cookies=new Map();return {async request(path,body,options={}){const response=await fetch(origin+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(body===undefined?{}:{Origin:origin,'X-YKS-Request':'1','Content-Type':'application/json'}),...options.headers},body:body===undefined?undefined:JSON.stringify(body)});for(const cookie of response.headers.getSetCookie()){const [pair]=cookie.split(';'),i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}const data=await response.json();return {status:response.status,data,headers:response.headers};}};}
const a=client(),b=client(),other=client();let registered=false,otherRegistered=false,newPassword=password;
const ok=async(p)=>{const r=await p;assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
const op=changes=>({id:randomUUID(),changes});
try{
 assert.equal((await a.request('me')).status,401);
 const signed=await a.request('auth/sign-up/email',{name:'Öğrenci Deneme',email,password});assert.equal(signed.status,200,JSON.stringify(signed.data));registered=true;
 assert.ok(signed.data.recoveryCode);assert.equal(signed.data.token,undefined);assert.ok(signed.headers.getSetCookie().some(c=>/httponly/i.test(c)&&/samesite=lax/i.test(c)));
 const identity=await ok(a.request('me'));assert.equal(identity.user.name,'Öğrenci Deneme');assert.equal(identity.session.token,undefined);
 await ok(b.request('auth/sign-in/email',{email,password}));
 const initial=await ok(a.request('state'));assert.ok(initial.state.topics.length>100);
 const baseline=structuredClone(initial.state),one=structuredClone(baseline),two=structuredClone(baseline);
 one.tasks.push({id:randomUUID(),exam:'yks',title:'Birinci cihaz',subject:'TYT Matematik',date:baseline.created,minutes:30,done:false,auto:false});
 two.tasks.push({id:randomUUID(),exam:'lgs',title:'İkinci cihaz',subject:'LGS Matematik',date:baseline.created,minutes:25,done:false,auto:false});
 const first=op(S.diff(baseline,one)),second=op(S.diff(baseline,two));
 await Promise.all([ok(a.request('sync',first)),ok(b.request('sync',second))]);
 let snapshot=await ok(a.request('state'));assert.equal(snapshot.state.tasks.length,2);
 const retry=await ok(a.request('sync',first));assert.equal(retry.duplicate,true);assert.equal((await ok(a.request('state'))).revision,snapshot.revision);
 const third=structuredClone(snapshot.state),fourth=structuredClone(snapshot.state);third.profile.name='Ada';fourth.profile.target='Tıp';
 await Promise.all([ok(a.request('sync',op(S.diff(snapshot.state,third)))),ok(b.request('sync',op(S.diff(snapshot.state,fourth))))]);
 const merged=await ok(a.request('state'));assert.equal(merged.state.profile.name,'Ada');assert.equal(merged.state.profile.target,'Tıp');
 const conflict=structuredClone(snapshot.state);conflict.profile.name='Ece';conflict.tasks.push({...one.tasks[0],id:randomUUID(),title:'Atomik kontrol'});
 assert.equal((await a.request('sync',op(S.diff(snapshot.state,conflict)))).status,409);
 assert.equal((await ok(a.request('state'))).state.tasks.length,2);
 const delta=await ok(b.request('state?since='+initial.revision));assert.ok(delta.records.some(r=>r.collection==='tasks'));assert.equal(delta.state,undefined);
 assert.equal((await a.request('sync',first,{headers:{Origin:'https://attacker.example'}})).status,403);
 assert.equal((await a.request('sync',first,{headers:{'X-YKS-Request':''}})).status,403);
 assert.equal((await a.request('sync',op([{collection:'profile',id:'main',before:null,after:{constructor:{danger:1}}}]))).status,400);
 const secondEmail='other-'+email;await ok(other.request('auth/sign-up/email',{name:'Başka Öğrenci',email:secondEmail,password}));otherRegistered=true;
 assert.equal((await other.request('sync',{...first,owner:identity.user.id})).status,403);
 assert.equal((await ok(other.request('state'))).state.tasks.length,0);
 assert.equal((await other.request('state',undefined,{headers:{'X-YKS-Owner':identity.user.id}})).status,401);
 assert.equal((await other.request('account/devices',undefined,{headers:{'X-YKS-Owner':identity.user.id}})).status,401);
 const devices=await ok(a.request('account/devices'));assert.equal(devices.devices.length,2);assert.ok(devices.devices.every(d=>!d.token));
 const remote=devices.devices.find(d=>!d.current);await ok(a.request('account/revoke',{id:remote.id}));assert.equal((await b.request('state')).status,401);
 // Other users cannot revoke the first user's session.
 await ok(other.request('account/revoke',{id:identity.session.id}));await ok(a.request('me'));
 const bulkBase=(await ok(a.request('state'))).state,bulk=structuredClone(bulkBase);bulk.topics.slice(0,120).forEach(t=>t.status=1);await ok(a.request('sync',op(S.diff(bulkBase,bulk))));assert.ok((await ok(b.request('auth/sign-in/email',{email,password}))).user);assert.equal((await ok(b.request('state'))).state.topics.filter(t=>t.status===1).length,120);
 const recovery=await ok(a.request('account/recovery',{password}));newPassword=password+'New';
 await ok(other.request('auth/delete-user',{password}));otherRegistered=false;
 await ok(b.request('account/recover',{email,code:recovery.recoveryCode,password:newPassword}));
 assert.equal((await a.request('me')).status,401);
 assert.equal((await b.request('account/recover',{email,code:recovery.recoveryCode,password:newPassword})).status,400);
 await ok(a.request('auth/sign-in/email',{email,password:newPassword}));assert.equal((await ok(a.request('state'))).state.tasks.length,2);
 await ok(a.request('auth/delete-user',{password:newPassword}));registered=false;assert.equal((await a.request('state')).status,401);
 console.log('PASS: credentials, secure cookies, 2 device sessions, D1 persistence, concurrent edits, conflict atomicity, idempotent retry, delta updates, CSRF, user isolation, session revoke, one-use recovery and deletion.');
}finally{
 if(registered){try{await a.request('auth/sign-in/email',{email,password:newPassword});await a.request('auth/delete-user',{password:newPassword});}catch{}}
 if(otherRegistered){try{await other.request('auth/delete-user',{password});}catch{}}
}
