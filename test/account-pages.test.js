const test=require("node:test"),assert=require("node:assert/strict"),ejs=require("ejs"),path=require("path");
const locals={layout(){},block(){},escapeFn:x=>x,currUser:{wishlist:["stay"]}},render=(file,data)=>ejs.renderFile(path.resolve(__dirname,"../views/"+file),{...locals,...data});
test("booking history shows real dates, guests, amounts and test-mode/verification statuses",async()=>{
 const base={_id:"booking",listing:{_id:"stay",title:"Example Suite",location:"Hyderabad",country:"India",image:{url:"/example.png"}},startDateFormatted:"01 Jan 2090",endDateFormatted:"02 Jan 2090",startDate:new Date("2090-01-01"),endDate:new Date("2090-01-02"),rooms:2,guests:{adults:4,children:2},totalPrice:8000};
 const html=await render("user/myBookings.ejs",{cancellationPolicy:require("../utils/cancellationPolicy").policy,myBookings:[{...base,status:"confirmed",paymentId:"pay_test",testMode:true},{...base,_id:"previous",status:"pending",listing:null,listingTitle:"Legacy listing"}]});
 assert.match(html,/Test booking/);assert.match(html,/Payment unverified/);assert.match(html,/2 rooms/);assert.match(html,/4 adults/);assert.match(html,/\/bookings\/confirmation\/booking/);assert.match(html,/\/bookings\/booking\?_method=DELETE/);
 const past=await render("user/myBookings.ejs",{cancellationPolicy:require("../utils/cancellationPolicy").policy,myBookings:[{...base,_id:"past",startDate:new Date("2000-01-01"),endDate:new Date("2000-01-02"),status:"confirmed",paymentId:"pay_past",testMode:true}]});
 assert.match(past,/Completed/);assert.match(past,/Cancellation window closed/);assert.doesNotMatch(past,/cancelModal-past/);
 const empty=await render("user/myBookings.ejs",{cancellationPolicy:require("../utils/cancellationPolicy").policy,myBookings:[]});assert.match(empty,/Your next trip starts here/);assert(!empty.includes('class="account-trip-card"'));
});
test("review history displays actual property, rating and comment; empty history has an honest CTA",async()=>{
 const html=await render("user/myReviews.ejs",{myReviews:[{rating:5,comment:"An actual test comment",created_at:new Date(),listingId:{_id:"stay",title:"Test stay",location:"Hyderabad",country:"India",image:{url:"/example.png"}}}]});
 assert.match(html,/An actual test comment/);assert.match(html,/5 \/ 5/);assert.match(html,/\/listing\/stay#guest-reviews/);
 const empty=await render("user/myReviews.ejs",{myReviews:[]});assert.match(empty,/Your experience matters/);
});
test("wishlist preserves AJAX remove controls, empty state and sample disclosures",async()=>{
 const listing={_id:"stay",title:"Saved stay",location:"Hyderabad",country:"India",price:2500,image:{url:"/example.png"},ratingCount:5,ratingAverage:4.6,ratingSampleCount:5};
 const html=await render("listings/wishlist.ejs",{listings:[listing]});
 assert.match(html,/data-wishlist-intent="remove"/);assert.match(html,/1 saved stay/);assert.match(html,/data-saved-id="stay"/);assert.match(html,/Sample/);
 const empty=await render("listings/wishlist.ejs",{listings:[]});assert.match(empty,/0 saved stays/);assert.match(empty,/Save somewhere special/);
});
test("information pages provide support actions without a fabricated email address",async()=>{
 const contact=await render("listings/contact.ejs",{supportEmail:""});assert.match(contact,/Copy feedback/);assert(!contact.includes("support@wanderlust.com"));
 const about=await render("listings/about.ejs",{});assert.match(about,/Frequently asked questions/);assert.match(about,/id="faq"/);assert.match(about,/Demo stays are illustrative/);
});