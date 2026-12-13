// Boundary and recovery checks use only a newly created disposable account.
import assert from 'node:assert/strict';import {randomBytes} from 'node:crypto';
const origin=process.argv[2];if(!origin)throw Error('Açık test adresi gerekli.');
const email='password-policy-'+Date.now()+'@example.com';let current='Ab12x',registered=false;
function client(){const cookies=new Map();return {async request(path,body){const r=await fetch(origin+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(body===undefined?{}:{Origin:origin,'X-YKS-Request':'1','Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});for(const cookie of r.headers.getSetCookie()){const pair=cookie.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return {status:r.status,data:await r.json()};}};}
const a=client(),b=client(),ok=async promise=>{const r=await promise;assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
try{
 const short=await a.request('auth/sign-up/email',{name:'Parola kontrol',email,password:current});if(short.status===200)registered=true;assert.notEqual(short.status,200);
 current=randomBytes(3).toString('hex');assert.equal(current.length,6);await ok(a.request('auth/sign-up/email',{name:'Parola kontrol',email,password:current}));registered=true;
 await ok(b.request('auth/sign-in/email',{email,password:current}));
 assert.notEqual((await a.request('auth/change-password',{currentPassword:current,newPassword:'Ab12x',revokeOtherSessions:true})).status,200);
 const changed=randomBytes(3).toString('hex');await ok(a.request('auth/change-password',{currentPassword:current,newPassword:changed,revokeOtherSessions:true}));current=changed;
 await ok(a.request('auth/sign-in/email',{email,password:current}));const recovery=await ok(a.request('account/recovery',{password:current}));
 assert.equal((await b.request('account/recover',{email,code:recovery.recoveryCode,password:'Ab12x'})).status,400);
 const recovered=randomBytes(3).toString('hex');await ok(b.request('account/recover',{email,code:recovery.recoveryCode,password:recovered}));current=recovered;
 await ok(a.request('auth/sign-in/email',{email,password:current}));assert.equal((await ok(a.request('me'))).user.admin,0);
 console.log('PASS: 5-character signup/change/recovery rejected; 6-character signup/login/change/recovery accepted.');
}finally{if(registered){await ok(a.request('auth/sign-in/email',{email,password:current}));await ok(a.request('auth/delete-user',{password:current}));console.log('PASS: temporary password policy account removed.');}}
