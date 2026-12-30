const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const Booking = require("../models/booking.js");
const ExpressError = require("../utils/ExpressError.js");

const addRatings = require("../utils/addRatings.js");

const {buildSearch,PAGE_SIZE,cleanText,escapeRegex}=require("../utils/staySearch");
const {areaCoordinates}=require("../utils/areaCoordinates");
const {listingPhotos,uploadedPhotos,galleryRevision,editGallery}=require("../utils/listingPhotos");
const localUploads=process.env.LOCAL_PREVIEW==="1"&&process.env.ATLAS_URL?.startsWith("mongodb://127.0.0.1:27219/");

module.exports.listing = async (req, res) => {
  const {filter,query,page:requested,sortSpec}=buildSearch(req.query);
  const total=await Listing.countDocuments(filter);
  const pages=Math.max(1,Math.ceil(total/PAGE_SIZE)),page=Math.min(requested,pages);
  let allListings;
  if(query.sort==="rating"){
    allListings=await Listing.aggregate([
      {$match:filter},
      {$lookup:{from:"reviews",localField:"reviews",foreignField:"_id",as:"ratingDocs",pipeline:[{$project:{rating:1}}]}},
      {$addFields:{ratingAverage:{$ifNull:[{$avg:"$ratingDocs.rating"},0]},ratingCount:{$size:"$ratingDocs"}}},
      {$sort:{ratingAverage:-1,ratingCount:-1,_id:1}},{$skip:(page-1)*PAGE_SIZE},{$limit:PAGE_SIZE},
      {$project:{ratingDocs:0,reviews:0}}
    ]);
  } else {
    allListings=await Listing.find(filter).sort(sortSpec).skip((page-1)*PAGE_SIZE).limit(PAGE_SIZE).populate("reviews","rating").lean();
    allListings.forEach(addRatings);
  }
  allListings.forEach(stay=>{stay.area=areaCoordinates(stay)});
  res.render("listings/listing.ejs",{allListings,query,total,page,pages,pageSize:PAGE_SIZE,mapOpen:req.query.view==="map"});
};

module.exports.create = async (req, res) => {
  res.render("./listings/new.ejs");
}

module.exports.addListing = async (req, res) => {
  if (!req.files?.length) throw new ExpressError(400, "Upload at least one property photo."); const photos=uploadedPhotos(req.files,localUploads);
  const { category, image, images, ...fields } = req.body;
  const newListing = new Listing({ ...fields, category: category || undefined });
  newListing.owner = req.user._id;
  newListing.image=photos[0]; newListing.images=photos;
  await newListing.save();
  req.flash("success", "New Listing Created!");
  res.redirect("/listing");
}

module.exports.show = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id)
    .populate({ path: "reviews", populate: { path: "author" } })
    .populate("owner");
  if (!listing) {
    req.flash("error", "Listing you requested for doesn't exist!");
    return res.redirect("/listing");
  }
  const backUrl=typeof req.query.from==="string"&&(/^\/listing(?:\?|$)/.test(req.query.from))&&!/[\r\n\\]/.test(req.query.from)?req.query.from:"/listing";res.render("./listings/show.ejs", { listing, photos:listingPhotos(listing), area: areaCoordinates(listing), backUrl });
}

module.exports.edit = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing you requested for doesn't exist!");
    return res.redirect("/listing");
  }
  const photos=listingPhotos(listing);res.render("./listings/edit.ejs", { listing, photos, photoRevision:galleryRevision(photos) });
}

module.exports.update = async (req, res) => {
  const { id } = req.params;
  const { category, image, images, ...fields } = req.body.listing;
  const existing=await Listing.findOne({_id:id,owner:req.user._id});
  if(!existing)throw new ExpressError(404,"Listing not found");
  if(req.body.photoOrder!==undefined||req.files?.length){
    let photos;
    try{photos=editGallery(listingPhotos(existing),uploadedPhotos(req.files||[],localUploads),req.body.photoOrder,req.body.photoRevision,req.body.coverNew);}
    catch(error){throw new ExpressError(400,error.message);}
    fields.images=photos;fields.image=photos[0];
  }
  const update = { $set: fields };
  if (category) update.$set.category = category;
  if (category === "") update.$unset = { category: "" };
  const listing = await Listing.findOneAndUpdate({_id:id,owner:req.user._id}, update, {runValidators:true});
  if (!listing) throw new ExpressError(404, "Listing not found");
  req.flash("success", "Listing Updated Successfully!");
  res.redirect(`/listing/${id}`);
}

module.exports.delete = async (req, res) => {
  const { id } = req.params;
  await Listing.findByIdAndDelete(id);
  req.flash("success", "Listing Deleted Sucessfully!");
  res.redirect("/listing");
}


module.exports.suggestions = async (req,res) => {
  const q=cleanText(req.query.q);
  if(q.length<2)return res.json([]);
  try{
    const {filter}=buildSearch({search:q});
    const results=await Listing.find(filter).select("_id title location country category price").limit(18).lean();
    const destinations=new Map();
    for(const stay of results){
      const place=[stay.location,stay.country].filter(Boolean).join(", ");
      if(!destinations.has(place)) destinations.set(place,{type:"destination",title:place,search:stay.location,subtitle:"Explore stays in this destination"});
    }
    const properties=results.slice(0,5).map(stay=>({type:"property",_id:stay._id,title:stay.title,location:stay.location,subtitle:[stay.location,stay.country].filter(Boolean).join(", ")}));
    res.json([...destinations.values()].slice(0,5).concat(properties));
  }catch(err){console.error("Suggestion lookup failed");res.status(500).json([])}
};

module.exports.myListings = async (req, res) => {
  const listings = await Listing.find({ owner: req.user._id }).populate("reviews", "rating").lean();
  listings.forEach(addRatings);
  res.render("user/myListings", { listings });
};

module.exports.myReviews = async (req, res) => {
  const reviews = await Review.find({ author: req.user._id })
    .populate("listingId");
  res.render("user/myReviews", { myReviews: reviews });
};

module.exports.myBookings = async (req, res) => {
  const myBookings = await Booking.find({ user: req.user._id })
    .populate('listing')
    .lean();

  myBookings.forEach(booking => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    booking.startDateFormatted = new Date(booking.startDate).toLocaleDateString('en-IN', options);
    booking.endDateFormatted = new Date(booking.endDate).toLocaleDateString('en-IN', options);
  });
  res.render('user/myBookings', { myBookings });

};
