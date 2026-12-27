import {hashPassword,verifyPassword} from './password.mjs';
import '../core.js';
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const pageOf=url=>{const page=Number(url.searchParams.get('page')||1);if(!Number.isSafeInteger(page)||page<1||page>100000)fail('Geçersiz sayfa.');return page;};
export const actorGuard='EXISTS (SELECT 1 FROM user a WHERE a.id=? AND a.admin=1 AND a.suspended=0)';
export function auditStatement(db,{id,actor,target,action,details,expected}){
 const conditions=['id=?','admin=0',actorGuard],bindings=[target.id,actor.id];
 if(expected!==undefined){conditions.push('updatedAt=?');bindings.push(expected);}
 return db.prepare('INSERT INTO admin_audit(id,actor_id,actor_name,target_id,target_label,action,details,created_at) SELECT ?,?,?,?,?,?,?,? FROM user WHERE '+conditions.join(' AND ')).bind(id,actor.id,actor.name,target.id,target.email,action,JSON.stringify(details),Date.now(),...bindings);
}
export const auditGuard='EXISTS (SELECT 1 FROM admin_audit WHERE id=?)';
async function student(env,id){
 if(!id||id.length>128)fail('Öğrenci bulunamadı.',404);
 const row=await env.DB.prepare('SELECT id,name,email,admin,suspended,createdAt,updatedAt FROM user WHERE id=? AND admin=0').bind(id).first();
 if(!row)fail('Öğrenci bulunamadı.',404);return row;
}
async function administrator(env,id){
 if(!id||id.length>128)fail('YÃ¶netici bulunamadÄ±.',404);
 const row=await env.DB.prepare('SELECT id,name,email,admin,suspended,createdAt,updatedAt FROM user WHERE id=? AND admin=1').bind(id).first();
 if(!row)fail('YÃ¶netici bulunamadÄ±.',404);return row;
}
async function roleUser(env,id){
 if(!id||id.length>128)fail('Hesap bulunamadÄ±.',404);
 const row=await env.DB.prepare('SELECT id,name,email,admin,suspended,createdAt,updatedAt FROM user WHERE id=?').bind(id).first();
 if(!row)fail('Hesap bulunamadÄ±.',404);return row;
}
function expectedDate(body){if(typeof body.expectedUpdatedAt!=='string'||!Number.isFinite(Date.parse(body.expectedUpdatedAt)))fail('Güncel öğrenci bilgisini yeniden aç.');return body.expectedUpdatedAt;}
async function assertApplied(env,actor,results){
 if(results[0].meta.changes)return;
 const user=await env.DB.prepare('SELECT admin,suspended FROM user WHERE id=?').bind(actor.id).first();
 if(user?.admin!==1||user.suspended===1)fail('Bu işlem için yönetici yetkin yok.',403);
 fail('Hesap başka bir işlemde değişti. Güncel bilgileri açıp tekrar dene.',409);
}
async function closeSessions(env,userId){await env.ROOMS.get(env.ROOMS.idFromName(userId)).fetch('https://room/revoke',{method:'POST',body:JSON.stringify({sessionId:null})});}
export async function handleAdmin(request,env,actor,body){
 const url=new URL(request.url),path=url.pathname;
 if(path==='/api/admin/admins'&&request.method==='GET'){
  const rows=await env.DB.prepare('SELECT id,name,email,suspended,createdAt,updatedAt FROM user WHERE admin=1 ORDER BY createdAt ASC,id').all();
  return json({admins:rows.results,now:Date.now()});
 }
 const roleMatch=path.match(/^\/api\/admin\/admins\/([^/]+)\/role$/);
 if(roleMatch){
  if(request.method!=='POST')fail('Ä°ÅŸlem bulunamadÄ±.',404);
  const target=await roleUser(env,decodeURIComponent(roleMatch[1]));
  if(target.id===actor.id)fail('Kendi yÃ¶netici yetkini bu ekrandan kaldÄ±ramazsÄ±n.',400);
  if(![0,1].includes(body.admin))fail('GeÃ§ersiz yÃ¶netici durumu.');
  if(typeof body.expectedUpdatedAt!=='string'||!Number.isFinite(Date.parse(body.expectedUpdatedAt)))fail('GÃ¼ncel yÃ¶netici bilgisini yeniden aÃ§.');
  if(body.admin===0){const count=await env.DB.prepare('SELECT COUNT(*) AS count FROM user WHERE admin=1 AND suspended=0').first();if(count.count<=1)fail('Son aktif yÃ¶netici kaldÄ±rÄ±lamaz.',409);}
  const updatedAt=new Date(Math.max(Date.now(),Date.parse(body.expectedUpdatedAt)+1)).toISOString();
  const result=await env.DB.prepare('UPDATE user SET admin=?,updatedAt=? WHERE id=? AND updatedAt=?').bind(body.admin,updatedAt,target.id,body.expectedUpdatedAt).run();
  if(!result.meta.changes){const current=await env.DB.prepare('SELECT admin,suspended FROM user WHERE id=?').bind(actor.id).first();if(current?.admin!==1||current.suspended===1)fail('Bu iÅŸlem iÃ§in yÃ¶netici yetkin yok.',403);fail('YÃ¶netici hesabÄ± baÅŸka bir iÅŸlemde deÄŸiÅŸti. GÃ¼ncel listeyi aÃ§.',409);}
  await env.DB.prepare('INSERT INTO admin_audit(id,actor_id,actor_name,target_id,target_label,action,details,created_at) VALUES (?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),actor.id,actor.name,target.id,target.email,'admin.role',JSON.stringify({admin:body.admin}),Date.now()).run();
  if(body.admin===0){await env.DB.prepare('DELETE FROM session WHERE userId=?').bind(target.id).run();await closeSessions(env,target.id);}
  return json({ok:true});
 }
 if(path==='/api/admin/students'&&request.method==='GET'){
  const page=pageOf(url),limit=25,q=(url.searchParams.get('q')||'').trim(),exam=url.searchParams.get('exam')||'all',status=url.searchParams.get('status')||'all';
  if(q.length>120||!['all',...globalThis.YKS.examKeys].includes(exam)||!['all','active','suspended'].includes(status))fail('Geçersiz arama.');
  const pattern='%'+q.replace(/[!%_]/g,'!$&')+'%',where=['u.admin=0'],params=[];
  if(q){where.push("(u.email LIKE ? ESCAPE '!' OR u.name LIKE ? ESCAPE '!' OR json_extract(p.data,'$.name') LIKE ? ESCAPE '!')");params.push(pattern,pattern,pattern);}
  if(exam!=='all'){where.push("COALESCE(json_extract(p.data,'$.exam'),'yks')=?");params.push(exam);}
  if(status!=='all'){where.push('u.suspended=?');params.push(status==='suspended'?1:0);}
  const from=" FROM user u LEFT JOIN app_meta m ON m.user_id=u.id LEFT JOIN app_records p ON p.user_id=u.id AND p.collection='profile' AND p.record_id='main' WHERE "+where.join(' AND ');
  const [count,rows,totals]=await env.DB.batch([
   env.DB.prepare('SELECT COUNT(*) AS count'+from).bind(...params),
   env.DB.prepare("SELECT u.id,u.email,u.suspended,u.createdAt,COALESCE(json_extract(p.data,'$.name'),u.name) AS name,COALESCE(json_extract(p.data,'$.exam'),'yks') AS exam,COALESCE(m.revision,0) AS revision,COALESCE(m.storage_bytes,0) AS storageBytes,(SELECT MAX(created_at) FROM applied_operations o WHERE o.user_id=u.id) AS lastActivity,(SELECT COUNT(*) FROM app_records r WHERE r.user_id=u.id AND r.collection='topics' AND json_extract(r.data,'$.status')=2) AS completedTopics"+from+' ORDER BY u.createdAt DESC,u.id LIMIT ? OFFSET ?').bind(...params,limit,(page-1)*limit),
   env.DB.prepare('SELECT COUNT(*) AS students,COALESCE(SUM(suspended),0) AS suspended,(SELECT COUNT(DISTINCT o.user_id) FROM applied_operations o JOIN user x ON x.id=o.user_id WHERE x.admin=0 AND o.created_at>?) AS activeWeek FROM user WHERE admin=0').bind(Date.now()-7*86400000)
  ]);
  return json({students:rows.results,total:count.results[0].count,page,limit,stats:totals.results[0],now:Date.now()});
 }
 if(path==='/api/admin/audit'&&request.method==='GET'){
  const page=pageOf(url),limit=30,target=url.searchParams.get('student')||'';if(target.length>128)fail('Geçersiz öğrenci.');
  const where=target?' WHERE target_id=?':'',params=target?[target]:[];
  const [count,rows]=await env.DB.batch([env.DB.prepare('SELECT COUNT(*) AS count FROM admin_audit'+where).bind(...params),env.DB.prepare('SELECT id,actor_name,target_label,action,details,created_at FROM admin_audit'+where+' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?').bind(...params,limit,(page-1)*limit)]);
  return json({entries:rows.results.map(r=>({...r,details:JSON.parse(r.details)})),total:count.results[0].count,page,limit});
 }
 const match=path.match(/^\/api\/admin\/students\/([^/]+)(?:\/(changes|email|password|suspension))?$/);
 if(!match)fail('İşlem bulunamadı.',404);
 const target=await student(env,decodeURIComponent(match[1])),action=match[2];
 if(request.method==='GET'&&!action){
  const endpoint=new URL('https://room/api/state');if(url.searchParams.has('since'))endpoint.searchParams.set('since',url.searchParams.get('since'));
  const response=await env.ROOMS.get(env.ROOMS.idFromName(target.id)).fetch(endpoint,{headers:{'X-User-Id':target.id,'X-User-Name':encodeURIComponent(target.name),'X-Admin-Id':actor.id}});
  if(!response.ok)return response;
  const [activity,devices]=await env.DB.batch([env.DB.prepare('SELECT MAX(created_at) AS lastActivity FROM applied_operations WHERE user_id=?').bind(target.id),env.DB.prepare('SELECT COUNT(*) AS count FROM session WHERE userId=? AND expiresAt>?').bind(target.id,new Date().toISOString())]);
  return json({student:target,...await response.json(),lastActivity:activity.results[0].lastActivity,openSessions:devices.results[0].count,now:Date.now()});
 }
 if(request.method!=='POST'||!action)fail('İşlem bulunamadı.',404);
 if(action==='changes'){
  const headers={'Content-Type':'application/json','X-User-Id':target.id,'X-User-Name':encodeURIComponent(target.name),'X-Admin-Id':actor.id};
  return env.ROOMS.get(env.ROOMS.idFromName(target.id)).fetch('https://room/api/sync',{method:'POST',headers,body:JSON.stringify({id:body.id,changes:body.changes})});
 }
 const expected=expectedDate(body),id=crypto.randomUUID(),guard=auditGuard,updatedAt=new Date(Math.max(Date.now(),Date.parse(expected)+1)).toISOString();
 if(action==='email'){
  if(typeof body.email!=='string')fail('Geçerli bir e-posta yaz.');const email=body.email.trim().toLowerCase();
  if(email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email))fail('Geçerli bir e-posta yaz.');
  if(email===target.email)return json({ok:true,unchanged:true});
  const queries=[auditStatement(env.DB,{id,actor,target,action:'student.email',details:{fields:['email']},expected}),env.DB.prepare('UPDATE user SET email=?,emailVerified=0,updatedAt=? WHERE id=? AND '+guard).bind(email,updatedAt,target.id,id),env.DB.prepare('DELETE FROM session WHERE userId=? AND '+guard).bind(target.id,id)];
  let results;try{results=await env.DB.batch(queries);}catch(error){if(String(error.message).includes('UNIQUE'))fail('Bu e-posta başka bir hesapta kullanılıyor.',409);throw error;}
  await assertApplied(env,actor,results);await closeSessions(env,target.id);return json({ok:true});
 }
 if(action==='suspension'){
  if(![0,1].includes(body.suspended))fail('Geçersiz hesap durumu.');
  if(body.suspended===target.suspended)return json({ok:true,unchanged:true});
  const queries=[auditStatement(env.DB,{id,actor,target,action:body.suspended?'student.suspend':'student.restore',details:{suspended:body.suspended},expected}),env.DB.prepare('UPDATE user SET suspended=?,updatedAt=? WHERE id=? AND '+guard).bind(body.suspended,updatedAt,target.id,id)];
  if(body.suspended)queries.push(env.DB.prepare('DELETE FROM session WHERE userId=? AND '+guard).bind(target.id,id));
  const results=await env.DB.batch(queries);await assertApplied(env,actor,results);await closeSessions(env,target.id);return json({ok:true});
 }
 if(action==='password'){
  if(typeof body.password!=='string'||body.password.length<6||body.password.length>128)fail('Yeni parola 6–128 karakter olmalı.');
  if(typeof body.adminPassword!=='string'||body.adminPassword.length>128)fail('Yönetici parolanı yaz.');
  const credential=await env.DB.prepare("SELECT password FROM account WHERE userId=? AND providerId='credential'").bind(actor.id).first();
  if(!credential||!await verifyPassword({password:body.adminPassword,hash:credential.password}))fail('Yönetici parolan hatalı.',403);
  const exists=await env.DB.prepare("SELECT id FROM account WHERE userId=? AND providerId='credential'").bind(target.id).first();if(!exists)fail('Bu hesap parola ile giriş kullanmıyor.',409);
  const password=await hashPassword(body.password);
  const results=await env.DB.batch([
   auditStatement(env.DB,{id,actor,target,action:'student.password',details:{sessionsRevoked:true,recoveryInvalidated:true},expected}),
   env.DB.prepare('UPDATE user SET updatedAt=? WHERE id=? AND '+guard).bind(updatedAt,target.id,id),
   env.DB.prepare("UPDATE account SET password=?,updatedAt=? WHERE userId=? AND providerId='credential' AND "+guard).bind(password,updatedAt,target.id,id),
   env.DB.prepare('DELETE FROM session WHERE userId=? AND '+guard).bind(target.id,id),
   env.DB.prepare('DELETE FROM recovery_keys WHERE user_id=? AND '+guard).bind(target.id,id)
  ]);
  await assertApplied(env,actor,results);await closeSessions(env,target.id);return json({ok:true});
 }
 fail('İşlem bulunamadı.',404);
}
