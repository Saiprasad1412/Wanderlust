const Booking = require("../models/booking"); const {policy,CHECK_IN_OFFSET}=require("../utils/cancellationPolicy"); const {unavailableStay}=require("../utils/publicErrors"); const ExpressError=require("../utils/ExpressError");
const Listing = require("../models/listing");
const nodemailer = require("nodemailer"); const {prefillRoomGuests}=require("../utils/guestCapacity");

module.exports.checkout = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.listingId || req.params.id);
    if (!listing||listing.archivedDemo) {
      throw unavailableStay();
    }
    res.render("bookings/checkout", { listing, error: null, testMode: process.env.RAZORPAY_LIVE !== "true", paymentConfigured: Boolean(gateway())&&liveBookingAllowed(listing),liveBookingBlocked:!liveBookingAllowed(listing), prefill: {startDate: typeof req.query.startDate === "string" && /^\d{4}-\d\d-\d\d$/.test(req.query.startDate) ? req.query.startDate : "", endDate: typeof req.query.endDate === "string" && /^\d{4}-\d\d-\d\d$/.test(req.query.endDate) ? req.query.endDate : "", ...prefillRoomGuests(req.query.adults,req.query.children,req.query.rooms)} });
  } catch (err) {
    return next(err);

  }
};

const Razorpay = require("razorpay"); const {createHash}=require("node:crypto");
const { validSignature, quote, matches } = require("../utils/payments");

function liveBookingAllowed(listing){return process.env.RAZORPAY_LIVE!=="true"||(!listing.isDemo&&listing.liveBookable===true)}
function gateway() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  const live = process.env.RAZORPAY_LIVE === "true";
  if (!key_id?.startsWith(live ? "rzp_live_" : "rzp_test_") || !key_secret ||
      !process.env.RAZORPAY_WEBHOOK_SECRET) return null;
  return new Razorpay({ key_id, key_secret });
}

const unavailable = res => res.status(503).json({ error: "Payments are unavailable. Please try later." });

module.exports.createBooking = async (req, res) => {
  const api = gateway();
  if (!api) return unavailable(res);
  const body = req.body || {};
  if (typeof body.listingId !== "string" || !/^[a-f0-9]{24}$/i.test(body.listingId))
    return res.status(400).json({ error: "Invalid listing." });
  try {
    const listing = await Listing.findById(body.listingId);
    if (!listing||listing.archivedDemo) return res.status(404).json({ error: "Listing no longer available." }); if(!liveBookingAllowed(listing))return res.status(409).json({error:"This stay is not verified for live booking. No payment was taken."});
    let details;
    try { details = quote(body, listing.price); }
    catch(error) { return res.status(400).json({ error: error.message || "Check dates and guest counts." }); }
    if (body.expectedAmount !== String(details.amount))
      return res.status(409).json({ error: "Price changed. Refresh and review the new total." });
    const testMode=process.env.RAZORPAY_LIVE!=="true";
    const checkoutKey=createHash("sha256").update(JSON.stringify([String(req.user._id),String(listing._id),details.startDate,details.endDate,details.rooms,details.guests,testMode])).digest("hex");
    await Booking.init();
    let booking, created=false;
    try {
      booking=await Booking.create({...details,user:req.user._id,listing:listing._id,listingTitle:listing.title,testMode,checkoutKey});
      created=true;
    } catch(error) {
      if(error.code!==11000)throw error;
      booking=await Booking.findOne({checkoutKey}); if(!booking)throw error;
    }
    if (!created) {
      if(booking.status==="confirmed")return res.json({redirect:"/bookings/confirmation/"+booking._id});
      if(booking.amount!==details.amount)return res.status(409).json({error:"An existing checkout uses a different price. Check My Bookings before retrying."});
      if(!booking.orderId)return res.status(202).json({error:"Payment setup is still pending. No new order was created. Check My Bookings before retrying."});
    } else {
      // Persist the unique claim before calling the gateway. An ambiguous gateway failure
      // must not cause a second order for the same booking intent.
      const order=await api.orders.create({amount:details.amount,currency:"INR",receipt:String(booking._id)});
      if(!order.id||Number(order.amount)!==details.amount||order.currency!=="INR")return unavailable(res);
      booking.orderId=order.id;
      await booking.save();
    }
    return res.json({key:process.env.RAZORPAY_KEY_ID,order_id:booking.orderId,amount:booking.amount,
      currency:"INR",name:booking.testMode?"WanderLust TEST":"WanderLust",prefill:{name:booking.fullName,email:req.user.email}});
  } catch { return unavailable(res); }
};

