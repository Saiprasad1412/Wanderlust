const Listing = require("../models/listing.js");
const Review = require("../models/review.js"); const mongoose=require("mongoose"),reviewPages=require("../utils/reviewPages"),ExpressError=require("../utils/ExpressError");

module.exports.createReview = async (req, res) => {
  const { id } = req.params; // id of the listing being reviewed
  const listing = await Listing.findById(id);

  if(!listing)throw new ExpressError(404,"Listing not found"); const newReview = new Review({
    rating: req.body.review.rating,
    comment: req.body.review.comment,
    author: req.user._id,
    listingId: listing._id 
  });

  listing.reviews.push(newReview);
  await newReview.save();
  await listing.save();

  req.flash("success", "Review added!");
  res.redirect(`/listing/${id}`);
};
module.exports.getReviews = async (req,res)=>{
 const id=req.params.id;if(!mongoose.isValidObjectId(id)||!await Listing.exists({_id:id}))return res.status(404).json({error:"Stay not found"});
 const result=await reviewPages.readPage(new mongoose.Types.ObjectId(id),req.query);
 res.set("Cache-Control","private, no-store").json({...result,reviews:result.reviews.map(r=>({id:String(r._id),rating:r.rating,comment:r.comment,date:r.created_at,isSample:!!r.isSample,author:r.author?.username||"Former member",canDelete:!!(!r.isSample&&req.user&&r.author&&String(r.author._id)===String(req.user._id))}))});
};
module.exports.deleteReview = async (req, res) => {
 const {id,reviewId}=req.params;
 const removed=await Review.findOneAndDelete({_id:reviewId,listingId:id,author:req.user._id,isSample:{$ne:true}});
 if(!removed)throw new ExpressError(404,"Review not found");
 await Listing.findByIdAndUpdate(id,{$pull:{reviews:reviewId}});
 req.flash("success","Review deleted successfully!");
 res.redirect(req.body?.returnTo==="myreviews"?"/listing/myreviews":"/listing/"+id);
};