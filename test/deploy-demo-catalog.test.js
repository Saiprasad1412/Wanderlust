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
 const second=await importCatalog(true);assert.equal(second.toImport,0);assert.equal(await Listing.countDocuments(),62);assert.equal(await Review.countDocuments({isSample:true}),274);assert.equal((await Listing.findById(original._id)).title,"Keep this property");
});