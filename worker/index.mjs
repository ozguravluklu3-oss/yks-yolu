export {AuthService} from './auth.mjs';
export {SyncRoom} from './room.mjs';
import {json} from './auth.mjs';
import {handleCoach} from './coach.mjs';
const security={
 'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY',
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
};
export default {async fetch(request,env){
 const url=new URL(request.url);let response;
 try{
  if(url.pathname.startsWith('/api/coach/')){
   response=request.method==='GET'?await handleCoach(url):json({error:'Yöntem desteklenmiyor.'},405);
  }else if(url.pathname.startsWith('/api/')){
   if(!['GET','POST'].includes(request.method))return json({error:'Yöntem desteklenmiyor.'},405);
   const mutating=request.method==='POST',origin=request.headers.get('Origin');
   if((mutating||url.pathname==='/api/live')&&(origin!==url.origin||mutating&&(request.headers.get('X-YKS-Request')!=='1'||!request.headers.get('Content-Type')?.includes('application/json'))))return json({error:'İstek doğrulanamadı.'},403);
   if(mutating){const length=Number(request.headers.get('Content-Length'));if(length>3*1024*1024)return json({error:'İstek çok büyük.'},413);const text=await request.clone().text();if(text.length>3*1024*1024)return json({error:'İstek çok büyük.'},413);try{JSON.parse(text);}catch{return json({error:'Geçersiz istek.'},400);}}
   const auth=env.AUTH.get(env.AUTH.idFromName('accounts'));
   if(url.pathname.startsWith('/api/auth/')||url.pathname.startsWith('/api/account/')||url.pathname.startsWith('/api/admin/'))response=await auth.fetch(request);
   else{
    const check=new Request(new URL('/internal/check',url),{headers:request.headers}),verified=await auth.fetch(check);
    if(!verified.ok)return verified;
    const identity=await verified.json();
    const expectedOwner=request.headers.get('X-YKS-Owner')||(url.pathname==='/api/live'?url.searchParams.get('owner'):null);
    if(expectedOwner&&expectedOwner!==identity.user.id)return json({error:'Hesap başka bir sekmede değişmiş. Yeniden giriş yap.',code:'ACCOUNT_CHANGED'},401);
    if(url.pathname==='/api/me')response=json(identity);
    else if(['/api/state','/api/sync','/api/live'].includes(url.pathname)&&((url.pathname==='/api/sync')===mutating)){
     if(mutating){const body=await request.clone().json();if(body.owner&&body.owner!==identity.user.id)return json({error:'Bu değişiklik başka bir hesaba ait. Önce ilgili hesaba giriş yap.',code:'ACCOUNT_CHANGED'},403);}
     const headers=new Headers(request.headers);headers.delete('X-Admin-Id');headers.set('X-User-Id',identity.user.id);headers.set('X-User-Name',encodeURIComponent(identity.user.name));headers.set('X-Session-Id',identity.session.id);headers.set('X-Session-Expires',String(new Date(identity.session.expiresAt).getTime()));
     response=await env.ROOMS.get(env.ROOMS.idFromName(identity.user.id)).fetch(new Request(request,{headers}));
    }else response=json({error:'İşlem bulunamadı.'},404);
   }
  }else if(url.pathname==='/')response=Response.redirect(new URL('/yks-yolu/',url),302);
  else response=await env.ASSETS.fetch(request);
 }catch{response=json({error:'Sunucuya ulaşılamıyor. Kayıtların cihazında korunuyor.'},503);}
 if(response.status===101)return response;
 const headers=new Headers(response.headers);for(const [k,v] of Object.entries(security))headers.set(k,v);
 if(url.protocol==='https:')headers.set('Strict-Transport-Security','max-age=31536000');
 if(url.pathname.startsWith('/api/'))headers.set('Cache-Control','no-store');
 return new Response(response.body,{status:response.status,headers});
}};
