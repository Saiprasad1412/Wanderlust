const {test}=require("node:test"),assert=require("node:assert/strict");
const {POOLS,demoListing}=require("../init/demoCatalog");
test("every demo category creates six unique photos and a finite example price",()=>{
 for(const category of Object.keys(POOLS))for(let i=0;i<20;i++){
   const d=demoListing({location:"Goa",category},i);
   assert.equal(d.images.length,6);assert.equal(new Set(d.images.map(p=>p.url)).size,6);
   assert(d.images.every(p=>!p.url.includes("undefined")));assert(d.price>0);assert.equal(d.isDemo,true);
 }
});
test("demo resort names are unique and independent of destination",()=>{
 const {demoTitle}=require("../init/demoCatalog"),categories=Object.keys(POOLS);
 const names=Array.from({length:49},(_,i)=>demoTitle(categories[i%categories.length],i));
 assert.equal(new Set(names).size,49);
 assert.equal(demoListing({location:"Goa",category:"beach"},3).title,demoListing({location:"Chennai",category:"beach"},3).title);
 assert(names.every(s=>!s.startsWith("Goa")&&!s.startsWith("Chennai")));
});
test("catalog cover pool is globally unique and never reused in secondary galleries",()=>{
 const {COVER_POOLS,galleryFor,MARINE_PHOTOS}=require("../init/demoCatalog");
 const ids=Object.values(COVER_POOLS).flat(),coverIds=new Set(ids);
 assert.equal(ids.length,49);assert.equal(coverIds.size,49);
 for(const [category,choices] of Object.entries(COVER_POOLS)){
  for(let i=0;i<choices.length;i++){
   const gallery=galleryFor(category,i,i,category==="city"?"Goa":"Shimla");
   assert.equal(gallery.length,6);assert.equal(gallery[0].assetIndex,choices[i]);
   assert(gallery.slice(1).every(p=>!coverIds.has(p.assetIndex)));
   if(category!=="beach")assert(gallery.every(p=>!MARINE_PHOTOS.has(p.assetIndex)));
  }
 }
});