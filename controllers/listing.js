const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const Booking = require("../models/booking.js"); const {policy:cancellationPolicy}=require("../utils/cancellationPolicy");
const ExpressError = require("../utils/ExpressError.js"); const {safeStayReturn,unavailableStay}=require("../utils/publicErrors");

const addRatings = require("../utils/addRatings.js"); const reviewPages=require("../utils/reviewPages");

const {buildSearch,PAGE_SIZE,cleanText,searchIntent,matchedTypes,bestCorrection,relevanceExpression}=require("../utils/staySearch");
const {areaCoordinates}=require("../utils/areaCoordinates");const {amenityOptions,ruleOptions,normalizeKeys}=require("../utils/propertyFeatures");
const {listingPhotos,uploadedPhotos,galleryRevision,editGallery}=require("../utils/listingPhotos");
const localUploads=process.env.LOCAL_PREVIEW==="1"&&process.env.ATLAS_URL?.startsWith("mongodb://127.0.0.1:27219/");

let cachedPlaces=null,placesUntil=0; async function getSearchPlaces(){if(cachedPlaces&&Date.now()<placesUntil)return cachedPlaces;cachedPlaces=await Listing.aggregate([{$match:{archivedDemo:{$ne:true},location:{$type:"string",$ne:""}}},{$group:{_id:{location:"$location",country:"$country"},count:{$sum:1}}},{$sort:{count:-1,"_id.location":1}},{$limit:150}]);placesUntil=Date.now()+60000;return cachedPlaces;}
function ratingStages(minRating){return [{$lookup:{from:"reviews",localField:"reviews",foreignField:"_id",as:"ratingDocs",pipeline:[{$project:{rating:1,isSample:1}}]}},{$addFields:{ratingAverage:{$ifNull:[{$avg:"$ratingDocs.rating"},0]},ratingCount:{$size:"$ratingDocs"},ratingSampleCount:{$size:{$filter:{input:"$ratingDocs",as:"review",cond:{$eq:["$$review.isSample",true]}}}}}},...(minRating?[{$match:{ratingCount:{$gt:0},ratingAverage:{$gte:Number(minRating)}}}]:[])];}
async function countMatches(filter,query){if(!query.minRating)return Listing.countDocuments(filter);const [row]=await Listing.aggregate([{$match:filter},...ratingStages(query.minRating),{$count:"total"}]);return row?.total||0;}
module.exports.listing=async(req,res)=>{
 let {filter,query,page:requested,sortSpec,terms}=buildSearch(req.query),total=await countMatches(filter,query),correctedFrom="";
 if(!total&&terms.length===1&&query.search===terms[0]){const locations=await getSearchPlaces(),corrected=bestCorrection(query.search,locations.map(x=>x._id.location));if(corrected){const retry=buildSearch({...req.query,search:corrected});const count=await countMatches(retry.filter,retry.query);if(count){correctedFrom=query.search;({filter,query,terms,sortSpec}=retry);total=count;}}}
 const pages=Math.max(1,Math.ceil(total/PAGE_SIZE)),page=Math.min(requested,pages),ratingNeeded=query.sort==="rating"||query.minRating,scoreNeeded=query.sort==="recommended"&&terms.length;let allListings;
 if(ratingNeeded||scoreNeeded){allListings=await Listing.aggregate([{$match:filter},...(ratingNeeded?ratingStages(query.minRating):[]),...(scoreNeeded?[{$addFields:{searchScore:relevanceExpression(terms)}}]:[]),{$sort:query.sort==="rating"?{ratingAverage:-1,ratingCount:-1,_id:1}:scoreNeeded?{searchScore:-1,_id:-1}:sortSpec},{$skip:(page-1)*PAGE_SIZE},{$limit:PAGE_SIZE},{$project:{ratingDocs:0,searchScore:0}}]);if(!ratingNeeded){await Listing.populate(allListings,{path:"reviews",select:"rating isSample"});allListings.forEach(addRatings);}}
 else {allListings=await Listing.find(filter).sort(sortSpec).skip((page-1)*PAGE_SIZE).limit(PAGE_SIZE).populate("reviews","rating isSample").lean();allListings.forEach(addRatings);}
 allListings.forEach(stay=>stay.area=areaCoordinates(stay));res.render("listings/listing.ejs",{allListings,query,total,page,pages,pageSize:PAGE_SIZE,correctedFrom,mapOpen:query.view==="map"});
};
module.exports.create = async (req, res) => {
  res.render("./listings/new.ejs");
}

module.exports.addListing = async (req, res) => {
  if (!req.files?.length) throw new ExpressError(400, "Upload at least one property photo."); const photos=uploadedPhotos(req.files,localUploads);
  const { category, image, images, ...fields } = req.body;
  const newListing = new Listing({ ...fields, category: category || undefined });
  newListing.owner = req.user._id;newListing.amenities=normalizeKeys(req.body.amenities,amenityOptions);newListing.houseRules=normalizeKeys(req.body.houseRules,ruleOptions);
  newListing.image=photos[0]; newListing.images=photos;
  await newListing.save();
  req.flash("success", "New Listing Created!");
  res.redirect("/listing");
}

