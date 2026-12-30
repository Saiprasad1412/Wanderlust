module.exports = function addRatings(listing) {
  const ratings = (listing.reviews || []).map(review => review?.rating).filter(Number.isFinite);
  listing.ratingCount = ratings.length; listing.ratingSampleCount=(listing.reviews||[]).filter(r=>r?.isSample&&Number.isFinite(r.rating)).length;
  listing.ratingAverage = ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : 0;
};
