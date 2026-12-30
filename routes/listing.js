const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const { isLogedIn, isOwner ,validateListing } = require("../middelware.js");
const listingController = require("../controllers/listing.js");
const multer  = require('multer');
const {storage} = require("../cloudConfig.js");
const path = require("node:path");
const fs = require("node:fs");
const {randomUUID} = require("node:crypto");
const {MAX_PHOTOS} = require("../utils/listingPhotos");
const local = process.env.LOCAL_PREVIEW === "1" && process.env.ATLAS_URL?.startsWith("mongodb://127.0.0.1:27219/");
const allowed = {"image/jpeg":".jpg","image/png":".png","image/webp":".webp"};
const localDir=path.join(__dirname,"..",".local","uploads");
if(local)fs.mkdirSync(localDir,{recursive:true});
const previewStorage=local?multer.diskStorage({destination:localDir,filename:(req,file,callback)=>callback(null,randomUUID()+allowed[file.mimetype])}):storage;
const upload=multer({storage:previewStorage,limits:{files:MAX_PHOTOS,fileSize:5*1024*1024},fileFilter:(req,file,callback)=>callback(allowed[file.mimetype]?null:new (require("../utils/ExpressError"))(400,"Only JPG, PNG and WebP photos are accepted."),Boolean(allowed[file.mimetype]))});

router.route("/")
    .get(wrapAsync(listingController.listing))
    .post(
        isLogedIn,
        upload.array("image", MAX_PHOTOS),
        validateListing,
        wrapAsync(listingController.addListing));

router.get("/create", isLogedIn, wrapAsync(listingController.create));
router.get("/mylistings", isLogedIn, wrapAsync(listingController.myListings));
router.get("/myreviews", isLogedIn, wrapAsync(listingController.myReviews));
router.get("/mybookings", isLogedIn, wrapAsync(listingController.myBookings));
router.get('/suggestions', (listingController.suggestions))

router.route("/:id")
    .get(wrapAsync(listingController.show))
    .put(
        isLogedIn,
        wrapAsync(isOwner),
        upload.array("listing[image]", MAX_PHOTOS),
        validateListing,
        wrapAsync(listingController.update))
    .delete(isLogedIn, wrapAsync(isOwner), wrapAsync(listingController.delete));

router.get("/:id/edit", isLogedIn, wrapAsync(isOwner), wrapAsync(listingController.edit));
router.get("/:id/checkout", isLogedIn, wrapAsync(require("../controllers/booking").checkout));

module.exports = router;