const {test}=require('node:test'),assert=require('node:assert/strict');
test('ordinary question totals are accepted and malformed counts rejected',async()=>{
 const {validateDocument}=await import('../worker/validate.mjs');const record={id:'q',exam:'yks',subject:'TYT Matematik',date:'2026-11-22',correct:10,wrong:2,blank:3};
 assert.doesNotThrow(()=>validateDocument('questions','q',record));for(const values of [{correct:-1},{wrong:1.5},{blank:undefined},{correct:0,wrong:0,blank:0},{correct:100001}])assert.throws(()=>validateDocument('questions','q',{...record,...values}));
});
test('LGS sections and totals must agree; YKS full exam totals stay exact',async()=>{
 const {validateDocument}=await import('../worker/validate.mjs'),Y=globalThis.YKS;
 const record={id:'e',exam:'lgs',type:'LGS',title:'Kontrol',date:'2026-11-22',...Y.lgsResult(Y.lgsTests.map(t=>({subject:t.subject,correct:t.count-2,wrong:1,blank:1})))};
 assert.doesNotThrow(()=>validateDocument('exams','e',record));assert.throws(()=>validateDocument('exams','e',{...record,correct:79,blank:5}));assert.throws(()=>validateDocument('exams','e',{...record,sections:record.sections.slice(0,5)}));
 assert.doesNotThrow(()=>validateDocument('exams','e',{id:'e',exam:'yks',type:'TYT',title:'Kontrol',date:'2026-11-22',correct:80,wrong:20,blank:20}));assert.throws(()=>validateDocument('exams','e',{id:'e',exam:'yks',type:'TYT',title:'Kontrol',date:'2026-11-22',correct:80,wrong:20,blank:19}));
});
test('record mutations reject privilege fields and prototype keys',async()=>{
 const {validateOperation}=await import('../worker/validate.mjs');
 assert.throws(()=>validateOperation({id:'operation-test-12345',changes:[{collection:'user',id:'x',before:null,after:{admin:1}}]}));
 assert.throws(()=>validateOperation({id:'operation-test-12345',changes:[{collection:'appearance',id:'main',before:null,after:JSON.parse('{"theme":"night","__proto__":{"admin":1}}')}]}));
});
