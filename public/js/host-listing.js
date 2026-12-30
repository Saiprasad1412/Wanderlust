(()=>{
 const form=document.getElementById("hostListingForm");if(!form)return;
 const $=id=>document.getElementById(id),title=$("title"),category=$("category"),description=$("description"),location=$("location"),country=$("country"),price=$("price"),input=$("image"),zone=$("hostUploadZone");
 const existing=$("currentGallery"),selected=$("selectedPhotos"),coverNew=$("newCoverControl")?.querySelector("input");
 function update(){
   $("hostPreviewName").textContent=title.value.trim()||"Your property name";
   $("hostPreviewLocation").textContent=[location.value.trim(),country.value.trim()].filter(Boolean).join(", ")||"Destination, Country";
   const amount=Number(price.value);$("hostPreviewPrice").textContent=amount>0?"₹"+amount.toLocaleString("en-IN",{maximumFractionDigits:2}):"₹ —";
   const type=$("hostPreviewType");type.hidden=!category.value;type.textContent=category.value?category.options[category.selectedIndex].text:"";
   const kept=existing?[...existing.querySelectorAll(".managed-photo:not(.photo-removed)")]:[],newPhoto=selected.querySelector("img"),cover=coverNew?.checked&&newPhoto?newPhoto:kept[0]?.querySelector("img")||newPhoto;
   const image=$("hostPreviewImage"),placeholder=$("hostPreviewPlaceholder");
   if(cover){if(image.getAttribute("src")!==cover.getAttribute("src"))image.src=cover.src;image.hidden=false;placeholder.hidden=true}else{image.removeAttribute("src");image.hidden=true;placeholder.hidden=false}
   const flags={basics:!!(title.value.trim()&&description.value.trim()),location:!!(location.value.trim()&&country.value.trim()),price:amount>0&&price.validity.valid,photos:kept.length+input.files.length>0&&input.validity.valid};
   let count=0;for(const [key,done] of Object.entries(flags)){const item=form.querySelector("[data-host-check="+key+"]");item.classList.toggle("is-complete",done);item.querySelector("i").className="bi "+(done?"bi-check-circle-fill":"bi-circle");if(done)count++}
   $("hostCompletion").textContent=count+" of 4 required sections complete";$("hostProgressFill").style.width=count*25+"%";
 }
 form.addEventListener("input",update);form.addEventListener("change",update);
 const observer=new MutationObserver(update);observer.observe(selected,{childList:true});if(existing)observer.observe(existing,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
 for(const eventName of ["dragenter","dragover"])zone.addEventListener(eventName,event=>{if(event.dataTransfer?.types.includes("Files")){event.preventDefault();zone.classList.add("is-dragging")}});
 zone.addEventListener("dragleave",event=>{if(!zone.contains(event.relatedTarget))zone.classList.remove("is-dragging")});
 zone.addEventListener("drop",event=>{zone.classList.remove("is-dragging");if(!event.dataTransfer?.files.length)return;event.preventDefault();const transfer=new DataTransfer();for(const file of event.dataTransfer.files)transfer.items.add(file);input.files=transfer.files;input.dispatchEvent(new Event("change",{bubbles:true}))});
 update();
})();