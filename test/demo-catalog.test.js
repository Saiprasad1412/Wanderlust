const {test}=require("node:test"),assert=require("node:assert/strict");
const {POOLS,demoListing}=require("../init/demoCatalog");
test("every demo category creates six unique photos and a finite example price",()=>{
 for(const category of Object.keys(POOLS))for(let i=0;i<20;i++){
   const d=demoListing({location:"Goa",category},i);
   assert.equal(d.images.length,6);assert.equal(new Set(d.images.map(p=>p.url)).size,6);
   assert(d.images.every(p=>!p.url.includes("undefined")));assert(d.price>0);assert.equal(d.isDemo,true);
 }
});