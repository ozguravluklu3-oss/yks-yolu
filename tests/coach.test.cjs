const {test}=require('node:test'),assert=require('node:assert/strict');
require('../core.js');const Y=globalThis.YKS,C=require('../coach-core.js'),S=require('../sync-core.js');
test('coach separates score types, excludes unknown AYT and future or other exam records',()=>{
 const state=Y.initial(),day=Y.day();
 state.exams=[{id:'1',type:'AYT',exam:'yks',scoreType:'SAY',date:Y.shift(day,-2),correct:40,wrong:8},{id:'2',type:'AYT',scoreType:'SAY',date:day,correct:50,wrong:4},{id:'3',type:'AYT',date:day,correct:70,wrong:0},{id:'4',type:'AYT',scoreType:'EA',date:day,correct:70,wrong:0},{id:'5',exam:'lgs',type:'AYT',scoreType:'SAY',date:day,correct:70,wrong:0},{id:'6',type:'AYT',scoreType:'SAY',date:Y.shift(day,1),correct:70,wrong:0}];
 const h=C.history(state,'AYT','SAY');assert.equal(h.rows.length,2);assert.equal(h.unknown.length,1);assert.equal(h.latest.net,49);assert.equal(h.average,43.5);assert.equal(h.best,49);
 assert.deepEqual(C.comparison(h,{min:55,max:60}),{low:6,high:11,averageLow:11.5,averageHigh:16.5,reached:false});
 assert.equal(C.comparison(C.history(Y.initial(),'TYT','SAY'),{min:80,max:90}),null);
 assert.equal(C.comparison(h,null),null);assert.equal(C.comparison(h,{min:40,max:45}).high,0);
});
test('topic priorities use real recent errors and unfinished topics, without including unrelated tracks',()=>{
 const state=Y.initial();state.questions=[{id:'q',exam:'yks',date:Y.day(),subject:'AYT Matematik',correct:2,wrong:7,blank:1}];
 state.notes=[{exam:'yks',subject:'AYT Matematik',title:'Fonksiyonlar',question:'',done:false}];
 const result=C.recommendations(state,'SAY');assert.equal(result[0].subject,'AYT Matematik');assert.equal(result[0].title,'Fonksiyonlar');assert.match(result[0].reason,/7 yanlış/);assert.match(result[0].reason,/eşleşen/);
 assert.ok(result.every(t=>!t.subject.startsWith('LGS')&&!t.subject.startsWith('İOKBS')&&!t.subject.includes('Edebiyat')));
 assert.ok(C.recommendations(state,'TYT').every(t=>t.subject.startsWith('TYT')));
});
test('coach target migrates from old state and merges independently of other settings',()=>{
 const state=Y.initial();delete state.coach;const docs=S.documents(state);assert.deepEqual(docs.get(S.key('coach','main')),{programCode:''});
 const one=Y.upgrade(structuredClone(state)),two=Y.upgrade(structuredClone(state));one.coach.programCode='102210277';two.appearance.theme='night';
 const merged=S.apply(S.apply(docs,S.diff(state,one)).docs,S.diff(state,two));assert.equal(merged.conflicts.length,0);
 const restored=S.materialize(merged.docs,state);assert.equal(restored.coach.programCode,'102210277');assert.equal(restored.appearance.theme,'night');
});
test('official references preserve missing data, correct score-specific sums and actual years',async()=>{
 const {normalizeReferences,normalizeProgram}=await import('../worker/coach.mjs');
 const program=normalizeProgram({kilavuzKodu:102210277,puanTuru:'SAY',yil:2026,universiteAdi:'Örnek',birimAdi:'Bölüm',basariSirasi:1000});
 const row={kilavuzKodu:102210277,puanTuru:'SAY',yil:2025,tytTrkNet:30,tytSosNet:15,tytMatNet:30,tytFenNet:15,aytMatNet:30,aytFizNet:10,aytKimNet:10,aytBioNet:10};
 const result=normalizeReferences([row,{...row,yil:2024,tytMatNet:20,aytMatNet:null},{...row,yil:2023,kilavuzKodu:999999999},{...row,yil:2999}],program);
 assert.equal(result.tyt.min,80);assert.equal(result.tyt.max,90);assert.equal(result.advanced.min,60);assert.equal(result.advanced.samples,1);assert.equal(result.years[1].advanced,null);assert.equal(result.years[0].obp,null);
 assert.equal(normalizeReferences([{...row,tytTrkNet:null,aytMatNet:null}],program).tyt,null);
});
test('official proxy rejects arbitrary URLs and invalid IDs without fetching',async()=>{
 const {handleCoach}=await import('../worker/coach.mjs');let called=0;const fetcher=async()=>{called++;throw Error('Unexpected fetch');};
 assert.equal((await handleCoach(new URL('https://app/api/coach/program?code=https://bad.example'),fetcher)).status,400);
 assert.equal((await handleCoach(new URL('https://app/api/coach/programs?university=-1&group=1'),fetcher)).status,400);assert.equal(called,0);
});
test('backend validates target and AYT score types while accepting legacy exams',async()=>{
 const {validateDocument}=await import('../worker/validate.mjs');
 assert.doesNotThrow(()=>validateDocument('coach','main',{programCode:'102210277'}));assert.throws(()=>validateDocument('coach','main',{programCode:'bad'}));assert.throws(()=>validateDocument('coach','main',{programCode:'102210277',reference:90}));
 const row={id:'e1',exam:'yks',type:'AYT',title:'Deneme',date:Y.day(),correct:40,wrong:20,blank:20};
 assert.doesNotThrow(()=>validateDocument('exams','e1',row));assert.doesNotThrow(()=>validateDocument('exams','e1',{...row,scoreType:'SAY'}));assert.throws(()=>validateDocument('exams','e1',{...row,scoreType:'DİL'}));
 const profile=S.documents(Y.initial()).get(S.key('profile','main'));profile.tracks.yks.target='Ü'.repeat(240);assert.doesNotThrow(()=>validateDocument('profile','main',profile));profile.tracks.yks.target+='x';assert.throws(()=>validateDocument('profile','main',profile));
});
test('official proxy rejects redirects and uses a Worker-compatible manual redirect mode',async()=>{
 const {handleCoach}=await import('../worker/coach.mjs');let calls=0;
 const response=await handleCoach(new URL('https://app/api/coach/program?code=123456789'),async(url,options)=>{
  calls++;assert.ok(url.startsWith('https://yokatlas.yok.gov.tr/api/'));assert.equal(options.redirect,'manual');return new Response(null,{status:302,headers:{Location:'https://different.example'}});
 });
 assert.equal(response.status,503);assert.equal(calls,2);
});
