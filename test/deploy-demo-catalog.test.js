const test=require("node:test"),assert=require("node:assert/strict"),crypto=require("node:crypto");
test("portable portfolio catalog contains all 61 stays, 84 verified assets and 274 sample reviews",()=>{const {validate}=require("../init/import-demo-catalog.cjs");assert.deepEqual(validate(),{listings:61,assets:84,sampleReviews:274})});
test("demo import is dry-run by default, repeatable and preserves unrelated data",{
 skip:!process.env.TEST_MONGO_URL
},async t=>{
 const mongoose=require("mongoose"),Listing=require("../models/listing"),Review=require("../models/review"),User=require("../models/user"),{importCatalog}=require("../init/import-demo-catalog.cjs");
 const dbName="wanderlust_test_"+crypto.randomUUID().replaceAll("-","");
 await mongoose.connect(process.env.TEST_MONGO_URL,{dbName});t.after(async()=>{if(mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();await mongoose.disconnect()});
 const owner=await User.create({email:"unrelated@example.invalid",username:"Unrelated test owner"});
 const original=await Listing.create({title:"Keep this property",description:"Test",price:1000,location:"Hyderabad",country:"India",owner:owner._id});
 const dry=await importCatalog();assert.equal(dry.toImport,61);assert.equal(await Listing.countDocuments(),1);
 const result=await importCatalog(true);assert.equal(result.toImport,61);assert.equal(await Listing.countDocuments(),62);assert.equal(await Review.countDocuments({isSample:true}),274);
 const one=await Listing.findOne({isDemo:true});assert.equal(one.images.length,6);assert.match(one.image.url,/^\/demo-stays\//);assert.equal(one.liveBookable,false);
 const second=await importCatalog(true);assert.equal(second.toImport,0);assert.equal(second.alreadyComplete,true);assert.equal(await Listing.countDocuments(),62);assert.equal(await Review.countDocuments({isSample:true}),274);assert.equal((await Listing.findById(original._id)).title,"Keep this property");
});
test("Render startup gate imports the labeled demo catalog before readiness",{
 skip:!process.env.TEST_MONGO_URL
},async t=>{
 const mongoose=require("mongoose"),{spawn}=require("node:child_process"),dbName="wanderlust_test_"+crypto.randomUUID().replaceAll("-","");
 const mongo=new URL(process.env.TEST_MONGO_URL);mongo.pathname="/"+dbName;
 await mongoose.connect(process.env.TEST_MONGO_URL,{dbName});
 t.after(async()=>{if(mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();await mongoose.disconnect()});
 const child=spawn(process.execPath,["-e",'const m=require("mongoose"),app=require("./app");const server=app.listen(0,"127.0.0.1",async()=>{try{const u="http://127.0.0.1:"+server.address().port+"/healthz";let ready=false;for(let i=0;i<100;i++){const r=await fetch(u);if(r.status===200){ready=true;break}await new Promise(r=>setTimeout(r,100))}if(!ready)throw new Error("not ready");const [stays,reviews]=await Promise.all([m.model("Listing").countDocuments({isDemo:true}),m.model("Review").countDocuments({isSample:true})]);if(stays!==61||reviews!==274)throw new Error("wrong counts");console.log("Startup import verified");process.exit(0)}catch(e){console.error(e.message);process.exit(1)}})'],{cwd:require("node:path").resolve(__dirname,".."),env:{...process.env,ATLAS_URL:mongo.toString(),SECRET:"isolated-startup-test",NODE_ENV:"production",VERCEL_ENV:"",WANDERLUST_DEMO_IMPORT:"APPLY_LABELED_DEMO_ONLY",RAZORPAY_LIVE:"false"},stdio:["ignore","pipe","pipe"]});
 let output="";child.stdout.on("data",d=>output+=d);child.stderr.on("data",d=>output+=d);t.after(()=>child.kill());const [code]=await require("node:events").once(child,"exit");assert.equal(code,0,output);assert.match(output,/Startup import verified/);
});
test("legacy archive affects only exact seed signatures, preserves other records and hides archived stays",{
 skip:!process.env.TEST_MONGO_URL
},async t=>{
 const mongoose=require("mongoose"),Listing=require("../models/listing"),Booking=require("../models/booking"),{signatureFilter,archiveLegacyDemo}=require("../init/archive-legacy-demo.cjs"),{buildSearch}=require("../utils/staySearch");
 const dbName="wanderlust_test_"+crypto.randomUUID().replaceAll("-","");await mongoose.connect(process.env.TEST_MONGO_URL,{dbName});t.after(async()=>{if(mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();await mongoose.disconnect()});
 const signature=signatureFilter(),fields={...signature.$or[0],owner:signature.owner,country:"India",price:3000};
 const original=await Listing.create(fields),differentDescription=await Listing.create({...fields,description:"Host-written property description"}),differentOwner=await Listing.create({...fields,owner:new mongoose.Types.ObjectId()});
 const booking=await Booking.create({listing:original._id,user:new mongoose.Types.ObjectId(),status:"confirmed"});
 const first=await archiveLegacyDemo();assert.deepEqual(first,{matched:1,archived:1,active:2});
 assert.equal((await Listing.findById(original._id)).archivedDemo,true);assert.equal((await Listing.findById(differentDescription._id)).archivedDemo,false);assert.equal((await Listing.findById(differentOwner._id)).archivedDemo,false);assert.equal(await Listing.countDocuments(),3);assert.ok(await Booking.findById(booking._id));
 assert.equal(await Listing.countDocuments(buildSearch({}).filter),2);
 assert.deepEqual(await archiveLegacyDemo(),{matched:0,archived:0,active:2});
});