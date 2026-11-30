const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../appearance-init.js'),'utf8');
function boot(values={},blocked=false){
 const storage=new Map(Object.entries(values));
 const root={dataset:{},style:{}},meta={content:''};
 const context={window:{},document:{documentElement:root,querySelector:()=>meta},localStorage:{getItem:key=>{if(blocked)throw Error('blocked');return storage.get(key)||null;},setItem:(key,value)=>{if(blocked)throw Error('blocked');storage.set(key,value);}}};
 vm.runInNewContext(source,context);
 return {root,meta,storage,appearance:context.window.YKSAppearance};
}
test('account theme is applied before asynchronous account data, rather than the guest theme',()=>{
 const result=boot({'yks-active-account':'account-id','yks-display-theme':'night','yks-yolu-v1':JSON.stringify({appearance:{theme:'violet'}})});
 assert.equal(result.root.dataset.theme,'night');assert.equal(result.root.style.backgroundColor,'#141622');assert.equal(result.root.style.colorScheme,'dark');
 assert.equal(result.meta.content,'#2a2544');
 result.appearance.apply('ocean');
 assert.equal(result.storage.get('yks-display-theme'),'ocean');assert.equal(result.root.style.backgroundColor,'#071729');
});
test('guest theme wins after leaving an account; corrupt guest data does not discard cached color',()=>{
 assert.equal(boot({'yks-display-theme':'night','yks-yolu-v1':JSON.stringify({appearance:{theme:'forest'}})}).root.dataset.theme,'forest');
 assert.equal(boot({'yks-display-theme':'coffee','yks-yolu-v1':'broken-json'}).root.dataset.theme,'coffee');
});
test('unknown colors and unavailable storage cannot break startup',()=>{
 const invalid=boot({'yks-display-theme':'not-a-theme'});assert.equal(invalid.root.dataset.theme,'violet');
 invalid.appearance.apply('__proto__');assert.equal(invalid.root.dataset.theme,'violet');
 assert.equal(boot({},true).root.dataset.theme,'violet');
});
