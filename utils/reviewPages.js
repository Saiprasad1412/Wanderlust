const Review=require("../models/review");
const PAGE_SIZE=8,PREVIEW_SIZE=4;
const sorts={recent:{created_at:-1,_id:-1},oldest:{created_at:1,_id:1},high:{rating:-1,created_at:-1,_id:-1},low:{rating:1,created_at:-1,_id:-1}};
const ratingFilter={rating:{$in:[1,2,3,4,5]}};
async function summary(listingId){
 const rows=await Review.aggregate([{$match:{listingId,...ratingFilter}},{$group:{_id:"$rating",count:{$sum:1},sampleCount:{$sum:{$cond:[{$eq:["$isSample",true]},1,0]}}}}]);
 const distribution=Object.fromEntries([1,2,3,4,5].map(n=>[n,0]));
 for(const row of rows)distribution[row._id]=row.count;
 const count=Object.values(distribution).reduce((a,b)=>a+b,0);
 const average=count?Object.entries(distribution).reduce((sum,[rating,n])=>sum+Number(rating)*n,0)/count:null;
 return {count,average,distribution,sampleCount:rows.reduce((sum,row)=>sum+row.sampleCount,0)};
}
function reviewQuery(listingId,query={}){
 const chosen=typeof query.rating==="string"&&/^[1-5]$/.test(query.rating)?Number(query.rating):null;
 const sort=typeof query.sort==="string"&&Object.hasOwn(sorts,query.sort)?query.sort:"recent";
 const raw=typeof query.page==="string"&&/^\d+$/.test(query.page)?Number(query.page):1;
 const page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,1000000):1;
 return {filter:{listingId,rating:chosen||ratingFilter.rating},sort,page};
}
async function readPage(listingId,query={},limit=PAGE_SIZE){
 const {filter,sort,page:requested}=reviewQuery(listingId,query);
 const count=await Review.countDocuments(filter),pages=Math.max(1,Math.ceil(count/limit)),page=Math.min(requested,pages);
 const reviews=await Review.find(filter).sort(sorts[sort]).skip((page-1)*limit).limit(limit).select("_id rating comment created_at author isSample").populate("author","username").lean();
 return {reviews,count,page,pages};
}
module.exports={summary,readPage,PAGE_SIZE,PREVIEW_SIZE,reviewQuery};