import {DurableObject} from 'cloudflare:workers';
import {betterAuth} from 'better-auth';
import {hashPassword,verifyPassword,tokenHash,recoveryCode,normalizeRecovery} from './password.mjs';
import {handleAdmin} from './admin.mjs';
export const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export class AuthService extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.ctx=ctx;this.env=env;this.sql=ctx.storage.sql;this.sql.exec('CREATE TABLE IF NOT EXISTS attempts (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)');}
 auth(origin){return betterAuth({database:this.env.DB,baseURL:origin,basePath:'/api/auth',secret:this.env.AUTH_SECRET,trustedOrigins:[origin],emailAndPassword:{enabled:true,minPasswordLength:12,maxPasswordLength:128,password:{hash:hashPassword,verify:verifyPassword}},session:{expiresIn:60*60*24*30,updateAge:60*60*24,cookieCache:{enabled:false}},advanced:{useSecureCookies:origin.startsWith('https:'),cookies:{session_token:{name:'yks-session',attributes:{httpOnly:true,secure:origin.startsWith('https:'),sameSite:'lax',path:'/'}}}},rateLimit:{enabled:false},user:{deleteUser:{enabled:true},additionalFields:{admin:{type:'number',defaultValue:0,input:false},suspended:{type:'number',defaultValue:0,input:false}}},databaseHooks:{session:{create:{before:async session=>{const user=await this.env.DB.prepare('SELECT suspended FROM user WHERE id=?').bind(session.userId).first();return user?.suspended===1?false:{data:session};}}}},logger:{disabled:true}});}
 limit(bucket,max,seconds){const now=Date.now();this.sql.exec('DELETE FROM attempts WHERE expires < ?',now);this.sql.exec('INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1',bucket,now+seconds*1000);return this.sql.exec('SELECT count FROM attempts WHERE bucket=?',bucket).one().count<=max;}
 async session(request){const s=await this.auth(new URL(request.url).origin).api.getSession({headers:request.headers,query:{disableCookieCache:true,disableRefresh:true}});if(!s)return null;const flags=await this.env.DB.prepare('SELECT admin,suspended FROM user WHERE id=?').bind(s.user.id).first();if(!flags||flags.suspended===1)return null;s.user.admin=flags.admin===1?1:0;s.user.suspended=flags.suspended;return s;}
 async close(userId,sessionId){await this.env.ROOMS.get(this.env.ROOMS.idFromName(userId)).fetch('https://room/revoke',{method:'POST',body:JSON.stringify({sessionId})});}
 async fetch(request){
  const url=new URL(request.url),path=url.pathname;
  try{
   if(!this.env.AUTH_SECRET)return json({error:'Hesap servisi hazır değil.'},503);
   if(path==='/internal/check'){const s=await this.session(request);return s?json({user:{id:s.user.id,name:s.user.name,email:s.user.email,admin:s.user.admin},session:{id:s.session.id,expiresAt:s.session.expiresAt}}):json({error:'Hesabına giriş yap.'},401);}
   const body=request.method==='POST'?await request.clone().json():{};
   if(request.method==='POST'){
    const ip=tokenHash(request.headers.get('CF-Connecting-IP')||'local');
    const sensitive=path.includes('sign-in')||path.includes('sign-up')||path.endsWith('recover')||path.includes('password');
    if(!this.limit('ip:'+(sensitive?'auth:':'write:')+ip,sensitive?30:100,600)||sensitive&&body.email&&!this.limit('email:'+tokenHash(String(body.email).toLowerCase()),15,900))return json({error:'Çok fazla deneme yaptın. Biraz sonra tekrar dene.'},429);
   }
   if(path.startsWith('/api/admin/')){
    const s=await this.session(request);if(!s)return json({error:'Hesabına giriş yap.'},401);
    if(request.headers.get('X-YKS-Owner')&&request.headers.get('X-YKS-Owner')!==s.user.id)return json({error:'Hesap başka bir sekmede değişmiş. Yeniden giriş yap.',code:'ACCOUNT_CHANGED'},401);
    if(s.user.admin!==1)return json({error:'Bu panel için yönetici yetkin yok.'},403);
    return await handleAdmin(request,this.env,s.user,body);
   }
   if(path==='/api/account/recover'){
    if(typeof body.password!=='string'||body.password.length<12||body.password.length>128)return json({error:'Parolan 12–128 karakter olmalı.'},400);
    const row=await this.env.DB.prepare('SELECT u.id,r.token_hash FROM user u JOIN recovery_keys r ON u.id=r.user_id WHERE u.email=?').bind(String(body.email||'').trim().toLowerCase()).first();
    if(!row||row.token_hash!==tokenHash(normalizeRecovery(body.code)))return json({error:'E-posta veya kurtarma kodu geçersiz.'},400);
    const password=await hashPassword(body.password),code=recoveryCode();
    // Conditional statements in one transaction consume the code exactly once.
    const results=await this.env.DB.batch([
     this.env.DB.prepare('UPDATE account SET password=?,updatedAt=? WHERE userId=? AND providerId=? AND EXISTS(SELECT 1 FROM recovery_keys WHERE user_id=? AND token_hash=?)').bind(password,new Date().toISOString(),row.id,'credential',row.id,row.token_hash),
     this.env.DB.prepare('DELETE FROM session WHERE userId=? AND EXISTS(SELECT 1 FROM recovery_keys WHERE user_id=? AND token_hash=?)').bind(row.id,row.id,row.token_hash),
     this.env.DB.prepare('UPDATE recovery_keys SET token_hash=?,created_at=? WHERE user_id=? AND token_hash=?').bind(tokenHash(normalizeRecovery(code)),Date.now(),row.id,row.token_hash)
    ]);
    if(!results[2].meta.changes)return json({error:'Bu kurtarma kodu artık geçerli değil.'},409);
    await this.close(row.id,null);return json({ok:true,recoveryCode:code});
   }
   if(path.startsWith('/api/account/')){
    const s=await this.session(request);if(!s)return json({error:'Hesabına giriş yap.'},401);
    if(request.headers.get('X-YKS-Owner')&&request.headers.get('X-YKS-Owner')!==s.user.id)return json({error:'Hesap başka bir sekmede değişmiş. Yeniden giriş yap.',code:'ACCOUNT_CHANGED'},401);
    if(path.endsWith('/devices')&&request.method==='GET'){
     const rows=await this.env.DB.prepare('SELECT id,userAgent,createdAt,updatedAt,expiresAt FROM session WHERE userId=? ORDER BY createdAt DESC').bind(s.user.id).all();
     return json({devices:rows.results.filter(row=>new Date(row.expiresAt).getTime()>Date.now()).map(row=>({...row,current:row.id===s.session.id}))});
    }
    if(path.endsWith('/revoke')&&request.method==='POST'){
     if(typeof body.id!=='string')return json({error:'Cihaz bulunamadı.'},400);
     await this.env.DB.prepare('DELETE FROM session WHERE id=? AND userId=?').bind(body.id,s.user.id).run();await this.close(s.user.id,body.id);return json({ok:true});
    }
    if(path.endsWith('/recovery')&&request.method==='POST'){
     const account=await this.env.DB.prepare('SELECT password FROM account WHERE userId=? AND providerId=?').bind(s.user.id,'credential').first();
     if(!account||typeof body.password!=='string'||body.password.length>128||!await verifyPassword({password:body.password,hash:account.password}))return json({error:'Mevcut parolanı kontrol et.'},400);
     const code=recoveryCode();await this.env.DB.prepare('INSERT INTO recovery_keys VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,created_at=excluded.created_at').bind(s.user.id,tokenHash(normalizeRecovery(code)),Date.now()).run();return json({recoveryCode:code});
    }
    return json({error:'İşlem bulunamadı.'},404);
   }
   const allowed=['/api/auth/sign-up/email','/api/auth/sign-in/email','/api/auth/sign-out','/api/auth/change-password','/api/auth/delete-user'];
   if(request.method!=='POST'||!allowed.includes(path))return json({error:'İşlem bulunamadı.'},404);
   if(typeof body.password==='string'&&body.password.length>128||typeof body.currentPassword==='string'&&body.currentPassword.length>128)return json({error:'Parola çok uzun.'},400);
   const previous=['/api/auth/sign-out','/api/auth/change-password','/api/auth/delete-user'].includes(path)?await this.session(request):null;
   if(path==='/api/auth/sign-in/email'){
    const row=await this.env.DB.prepare('SELECT suspended FROM user WHERE email=?').bind(String(body.email||'').trim().toLowerCase()).first();
    if(row?.suspended===1)return json({error:'Hesabın yönetici tarafından dondurulmuş. Yöneticiyle iletişime geç.'},403);
   }
   if(path==='/api/auth/sign-up/email'){
    if(typeof body.name!=='string'||!body.name.trim()||body.name.length>40)return json({error:'Adın 1–40 karakter olmalı.'},400);
    const safe={...body};delete safe.admin;delete safe.suspended;request=new Request(request,{body:JSON.stringify(safe)});
   }
   if(path==='/api/auth/delete-user'&&previous?.user.admin===1){const row=await this.env.DB.prepare('SELECT COUNT(*) AS count FROM user WHERE admin=1 AND suspended=0').first();if(row.count<=1)return json({error:'Son yönetici hesabı silinemez. Önce veritabanından başka bir yönetici belirle.'},409);}
   const response=await this.auth(url.origin).handler(request);let data;try{data=await response.json();}catch{return json({error:'Hesap işlemi tamamlanamadı.'},500);}
   let code;
   if(response.ok&&path==='/api/auth/sign-up/email'&&data.user?.id){code=recoveryCode();await this.env.DB.prepare('INSERT INTO recovery_keys VALUES (?,?,?)').bind(data.user.id,tokenHash(normalizeRecovery(code)),Date.now()).run();}
   if(response.ok&&previous){if(path.endsWith('/sign-out'))await this.close(previous.user.id,previous.session.id);if(path.endsWith('/delete-user')||path.endsWith('/change-password'))await this.close(previous.user.id,null);}
   if(!response.ok){data={error:response.status===401?'E-posta veya parola hatalı.':response.status===422?'Bu e-posta ile işlem yapılamadı. Giriş yapmayı dene.':data.message||'İşlem tamamlanamadı.'};}
   else{if(data.token)delete data.token;if(data.session?.token)delete data.session.token;if(code)data.recoveryCode=code;}
   const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.delete('content-length');return new Response(JSON.stringify(data),{status:response.status,headers});
  }catch(error){if(error?.status)return json({error:error.message},error.status);console.error('auth operation failed',error?.name);return json({error:'Hesap servisine şu an ulaşılamıyor. Tekrar dene.'},500);}
 }
}
