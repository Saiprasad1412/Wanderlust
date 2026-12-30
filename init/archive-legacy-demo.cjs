/* Archive only entries matching the original fictional seed's owner, title, location,
 * category, and exact generated description. Never run the destructive old seed script. */
const fs=require("node:fs"),path=require("node:path"),mongoose=require("mongoose"),Listing=require("../models/listing");
function signatureFilter(ownerOverride){
 const text=fs.readFileSync(path.join(__dirname,"data.js"),"utf8");
 const source=text.match(/const rawData = \[([\s\S]*?)\];/),owner=text.match(/const ownerId = '([a-f0-9]{24})'/);
 if(!source||!owner)throw Error("Legacy seed signatures not found");
 const distinct=new Map();
 for(const m of source[1].matchAll(/\['([^']+)', '([^']+)', '([^']+)'\]/g)){
  const [,title,location,category]=m;distinct.set(JSON.stringify([title,location,category]),{title,location,category,description:"Experience the beauty of "+location+" with this wonderful "+category+" stay."});
 }
 if(distinct.size<50)throw Error("Unexpected legacy seed signatures");
 return {owner:new mongoose.Types.ObjectId(ownerOverride||owner[1]),country:"India",demoKey:{$exists:false},archivedDemo:{$ne:true},$or:[...distinct.values()]};
}
async function archiveLegacyDemo(){const query=signatureFilter();const matched=await Listing.countDocuments(query);const result=matched?await Listing.updateMany(query,{$set:{archivedDemo:true,isDemo:true,liveBookable:false}}):{modifiedCount:0};return {matched,archived:result.modifiedCount,active:await Listing.countDocuments({archivedDemo:{$ne:true}})}}
module.exports={signatureFilter,archiveLegacyDemo};