const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const reviewSchema = new Schema({
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, required: true }, isSample:{type:Boolean,default:false},sampleKey:{type:String,unique:true,sparse:true},
    submissionKey: {type:String,unique:true,sparse:true},
    created_at: { type: Date, default: Date.now() },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    listingId: {
        type: Schema.Types.ObjectId,
        ref: "Listing",
        required: true
    }
});

reviewSchema.index({listingId:1,created_at:-1,_id:-1}); reviewSchema.index({listingId:1,rating:1,created_at:-1,_id:-1}); const Review = mongoose.model("Review", reviewSchema);
module.exports = Review;