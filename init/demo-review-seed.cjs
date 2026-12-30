/* Repeatable illustrative reviews for the explicitly isolated preview catalog. Never run against real bookings or user data. */
const mongoose=require("mongoose"),Listing=require("../models/listing"),Review=require("../models/review"),User=require("../models/user");
const URI="mongodb://127.0.0.1:27219/wanderlust_local_preview";
const sampleComments={
 city:["Comfortable room and convenient access to the city.","A quiet room with a practical layout and comfortable bed.","The room and bathroom felt spacious for a short stay.","A convenient option for a weekend visit.","Pleasant surroundings and an easy base for sightseeing."],
 beach:["Relaxed atmosphere and a comfortable room.","A pleasant coastal getaway with thoughtfully arranged interiors.","Nice room layout, especially for a short break.","A comfortable stay with room to unwind.","The accommodation felt well suited to a relaxed holiday."],
 mountain:["Peaceful setting and comfortable interiors.","A cosy room after a day of exploring the area.","The bedroom and bathroom were thoughtfully arranged.","A calm place to unwind in the hills.","Good balance of comfort and a quiet setting."],
 forest:["A peaceful setting surrounded by nature.","Comfortable interiors for a relaxed break.","A welcoming room and a quiet atmosphere.","A pleasant base for exploring the surrounding area.","The room felt thoughtfully arranged for a getaway."],
 heritage:["Charming decor and a comfortable room.","A pleasant setting for exploring the local heritage.","The interiors had a warm, characterful feel.","A practical and comfortable accommodation option.","A cosy room with a welcoming atmosphere."],
 adventure:["Comfortable base for exploring the surroundings.","A practical room after a busy day out.","A welcoming space with comfortable bedding.","A pleasant stay for a short getaway.","The accommodation was well suited to exploring nearby sights."]
};
function samplePlan(stays){
 return stays.map((stay,i)=>({listingId:stay._id,entries:Array.from({length:4+i%2},(_,j)=>({sampleKey:"portfolio-sample-v1:"+stay._id+":"+j,rating:[5,4,5,3,4,5,4][(i*3+j)%7],comment:(sampleComments[stay.category]||sampleComments.city)[(i+j)%5],created_at:new Date(Date.UTC(2026,10,12+i%18,j*3)),authorIndex:(i+j)%5}))}));
}
async function seed(){
 if(process.env.LOCAL_PREVIEW!=="1"||process.env.ATLAS_URL!==URI)throw Error("Demo review seed is restricted to the isolated local preview DB");
 await mongoose.connect(URI);await Review.init();
 const stays=await Listing.find({isDemo:true}).select("_id title category").sort({_id:1}).lean();
 if(!stays.length)throw Error("No demo listings found");
 const authors=[];
 for(let i=0;i<5;i++)authors.push(await User.findOneAndUpdate({email:"sample-review-"+(i+1)+"@example.invalid"},{$setOnInsert:{email:"sample-review-"+(i+1)+"@example.invalid",username:"Demo guest "+String.fromCharCode(65+i)}},{upsert:true,new:true}));
 const plan=samplePlan(stays);
 for(const item of plan){
   const ids=[];
   for(const entry of item.entries){
     const {authorIndex,...fields}=entry;
     const review=await Review.findOneAndUpdate({sampleKey:fields.sampleKey},{$setOnInsert:{...fields,isSample:true,listingId:item.listingId,author:authors[authorIndex]._id}},{upsert:true,new:true});
     ids.push(review._id);
   }
   await Listing.updateOne({_id:item.listingId,isDemo:true},{$addToSet:{reviews:{$each:ids}}});
 }
 const counts=await Review.aggregate([{$match:{isSample:true,listingId:{$in:stays.map(s=>s._id)}}},{$group:{_id:"$listingId",count:{$sum:1},average:{$avg:"$rating"}}}]);
 if(counts.length!==stays.length||counts.some(x=>x.count<4||x.count>5))throw Error("Sample review count mismatch");
 console.log(JSON.stringify({listings:stays.length,sampleReviews:counts.reduce((n,x)=>n+x.count,0),minimumPerStay:Math.min(...counts.map(x=>x.count)),maximumPerStay:Math.max(...counts.map(x=>x.count)),minimumAverage:Math.min(...counts.map(x=>x.average)),maximumAverage:Math.max(...counts.map(x=>x.average))}));
}
module.exports={samplePlan};
if(require.main===module)seed().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>mongoose.disconnect());