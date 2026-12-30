const express = require("express");
const router = express.Router();
const addRatings = require("../utils/addRatings.js");
const User = require("../models/user");

// Middleware to check if user is logged in
const { isLogedIn } = require("../middelware.js");

// Add to wishlist
router.post("/:id", isLogedIn, async (req, res) => {
    const listingId = req.params.id;
    const user = await User.findById(req.user._id);

    // Avoid duplicates
    if (!user.wishlist.includes(listingId)) {
        user.wishlist.push(listingId);
        await user.save();
    }
    res.redirect("back");
});

// Remove from wishlist
router.delete("/:id", isLogedIn, async (req, res) => {
    const listingId = req.params.id;
    await User.findByIdAndUpdate(req.user._id, {
        $pull: { wishlist: listingId }
    });
    res.redirect("back");
});

// ✅ Show user's wishlist
router.get("/", isLogedIn, async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate({
            path: "wishlist",
            populate: { path: "reviews", select: "rating" },
        }).lean();
        const listings=(user?.wishlist||[]).filter(Boolean);listings.forEach(addRatings);
        res.render("./listings/wishlist.ejs", { listings });
    } catch (err) {
        console.error("Error fetching wishlist:", err);
        res.redirect("/listing");
    }
});


module.exports = router;
