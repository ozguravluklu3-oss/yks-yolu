const {test}=require('node:test'),assert=require('node:assert/strict');
require('../core.js');const Y=globalThis.YKS;
test('LGS altı ders ve 90 sorudan oluşur; net için üç yanlış kullanılır',()=>{
 assert.equal(Y.lgsTests.length,6);assert.equal(Y.lgsTests.reduce((n,t)=>n+t.count,0),90);
 assert.equal(Y.net({type:'LGS',correct:60,wrong:15}),55);
 assert.equal(Y.net({type:'TYT',correct:90,wrong:20}),85);
 assert.equal(Y.net({type:'LGS',correct:0,wrong:90}),-30);
});
test('ders sınırları tek tek doğrulanır ve tekrar eden ders reddedilir',()=>{
 const sections=Y.lgsTests.map(t=>({subject:t.subject,correct:t.count-3,wrong:3,blank:0}));
 const result=Y.lgsResult(sections);assert.equal(result.correct,72);assert.equal(result.wrong,18);assert.equal(Y.net({...result,type:'LGS'}),66);
 assert.throws(()=>Y.lgsResult(sections.map((s,i)=>i? s:{...s,correct:21,wrong:0,blank:-1})));
 assert.throws(()=>Y.lgsResult(sections.map((s,i)=>i===1?sections[0]:s)));
 assert.throws(()=>Y.lgsResult(sections.slice(0,5)));
});
test('eski YKS verileri ve silinmiş konular geçiş sırasında korunur',()=>{
 const old=Y.initial();delete old.catalogs;delete old.profile.exam;delete old.profile.tracks;
 old.topics=old.topics.filter(t=>!t.subject.startsWith('LGS ')&&t.id!=='TYT Türkçe-1');old.topics[0].status=2;
 old.tasks=[{id:'old',subject:'TYT Türkçe',date:Y.day(),auto:true,done:false}];old.notes=[{id:'note',subject:'TYT Matematik',title:'Eski not'}];
 const upgraded=Y.upgrade(old);
 assert.equal(upgraded.profile.exam,'yks');assert.equal(upgraded.topics[0].status,2);
 assert.equal(upgraded.topics.some(t=>t.id==='TYT Türkçe-1'),false);assert.deepEqual(upgraded.tasks,old.tasks);assert.deepEqual(upgraded.notes,old.notes);
 assert.equal(new Set(upgraded.topics.filter(t=>t.subject.startsWith('LGS ')).map(t=>t.subject)).size,6);
 const removed=upgraded.topics.find(t=>t.subject.startsWith('LGS '));upgraded.topics=upgraded.topics.filter(t=>t.id!==removed.id);
 assert.equal(Y.upgrade(upgraded).topics.some(t=>t.id===removed.id),false);
});
test('YKS ve LGS hedefleri ile günlük süreleri birbirini silmez',()=>{
 let profile=Y.changeProfile(Y.initial().profile,{name:'Deniz',exam:'yks',target:'Üniversite',field:'ea',minutes:180});
 profile=Y.changeProfile(profile,{name:'Deniz',exam:'lgs',target:'Fen lisesi',minutes:90});
 assert.deepEqual(Y.profileForExam(profile,'yks'),{target:'Üniversite',field:'ea',minutes:180});
 profile=Y.changeProfile(profile,{name:'Deniz',exam:'yks',...Y.profileForExam(profile,'yks')});
 assert.equal(profile.target,'Üniversite');assert.equal(Y.profileForExam(profile,'lgs').target,'Fen lisesi');
});
test('LGS planı yalnızca LGS konularını kullanır; YKS planını korur',()=>{
 const state=Y.initial();state.tasks=Y.plan(state,'2026-11-22');const original=structuredClone(state.tasks);
 state.profile=Y.changeProfile(state.profile,{name:'',exam:'lgs',target:'Lise',minutes:90});state.tasks=Y.plan(state,'2026-11-22');
 assert.deepEqual(state.tasks.filter(t=>Y.recordExam(t)==='yks'),original);
 const lgs=state.tasks.filter(t=>Y.recordExam(t)==='lgs');assert.ok(lgs.every(t=>t.subject.startsWith('LGS ')));
 for(let i=0;i<7;i++)assert.equal(lgs.filter(t=>t.date===Y.shift('2026-11-22',i)).reduce((n,t)=>n+t.minutes,0),90);
 const ids=lgs.map(t=>t.id);state.tasks=Y.plan(state,'2026-11-22');assert.ok(state.tasks.filter(t=>Y.recordExam(t)==='lgs').every(t=>!ids.includes(t.id)));
 assert.deepEqual(state.tasks.filter(t=>Y.recordExam(t)==='yks'),original);
});
test('etiketsiz eski kayıtlar YKS, LGS kayıtları kendi hazırlık alanında kalır',()=>{
 assert.equal(Y.recordExam({subject:'TYT Türkçe'}),'yks');assert.equal(Y.recordExam({minutes:25}),'yks');
 assert.equal(Y.recordExam({type:'LGS'}),'lgs');assert.equal(Y.recordExam({subject:'LGS İngilizce'}),'lgs');
 assert.equal(Y.inField('LGS Matematik','sayisal'),false);assert.equal(Y.inField('AYT Matematik','sayisal','lgs'),false);
 assert.equal(Y.inField('LGS Fen Bilimleri','sayisal','lgs'),true);
});
