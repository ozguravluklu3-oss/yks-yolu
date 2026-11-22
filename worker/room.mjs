import {DurableObject} from 'cloudflare:workers';
import '../core.js';
import '../sync-core.js';
import {validateOperation,validateDocument} from './validate.mjs';
import {json} from './auth.mjs';
const S=globalThis.YKSSync,Y=globalThis.YKS;
export class SyncRoom extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.ctx=ctx;this.env=env;this.queue=Promise.resolve();ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));}
 async load(userId,name){
  if(this.docs)return;
  await this.env.DB.prepare('INSERT OR IGNORE INTO app_meta(user_id,created_date) VALUES (?,?)').bind(userId,Y.day()).run();
  const meta=await this.env.DB.prepare('SELECT * FROM app_meta WHERE user_id=?').bind(userId).first();
  const rows=await this.env.DB.prepare('SELECT * FROM app_records WHERE user_id=?').bind(userId).all();
  const base=Y.initial();base.created=meta.created_date;base.profile.name=name||'';
  this.base=base;this.docs=S.documents(base);this.revision=meta.revision;this.sizes=new Map();this.bytes=0;this.userId=userId;
  for(const row of rows.results){const k=S.key(row.collection,row.record_id);this.docs.set(k,row.data===null?null:JSON.parse(row.data));const size=row.data===null?0:new TextEncoder().encode(row.data).length;this.sizes.set(k,size);this.bytes+=size;}
 }
 fetch(request){const work=this.queue.then(()=>this.handle(request));this.queue=work.catch(()=>{});return work;}
 async handle(request){
  const url=new URL(request.url);
  if(url.pathname==='/revoke'){
   const {sessionId}=await request.json();for(const socket of this.ctx.getWebSockets()){const attachment=socket.deserializeAttachment();if(!sessionId||attachment?.sessionId===sessionId)socket.close(4001,'Oturum kapatıldı');}
   if(!sessionId){this.docs=null;}return json({ok:true});
  }
  const userId=request.headers.get('X-User-Id');if(!userId)return json({error:'Yetkisiz işlem.'},401);
  try{
   await this.load(userId,decodeURIComponent(request.headers.get('X-User-Name')||''));
   if(url.pathname==='/api/live'){
    if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket gerekli.'},426);
    if(this.ctx.getWebSockets().length>=30)return json({error:'Çok fazla açık cihaz.'},429);
    const pair=new WebSocketPair();this.ctx.acceptWebSocket(pair[1]);pair[1].serializeAttachment({sessionId:request.headers.get('X-Session-Id'),expires:Number(request.headers.get('X-Session-Expires'))});pair[1].send(JSON.stringify({type:'changed',revision:this.revision}));return new Response(null,{status:101,webSocket:pair[0]});
   }
   if(request.method==='GET'){
    const since=Number(url.searchParams.get('since'));
    if(url.searchParams.has('since')&&Number.isSafeInteger(since)&&since>=0&&since<=this.revision){
     const rows=await this.env.DB.prepare('SELECT collection,record_id,data FROM app_records WHERE user_id=? AND revision>?').bind(userId,since).all();
     return json({revision:this.revision,records:rows.results.map(r=>({collection:r.collection,id:r.record_id,value:r.data===null?null:JSON.parse(r.data)}))});
    }
    return json({revision:this.revision,state:S.materialize(this.docs,this.base)});
   }
   const op=await request.json();validateOperation(op);
   const previous=await this.env.DB.prepare('SELECT revision FROM applied_operations WHERE user_id=? AND operation_id=?').bind(userId,op.id).first();
   if(previous)return json({ok:true,revision:previous.revision,duplicate:true});
   const result=S.apply(this.docs,op.changes);
   if(result.conflicts.length)return json({error:'Aynı kayıt başka bir cihazda değiştirildi.',conflicts:result.conflicts,revision:this.revision},409);
   const revision=this.revision+1,queries=[],sizes=new Map(this.sizes);let bytes=this.bytes;
   for(const c of op.changes){const k=S.key(c.collection,c.id),value=result.docs.get(k);validateDocument(c.collection,c.id,value);const data=value===null?null:JSON.stringify(value),size=data===null?0:new TextEncoder().encode(data).length;bytes+=size-(sizes.get(k)||0);sizes.set(k,size);queries.push(this.env.DB.prepare('INSERT INTO app_records VALUES (?,?,?,?,?) ON CONFLICT(user_id,collection,record_id) DO UPDATE SET data=excluded.data,revision=excluded.revision').bind(userId,c.collection,c.id,data,revision));}
   if(bytes>25*1024*1024)return json({error:'Hesap depolaman doldu. Yedek indirip eski görselleri azaltabilirsin.'},413);
   queries.push(this.env.DB.prepare('UPDATE app_meta SET revision=?,storage_bytes=? WHERE user_id=?').bind(revision,Math.max(0,bytes),userId),this.env.DB.prepare('INSERT INTO applied_operations VALUES (?,?,?,?)').bind(userId,op.id,revision,Date.now()));
   await this.env.DB.batch(queries);this.docs=result.docs;this.revision=revision;this.bytes=Math.max(0,bytes);this.sizes=sizes;
   for(const socket of this.ctx.getWebSockets()){try{const info=socket.deserializeAttachment();if(info.expires<=Date.now())socket.close(4001,'Oturum süresi doldu');else socket.send(JSON.stringify({type:'changed',revision}));}catch{}}
   return json({ok:true,revision});
  }catch(error){if(error?.message?.includes('D1')||error?.message?.includes('SQL')){console.error('sync database failed');return json({error:'Kayıt servisine ulaşılamıyor.'},503);}return json({error:error.message||'Kayıt işlenemedi.'},400);}
 }
 webSocketMessage(socket,message){if(message==='ping')socket.send('pong');}
 webSocketClose(socket,code,reason){socket.close(code,reason);}
 webSocketError(socket){socket.close(1011,'Bağlantı yenileniyor');}
}
