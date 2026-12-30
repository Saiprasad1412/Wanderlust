const express=require("express"),mongoose=require("mongoose"),router=express.Router();
const addRatings=require("../utils/addRatings"),User=require("../models/user"),Listing=require("../models/listing"),wrapAsync=require("../utils/wrapAsync");
const {isLogedIn}=require("../middelware");
const wantsJson=req=>req.get("accept")?.includes("application/json");
function auth(req,res,next){if(wantsJson(req)&&!req.isAuthenticated())return res.status(401).json({error:"Sign in again to update your wishlist."});return isLogedIn(req,res,next)}
function redirectBack(req,res){let target="/listing";try{const url=new URL(req.get("referer"));if(url.host===req.get("host")&&["http:","https:"].includes(url.protocol)&&/^\/(?!\/)/.test(url.pathname)&&!url.pathname.includes("\\"))target=url.pathname+url.search+url.hash}catch{}return res.redirect(303,target)}
function respond(req,res,status,data){if(wantsJson(req))return res.status(status).json(data);if(status>=400)req.flash("error",data.error);return redirectBack(req,res)}
function setSaved(saved){return wrapAsync(async(req,res)=>{
 const listingId=req.params.id;if(!mongoose.isValidObjectId(listingId))return respond(req,res,400,{error:"Invalid stay."});
 if(saved&&!await Listing.exists({_id:listingId}))return respond(req,res,404,{error:"Stay not found."});
 const user=await User.findByIdAndUpdate(req.user._id,saved?{$addToSet:{wishlist:listingId}}:{$pull:{wishlist:listingId}},{new:true}).select("wishlist").lean();
 if(!user)return respond(req,res,401,{error:"Sign in again to update your wishlist."});
 return respond(req,res,200,{listingId,saved:user.wishlist.some(id=>String(id)===listingId),count:user.wishlist.length});
})}
router.post("/:id",auth,setSaved(true));router.delete("/:id",auth,setSaved(false));
router.get("/",isLogedIn,wrapAsync(async(req,res)=>{
 const user=await User.findById(req.user._id).populate({path:"wishlist",populate:{path:"reviews",select:"rating isSample"}}).lean();
 const listings=(user?.wishlist||[]).filter(Boolean);listings.forEach(addRatings);
 res.render("./listings/wishlist.ejs",{listings});
}));
module.exports=router;