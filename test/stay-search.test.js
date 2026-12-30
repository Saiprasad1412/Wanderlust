const {test}=require("node:test"), assert=require("node:assert/strict");
const {buildSearch,PAGE_SIZE}=require("../utils/staySearch");
test("search normalizes multi-word destinations and matches each literal term",()=>{
 const {query,filter}=buildSearch({search:"  New   Delhi  "});
 assert.equal(query.search,"New Delhi");assert.equal(filter.$and.length,2);
 assert(filter.$and[0].$or[0].title.test("NEW"));assert(filter.$and[1].$or[1].location.test("Delhi"));
});
test("regex input is treated as literal and malformed query shapes are ignored",()=>{
 const {filter}=buildSearch({search:".*",category:["city"],sort:"__proto__",minPrice:"-1",maxPrice:"1000"});
 assert(filter.$and[0].$or[0].title.test(".*"));assert(!filter.$and[0].$or[0].title.test("hotel"));
 assert.deepEqual(filter.price,{$lte:1000});assert.equal(buildSearch({search:{x:1}}).query.search,"");
});
test("bounded pagination and deterministic sorting",()=>{
 assert.equal(PAGE_SIZE,24);assert.equal(buildSearch({page:"20000"}).page,1);
 assert.equal(buildSearch({page:"2"}).page,2);
 assert.deepEqual(buildSearch({sort:"price_asc",minPrice:"500",maxPrice:"10000",category:"beach"}).filter,{category:"beach",price:{$gte:500,$lte:10000}});
});