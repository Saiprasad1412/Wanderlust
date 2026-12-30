const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { quote, matches, validSignature } = require("../utils/payments");
const sign = (data, secret) => crypto.createHmac("sha256", secret).update(data).digest("hex");
const stay = { startDate: "2090-01-01", endDate: "2090-01-03", adults: "1",
  fullName: "Guest", addons: [], totalPrice: 1 };
const paid = { id: "pay_123", order_id: "order_123", amount: 200050, currency: "INR",
  status: "captured", captured: true, method: "upi" };

test("server pricing ignores client total and quotes fractional nightly rates without extras", () => {
  assert.equal(quote(stay, 1000.25).amount, 200050);
});
test("reject invalid calendar dates, guests and extras", () => {
  for (const patch of [{endDate: stay.startDate}, {startDate:"2090-02-30"}, {adults:0},
    {addons:["other"]}, {addons:["breakfast"]}, {addons:["pickup"]}, {addons:["pickup","pickup"]}, {startDate:"2000-01-01"}])
    assert.throws(() => quote({...stay, ...patch}, 100));
});
test("signature covers exact bytes and uses the appropriate secret", () => {
  const data = Buffer.from('{ "x": 1 }');
  const sig = sign(data, "webhook");
  assert.ok(validSignature(data, sig, "webhook"));
  assert.ok(!validSignature('{"x":1}', sig, "webhook"));
  assert.ok(!validSignature(data, sig, "api"));
  assert.ok(!validSignature(data, "invalid", "webhook"));
});
test("only matching captured INR payments qualify", () => {
  const booking = {orderId: paid.order_id, amount: paid.amount};
  assert.ok(matches(booking, paid));
  for (const patch of [{amount:1}, {order_id:"other"}, {currency:"USD"}, {captured:false},
    {status:"authorized"}, {amount_refunded:100}]) assert.ok(!matches(booking, {...paid, ...patch}));
});

