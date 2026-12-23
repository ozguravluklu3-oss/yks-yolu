const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(new URL('../enhancements.js',`file://${__dirname.replace(/\\/g,'/')}/`),'utf8');
const Y={day:()=> '2026-12-23',shift:(date,delta)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10);},recordExam:r=>r.exam||'yks',inField:()=>true,net:r=>r.correct-r.wrong/4};
function helpers(){const context={YKS:Y};vm.runInNewContext(source,context);return context.YKSEnhancements;}
test('smart review returns due notes and incomplete topics only',()=>{
 const h=helpers(),state={profile:{exam:'yks',field:'sayisal'},notes:[{exam:'yks',review:'2026-12-22',done:false},{exam:'yks',review:'2026-12-23',done:true}],topics:[{exam:'yks',subject:'TYT Matematik',status:1},{exam:'yks',subject:'TYT Türkçe',status:2}]};
 const q=h.reviewQueue(state);assert.equal(q.notes.length,1);assert.equal(q.topics.length,1);assert.equal(q.total,2);
});
test('badges count progress without changing records',()=>{
 const h=helpers(),state={tasks:[{done:true}],questions:[{correct:100,wrong:0}],exams:[],sessions:[],topics:Array.from({length:10},()=>({status:2})),notes:[]};
 const b=h.badges(state);assert.equal(b.earned,3);assert.equal(state.tasks.length,1);
});
test('countdown rejects invalid dates and calculates future days',()=>{
 const h=helpers();assert.equal(h.countdown('not-a-date'),null);assert.equal(h.countdown('2026-12-24').days>=0,true);
});
