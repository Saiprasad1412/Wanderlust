/* Explicit dry-run by default. Import only the fictional portfolio catalog. Never delete or overwrite existing accounts, real properties or bookings. */
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),mongoose=require("mongoose"),Listing=require("../models/listing"),Review=require("../models/review"),User=require("../models/user");
const manifest=require("./portfolio-demo-catalog.json"),assetDir=path.resolve(__dirname,"../public/demo-stays");
const ownerEmail="portfolio-demo-host@example.invalid";
function validate(){
 if(manifest.version!==1||manifest.records.length!==61)throw Error("Unexpected catalog manifest");
 const ids=new Set(),covers=new Set(),sampleKeys=new Set();
 for(const r of manifest.records){
   if(!mongoose.isValidObjectId(r.id)||ids.has(r.id)||r.demoKey!=="wanderlust-portfolio-v2:"+r.id||r.photos.length!==6||covers.has(r.photos[0])||r.reviews.length<4||r.reviews.length>5)throw Error("Invalid demo record");
   ids.add(r.id);covers.add(r.photos[0]);
   for(const n of r.photos)if(!/^demo-photo-\d+\.jpg$/.test(n)||!manifest.assets[n])throw Error("Invalid asset reference");
   for(const review of r.reviews){if(sampleKeys.has(review.sampleKey)||!review.sampleKey.startsWith("portfolio-sample-v1:"+r.id+":")||!Number.isInteger(review.rating)||review.rating<1||review.rating>5||review.authorSlot<0||review.authorSlot>4)throw Error("Invalid sample review");sampleKeys.add(review.sampleKey)}
 }
 if(sampleKeys.size!==274||Object.keys(manifest.assets).length!==84)throw Error("Unexpected asset count");
 for(const [name,hash] of Object.entries(manifest.assets)){if(!/^demo-photo-\d+\.jpg$/.test(name)||crypto.createHash("sha256").update(fs.readFileSync(path.join(assetDir,name))).digest("hex")!==hash)throw Error("Asset missing or changed: "+name)}
 return {listings:ids.size,assets:Object.keys(manifest.assets).length,sampleReviews:sampleKeys.size};
}
async function importCatalog(apply=false){
 const totals=validate(),ids=manifest.records.map(r=>new mongoose.Types.ObjectId(r.id)),existing=await Listing.find({_id:{$in:ids}}).select("_id isDemo demoKey owner reviews").lean();
 const existingOwner=await User.findOne({email:ownerEmail}).select("_id").lean();
 const conflicts=existing.filter(r=>!r.isDemo||r.demoKey!=="wanderlust-portfolio-v2:"+r._id||!existingOwner||String(r.owner)!==String(existingOwner._id));
 const sampleCollisions=await Review.find({sampleKey:{$in:manifest.records.flatMap(r=>r.reviews.map(s=>s.sampleKey))}}).select("sampleKey listingId isSample").lean();
 const reviewConflicts=sampleCollisions.filter(r=>!r.isSample||!r.sampleKey.startsWith("portfolio-sample-v1:"+r.listingId+":"));
 if(conflicts.length||reviewConflicts.length)throw Error("Existing listing/review IDs conflict. Nothing was imported.");
 const identities=[{email:ownerEmail,username:"WanderLust Demo Host"},...Array.from({length:5},(_,i)=>({email:"portfolio-demo-guest-"+i+"@example.invalid",username:"Sample guest "+String.fromCharCode(65+i)}))];for(const identity of identities){const collision=await User.findOne({username:identity.username,email:{$ne:identity.email}}).select("_id");if(collision)throw Error("Demo account name conflicts. Nothing was imported.");} if(!apply)return {...totals,existing:existing.length,toImport:totals.listings-existing.length,applied:false};
 // A fully imported catalog need not perform hundreds of remote no-op updates on every cold start.
 const byStay=new Map(existing.map(r=>[String(r._id),new Set((r.reviews||[]).map(String))]));
 const bySample=new Map(sampleCollisions.map(r=>[r.sampleKey,r]));
 if(existing.length===totals.listings&&sampleCollisions.length===totals.sampleReviews&&manifest.records.every(r=>r.reviews.every(s=>{const row=bySample.get(s.sampleKey);return row&&String(row.listingId)===r.id&&byStay.get(r.id)?.has(String(row._id));})))return {...totals,existing:existing.length,toImport:0,applied:true,alreadyComplete:true};
 await Promise.all([Listing.init(),Review.init(),User.init()]);
 const owner=existingOwner||await User.create({email:ownerEmail,username:"WanderLust Demo Host"}),authors=[];
 for(let i=0;i<5;i++)authors.push(await User.findOneAndUpdate({email:"portfolio-demo-guest-"+i+"@example.invalid"},{$setOnInsert:{email:"portfolio-demo-guest-"+i+"@example.invalid",username:"Sample guest "+String.fromCharCode(65+i)}},{upsert:true,new:true}));
 for(const r of manifest.records){
   const {id,photos,reviews,...fields}=r,images=photos.map(filename=>({filename,url:"/demo-stays/"+filename}));
   const stay=await Listing.findOneAndUpdate({_id:id,isDemo:true,demoKey:r.demoKey,owner:owner._id},{$setOnInsert:{...fields,isDemo:true,liveBookable:false,image:images[0],images,owner:owner._id}},{upsert:true,new:true,runValidators:true});
   const reviewIds=[];
   for(const review of reviews){const {authorSlot,...data}=review;const row=await Review.findOneAndUpdate({sampleKey:data.sampleKey,listingId:stay._id,isSample:true},{$setOnInsert:{...data,isSample:true,listingId:stay._id,author:authors[authorSlot]._id}},{upsert:true,new:true,runValidators:true});reviewIds.push(row._id)}
   await Listing.updateOne({_id:stay._id,isDemo:true,demoKey:r.demoKey,owner:owner._id},{$addToSet:{reviews:{$each:reviewIds}}});
 }
 return {...totals,existing:existing.length,toImport:totals.listings-existing.length,applied:true};
}
module.exports={validate,importCatalog};
if(require.main===module)(async()=>{const url=process.env.WANDERLUST_DEMO_TARGET_URL;if(!url)throw Error("Set WANDERLUST_DEMO_TARGET_URL to the explicitly approved target database.");if(process.argv.includes("--apply")&&process.env.WANDERLUST_DEMO_IMPORT!=="APPLY_LABELED_DEMO_ONLY")throw Error("Apply requires explicit demo import approval.");await mongoose.connect(url);console.log(JSON.stringify(await importCatalog(process.argv.includes("--apply"))))})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>mongoose.disconnect());