(()=>{
 const pending=new Set(),forms=id=>Array.from(document.querySelectorAll("form[data-wishlist-id]")).filter(form=>form.dataset.wishlistId===id);
 function setHeart(id,saved){
   for(const form of forms(id)){
     const heart=form.querySelector(".heart-button");
     if(!heart)continue;
     heart.setAttribute("aria-pressed",String(saved));heart.setAttribute("aria-label",saved?"Remove from wishlist":"Save to wishlist");
     const icon=heart.querySelector("i");icon?.classList.toggle("bi-heart-fill",saved);icon?.classList.toggle("bi-heart",!saved);
     form.action="/wishlist/"+encodeURIComponent(id)+(saved?"?_method=DELETE":"");
   }
 }
 function busy(id,value){for(const form of forms(id)){const button=form.querySelector("button");if(button){button.disabled=value;if(value)button.setAttribute("aria-busy","true");else button.removeAttribute("aria-busy")}}}
 function error(message){document.querySelector(".wishlist-error")?.remove();const el=document.createElement("div");el.className="wishlist-error";el.setAttribute("role","alert");el.textContent=message;document.body.append(el);setTimeout(()=>el.remove(),5000)}
 function updateCollection(id,saved){const page=document.querySelector(".saved-page");if(!page||saved)return;const item=Array.from(page.querySelectorAll(".saved-item")).find(x=>x.dataset.savedId===id);if(!item)return;const hadFocus=item.contains(document.activeElement);item.remove();const count=page.querySelectorAll(".saved-item").length;page.querySelector(".saved-count").textContent=count+" saved "+(count===1?"stay":"stays");page.querySelector(".saved-grid").hidden=!count;page.querySelector(".saved-empty").hidden=!!count;if(hadFocus)(page.querySelector(".saved-item .heart-button")||page.querySelector(".saved-empty a"))?.focus({preventScroll:true})}
 document.addEventListener("submit",async event=>{
   const form=event.target.closest?.("form[data-wishlist-id]");if(!form)return;event.preventDefault();const id=form.dataset.wishlistId;if(!id||pending.has(id))return;
   const heart=form.querySelector(".heart-button"),wasSaved=form.dataset.wishlistIntent==="remove"||heart?.getAttribute("aria-pressed")==="true";pending.add(id);busy(id,true);setHeart(id,!wasSaved);
   try{
     const response=await fetch("/wishlist/"+encodeURIComponent(id),{method:wasSaved?"DELETE":"POST",headers:{Accept:"application/json"},credentials:"same-origin"});
     if(!response.ok){let message="Could not update wishlist. Try again.";try{message=(await response.json()).error||message}catch{}throw Error(message)}
     const result=await response.json();setHeart(id,!!result.saved);updateCollection(id,!!result.saved);
   }catch(e){setHeart(id,wasSaved);error(e.message||"Could not update wishlist. Try again.")}
   finally{pending.delete(id);busy(id,false)}
 });
})();