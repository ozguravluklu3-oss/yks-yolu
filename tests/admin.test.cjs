const {test}=require('node:test'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),{readFileSync}=require('node:fs');
class D1 {
 constructor(){this.db=new DatabaseSync(':memory:');this.db.exec('PRAGMA foreign_keys=ON');for(const name of ['0001_auth.sql','0002_sync.sql','0003_admin.sql'])this.db.exec(readFileSync(new URL('../migrations/'+name,'file:///'+__filename.replace(/\\/g,'/')),'utf8'));}
 prepare(sql){const db=this.db;let values=[];return {bind(...args){values=args;return this;},async first(){return db.prepare(sql).get(...values)||null;},async all(){return {results:db.prepare(sql).all(...values)};},async run(){return {meta:{changes:Number(db.prepare(sql).run(...values).changes)}};},_execute(){const statement=db.prepare(sql);return statement.columns().length?{results:statement.all(...values),meta:{changes:0}}:{results:[],meta:{changes:Number(statement.run(...values).changes)}};}};}
 async batch(queries){this.db.exec('BEGIN');try{const results=queries.map(q=>q._execute());this.db.exec('COMMIT');return results;}catch(error){this.db.exec('ROLLBACK');throw error;}}
}
async function fixture(){
 const DB=new D1(),{handleAdmin}=await import('../worker/admin.mjs'),password=await import('../worker/password.mjs');
 const created='2026-11-22T10:00:00.000Z';for(const [id,name,email,admin] of [['admin','Yönetici','admin@example.com',1],['student','Öğrenci','student@example.com',0],['other','Diğer Öğrenci','other@example.com',0]])DB.db.prepare('INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt,admin) VALUES (?,?,?,0,?,?,?)').run(id,name,email,created,created,admin);
 const closed=[],env={DB,ROOMS:{idFromName:id=>id,get:id=>({fetch:async()=>{closed.push(id);return Response.json({ok:true});}})}},actor={id:'admin',name:'Yönetici',admin:1};
 const call=async(action,body,id='student')=>{const r=await handleAdmin(new Request('https://app.example/api/admin/students/'+id+'/'+action,{method:'POST'}),env,actor,body);return r.json();};
 return {DB,env,actor,call,created,closed,...password,handleAdmin};
}
test('admin migration defaults to student and guards role values',async()=>{
 const f=await fixture();assert.equal(f.DB.db.prepare('SELECT admin FROM user WHERE id=?').get('student').admin,0);assert.throws(()=>f.DB.db.prepare('UPDATE user SET admin=2 WHERE id=?').run('student'));
});
test('email updates are atomic, audited and protected by a revision',async()=>{
 const f=await fixture();await f.call('email',{email:'new@example.com',expectedUpdatedAt:f.created});
 assert.equal(f.DB.db.prepare('SELECT email FROM user WHERE id=?').get('student').email,'new@example.com');assert.equal(f.DB.db.prepare('SELECT COUNT(*) AS n FROM admin_audit').get().n,1);assert.deepEqual(f.closed,['student']);
 await assert.rejects(f.call('email',{email:'stale@example.com',expectedUpdatedAt:f.created}),e=>e.status===409);
 const now=f.DB.db.prepare('SELECT updatedAt FROM user WHERE id=?').get('student').updatedAt;
 await assert.rejects(f.call('email',{email:'other@example.com',expectedUpdatedAt:now}),e=>e.status===409);assert.equal(f.DB.db.prepare('SELECT COUNT(*) AS n FROM admin_audit').get().n,1);
});
test('a demoted admin cannot mutate or write an audit entry with an old identity',async()=>{
 const f=await fixture();f.DB.db.prepare('UPDATE user SET admin=0 WHERE id=?').run('admin');await assert.rejects(f.call('email',{email:'bad@example.com',expectedUpdatedAt:f.created}),e=>e.status===403);assert.equal(f.DB.db.prepare('SELECT email FROM user WHERE id=?').get('student').email,'student@example.com');assert.equal(f.DB.db.prepare('SELECT COUNT(*) AS n FROM admin_audit').get().n,0);
});
test('suspension revokes all sessions, restoration preserves study data',async()=>{
 const f=await fixture();f.DB.db.prepare('INSERT INTO session(id,token,expiresAt,createdAt,updatedAt,userId) VALUES (?,?,?,?,?,?)').run('s1','opaque','2027-01-01',f.created,f.created,'student');
 f.DB.db.prepare('INSERT INTO app_meta(user_id,created_date) VALUES (?,?)').run('student','2026-11-22');await f.call('suspension',{suspended:1,expectedUpdatedAt:f.created});assert.equal(f.DB.db.prepare('SELECT COUNT(*) AS n FROM session').get().n,0);assert.equal(f.DB.db.prepare('SELECT suspended FROM user WHERE id=?').get('student').suspended,1);
 const expectedUpdatedAt=f.DB.db.prepare('SELECT updatedAt FROM user WHERE id=?').get('student').updatedAt;await f.call('suspension',{suspended:0,expectedUpdatedAt});assert.equal(f.DB.db.prepare('SELECT suspended FROM user WHERE id=?').get('student').suspended,0);assert.equal(f.DB.db.prepare('SELECT COUNT(*) AS n FROM app_meta').get().n,1);assert.equal(f.DB.db.prepare('SELECT COUNT(*) AS n FROM admin_audit').get().n,2);
});
test('password reset requires the admin password, hashes the new password and revokes recovery and sessions',async()=>{
 const f=await fixture(),adminPassword='AdminPassword123!',next='Ab12xy';
 for(const [id,user,password] of [['a1','admin',adminPassword],['a2','student','OldPassword123!']])f.DB.db.prepare('INSERT INTO account(id,accountId,providerId,userId,password,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?)').run(id,user,'credential',user,await f.hashPassword(password),f.created,f.created);
 f.DB.db.prepare('INSERT INTO recovery_keys VALUES (?,?,?)').run('student','old-recovery-hash',1);
 await assert.rejects(f.call('password',{password:'Ab12x',adminPassword,expectedUpdatedAt:f.created}),e=>e.status===400);
 await assert.rejects(f.call('password',{password:next,adminPassword:'wrong',expectedUpdatedAt:f.created}),e=>e.status===403);
 await f.call('password',{password:next,adminPassword,expectedUpdatedAt:f.created});const hash=f.DB.db.prepare('SELECT password FROM account WHERE userId=?').get('student').password;assert.notEqual(hash,next);assert.ok(await f.verifyPassword({password:next,hash}));assert.equal(f.DB.db.prepare('SELECT COUNT(*) AS n FROM recovery_keys').get().n,0);
 const audit=f.DB.db.prepare('SELECT * FROM admin_audit').get();assert.equal(audit.action,'student.password');assert.ok(!JSON.stringify(audit).includes(next));assert.ok(!JSON.stringify(audit).includes(adminPassword));
});
test('management endpoints cannot target an admin account',async()=>{const f=await fixture();await assert.rejects(f.call('suspension',{suspended:1,expectedUpdatedAt:f.created},'admin'),e=>e.status===404);});
test('admin role changes are guarded, auditable and cannot remove the last active admin',async()=>{
 const f=await fixture(),promote=new Request('https://app.example/api/admin/admins/student/role',{method:'POST'});
 let result=await f.handleAdmin(promote,f.env,f.actor,{admin:1,expectedUpdatedAt:f.created});assert.equal((await result.json()).ok,true);assert.equal(f.DB.db.prepare('SELECT admin FROM user WHERE id=?').get('student').admin,1);
 const demote=new Request('https://app.example/api/admin/admins/student/role',{method:'POST'});result=await f.handleAdmin(demote,f.env,f.actor,{admin:0,expectedUpdatedAt:f.DB.db.prepare('SELECT updatedAt FROM user WHERE id=?').get('student').updatedAt});assert.equal((await result.json()).ok,true);assert.equal(f.DB.db.prepare('SELECT admin FROM user WHERE id=?').get('student').admin,0);assert.equal(f.DB.db.prepare('SELECT action FROM admin_audit ORDER BY created_at DESC LIMIT 1').get().action,'admin.role');
 const own=new Request('https://app.example/api/admin/admins/admin/role',{method:'POST'});await assert.rejects(f.handleAdmin(own,f.env,f.actor,{admin:0,expectedUpdatedAt:f.created}),e=>e.status===400);
});
test('search treats SQL wildcard characters as literals and is paginated',async()=>{
 const f=await fixture();const r=await f.handleAdmin(new Request('https://app.example/api/admin/students?q=%25'),f.env,f.actor,{});assert.equal((await r.json()).total,0);
 const all=await (await f.handleAdmin(new Request('https://app.example/api/admin/students'),f.env,f.actor,{})).json();assert.equal(all.total,2);assert.equal(all.limit,25);assert.ok(all.students.every(s=>s.id!=='admin'&&!('password' in s)));
});
test('student filtering recognizes scholarship classes without mixing YKS students',async()=>{
 const f=await fixture();
 f.DB.db.prepare('INSERT INTO app_records(user_id,collection,record_id,data,revision) VALUES (?,?,?,?,?)').run('student','profile','main',JSON.stringify({name:'Öğrenci',exam:'iokbs-5'}),1);
 const filtered=await (await f.handleAdmin(new Request('https://app.example/api/admin/students?exam=iokbs-5'),f.env,f.actor,{})).json();
 assert.equal(filtered.total,1);assert.equal(filtered.students[0].id,'student');
 await assert.rejects(f.handleAdmin(new Request('https://app.example/api/admin/students?exam=iokbs-12'),f.env,f.actor,{}),error=>error.status===400);
});
