const {test}=require('node:test'),assert=require('node:assert/strict');require('../core.js');const Y=globalThis.YKS,S=require('../sync-core.js'),catalog=require('../curriculum-data.js');
test('MEB catalog covers all existing exam/class subjects with stable sourced records',async()=>{
 const {validateDocument}=await import('../worker/validate.mjs'),state=Y.initial();assert.ok(catalog.items.length>2500);assert.equal(new Set(state.topics.map(t=>t.id)).size,state.topics.length);
 for(const exam of Y.examKeys){const subjects=Object.keys(Y.subjects).filter(s=>Y.inField(s,'sayisal',exam));for(const subject of subjects){if(subject==='LGS İngilizce')continue;assert.ok(catalog.items.some(t=>t.subject===subject),subject);}}
 for(const t of catalog.items){assert.match(t.source,/^https:\/\/ttkb\.meb\.gov\.tr\//);assert.ok(t.title.length>8);assert.doesNotThrow(()=>validateDocument('topics',t.id,t));}
 const row=catalog.items[0];assert.throws(()=>validateDocument('topics',row.id,{...row,source:'javascript:bad'}));
});
test('MEB upgrade preserves old progress, custom topics and deletions after the first upgrade',()=>{
 const old=Y.initial();old.topics=old.topics.filter(t=>!t.id.startsWith('meb-2026-'));delete old.catalogs.meb2026;
 old.topics[0].status=2;old.topics.push({id:'custom',subject:'TYT Matematik',title:'Özel konum',status:1});
 const upgraded=Y.upgrade(old);assert.equal(upgraded.topics[0].status,2);assert.ok(upgraded.topics.some(t=>t.id==='custom'&&t.status===1));assert.ok(upgraded.topics.some(t=>t.id===catalog.items[0].id));
 upgraded.topics=upgraded.topics.filter(t=>t.id!==catalog.items[0].id);assert.ok(!Y.upgrade(upgraded).topics.some(t=>t.id===catalog.items[0].id));
 const docs=S.documents(Y.initial());docs.set(S.key('topics',catalog.items[0].id),null);assert.ok(!S.materialize(docs,Y.initial()).topics.some(t=>t.id===catalog.items[0].id));
});
