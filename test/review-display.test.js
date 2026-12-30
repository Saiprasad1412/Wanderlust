const test=require("node:test"),assert=require("node:assert/strict"),ejs=require("ejs"),path=require("path");
test("review summary renders real average and counts, no fabricated ratings when empty",async()=>{
 const file=path.resolve(__dirname,"../views/includes/review-score.ejs");
 const rated=await ejs.renderFile(file,{reviews:[{rating:5},{rating:4},{rating:5}]});
 assert.match(rated,/4\.7/);assert.match(rated,/3 guest reviews/);assert.match(rated,/66\.666/);
 const empty=await ejs.renderFile(file,{reviews:[]});assert.match(empty,/No guest reviews yet/);assert(!empty.includes("review-score-number"));
});
test("listing image displays compact average and count only when reviewed",async()=>{
 const file=path.resolve(__dirname,"../views/includes/stay-card.ejs");
 const listing={_id:"test",title:"Sample",image:{url:"/example.png"},location:"Hyderabad",country:"India",price:4200,ratingAverage:4.5,ratingCount:2};
 const rated=await ejs.renderFile(file,{listing,currUser:null,inResults:true});
 assert.match(rated,/<div class="stay-media">[\s\S]*stay-rating-badge[\s\S]*4\.5 out of 5 from 2 guest reviews[\s\S]*<div class="stay-content">/);
 const empty=await ejs.renderFile(file,{listing:{...listing,ratingCount:0,ratingAverage:0},currUser:null});
 assert(!empty.includes("stay-rating-badge"));
});
test("submitting actual reviews updates the rating and minimum rating filter",{
 skip:!process.env.TEST_MONGO_URL
},async t=>{
 const mongoose=require("mongoose"),crypto=require("crypto");
 const Listing=require("../models/listing"),review=require("../controllers/review"),controller=require("../controllers/listing");
 const dbName="wanderlust_test_"+crypto.randomUUID().replaceAll("-","");
 await mongoose.connect(process.env.TEST_MONGO_URL,{dbName});
 t.after(async()=>{if(mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();await mongoose.disconnect()});
 const owner=new mongoose.Types.ObjectId(),user={_id:new mongoose.Types.ObjectId()};
 const base={price:3000,country:"India",location:"Hyderabad",description:"Test",owner,image:{url:"/example.png"}};
 const [good,low,unrated]=await Listing.create([{...base,title:"Highly rated"},{...base,title:"Lower rated"},{...base,title:"Not reviewed"}]);
 for(const [stay,rating] of [[good,5],[good,4],[low,3]])await review.createReview({params:{id:stay.id},user,body:{review:{rating,comment:"Test only"}},flash(){}},{redirect(){}});
 let results;
 const list=async query=>{await controller.listing({query},{render(view,data){results=data}});return results};
 const filtered=await list({search:"Hyderabad",minRating:"4.5",sort:"rating"});
 assert.equal(filtered.total,1);assert.equal(String(filtered.allListings[0]._id),good.id);assert.equal(filtered.allListings[0].ratingAverage,4.5);assert.equal(filtered.allListings[0].ratingCount,2);
 const all=await list({search:"Hyderabad",sort:"rating"});
 assert.equal(all.total,3);assert.deepEqual(all.allListings.map(x=>x.ratingAverage),[4.5,3,0]);
});