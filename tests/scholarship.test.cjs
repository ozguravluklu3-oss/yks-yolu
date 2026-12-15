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
test('scholarship courses contain real topics and use new IDs separate from the old generic tasks',()=>{
 const state=Y.initial(),generic=['Konu çalışması','Soru çözümü','Yanlışları tekrar et'];
 for(const exam of Y.scholarshipExams){
  const topics=state.topics.filter(t=>Y.recordExam(t)===exam);
  assert.ok(topics.length>=25,exam);assert.ok(topics.every(t=>!generic.includes(t.title)&&(t.id.includes('-iokbs-topics-')||t.id.startsWith('meb-2026-'))));
 }
 assert.equal(new Set(state.topics.map(t=>t.id)).size,state.topics.length);
 assert.ok(Y.subjects['İOKBS 5. sınıf Matematik'].includes('Çok basamaklı doğal sayılar'));
 assert.ok(Y.subjects['İOKBS 7. sınıf Matematik'].includes('Rasyonel sayılarla işlemler'));
 assert.ok(!Y.subjects['İOKBS 8. sınıf Matematik'].includes('Geometrik cisimler'));
 assert.ok(Y.subjects['İOKBS Hazırlık Matematik'].includes('Geometrik cisimler'));
 assert.ok(Y.subjects['İOKBS 10. sınıf Fizik'].includes('İş, enerji ve güç'));
});
test('existing scholarship progress, custom topics, and deletions survive the topic catalog update',()=>{
 const old=Y.initial();delete old.catalogs.iokbsTopics;
 old.topics=old.topics.filter(t=>!Y.isScholarship(Y.recordExam(t)));
 const subject='İOKBS 5. sınıf Matematik';
 old.topics.push({id:subject+'-0',subject,title:'Konu çalışması',status:2},{id:subject+'-1',subject,title:'Soru çözümü',status:0},{id:'custom-topic',exam:'iokbs-5',subject,title:'Öğrencinin özel konusu',status:1});
 const upgraded=Y.upgrade(old);
 assert.equal(upgraded.topics.find(t=>t.id===subject+'-0').status,2);
 assert.ok(!upgraded.topics.some(t=>t.id===subject+'-1'));
 assert.equal(upgraded.topics.find(t=>t.id==='custom-topic').status,1);
 const newTopic=upgraded.topics.find(t=>t.subject===subject&&t.id.includes('-iokbs-topics-'));
 newTopic.status=2;const deleted=upgraded.topics.find(t=>t.subject===subject&&t.id!==newTopic.id&&t.id.includes('-iokbs-topics-')).id;
 upgraded.topics=upgraded.topics.filter(t=>t.id!==deleted);
 const reopened=Y.upgrade(upgraded);assert.equal(reopened.topics.find(t=>t.id===newTopic.id).status,2);assert.ok(!reopened.topics.some(t=>t.id===deleted));
 // Simulate D1 overrides on the new default catalog, including an old generic result and a tombstone.
 const docs=S.documents(Y.initial());docs.set(S.key('topics',subject+'-0'),{id:subject+'-0',subject,title:'Konu çalışması',status:2});
 docs.set(S.key('topics',newTopic.id),newTopic);docs.set(S.key('topics',deleted),null);
 const server=S.materialize(docs,Y.initial());assert.equal(server.topics.find(t=>t.id===newTopic.id).status,2);assert.ok(!server.topics.some(t=>t.id===deleted));
});
