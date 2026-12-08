const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const { isLogedIn, isOwner ,validateListing } = require("../middelware.js");
const listingController = require("../controllers/listing.js");
const multer  = require('multer');
const {storage} = require("../cloudConfig.js");
const upload = multer({storage});

router.route("/")
    .get(wrapAsync(listingController.listing))
    .post(
        isLogedIn,
        upload.single("image"),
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
        upload.single("listing[image]"),
        validateListing,
        wrapAsync(listingController.update))
    .delete(isLogedIn, wrapAsync(isOwner), wrapAsync(listingController.delete));

router.get("/:id/edit", isLogedIn, wrapAsync(isOwner), wrapAsync(listingController.edit));
router.get("/:id/checkout", isLogedIn, wrapAsync(require("../controllers/booking").checkout));

module.exports = router;