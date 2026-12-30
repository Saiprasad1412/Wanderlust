/* Refresh only the isolated localhost preview catalog; never connect to Atlas or production. */
const fs=require("node:fs"),path=require("node:path"),mongoose=require("mongoose");
const Listing=require("../models/listing"),User=require("../models/user"),{allocateDemoCovers}=require("./demoCatalog");
const db="mongodb://127.0.0.1:27219/wanderlust_local_preview";
const root=path.resolve(__dirname,".."),fixtures=path.join(root,".local","catalog-photos"),uploads=path.join(root,".local","uploads");
(async()=>{
 await mongoose.connect(db);
 const owner=await User.findOne({email:"preview-guest@example.invalid"});
 if(!owner)throw Error("Isolated preview owner not found.");
 const filter={owner:owner._id,$or:[{"image.filename":"sample-preview"},{isDemo:true},{_id:new mongoose.Types.ObjectId("6b352f75329251461d635ec0"),title:"Gallery Preview - Sample Resort"}]};
 const listings=await Listing.find(filter).sort({_id:1}).lean();
 if(!listings.length)throw Error("No known sample catalog to refresh.");
 fs.mkdirSync(uploads,{recursive:true});
 const backup=path.join(root,".local","catalog-backup-"+Date.now()+".json");
 fs.writeFileSync(backup,JSON.stringify(listings,null,2));
 const dataRows=allocateDemoCovers(listings),copied=new Set(),ops=[];
 for(const [i,listing] of listings.entries()){
   const data=dataRows[i];
   const images=data.images.map(photo=>{
     const filename=photo.filename,source=path.join(fixtures,String(photo.assetIndex).padStart(2,"0")+".jpg"),target=path.join(uploads,filename);
     if(!copied.has(filename)&&fs.existsSync(source)){fs.copyFileSync(source,target);copied.add(filename);}
     return {url:copied.has(filename)?"/preview-uploads/"+filename:photo.url,filename};
   });
   const patch={...data,images,image:images[0]};
   ops.push({updateOne:{filter:{_id:listing._id,owner:owner._id},update:{$set:patch}}});
 }
 const result=await Listing.bulkWrite(ops);
 const verified=await Listing.countDocuments({owner:owner._id,isDemo:true,"images.5":{$exists:true}});
 console.log(JSON.stringify({refreshed:result.modifiedCount,verifiedSixPhotos:verified,imageAssets:copied.size,existingIdsPreserved:true}));
 await mongoose.disconnect();
})().catch(async error=>{console.error(error.message);await mongoose.disconnect();process.exitCode=1});