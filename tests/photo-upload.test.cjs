const {test}=require('node:test'),assert=require('node:assert/strict'),photo=require('../photo-upload.js');
test('gallery dimensions fit the canvas budget without enlarging a screenshot',()=>{
 assert.deepEqual(photo.fitDimensions(4032,3024),{width:2200,height:1650});assert.deepEqual(photo.fitDimensions(3024,4032),{width:1650,height:2200});assert.deepEqual(photo.fitDimensions(800,600),{width:800,height:600});assert.deepEqual(photo.fitDimensions(1,10000),{width:1,height:2200});assert.throws(()=>photo.fitDimensions(0,50));assert.throws(()=>photo.fitDimensions(NaN,20));
});
test('gallery rejects empty, oversized, document and SVG inputs before decoding',async()=>{
 for(const file of [{size:0,type:'image/jpeg',name:'empty.jpg'},{size:photo.maxInputBytes+1,type:'image/jpeg',name:'big.jpg'},{size:50,type:'application/pdf',name:'question.pdf'},{size:50,type:'image/svg+xml',name:'a.svg'},{size:50,type:'',name:'a.txt'}])await assert.rejects(photo.prepare(file));
 assert.equal(photo.limitBytes,409600);
});
test('gallery control opens an image picker without requesting camera capture',()=>{
 const markup=photo.html('f-image');assert.match(markup,/accept="image\/\*"/);assert.match(markup,/Galeriden fotoğraf seç/);assert.match(markup,/type="button" data-photo-remove/);assert.doesNotMatch(markup,/\bcapture\b/);
});
