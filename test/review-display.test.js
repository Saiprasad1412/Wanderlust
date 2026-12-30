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
 for(const [stay,rating] of [[good,5],[good,4],[low,3]])await Promise.all(Array.from({length:5},()=>review.createReview({params:{id:stay.id},user,body:{review:{rating,comment:"Test only"}},flash(){}},{redirect(){}})));
 let results;
 const list=async query=>{await controller.listing({query},{render(view,data){results=data}});return results};
 const filtered=await list({search:"Hyderabad",minRating:"4.5",sort:"rating"});
 assert.equal(filtered.total,1);assert.equal(String(filtered.allListings[0]._id),good.id);assert.equal(filtered.allListings[0].ratingAverage,4.5);assert.equal(filtered.allListings[0].ratingCount,2);
 const all=await list({search:"Hyderabad",sort:"rating"});
 assert.equal(all.total,3);assert.deepEqual(all.allListings.map(x=>x.ratingAverage),[4.5,3,0]);
});
test("large review sets are aggregated and served in bounded, filterable pages",{
 skip:!process.env.TEST_MONGO_URL
},async t=>{
 const mongoose=require("mongoose"),crypto=require("crypto"),express=require("express");
 const Listing=require("../models/listing"),Review=require("../models/review"),User=require("../models/user"),reviewPages=require("../utils/reviewPages"),controller=require("../controllers/listing"),review=require("../controllers/review");
 const dbName="wanderlust_test_"+crypto.randomUUID().replaceAll("-","");
 await mongoose.connect(process.env.TEST_MONGO_URL,{dbName});
 t.after(async()=>{if(mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();await mongoose.disconnect()});
 const owner=new mongoose.Types.ObjectId();
 const stay=await Listing.create({title:"Pagination test",price:3000,country:"India",location:"Hyderabad",description:"Test only",owner,image:{url:"/example.png"}});
 await Review.insertMany(Array.from({length:1000},(_,i)=>({listingId:stay._id,author:owner,rating:i%5+1,comment:"Test review "+i,created_at:new Date(1700000000000+i*1000)})));
 const stats=await reviewPages.summary(stay._id);
 assert.equal(stats.count,1000);assert.equal(stats.average,3);assert.equal(stats.distribution[5],200);
 const preview=await reviewPages.readPage(stay._id,{},reviewPages.PREVIEW_SIZE);
 assert.equal(preview.reviews.length,4);assert.equal(preview.reviews[0].comment,"Test review 999");
 let detail;await controller.show({params:{id:stay.id},query:{},flash(){}},{render(view,data){detail=data}});
 assert.equal(detail.reviews.length,4);assert.equal(detail.reviewSummary.count,1000);
 const summaryHtml=await ejs.renderFile(path.resolve(__dirname,"../views/includes/review-score.ejs"),{reviews:detail.reviews,reviewSummary:stats});
 assert.match(summaryHtml,/1000 guest reviews/);assert.match(summaryHtml,/3\.0/);
 const app=express();app.get("/listing/:id/reviews",review.getReviews);const server=app.listen(0,"127.0.0.1");t.after(()=>server.close());await require("events").once(server,"listening");
 const url="http://127.0.0.1:"+server.address().port+"/listing/"+stay.id+"/reviews";
 const first=await(await fetch(url+"?sort=high")).json();assert.equal(first.count,1000);assert.equal(first.reviews.length,8);assert(first.reviews.every(x=>x.rating===5));assert(!("email" in first.reviews[0]));
 const second=await(await fetch(url+"?rating=5&page=2&sort=high")).json();assert.equal(second.count,200);assert.equal(second.page,2);assert.equal(second.pages,25);assert.equal(second.reviews.length,8);assert(!first.reviews.some(a=>second.reviews.some(b=>a.id===b.id)));
 const last=await(await fetch(url+"?rating=1&page=999")).json();assert.equal(last.page,25);assert.equal(last.reviews.length,8);assert(last.reviews.every(x=>x.rating===1));
 assert.equal((await fetch(url.replace(stay.id,new mongoose.Types.ObjectId().toString()))).status,404);
 await assert.rejects(review.deleteReview({params:{id:stay.id,reviewId:first.reviews[0].id},user:{_id:new mongoose.Types.ObjectId()}},{}),e=>e.status===404);
});
test("sample seed covers each fictional stay with four or five deterministic, labeled reviews",async()=>{
 const {samplePlan}=require("../init/demo-review-seed.cjs"),stays=Array.from({length:61},(_,i)=>({_id:"stay-"+i,category:"city"})),plan=samplePlan(stays);
 assert.equal(plan.length,61);assert.equal(plan.flatMap(x=>x.entries).length,274);assert(plan.every(x=>x.entries.length>=4&&x.entries.length<=5));assert.equal(new Set(plan.flatMap(x=>x.entries.map(r=>r.sampleKey))).size,274);
 const template=path.resolve(__dirname,"../views/includes/stay-card.ejs");
 const listing={_id:"test",title:"Sample",image:{url:"/example.png"},location:"Hyderabad",country:"India",price:4200,ratingAverage:4.5,ratingCount:4,ratingSampleCount:4};
 const html=await ejs.renderFile(template,{listing,currUser:null});
 assert.match(html,/sample-rating-label/);assert.match(html,/Includes illustrative sample reviews/);
});