test("HTTP checkout, ownership, signed recovery, duplicate callbacks and cancellation", {
  skip: !process.env.TEST_MONGO_URL && "Set TEST_MONGO_URL to a local test MongoDB"
}, async t => {
  const express = require("express");
  const mongoose = require("mongoose");
  const Booking = require("../models/booking");
  const Listing = require("../models/listing");
  const Razorpay = require("razorpay");
  const controller = require("../controllers/booking");
  Object.assign(process.env, { RAZORPAY_KEY_ID:"rzp_test_example", RAZORPAY_KEY_SECRET:"api",
    RAZORPAY_WEBHOOK_SECRET:"hook", RAZORPAY_LIVE:"false", EMAIL_USER:"", EMAIL_PASS:"" });
  const dbName = "wanderlust_test_" + crypto.randomUUID().replaceAll("-", "");
  await mongoose.connect(process.env.TEST_MONGO_URL, {dbName});
  t.after(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await Booking.init();
  let orderCalls=0; let payment = {...paid, status:"authorized", captured:false};
  t.mock.method(Razorpay.prototype, "addResources", function () {
    this.orders = {create: async options => {orderCalls++;await new Promise(r=>setTimeout(r,80));return {...options,id:paid.order_id}}};
    this.payments = {fetch: async () => payment};
  });
  const owner = new mongoose.Types.ObjectId(), other = new mongoose.Types.ObjectId();
  const listing = await Listing.create({title:"Test", price:1000.25, country:"India", location:"Test",
    description:"Test", owner, image:{url:"/example.png"}});
  const app = express();
  app.post("/bookings/webhook", express.raw({type:"application/json"}), controller.webhook);
  app.use(express.json(), (req,res,next) => {
    req.user = {_id:req.get("other") ? other : owner};
    req.isAuthenticated = () => true;
    req.flash = () => {};
    res.render = (view, data) => res.json({view, status:data.booking.status});
    next();
  });
  app.use("/bookings", require("../routes/booking"));
  const server = app.listen(0,"127.0.0.1");
  t.after(() => server.close());
  await require("events").once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/bookings/";
  const post = (path, body, headers={}) => fetch(url+path, {method:"POST",
    headers:{"content-type":"application/json", ...headers}, body:JSON.stringify(body)});
  const input = {...stay, listingId:String(listing._id), expectedAmount:"200050"};
  assert.equal((await post("checkout",{...input, expectedAmount:"1"})).status,409);
  const parallel=await Promise.all(Array.from({length:5},()=>post("checkout",input)));
  assert.ok(parallel.every(r=>[200,202].includes(r.status)));
  assert.ok(parallel.some(r=>r.status===200));
  assert.equal(orderCalls,1);
  assert.equal(await Booking.countDocuments(),1);
  const retry=await post("checkout",input);assert.equal(retry.status,200);assert.equal((await retry.json()).order_id,paid.order_id);
  assert.equal(orderCalls,1);
  const b = await Booking.findOne();
  const page = url+"confirmation/"+b.id;
  assert.equal((await fetch(page)).status,404);
  const callback = {razorpay_order_id:paid.order_id, razorpay_payment_id:paid.id,
    razorpay_signature:sign(paid.order_id+"|"+paid.id,"api")};
  assert.equal((await post("verify",callback,{other:"1"})).status,403);
  assert.equal((await post("verify",{...callback,razorpay_signature:"bad"})).status,403);
  assert.equal((await post("verify",callback)).status,202);
  payment = paid;
  const event = {event:"payment.captured",payload:{payment:{entity:paid}}};
  const hook = () => post("webhook",event,{"x-razorpay-signature":sign(JSON.stringify(event),"hook")});
  assert.equal((await post("webhook",event)).status,400);
  assert.equal((await hook()).status,204);
  assert.equal((await fetch(page)).status,200);
  assert.equal((await fetch(page,{headers:{other:"1"}})).status,404);
  assert.equal((await hook()).status,204);
  assert.ok((await (await post("verify",callback)).json()).redirect);
  assert.equal(await Booking.countDocuments({status:"confirmed", paymentId:paid.id}),1); const repeated=await post("checkout",input); assert.equal((await repeated.json()).redirect,"/bookings/confirmation/"+b.id);assert.equal(orderCalls,1);
  await fetch(url+b.id,{method:"DELETE",redirect:"manual"});
  assert.equal((await hook()).status,204);
  assert.equal((await Booking.findById(b.id)).status,"cancelled");
  const past=await Booking.create({user:owner,listing:listing._id,startDate:new Date("2000-01-01"),endDate:new Date("2000-01-02"),status:"confirmed",testMode:true,paymentId:"pay_past"});
  await fetch(url+past.id,{method:"DELETE",redirect:"manual"});
  assert.equal((await Booking.findById(past.id)).status,"confirmed");
  assert.ok((await Booking.findById(b.id)).cancelledAt);
  // Even a configured live gateway must never take money for an unverified stay.
  process.env.RAZORPAY_LIVE="true";process.env.RAZORPAY_KEY_ID="rzp_live_example";
  const before=await Booking.countDocuments();
  assert.equal((await post("checkout",input)).status,409);
  assert.equal(await Booking.countDocuments(),before);
  process.env.RAZORPAY_LIVE="false";process.env.RAZORPAY_KEY_ID="rzp_test_example";
});

test("one room allows four adults or up to three adults and two children",()=>{
 assert.deepEqual(quote({...stay,adults:"4",children:"0"},100).guests,{adults:4,children:0});
 assert.deepEqual(quote({...stay,adults:"3",children:"2"},100).guests,{adults:3,children:2});
 for(const guests of [{adults:"5",children:"0"},{adults:"4",children:"1"},{adults:"3",children:"3"},{adults:"0",children:"2"}])assert.throws(()=>quote({...stay,...guests},100));
});
test("multi-room capacity and payment total multiply by rooms and require one adult per room",()=>{
 assert.equal(quote({...stay,rooms:"2",adults:"8",children:"0"},1000).amount,400000);
 assert.equal(quote({...stay,rooms:"2",adults:"6",children:"4"},1000).rooms,2);
 assert.equal(quote({...stay,rooms:"2",adults:"7",children:"2"},1000).totalPrice,4000);
 for(const guest of [{rooms:"2",adults:"8",children:"1"},{rooms:"2",adults:"6",children:"5"},{rooms:"2",adults:"1",children:"0"},{rooms:"6",adults:"12",children:"0"}])assert.throws(()=>quote({...stay,...guest},1000));
});