module.exports.show = async (req, res) => {
  const { id } = req.params;
  if(!/^[a-f0-9]{24}$/i.test(id))throw unavailableStay(req.query?.from);
  const listing = await Listing.findById(id).select("-reviews").populate("owner");
  if(!listing||listing.archivedDemo)throw unavailableStay(req.query?.from);
  const backUrl=safeStayReturn(req.query?.from); const area=areaCoordinates(listing);let nearby=[];
  if(area){const candidates=await Listing.find({_id:{$ne:listing._id},country:listing.country,archivedDemo:{$ne:true}}).select("_id title price location country image").limit(250).lean();
    const distance=(a,b)=>{const r=Math.PI/180,lat=(b[0]-a[0])*r,lon=(b[1]-a[1])*r,h=Math.sin(lat/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(lon/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)))};
    nearby=candidates.map(s=>({id:String(s._id),title:s.title,price:s.price,city:s.location,image:s.image?.url||"",coordinates:areaCoordinates(s)})).filter(s=>s.coordinates).map(s=>({...s,distance:distance(area,s.coordinates)})).filter(s=>s.distance<=160).sort((a,b)=>a.distance-b.distance).slice(0,12);
  }
  const [reviewSummary,preview]=await Promise.all([reviewPages.summary(listing._id),reviewPages.readPage(listing._id,{},reviewPages.PREVIEW_SIZE)]); res.render("./listings/show.ejs",{listing,photos:listingPhotos(listing),area,backUrl,nearby,reviewSummary,reviews:preview.reviews});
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
  const { category, image, images, ...fields } = req.body.listing;if(req.body.featuresPresent==="yes"){fields.amenities=normalizeKeys(fields.amenities,amenityOptions);fields.houseRules=normalizeKeys(fields.houseRules,ruleOptions);}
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
  const removed=await Listing.findOneAndDelete({_id:id,owner:req.user._id});if(!removed)throw new ExpressError(404,"Listing not found");
  req.flash("success", "Listing Deleted Sucessfully!");
  res.redirect("/listing");
}


module.exports.suggestions = async(req,res)=>{
 const q=cleanText(req.query.q),intent=searchIntent(q);
 try{
   const types=matchedTypes(q).slice(0,6).map(t=>({type:"category",title:t.title,category:t.category,subtitle:"Browse this stay type",search:intent.terms.length>1?q:""}));
   const [results,places]=await Promise.all([
     q.length>=2?Listing.find(buildSearch({search:q}).filter).select("_id title location country category price").limit(18).lean():Promise.resolve([]),
     getSearchPlaces()
   ]);
   const destinations=new Map();
   for(const stay of results){const name=[stay.location,stay.country].filter(Boolean).join(", "); if(!destinations.has(name))destinations.set(name,{type:"destination",title:name,search:stay.location,subtitle:"Explore stays in this destination"});}
   if(q.length<2){for(const place of places.slice(0,4)){const name=[place._id.location,place._id.country].filter(Boolean).join(", ");destinations.set(name,{type:"destination",title:name,search:place._id.location,subtitle:place.count+" "+(place.count===1?"stay":"stays")});}}
   const properties=results.slice(0,5).map(stay=>({type:"property",_id:stay._id,title:stay.title,subtitle:[stay.location,stay.country].filter(Boolean).join(", ")+" · ₹"+Number(stay.price).toLocaleString("en-IN")+"/night"}));
   const other=[];
   if(q.length>=2){if(!results.length){const corrected=bestCorrection(q,places.map(p=>p._id.location));if(corrected)other.push({type:"correction",title:"Did you mean "+corrected+"?",search:corrected,subtitle:"Try this destination or stay type"});}
    if(intent.maxPrice||intent.minPrice)other.push({type:"budget",title:"Search within your budget",search:q,subtitle:(intent.minPrice?"From ₹"+intent.minPrice+" ":"")+(intent.maxPrice?"Up to ₹"+intent.maxPrice:"")});
    else if(/budget|cheap|affordable/i.test(q))other.push({type:"budget",title:"Stays under ₹3,000",search:"under 3000",subtitle:"Suggested budget filter"});
    other.push({type:"search",title:"Search for "+q,search:q,subtitle:"View matching stays"});
   }
   res.json([...destinations.values()].slice(0,4).concat(types.slice(0,4),properties,other));
 }catch(error){console.error("Suggestion lookup failed",error.message);res.status(500).json([])}
};

module.exports.myListings = async (req, res) => {
  const listings = await Listing.find({ owner: req.user._id }).populate("reviews", "rating isSample").lean();
  listings.forEach(addRatings);
  res.render("user/myListings", { listings });
};

module.exports.myReviews = async (req, res) => {
  const reviews = await Review.find({ author: req.user._id }).sort({created_at:-1,_id:-1})
    .populate("listingId");
  res.render("user/myReviews", { myReviews: reviews });
};

module.exports.myBookings = async (req, res) => {
  const myBookings = await Booking.find({ user: req.user._id }).sort({startDate:-1,_id:-1})
    .populate('listing')
    .lean();

  myBookings.forEach(booking => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    booking.startDateFormatted = new Date(booking.startDate).toLocaleDateString('en-IN', options);
    booking.endDateFormatted = new Date(booking.endDate).toLocaleDateString('en-IN', options);
  });
  res.render('user/myBookings', { myBookings, cancellationPolicy });

};
