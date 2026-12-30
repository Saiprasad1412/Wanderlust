const {test}=require("node:test");
const assert=require("node:assert/strict");
const {listingPhotos,uploadedPhotos,MAX_PHOTOS}=require("../utils/listingPhotos");
test("existing single cover remains readable",()=>{const cover={url:"/old.png",filename:"old"};assert.deepEqual(listingPhotos({image:cover,images:[]}),[cover]);assert.deepEqual(listingPhotos({}),[])});
test("new photo gallery preserves order and cover",()=>{const files=Array.from({length:6},(_,i)=>({path:"https://example.com/"+i,filename:"img-"+i}));const photos=uploadedPhotos(files);assert.equal(photos.length,6);assert.equal(photos[0].filename,"img-0");assert.deepEqual(listingPhotos({image:photos[0],images:photos}),photos)});
test("local uploads stay local and enforce the file count",()=>{assert.equal(MAX_PHOTOS,8);assert.equal(uploadedPhotos([{filename:"test.webp"}],true)[0].url,"/preview-uploads/test.webp");assert.throws(()=>uploadedPhotos(Array(9).fill({filename:"test.webp"})),RangeError)});
const {galleryRevision,editGallery}=require("../utils/listingPhotos");
const originals=Array.from({length:6},(_,i)=>({url:"/original-"+i+".jpg",filename:"original-"+i}));
const added=[{url:"/new.jpg",filename:"new"}];
test("reorder existing photos, remove one, append one and preserve cover",()=>{
 const next=editGallery(originals,added,"[2,0,1,3,4]",galleryRevision(originals));
 assert.equal(next.length,6);assert.equal(next[0].filename,"original-2");assert.equal(next.at(-1).filename,"new");assert(!next.some(p=>p.filename==="original-5"));
});
test("new upload can be promoted to cover and old gallery remains if selection omitted",()=>{
 assert.deepEqual(editGallery(originals,added,undefined,undefined,"yes"),[...added,...originals]);
 assert.deepEqual(editGallery(originals,[],undefined),originals);
});
test("reject invalid indices, stale revision, empty gallery and more than eight photos",()=>{
 const rev=galleryRevision(originals);
 for(const value of ["[0,0]","[99]","[\"bad\"]","not-json","[]"])assert.throws(()=>editGallery(originals,[],value,rev),RangeError);
 assert.throws(()=>editGallery(originals,[],"[0]","stale"),RangeError);
 assert.throws(()=>editGallery(originals,[...added,...added,...added],undefined),RangeError);
});