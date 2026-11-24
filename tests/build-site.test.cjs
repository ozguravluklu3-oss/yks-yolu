const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
test('build refuses an empty stylesheet before creating deployable output',()=>{
 const source=path.join(__dirname,'../scripts/build-site.mjs'),script=fs.readFileSync(source,'utf8');
 const files=script.match(/const files=\[(.*?)\];/s)[1].split(',').map(v=>v.trim().slice(1,-1));
 const parent=path.resolve(os.tmpdir()),fixture=fs.mkdtempSync(path.join(parent,'yks-build-'));
 try{
  fs.mkdirSync(path.join(fixture,'scripts'));fs.mkdirSync(path.join(fixture,'icons'));fs.copyFileSync(source,path.join(fixture,'scripts/build-site.mjs'));
  for(const file of files)fs.writeFileSync(path.join(fixture,file),'fixture');fs.writeFileSync(path.join(fixture,'style.css'),'');
  const rejected=spawnSync(process.execPath,['scripts/build-site.mjs'],{cwd:fixture,encoding:'utf8',windowsHide:true});assert.notEqual(rejected.status,0);assert.match(rejected.stderr,/style\.css/);assert.equal(fs.existsSync(path.join(fixture,'public')),false);
  fs.writeFileSync(path.join(fixture,'style.css'),'body { margin: 0; }');
  const accepted=spawnSync(process.execPath,['scripts/build-site.mjs'],{cwd:fixture,encoding:'utf8',windowsHide:true});assert.equal(accepted.status,0,accepted.stderr);assert.equal(fs.readFileSync(path.join(fixture,'public/yks-yolu/style.css'),'utf8'),'body { margin: 0; }');
 }finally{
  assert.equal(path.dirname(path.resolve(fixture)),parent);assert.ok(path.basename(fixture).startsWith('yks-build-'));fs.rmSync(fixture,{recursive:true,force:true});
 }
});
