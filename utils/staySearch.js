const CATEGORIES=new Set(["beach","mountain","city","heritage","adventure","forest"]);
const SORTS={price_asc:{price:1,_id:1},price_desc:{price:-1,_id:1},newest:{_id:-1},recommended:{_id:-1}};
const PAGE_SIZE=24;
function escapeRegex(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
function cleanText(v){return typeof v==="string"?v.trim().replace(/\s+/g," ").slice(0,100):""}
function price(v){return typeof v==="string"&&/^\d{1,7}$/.test(v)?v:""}
function buildSearch(q={}){
 const search=cleanText(q.search),category=CATEGORIES.has(q.category)?q.category:"";
 const sort=typeof q.sort==="string"&&(q.sort==="rating"||Object.hasOwn(SORTS,q.sort))?q.sort:"recommended";
 const minPrice=price(q.minPrice),maxPrice=price(q.maxPrice);
 const filter={};
 const terms=search.split(" ").filter(Boolean).slice(0,6);
 if(terms.length)filter.$and=terms.map(term=>({$or:["title","location","country","category"].map(field=>({[field]:new RegExp(escapeRegex(term),"i")}))}));
 if(category)filter.category=category;
 if(minPrice||maxPrice){filter.price={};if(minPrice)filter.price.$gte=+minPrice;if(maxPrice)filter.price.$lte=+maxPrice}
 const page=typeof q.page==="string"&&/^\d{1,4}$/.test(q.page)?Math.max(1,Number(q.page)):1;
 return {filter,query:{search,category,sort,minPrice,maxPrice},page,sortSpec:SORTS[sort]||SORTS.recommended};
}
module.exports={buildSearch,PAGE_SIZE,cleanText,escapeRegex};
