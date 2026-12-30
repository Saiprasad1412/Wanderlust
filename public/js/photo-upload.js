(()=>{
 const input=document.querySelector("#image[multiple]"),preview=document.querySelector("#selectedPhotos");if(!input||!preview)return;
 const existing=document.querySelector("#currentGallery"),order=document.querySelector("#photoOrder"),count=document.querySelector("#photoCount"),newCover=document.querySelector("#newCoverControl");
 let urls=[];
 function refresh(){
   const kept=existing?[...existing.querySelectorAll(".managed-photo:not(.photo-removed)")]:[];
   if(order)order.value=JSON.stringify(kept.map(el=>Number(el.dataset.photoIndex)));
   kept.forEach((el,i)=>{el.querySelector(".photo-label").textContent=i===0?"Cover":"Photo "+(i+1);el.querySelector(".cover-photo").disabled=i===0;});
   const files=Array.from(input.files),total=kept.length+files.length;
   const invalid=total<1||total>8||files.some(f=>f.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(f.type));
   input.setCustomValidity(invalid?"Keep between 1 and 8 JPG, PNG or WebP photos, up to 5 MB each.":"");
   if(count)count.textContent=total+" of 8 photos"+(total>8?" — remove photos to continue.":"");
   if(newCover){newCover.hidden=!files.length;if(!files.length)newCover.querySelector("input").checked=false;}
   return !invalid;
 }
 existing?.addEventListener("click",event=>{
   const button=event.target.closest("button"),cell=button?.closest(".managed-photo");if(!cell)return;
   if(button.classList.contains("cover-photo")&&!cell.classList.contains("photo-removed"))existing.prepend(cell);
   if(button.classList.contains("remove-photo")){
     const removed=cell.classList.toggle("photo-removed");button.textContent=removed?"Restore":"Remove";button.setAttribute("aria-label",(removed?"Restore":"Remove")+" photo "+(Number(cell.dataset.photoIndex)+1));cell.querySelector(".cover-photo").disabled=removed;cell.querySelector(".photo-label").textContent=removed?"Removed on save":"Photo";
   }refresh();
 });
 input.addEventListener("change",()=>{urls.forEach(URL.revokeObjectURL);urls=[];preview.replaceChildren();const files=Array.from(input.files);if(!refresh())return;
 files.forEach((file,i)=>{const cell=document.createElement("div"),img=document.createElement("img"),caption=document.createElement("small");const url=URL.createObjectURL(file);urls.push(url);img.src=url;img.alt="Selected property photo "+(i+1);caption.textContent=(i===0&&!existing)?"Cover":"New photo "+(i+1);cell.append(img,caption);preview.append(cell)});});
 refresh();
})();