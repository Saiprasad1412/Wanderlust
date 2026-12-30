const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Listing",
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  startDate: Date,
  endDate: Date,
  guests: {
    adults: Number,
    children: Number,
  },
  rooms: {type:Number,min:1,max:5,default:1},
  addons: [String],
  fullName: String,
  paymentMethod: String,
  amount: Number, // paise, fixed when creating the order
  checkoutKey: { type: String, unique: true, sparse: true },
  orderId: { type: String, unique: true, sparse: true },
  paymentId: { type: String, unique: true, sparse: true },
  paidAt: Date, cancelledAt: Date,
  testMode: Boolean,
  listingTitle: String,
  totalPrice: Number,
  status: {
    type: String,
    default: "pending",
  },
});

module.exports = mongoose.model("Booking", bookingSchema);
