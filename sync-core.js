/* Shared, deterministic record and field merge protocol. No network or storage. */
(function(root){
'use strict';
const arrays=['topics','tasks','exams','questions','notes','sessions','coachNets'];
const singles=['profile','appearance','timer','catalogs','coach'];
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function equal(a,b){if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));}
const key=(collection,id)=>JSON.stringify([collection,id]);
function documents(state){
 const docs=new Map();
 for(const c of arrays)for(const record of state[c]||[])docs.set(key(c,record.id),clone(record));
 for(const c of singles){let value=clone(c==='coach'?(state.coach||{programCode:''}):state[c]);if(c==='profile'){const exam=value.exam||'yks';value={name:value.name,exam,tracks:{...value.tracks,[exam]:{target:value.target,field:value.field,minutes:value.minutes}}};}docs.set(key(c,'main'),value);}
 return docs;
}
function materialize(docs,base){
 const result=clone(base);result.coach ||= {programCode:''};for(const c of arrays)result[c]=[];
 for(const [k,value] of docs){const [c]=JSON.parse(k);if(value===null)continue;if(arrays.includes(c))result[c].push(clone(value));else if(singles.includes(c))result[c]=clone(value);}
 result.profile={...result.profile,...result.profile.tracks[result.profile.exam]};return result;
}
function diff(before,after){const a=documents(before),b=documents(after),changes=[];for(const k of new Set([...a.keys(),...b.keys()]))if(!equal(a.get(k),b.get(k))){const [collection,id]=JSON.parse(k);changes.push({collection,id,before:a.get(k)??null,after:b.get(k)??null});}return changes;}
function fields(before,after,path=[],result=[]){
 if(equal(before,after))return result;
 if(object(before)&&object(after)){for(const k of new Set([...Object.keys(before),...Object.keys(after)]))fields(before[k],after[k],[...path,k],result);}
 else result.push({path,before,after});return result;
}
function at(doc,path){for(const p of path){if(doc===undefined||doc===null)return undefined;doc=doc[p];}return doc;}
function put(doc,path,value){if(!path.length)return clone(value);let cursor=doc;for(const p of path.slice(0,-1)){if(!object(cursor[p]))cursor[p]={};cursor=cursor[p];}if(value===undefined)delete cursor[path.at(-1)];else cursor[path.at(-1)]=clone(value);return doc;}
function apply(docs,changes,force=false){
 const next=new Map(docs),conflicts=[];
 for(const change of changes){const k=key(change.collection,change.id),current=next.get(k)??null;let value=clone(current);
  if(change.before===null||change.after===null||current===null){
   if(!force&&!equal(current,change.before)&&!equal(current,change.after)){conflicts.push({collection:change.collection,id:change.id});continue;}value=clone(change.after);
  }else{
   const patches=fields(change.before,change.after);
   if(!force&&patches.some(p=>!equal(at(current,p.path),p.before)&&!equal(at(current,p.path),p.after))){conflicts.push({collection:change.collection,id:change.id});continue;}
   for(const p of patches)value=put(value,p.path,p.after);
  }
  next.set(k,value);
 }
 return {docs:conflicts.length&&!force?docs:next,conflicts};
}
function rebase(docs,changes){return changes.map(c=>{const before=clone(docs.get(key(c.collection,c.id))??null);const after=apply(new Map([[key(c.collection,c.id),before]]),[c],true).docs.get(key(c.collection,c.id));return {...c,before,after};}).filter(c=>!equal(c.before,c.after));}
root.YKSSync={arrays,singles,clone,equal,key,documents,materialize,diff,fields,apply,rebase};
if(typeof module==='object')module.exports=root.YKSSync;
})(globalThis);
