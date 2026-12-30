const {test}=require("node:test");
const assert=require("node:assert/strict");
const {listingPhotos,uploadedPhotos,MAX_PHOTOS}=require("../utils/listingPhotos");
test("existing single cover remains readable",()=>{const cover={url:"/old.png",filename:"old"};assert.deepEqual(listingPhotos({image:cover,images:[]}),[cover]);assert.deepEqual(listingPhotos({}),[])});
test("new photo gallery preserves order and cover",()=>{const files=Array.from({length:6},(_,i)=>({path:"https://example.com/"+i,filename:"img-"+i}));const photos=uploadedPhotos(files);assert.equal(photos.length,6);assert.equal(photos[0].filename,"img-0");assert.deepEqual(listingPhotos({image:photos[0],images:photos}),photos)});
test("local uploads stay local and enforce the file count",()=>{assert.equal(MAX_PHOTOS,8);assert.equal(uploadedPhotos([{filename:"test.webp"}],true)[0].url,"/preview-uploads/test.webp");assert.throws(()=>uploadedPhotos(Array(9).fill({filename:"test.webp"})),RangeError)});