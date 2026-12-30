const MAX_PHOTOS=8;
function listingPhotos(listing){
 const images=Array.isArray(listing?.images)?listing.images.filter(photo=>photo?.url):[];
 return images.length?images:listing?.image?.url?[listing.image]:[];
}
function uploadedPhotos(files,local=false){
 if(!Array.isArray(files)||files.length>MAX_PHOTOS)throw new RangeError("Select up to 8 property photos.");
 return files.map(file=>({url:local?"/preview-uploads/"+file.filename:file.path,filename:file.filename}));
}
function galleryRevision(photos){
 return require("node:crypto").createHash("sha256").update(JSON.stringify(photos.map(p=>[p.url,p.filename||""]))).digest("hex");
}
function editGallery(existing,added,selection,revision,coverNew){
 let kept=existing;
 if(selection!==undefined){
   if(galleryRevision(existing)!==revision)throw new RangeError("The photo gallery changed. Refresh before editing again.");
   if(typeof selection!=="string"||selection.length>80)throw new RangeError("Invalid photo selection.");
   let indices;try{indices=JSON.parse(selection)}catch{throw new RangeError("Invalid photo selection.")}
   if(!Array.isArray(indices)||indices.length>MAX_PHOTOS||indices.some(i=>!Number.isInteger(i)||i<0||i>=existing.length)||new Set(indices).size!==indices.length)throw new RangeError("Invalid photo selection.");
   kept=indices.map(i=>existing[i]);
 }
 const result=coverNew==="yes"?[...added,...kept]:[...kept,...added];
 if(result.length<1||result.length>MAX_PHOTOS)throw new RangeError("Keep between 1 and 8 property photos.");
 return result.map(p=>({url:p.url,filename:p.filename}));
}
module.exports={MAX_PHOTOS,listingPhotos,uploadedPhotos,galleryRevision,editGallery};