async function notify(booking) {
  const { EMAIL_USER: user, EMAIL_PASS: pass } = process.env;
  if (!user || !pass) return;
  await booking.populate("user", "email");
  const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  await transport.sendMail({ from: user, to: booking.user.email,
    subject: booking.testMode ? "WanderLust test booking (simulation only)" : "WanderLust booking confirmed",
    text: [booking.testMode ? "TEST ONLY. No real reservation." : "Your booking is confirmed.",
      booking.listingTitle, (booking.rooms||1)+" room(s), "+booking.guests.adults+" adults, "+booking.guests.children+" children", booking.startDate.toISOString().slice(0,10) + " to " + booking.endDate.toISOString().slice(0,10),
      "INR " + booking.totalPrice, "Payment reference " + booking.paymentId].join("\n") });
}

// Both delivery paths compete for the same atomic transition. Retries cannot revive cancellations.
async function settle(booking, paymentId) {
  const api = gateway();
  if (!api || booking.testMode !== (process.env.RAZORPAY_LIVE !== "true")) throw Error("Mode mismatch");
  const payment = await api.payments.fetch(paymentId);
  if (payment.id !== paymentId || !matches(booking, payment)) return "unverified";
  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, orderId: booking.orderId, status: "pending", amount: payment.amount },
    { $set: { status: "confirmed", paymentId, paidAt: new Date(), paymentMethod: payment.method } },
    { new: true });
  if (updated) {
    await notify(updated).catch(() => console.warn("Booking email failed", String(updated._id)));
    return "confirmed";
  }
  const current = await Booking.findById(booking._id);
  return current?.paymentId === paymentId ? current.status : "unverified";
}

module.exports.verify = async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: id, razorpay_signature: sig } = req.body || {};
  if (typeof orderId !== "string" || typeof id !== "string" || !/^pay_[a-zA-Z0-9]+$/.test(id))
    return res.sendStatus(400);
  try {
    const booking = await Booking.findOne({ orderId, user: req.user._id });
    if (!booking || !validSignature(booking.orderId + "|" + id, sig, process.env.RAZORPAY_KEY_SECRET))
      return res.sendStatus(403);
    const status = await settle(booking, id);
    if (status !== "confirmed") return res.status(202).json({ status });
    res.json({ redirect: "/bookings/confirmation/" + booking._id });
  } catch { return res.sendStatus(503); }
};

module.exports.webhook = async (req, res) => {
  if (!Buffer.isBuffer(req.body) || !validSignature(req.body, req.get("X-Razorpay-Signature"),
      process.env.RAZORPAY_WEBHOOK_SECRET)) return res.sendStatus(400);
  let event;
  try { event = JSON.parse(req.body); } catch { return res.sendStatus(400); }
  if (event?.event !== "payment.captured") return res.sendStatus(204);
  const p = event.payload?.payment?.entity;
  if (typeof p?.order_id !== "string" || typeof p.id !== "string" || !/^pay_[a-zA-Z0-9]+$/.test(p.id))
    return res.sendStatus(204);
  try {
    const booking = await Booking.findOne({ orderId: p.order_id });
    if (!booking) return res.sendStatus(204); // unrelated merchant orders
    const status = await settle(booking, p.id);
    return res.sendStatus(status === "unverified" ? 503 : 204);
  } catch { return res.sendStatus(503); }
};

module.exports.confirmbooking = async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.bookingId, user: req.user._id, status: "confirmed" });
  if (!booking){if(req.get("accept")?.includes("text/html"))throw new ExpressError(404,"This booking is not available in your account.");return res.sendStatus(404);}
  res.render("bookings/confirmation", { booking });
};

module.exports.cancelBooking = async (req, res) => {
  const now=new Date();
  const current=await Booking.findOne({_id:req.params.id,user:req.user._id});
  if(current?.status==="cancelled"){req.flash("success","This booking is already cancelled.");return res.redirect("/listing/mybookings");}
  if(!current||!policy(current,now).eligible){req.flash("error","This booking cannot be cancelled. Cancellation closes at 2:00 PM IST on check-in day.");return res.redirect("/listing/mybookings");}
  const booking=await Booking.findOneAndUpdate({_id:current._id,user:req.user._id,
    startDate:{$gt:new Date(+now-CHECK_IN_OFFSET)},
    $or:[{status:"confirmed"},{orderId:{$exists:false},checkoutKey:{$exists:false},status:"pending"}]
  },{$set:{status:"cancelled",cancelledAt:now},$unset:{checkoutKey:1}});
  if(booking)req.flash("success",booking.testMode?"Test booking cancelled. No real charge or refund.":"Booking cancelled. No automatic refund was issued.");
  else req.flash("error","Booking status changed. Please check My Bookings.");
  res.redirect("/listing/mybookings");
};
