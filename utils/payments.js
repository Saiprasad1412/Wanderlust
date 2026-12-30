const crypto = require("node:crypto"); const {validRoomGuests}=require("./guestCapacity");

function validSignature(data, signature, secret) {
  if (!secret || typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = crypto.createHmac("sha256", secret).update(data).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

function quote(body, price, now = new Date()) {
  const invalid = () => { throw new RangeError("Check dates, guest counts and name. Optional extras are not supported."); };
  function date(value) {
    if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d$/.test(value)) invalid();
    const d = new Date(value);
    if (!Number.isFinite(+d) || d.toISOString().slice(0,10) !== value) invalid();
    return d;
  }
  function count(value, min) {
    if (!["number","string"].includes(typeof value) || !/^\d+$/.test(value) ||
        !Number.isSafeInteger(+value) || +value < min) invalid();
    return +value;
  }
  const startDate = date(body.startDate), endDate = date(body.endDate);
  const today = new Date(+now + 330 * 60000).toISOString().slice(0,10); // Indian calendar day
  const nights = (endDate - startDate) / 86400000;
  if (body.startDate < today || nights < 1) invalid();
  const guests = { adults: count(body.adults, 1), children: count(body.children || 0, 0) };
  const rooms=count(body.rooms??1,1); if(!validRoomGuests(guests.adults,guests.children,rooms))throw new RangeError("Each room requires an adult and accommodates up to four adults, or three adults and two children. Check rooms and guests.");
  const addons = [].concat(body.addons ?? []);
  if (addons.length) invalid();
  const fullName = typeof body.fullName === "string" && body.fullName.trim();
  if (!fullName || fullName.length > 150) invalid();
  const rate = Math.round(price * 100);
  const amount = nights * rate * rooms;
  if (rate <= 0 || !Number.isSafeInteger(amount)) invalid();
  return { startDate, endDate, guests, rooms, addons, fullName, amount, totalPrice: amount / 100 };
}

function matches(booking, payment) {
  return payment.order_id === booking.orderId && payment.currency === "INR" &&
    payment.amount === booking.amount && payment.status === "captured" &&
    payment.captured === true && !payment.amount_refunded && /^pay_[a-zA-Z0-9]+$/.test(payment.id);
}

module.exports = { validSignature, quote, matches };