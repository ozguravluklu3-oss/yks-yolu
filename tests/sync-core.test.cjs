const {test}=require('node:test'),assert=require('node:assert/strict');
require('../core.js');const S=require('../sync-core.js'),Y=globalThis.YKS;
test('different records from two devices survive concurrent writes',()=>{
 const base=Y.initial(),a=structuredClone(base),b=structuredClone(base);a.tasks.push({id:'a',title:'A'});b.tasks.push({id:'b',title:'B'});
 const one=S.apply(S.documents(base),S.diff(base,a));const two=S.apply(one.docs,S.diff(base,b));assert.equal(two.conflicts.length,0);assert.deepEqual(S.materialize(two.docs,base).tasks.map(t=>t.id),['a','b']);
});
test('different fields merge, same fields conflict, retries are idempotent',()=>{
 const base=Y.initial(),a=structuredClone(base),b=structuredClone(base);a.profile.name='Ada';b.profile.target='Tıp';
 const one=S.apply(S.documents(base),S.diff(base,a));const two=S.apply(one.docs,S.diff(base,b));assert.equal(two.conflicts.length,0);assert.equal(S.materialize(two.docs,base).profile.name,'Ada');assert.equal(S.materialize(two.docs,base).profile.target,'Tıp');
 const c=structuredClone(base);c.profile.name='Ece';const change=S.diff(base,c);assert.equal(S.apply(two.docs,change).conflicts.length,1);assert.equal(S.apply(two.docs,S.diff(base,a)).conflicts.length,0);
 const forced=S.apply(two.docs,S.rebase(two.docs,change));assert.equal(S.materialize(forced.docs,base).profile.target,'Tıp');assert.equal(S.materialize(forced.docs,base).profile.name,'Ece');
});
test('exam mode and the other exam target cannot corrupt each other',()=>{
 const base=Y.initial(),a=structuredClone(base),b=structuredClone(base);a.profile=Y.changeProfile(a.profile,{name:'',exam:'lgs',target:'Fen lisesi',minutes:90,field:'sayisal'});b.profile=Y.changeProfile(b.profile,{name:'',exam:'yks',target:'Tıp',minutes:180,field:'sayisal'});
 const result=S.apply(S.apply(S.documents(base),S.diff(base,a)).docs,S.diff(base,b));const merged=S.materialize(result.docs,base);assert.equal(merged.profile.exam,'lgs');assert.equal(merged.profile.target,'Fen lisesi');assert.equal(merged.profile.tracks.yks.target,'Tıp');
});
test('deletion conflicts with an edit and tombstones survive snapshots',()=>{
 const base=Y.initial(),a=structuredClone(base),b=structuredClone(base);a.topics[0].status=2;const id=b.topics.shift().id;
 const edited=S.apply(S.documents(base),S.diff(base,a));assert.equal(S.apply(edited.docs,S.diff(base,b)).conflicts.length,1);
 const deleted=S.apply(S.documents(base),S.diff(base,b));assert.ok(!S.materialize(deleted.docs,base).topics.some(t=>t.id===id));assert.equal(S.apply(deleted.docs,S.diff(base,a)).conflicts.length,1);
});
test('a conflict makes the entire operation atomic',()=>{
 const base=Y.initial(),a=structuredClone(base),b=structuredClone(base);a.topics[0].status=1;b.topics[0].status=2;b.tasks.push({id:'atomic'});
 const one=S.apply(S.documents(base),S.diff(base,a)),two=S.apply(one.docs,S.diff(base,b));assert.equal(two.docs,one.docs);assert.equal(S.materialize(two.docs,base).tasks.length,0);
});
