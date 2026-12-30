/* Package ONLY the explicitly identified fictional local portfolio catalog. Never export account, booking or genuine review data. */
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),mongoose=require("mongoose");
const Listing=require("../models/listing"),Review=require("../models/review"),User=require("../models/user");
const base=path.resolve(__dirname,".."),local=path.join(base,".local","uploads"),publicDir=path.join(base,"public","demo-stays");
async function run(){
 await mongoose.connect("mongodb://127.0.0.1:27219/wanderlust_local_preview");
 const owner=await User.findOne({email:"preview-guest@example.invalid"}).select("_id");
 if(!owner)throw Error("Preview demo owner missing");
 const stays=await Listing.find({owner:owner._id,isDemo:true}).sort({_id:1}).select("title description location country category price amenities houseRules images image").lean();
 if(stays.length!==61)throw Error("Unexpected demo count");
 const samples=await Review.find({isSample:true,listingId:{$in:stays.map(s=>s._id)}}).sort({sampleKey:1}).select("listingId rating comment created_at sampleKey").lean();
 const records=stays.map((s,i)=>({id:String(s._id),demoKey:"wanderlust-portfolio-v2:"+s._id,title:s.title,description:s.description,location:s.location,country:s.country,category:s.category,price:s.price,amenities:s.amenities,houseRules:s.houseRules,photos:s.images.map(x=>x.filename),reviews:samples.filter(r=>String(r.listingId)===String(s._id)).map((r,j)=>({sampleKey:r.sampleKey,rating:r.rating,comment:r.comment,created_at:r.created_at,authorSlot:(i+j)%5}))}));
 if(records.some(r=>r.photos.length!==6||r.reviews.length<4||r.reviews.length>5)||samples.length!==274||new Set(records.map(r=>r.photos[0])).size!==61)throw Error("Unexpected catalog shape");
 const names=[...new Set(records.flatMap(r=>r.photos))].sort(),assets={};
 for(const name of names){if(!/^demo-photo-\d+\.jpg$/.test(name))throw Error("Unexpected image filename");const data=fs.readFileSync(path.join(local,name));assets[name]=crypto.createHash("sha256").update(data).digest("hex")}
 if(names.length!==84)throw Error("Unexpected asset count");
 fs.mkdirSync(publicDir,{recursive:true});
 for(const name of names)fs.copyFileSync(path.join(local,name),path.join(publicDir,name));
 fs.writeFileSync(path.join(__dirname,"portfolio-demo-catalog.json"),JSON.stringify({version:1,assets,records},null,2)+"\n");
 console.log(JSON.stringify({listings:records.length,assets:names.length,sampleReviews:samples.length}));
}
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>mongoose.disconnect());