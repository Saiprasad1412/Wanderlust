/* Append twelve fictional south-India stays to localhost preview only; never update real listings. */
const fs=require("fs"),path=require("path"),crypto=require("crypto"),mongoose=require("mongoose"),Listing=require("../models/listing"),User=require("../models/user"),{demoListing,COVER_POOLS}=require("./demoCatalog"),plan=require("./southDemoPlan.json");
const root=path.resolve(__dirname,".."),fixtures=path.join(root,".local","catalog-photos"),uploads=path.join(root,".local","uploads");
(async()=>{
 await mongoose.connect("mongodb://127.0.0.1:27219/wanderlust_local_preview");
 const owner=await User.findOne({email:"preview-guest@example.invalid"}).select("_id");if(!owner)throw Error("Preview owner missing");const filter={owner:owner._id,isDemo:true};
 const existing=await Listing.find(filter).lean();if(existing.length<49||existing.length>61)throw Error("Unexpected demo catalog size");
 const expected=plan.map(([location,category,cover,price],index)=>{const p=demoListing({location,category},49+index,COVER_POOLS[category].indexOf(cover));return {location,country:"India",category,title:p.title,description:p.description,price,amenities:p.amenities,houseRules:p.houseRules,isDemo:true,owner:owner._id,photos:p.images,fullCover:cover}});
 const existingByTitle=new Map(existing.map(s=>[s.title,s]));const occupied=new Set(existing.map(s=>s.image.filename)),newTitles=new Set(expected.map(x=>x.title));if(newTitles.size!==12)throw Error("Duplicate plan names");
 const pending=expected.filter(p=>{const prev=existingByTitle.get(p.title);if(prev){if(prev.location!==p.location||prev.image.filename!==p.photos[0].filename)throw Error("Existing title conflict");return false}if(occupied.has(p.photos[0].filename))throw Error("Reused cover");occupied.add(p.photos[0].filename);return true;});
 for(const row of pending)for(const im of row.photos){const source=path.join(fixtures,String(im.assetIndex).padStart(2,"0")+".jpg");if(!fs.existsSync(source)||fs.statSync(source).size<10000)throw Error("Missing photo "+im.filename);}
 const backup=path.join(root,".local","south-catalog-backup-"+Date.now()+".json");fs.writeFileSync(backup,JSON.stringify(existing,null,2));
 for(const row of pending){const images=row.photos.map(im=>{fs.copyFileSync(path.join(fixtures,String(im.assetIndex).padStart(2,"0")+".jpg"),path.join(uploads,im.filename));return {filename:im.filename,url:"/preview-uploads/"+im.filename};});const {photos,fullCover,...fields}=row;await Listing.create({...fields,images,image:images[0]});}
 const all=await Listing.find(filter).lean(),hashes=all.map(s=>crypto.createHash("sha256").update(fs.readFileSync(path.join(uploads,s.image.filename))).digest("hex"));
 if(all.length!==61||new Set(hashes).size!==61||all.some(s=>s.images.length!==6)||new Set(all.map(s=>s.title)).size!==61)throw Error("New catalog verification failed");
 const cities=Object.fromEntries([...new Set(plan.map(x=>x[0]))].map(city=>[city,all.filter(s=>s.location===city).map(s=>({title:s.title,price:s.price,category:s.category,cover:s.image.filename,id:String(s._id)}))]));
 console.log(JSON.stringify({added:pending.length,total:all.length,uniqueCovers:61,sixPhotoGalleries:61,cities},null,2));await mongoose.disconnect();
})().catch(async e=>{console.error(e.message);await mongoose.disconnect();process.exitCode=1});