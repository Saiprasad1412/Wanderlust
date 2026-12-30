/* Title-only update of the isolated preview catalog; never reads or writes production. */
const mongoose=require("mongoose"),fs=require("node:fs"),path=require("node:path");
const Listing=require("../models/listing"),User=require("../models/user"),{demoTitle}=require("./demoCatalog");
(async()=>{
 await mongoose.connect("mongodb://127.0.0.1:27219/wanderlust_local_preview");
 const owner=await User.findOne({email:"preview-guest@example.invalid"}).select("_id");
 if(!owner)throw Error("Isolated test owner missing");
 const filter={owner:owner._id,isDemo:true};
 const items=await Listing.find(filter).sort({_id:1}).select("_id title category location price").lean();
 if(!items.length)throw Error("No demo listings to rename");
 const backup=path.join(__dirname,"..",".local","titles-backup-"+Date.now()+".json");
 fs.writeFileSync(backup,JSON.stringify(items,null,2));
 const ops=items.map((s,i)=>({updateOne:{filter:{_id:s._id,...filter},update:{$set:{title:demoTitle(s.category,i)}}}}));
 const result=await Listing.bulkWrite(ops);
 const after=await Listing.find(filter).sort({_id:1}).select("_id title category location price").lean();
 if(after.length!==items.length||after.some((s,i)=>String(s._id)!==String(items[i]._id)||s.location!==items[i].location||s.price!==items[i].price))throw Error("Unexpected catalog change");
 if(new Set(after.map(s=>s.title)).size!==after.length)throw Error("Duplicate demo names");
 console.log(JSON.stringify({renamed:result.modifiedCount,verified:after.length,examples:after.slice(0,5).map(s=>s.title),unchangedIdsLocationsPrices:true}));
 await mongoose.disconnect();
})().catch(async e=>{console.error(e.message);await mongoose.disconnect();process.exitCode=1});