const {test}=require('node:test'),assert=require('node:assert/strict');
require('../core.js');const Y=globalThis.YKS,S=require('../sync-core.js');
test('all eight scholarship levels have isolated, appropriate courses',()=>{
 const state=Y.initial();assert.equal(Y.scholarshipExams.length,8);
 for(const exam of Y.scholarshipExams){
  const topics=state.topics.filter(t=>Y.inField(t.subject,'sayisal',exam));
  assert.ok(topics.length>=15);assert.ok(topics.every(t=>Y.recordExam(t)===exam));
  assert.ok(topics.some(t=>t.subject.endsWith('Matematik')));
  assert.ok(!topics.some(t=>t.subject.includes('İngilizce')));
  const high=['iokbs-9','iokbs-10','iokbs-11'].includes(exam);
  assert.equal(topics.some(t=>t.subject.endsWith('Fizik')),high);
  assert.equal(topics.some(t=>t.subject.endsWith('Türkçe')),!high);
  assert.ok(!topics.some(t=>Y.inField(t.subject,'sayisal','yks')||Y.inField(t.subject,'sayisal','lgs')));
 }
});
test('class targets and plans survive class changes and retain other exam records',()=>{
 const state=Y.initial();
 for(const exam of ['iokbs-5','iokbs-11']){
  state.profile=Y.changeProfile(state.profile,{name:'Ada',exam,target:exam,minutes:60});
  state.tasks=Y.plan(state,'2026-12-01');
  assert.ok(state.tasks.filter(t=>t.exam===exam).every(t=>t.subject.startsWith(Y.scholarshipPrefix(exam))));
 }
 assert.ok(state.tasks.some(t=>t.exam==='iokbs-5'));
 assert.equal(Y.profileForExam(state.profile,'iokbs-5').target,'iokbs-5');
 const before=structuredClone(state),a=structuredClone(state),b=structuredClone(state);
 a.profile=Y.changeProfile(a.profile,{name:'Ada',exam:'iokbs-5',target:'Yeni hedef',minutes:90});
 b.profile=Y.changeProfile(b.profile,{name:'Ada',exam:'iokbs-11',target:'Lise hedefi',minutes:120});
 const left=S.apply(S.documents(before),S.diff(before,a));
 const merged=S.apply(left.docs,S.diff(before,b));assert.equal(merged.conflicts.length,0);
 const restored=S.materialize(merged.docs,before);
 assert.equal(Y.profileForExam(restored.profile,'iokbs-5').target,'Yeni hedef');
 assert.equal(Y.profileForExam(restored.profile,'iokbs-11').target,'Lise hedefi');
});
test('old guest catalogs upgrade once and do not restore a subsequently deleted scholarship topic',()=>{
 const old=Y.initial();old.topics=old.topics.filter(t=>!Y.isScholarship(Y.recordExam(t)));delete old.catalogs.iokbs;
 old.topics[0].status=2;
 const updated=Y.upgrade(old);assert.equal(updated.topics[0].status,2);
 const removed=updated.topics.find(t=>Y.isScholarship(Y.recordExam(t))).id;
 updated.topics=updated.topics.filter(t=>t.id!==removed);
 assert.ok(!Y.upgrade(updated).topics.some(t=>t.id===removed));
});
test('backend accepts scholarship profiles and 80-question exams; rejects invalid classes and type mismatches',async()=>{
 const {validateDocument}=await import('../worker/validate.mjs');
 const state=Y.initial();state.profile=Y.changeProfile(state.profile,{name:'Ada',exam:'iokbs-6',target:'Hedef',minutes:90});
 assert.doesNotThrow(()=>validateDocument('profile','main',S.documents(state).get(S.key('profile','main'))));
 const record={id:'exam1',exam:'iokbs-6',title:'Deneme',type:'IOKBS',date:Y.day(),correct:60,wrong:15,blank:5};
 assert.doesNotThrow(()=>validateDocument('exams',record.id,record));assert.equal(Y.net(record),55);
 assert.throws(()=>validateDocument('exams',record.id,{...record,exam:'iokbs-12'}));
 assert.throws(()=>validateDocument('exams',record.id,{...record,type:'TYT'}));
 assert.throws(()=>validateDocument('exams',record.id,{...record,blank:15}));
 assert.doesNotThrow(()=>validateDocument('catalogs','main',{lgs:true,iokbs:true}));
});
