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
 assert.deepEqual(buildSearch({sort:"price_asc",minPrice:"500",maxPrice:"10000",category:"beach"}).filter,{archivedDemo:{$ne:true},category:"beach",price:{$gte:500,$lte:10000}});
});
const {searchIntent,bestCorrection,matchedTypes,relevanceExpression}=require("../utils/staySearch");
test("natural budgets, phrases, aliases and category suggestions",()=>{
 const {query,filter,terms}=buildSearch({search:"Hotels in Bangalore under 4k"});
 assert.equal(query.maxPrice,"4000");assert.deepEqual(terms,["Bangalore"]);assert.equal(filter.price.$lte,4000);
 assert(filter.$and[0].$or[1].location.test("Bengaluru"));
 assert.deepEqual(searchIntent("Goa beach below Rs 3,500").terms,["Goa","beach"]);
 assert.equal(searchIntent("Goa beach below Rs 3,500").maxPrice,"3500");
 assert.equal(matchedTypes("beach")[0].category,"beach");assert.equal(matchedTypes("mount")[0].category,"mountain");
});
test("real destination spelling correction, no unsafe or distant guesses",()=>{
 assert.equal(bestCorrection("Gao",["Goa","Jaipur"]),"Goa");
 assert.equal(bestCorrection("Goaa",["Goa","Jaipur"]),"Goa");
 assert.equal(bestCorrection("Hyderbad",["Hyderabad","Goa"]),"Hyderabad");
 assert.equal(bestCorrection("zzzzz",["Delhi","Goa"]),"");
 assert.equal(relevanceExpression(["goa"]).$add.length,5);
});test("amenity, rating, map and budget filters are sanitized and combined",()=>{
 const {query,filter}=buildSearch({amenities:["wifi","pool","wifi","invalid"],minRating:"4.5",view:"map",category:"beach",maxPrice:"6000"});
 assert.deepEqual(filter.amenities,{$all:["wifi","pool"]});assert.equal(query.minRating,"4.5");assert.equal(query.view,"map");assert.deepEqual(filter.price,{$lte:6000});
 assert.equal(buildSearch({minRating:"99",amenities:["$where"]}).query.minRating,"");assert.equal(buildSearch({amenities:["$where"]}).filter.amenities,undefined);
});