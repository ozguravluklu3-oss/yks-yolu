// Live admin integration tests. Operator credentials are used only to grant/revoke
// a newly created test account; no real student's records are changed.
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import '../core.js';import '../sync-core.js';
const origin=process.argv[2]||'http://localhost:8787',remote=new URL(origin).hostname!=='localhost',S=globalThis.YKSSync,Y=globalThis.YKS;
const root=fileURLToPath(new URL('../',import.meta.url)),nonce=Date.now()+'-'+randomBytes(4).toString('hex');
const fixture={origin,adminEmail:'qa-admin-'+nonce+'@example.com',studentEmail:'qa-student-'+nonce+'@example.com',adminPassword:'Admin-'+randomBytes(18).toString('hex'),password:'Student-'+randomBytes(18).toString('hex'),browserPassword:'Browser-'+randomBytes(18).toString('hex')};
function d1(sql){const result=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute','yks-yolu',remote?'--remote':'--local','--command',sql],{cwd:root,encoding:'utf8',windowsHide:true});if(result.status!==0)throw Error('Test veritabanı işlemi başarısız: '+(result.stderr||'').slice(0,800));}
function checkedId(id){assert.match(id,/^[a-zA-Z0-9]{20,80}$/);return id;}
function client(){const cookies=new Map();return {async request(path,body,headers={}){const r=await fetch(origin+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(body===undefined?{}:{Origin:origin,'Content-Type':'application/json','X-YKS-Request':'1'}),...headers},body:body===undefined?undefined:JSON.stringify(body)});for(const cookie of r.headers.getSetCookie()){const pair=cookie.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return {status:r.status,data:await r.json()};}};}
const admin=client(),student=client(),device=client(),outsider=client();let adminId,studentId,registered=false,adminRegistered=false;
const ok=async promise=>{const r=await promise;assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
const operation=changes=>({id:randomUUID(),changes});
const detail=()=>ok(admin.request('admin/students/'+studentId));
try{
 assert.equal((await outsider.request('admin/students')).status,401);
 const a=await ok(admin.request('auth/sign-up/email',{name:'Yönetici Testi',email:fixture.adminEmail,password:fixture.adminPassword,admin:1,suspended:0}));adminId=checkedId(a.user.id);adminRegistered=true;
 assert.equal((await ok(admin.request('me'))).user.admin,0,'Registration must not grant admin');
 assert.equal((await admin.request('admin/students')).status,403);
 d1("UPDATE user SET admin=1 WHERE id='"+adminId+"' AND email='"+fixture.adminEmail+"'");assert.equal((await ok(admin.request('me'))).user.admin,1);
 const s=await ok(student.request('auth/sign-up/email',{name:'Öğrenci Yönetim Testi',email:fixture.studentEmail,password:fixture.password,admin:1,suspended:1}));studentId=checkedId(s.user.id);registered=true;fixture.studentId=studentId;
 assert.equal((await ok(student.request('me'))).user.admin,0);
 if(!process.argv.includes('--browser-only')){
 await ok(device.request('auth/sign-in/email',{email:fixture.studentEmail,password:fixture.password}));
 assert.equal((await student.request('admin/students/'+studentId)).status,403);assert.equal((await student.request('admin/audit')).status,403);
 assert.equal((await admin.request('admin/students',undefined,{'X-YKS-Owner':studentId})).status,401);
 assert.equal((await admin.request('admin/students/'+adminId)).status,404);
 let listed=await ok(admin.request('admin/students?q='+encodeURIComponent(fixture.studentEmail)));assert.equal(listed.total,1);assert.equal(listed.students[0].id,studentId);
 let before=await detail();assert.equal(before.student.suspended,0);assert.equal(before.openSessions,2);assert.ok(before.state.topics.length>100);assert.equal(before.student.password,undefined);
 const next=structuredClone(before.state);next.profile.target='Yönetici hedefi';const concurrent=structuredClone(before.state);concurrent.profile.name='Öğrenci kendi adını değiştirdi';
 const op=operation(S.diff(before.state,next));await Promise.all([ok(admin.request('admin/students/'+studentId+'/changes',op)),ok(student.request('sync',operation(S.diff(before.state,concurrent))))]);
 let current=await detail();assert.equal(current.state.profile.target,'Yönetici hedefi');assert.equal(current.state.profile.name,concurrent.profile.name);
 const repeated=await ok(admin.request('admin/students/'+studentId+'/changes',op));assert.equal(repeated.duplicate,true);
 const stale=structuredClone(before.state);stale.profile.target='Eski formdan gelen hedef';assert.equal((await admin.request('admin/students/'+studentId+'/changes',operation(S.diff(before.state,stale)))).status,409);
 let audit=await ok(admin.request('admin/audit?student='+studentId));assert.equal(audit.total,1);
 // Untrusted internal-looking headers cannot turn a student request into an admin write.
 await ok(student.request('state',undefined,{'X-Admin-Id':adminId,'X-User-Id':adminId}));assert.equal((await ok(admin.request('admin/audit?student='+studentId))).total,1);
 const record={id:randomUUID(),exam:'yks',title:'Yönetici görevi',subject:'TYT Matematik',date:Y.day(),minutes:30,done:false,auto:false};
 await ok(admin.request('admin/students/'+studentId+'/changes',operation([{collection:'tasks',id:record.id,before:null,after:record}])));
 assert.ok((await ok(student.request('state'))).state.tasks.some(t=>t.id===record.id));
 const lgs={id:randomUUID(),exam:'lgs',type:'LGS',title:'LGS kontrol denemesi',date:Y.day(),...Y.lgsResult(Y.lgsTests.map(test=>({subject:test.subject,correct:test.count-2,wrong:1,blank:1})))};
 await ok(admin.request('admin/students/'+studentId+'/changes',operation([{collection:'exams',id:lgs.id,before:null,after:lgs}])));
 current=await detail();assert.equal((await admin.request('admin/students/'+studentId+'/password',{password:'short',adminPassword:fixture.adminPassword,expectedUpdatedAt:current.student.updatedAt})).status,400);
 assert.equal((await admin.request('admin/students/'+studentId+'/password',{password:fixture.password+'New',adminPassword:'wrong',expectedUpdatedAt:current.student.updatedAt})).status,403);
 const nextPassword=fixture.password+'New';await ok(admin.request('admin/students/'+studentId+'/password',{password:nextPassword,adminPassword:fixture.adminPassword,expectedUpdatedAt:current.student.updatedAt}));fixture.password=nextPassword;
 assert.equal((await student.request('state')).status,401);assert.equal((await device.request('state')).status,401);
 assert.equal((await outsider.request('account/recover',{email:fixture.studentEmail,code:s.recoveryCode,password:fixture.password+'Again'})).status,400);
 await ok(student.request('auth/sign-in/email',{email:fixture.studentEmail,password:fixture.password}));current=await detail();const preFreeze=current.student.updatedAt;
 await ok(admin.request('admin/students/'+studentId+'/suspension',{suspended:1,expectedUpdatedAt:preFreeze}));assert.equal((await student.request('state')).status,401);
 assert.equal((await device.request('auth/sign-in/email',{email:fixture.studentEmail,password:fixture.password})).status,403);
 current=await detail();assert.equal(current.student.suspended,1);assert.ok(current.state.tasks.some(t=>t.id===record.id));
 await ok(admin.request('admin/students/'+studentId+'/suspension',{suspended:0,expectedUpdatedAt:current.student.updatedAt}));await ok(student.request('auth/sign-in/email',{email:fixture.studentEmail,password:fixture.password}));
 assert.equal((await admin.request('admin/students/'+studentId+'/email',{email:'stale-'+fixture.studentEmail,expectedUpdatedAt:preFreeze})).status,409);
 current=await detail();assert.equal((await admin.request('admin/students/'+studentId+'/email',{email:fixture.adminEmail,expectedUpdatedAt:current.student.updatedAt})).status,409);
 const changedEmail='updated-'+fixture.studentEmail;await ok(admin.request('admin/students/'+studentId+'/email',{email:changedEmail,expectedUpdatedAt:current.student.updatedAt}));fixture.studentEmail=changedEmail;
 assert.equal((await student.request('state')).status,401);await ok(student.request('auth/sign-in/email',{email:fixture.studentEmail,password:fixture.password}));
 audit=await ok(admin.request('admin/audit?student='+studentId));assert.ok(audit.entries.some(e=>e.action==='student.suspend'));assert.ok(audit.entries.some(e=>e.action==='student.password'));assert.ok(!JSON.stringify(audit).includes(fixture.adminPassword));assert.ok(!JSON.stringify(audit).includes(fixture.password));
 d1("UPDATE user SET admin=0 WHERE id='"+adminId+"'");assert.equal((await admin.request('admin/students')).status,403);assert.equal((await admin.request('admin/students/'+studentId+'/changes',op)).status,403);
 d1("UPDATE user SET admin=1 WHERE id='"+adminId+"'");
 console.log('PASS: admin=0 registration, server role gate, fresh demotion, protected admin targets, student search/detail, concurrent admin/student changes, idempotent audit, conflict rejection, header spoofing, password reset, session/recovery revoke, freeze/restore, email locks and private audit.');
 }else{const record={id:randomUUID(),exam:'yks',title:'Yönetici görevi',subject:'TYT Matematik',date:Y.day(),minutes:30,done:false,auto:false};await ok(admin.request('admin/students/'+studentId+'/changes',operation([{collection:'tasks',id:record.id,before:null,after:record}])));}
 if(process.argv.includes('--browser')||process.argv.includes('--browser-only')){const result=spawnSync(process.execPath,['scripts/check-admin-browser.cjs'],{cwd:root,input:JSON.stringify(fixture),encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');if(result.status!==0)throw Error('Yönetici tarayıcı testi başarısız.');}
}finally{
 if(studentId){try{d1("UPDATE user SET suspended=0 WHERE id='"+studentId+"'");}catch{}}
 if(registered){for(const password of [fixture.browserPassword,fixture.password]){try{const login=await student.request('auth/sign-in/email',{email:fixture.studentEmail,password});if(login.status===200){await student.request('auth/delete-user',{password});registered=false;break;}}catch{}}}
 if(adminRegistered){d1("DELETE FROM admin_audit WHERE actor_id='"+adminId+"'; DELETE FROM user WHERE id='"+adminId+"' AND email='"+fixture.adminEmail+"'");}
 if(registered){d1("DELETE FROM user WHERE id='"+studentId+"' AND email LIKE '%@example.com'");}
}
