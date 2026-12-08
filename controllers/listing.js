const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const Booking = require("../models/booking.js");
const ExpressError = require("../utils/ExpressError.js");

const addRatings = require("../utils/addRatings.js");

const categories = new Set(["beach", "mountain", "city", "heritage", "adventure", "forest"]);
const sortOptions = {
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  newest: { _id: -1 },
};

function searchPattern(value) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(escaped, "i");
}

module.exports.listing = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 120) : "";
  const category = categories.has(req.query.category) ? req.query.category : "";
  const sort = req.query.sort === "rating" || Object.hasOwn(sortOptions, req.query.sort) ? req.query.sort : "";
  const rawPrice = req.query.maxPrice;
  const maxPrice = typeof rawPrice === "string" && /^\d+$/.test(rawPrice) && Number.isSafeInteger(Number(rawPrice))
    ? rawPrice : "";
  const filter = {};

  if (search) {
    const pattern = searchPattern(search);
    filter.$or = ["title", "location", "country", "category", "city", "tags"].map(field => ({ [field]: pattern }));
  }
  if (category) filter.category = category;
  if (maxPrice) filter.price = { $lte: Number(maxPrice) };

  const allListings = await Listing.find(filter).sort(sortOptions[sort] || {})
    .populate("reviews", "rating").lean();
  allListings.forEach(addRatings);
  if (sort === "rating") {
    allListings.sort((first, second) => second.ratingAverage - first.ratingAverage || second.ratingCount - first.ratingCount);
  }
  res.render("listings/listing.ejs", { allListings, query: { search, sort, maxPrice, category } });
};

module.exports.create = async (req, res) => {
  res.render("./listings/new.ejs");
}

module.exports.addListing = async (req, res) => {
  if (!req.file) throw new ExpressError(400, "Upload a property photo.");
  let url = req.file.path;
  let filename = req.file.filename;
  const { category, ...fields } = req.body;
  const newListing = new Listing({ ...fields, category: category || undefined });
  newListing.owner = req.user._id;
  newListing.image = { url, filename };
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
  res.render("./listings/show.ejs", { listing });
}

module.exports.edit = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing you requested for doesn't exist!");
    return res.redirect("/listing");
  }
  res.render("./listings/edit.ejs", { listing });
}

module.exports.update = async (req, res) => {
  const { id } = req.params;
  const { category, ...fields } = req.body.listing;
  if (req.file) fields.image = { url: req.file.path, filename: req.file.filename };
  const update = { $set: fields };
  if (category) update.$set.category = category;
  if (category === "") update.$unset = { category: "" };
  const listing = await Listing.findByIdAndUpdate(id, update);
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


module.exports.suggestions = async (req, res) => {
  try {
    const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 120) : "";
    if (!query || query.length < 2) {
      return res.json([]); // Return empty array for short queries
    }

    const regex = searchPattern(query);
    const listings = await Listing.find({
      $or: [
        { title: regex },
        { location: regex },
        { country: regex },
        { category: regex },
        { description: regex }
      ]
    })
      .select('_id title location') // limit fields
      .limit(7); // limit results for performance

    res.json(listings);
  } catch (err) {
    console.error('Error fetching suggestions:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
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
