const test=require("node:test"),assert=require("node:assert/strict"),crypto=require("crypto");
test("wishlist JSON mutation is idempotent, account-scoped, validates stays and never redirects",{
 skip:!process.env.TEST_MONGO_URL
},async t=>{
 const mongoose=require("mongoose"),express=require("express"),User=require("../models/user"),Listing=require("../models/listing");
 const dbName="wanderlust_test_"+crypto.randomUUID().replaceAll("-","");
 await mongoose.connect(process.env.TEST_MONGO_URL,{dbName});t.after(async()=>{if(mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();await mongoose.disconnect()});
 const users=await User.create([{email:"a@example.invalid",username:"test_a"},{email:"b@example.invalid",username:"test_b"}]);
 const stay=await Listing.create({title:"Wishlist test",country:"India",location:"Hyderabad",description:"test",price:2000,owner:users[0]._id,image:{url:"/sample.png"}});
 const app=express();app.use((req,res,next)=>{req.user=req.get("test-user")==="none"?null:users[req.get("test-user")==="b"?1:0];req.isAuthenticated=()=>!!req.user;req.flash=()=>{};next()});app.use("/wishlist",require("../routes/wishlist"));
 const server=app.listen(0,"127.0.0.1");t.after(()=>server.close());await require("events").once(server,"listening");
 const base="http://127.0.0.1:"+server.address().port+"/wishlist/";
 const change=(method,id=stay.id,user="a")=>fetch(base+id,{method,headers:{Accept:"application/json","test-user":user},redirect:"manual"});
 let r=await change("POST");assert.equal(r.status,200);assert.deepEqual(await r.json(),{listingId:stay.id,saved:true,count:1});
 r=await change("POST");assert.equal((await r.json()).count,1);
 assert.equal((await User.findById(users[1]._id)).wishlist.length,0);
 r=await change("DELETE");assert.equal(r.status,200);assert.deepEqual(await r.json(),{listingId:stay.id,saved:false,count:0});
 assert.equal((await change("POST","invalid")).status,400);assert.equal((await change("POST",new mongoose.Types.ObjectId().toString())).status,404);assert.equal((await change("POST",stay.id,"none")).status,401);
});