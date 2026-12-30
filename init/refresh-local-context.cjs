/* Curate only the 49 identified fictional local-preview listings. No production connection. */
const fs=require("fs"),path=require("path"),mongoose=require("mongoose");
const Listing=require("../models/listing"),User=require("../models/user"),{allocateDemoCovers,MARINE_PHOTOS}=require("./demoCatalog");
const base=path.resolve(__dirname,".."),fixtures=path.join(base,".local","catalog-photos"),uploads=path.join(base,".local","uploads");
(async()=>{
 await mongoose.connect("mongodb://127.0.0.1:27219/wanderlust_local_preview");
 const owner=await User.findOne({email:"preview-guest@example.invalid"}).select("_id");if(!owner)throw Error("Local preview owner missing");
 const filter={owner:owner._id,isDemo:true};const listings=await Listing.find(filter).sort({_id:1}).lean();if(listings.length!==61)throw Error("Unexpected preview catalog size "+listings.length);
 const patches=allocateDemoCovers(listings),coverSet=new Set(patches.map(p=>p.images[0].filename));
 if(coverSet.size!==61||patches.some(p=>p.images.slice(1).some(im=>coverSet.has(im.filename))))throw Error("Cover reuse");
 if(patches.some(p=>p.category!=="beach"&&p.images.some(im=>MARINE_PHOTOS.has(im.assetIndex))))throw Error("Non-coastal marine gallery");
 const allPhotos=new Map(patches.flatMap(p=>p.images).map(im=>[im.filename,im]));
 for(const [filename,photo] of allPhotos){const source=path.join(fixtures,String(photo.assetIndex).padStart(2,"0")+".jpg");if(!fs.existsSync(source)||fs.statSync(source).size<10000)throw Error("Missing source "+filename);}
 fs.writeFileSync(path.join(base,".local","context-backup-"+Date.now()+".json"),JSON.stringify(listings,null,2));
 for(const [filename,photo] of allPhotos){const source=path.join(fixtures,String(photo.assetIndex).padStart(2,"0")+".jpg");fs.copyFileSync(source,path.join(uploads,filename));}
 const ops=patches.map((p,i)=>{const original=listings[i],images=p.images.map(im=>({url:"/preview-uploads/"+im.filename,filename:im.filename}));
  return {updateOne:{filter:{...filter,_id:original._id},update:{$set:{title:p.title,category:p.category,description:p.description,amenities:p.amenities,images,image:images[0]}}}};
 });
 const result=await Listing.bulkWrite(ops);const after=await Listing.find(filter).sort({_id:1}).lean();
 if(after.length!==61||after.some((s,i)=>String(s._id)!==String(listings[i]._id)||s.location!==listings[i].location||s.price!==listings[i].price||s.images.length!==6)||new Set(after.map(s=>s.image.filename)).size!==61||new Set(after.map(s=>s.title)).size!==61)throw Error("Catalog verification failed");
 console.log(JSON.stringify({updated:result.modifiedCount,uniqueCovers:61,totalListings:61,sixPhotoGalleries:after.filter(s=>s.images.length===6).length,distinctImageAssets:allPhotos.size,preservedIdsLocationsPrices:true,goa:after.filter(s=>s.location==="Goa").map(s=>({title:s.title,category:s.category,photos:s.images.map(im=>im.filename)})),shimla:after.filter(s=>s.location==="Shimla").map(s=>({title:s.title,category:s.category,photos:s.images.map(im=>im.filename)}))}));
 await mongoose.disconnect();
})().catch(async e=>{console.error(e.message);await mongoose.disconnect();process.exitCode=1});