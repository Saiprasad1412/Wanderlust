const MAX_PHOTOS=8;
function listingPhotos(listing){
 const images=Array.isArray(listing?.images)?listing.images.filter(photo=>photo?.url):[];
 return images.length?images:listing?.image?.url?[listing.image]:[];
}
function uploadedPhotos(files,local=false){
 if(!Array.isArray(files)||files.length>MAX_PHOTOS)throw new RangeError("Select up to 8 property photos.");
 return files.map(file=>({url:local?"/preview-uploads/"+file.filename:file.path,filename:file.filename}));
}
module.exports={MAX_PHOTOS,listingPhotos,uploadedPhotos};