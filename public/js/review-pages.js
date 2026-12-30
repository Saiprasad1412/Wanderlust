(()=>{
 const dialog=document.getElementById("reviewDialog"),open=document.getElementById("allReviews");
 if(!dialog||!open)return;
 const cards=document.getElementById("reviewPageCards"),status=document.getElementById("reviewPageStatus"),pageNumber=document.getElementById("reviewPageNumber"),filter=document.getElementById("reviewFilter"),sort=document.getElementById("reviewSort"),prev=document.getElementById("prevReviewPage"),next=document.getElementById("nextReviewPage"),close=document.getElementById("closeReviews");
 let page=1,request;
 function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
 function card(r){
   const article=node("article","panel guest-review-card"),person=node("div","review-person"),avatar=node("span","review-avatar",(r.author||"Guest").charAt(0).toUpperCase()),meta=node("div"),name=node("h3","h6",r.author),date=node("small",null,r.date?new Date(r.date).toLocaleDateString("en-IN",{month:"short",year:"numeric"}):"Guest review");
   meta.append(name);if(r.isSample)meta.append(node("small","sample-rating-label","Sample review"));meta.append(date);person.append(avatar,meta);
   const rating=node("p","review-stars");rating.setAttribute("aria-label",r.rating+" out of 5");
   for(let i=1;i<=5;i++){const star=node("i","bi bi-star"+(i<=r.rating?"-fill":""));star.setAttribute("aria-hidden","true");rating.append(star)}rating.append(node("span",null,r.rating+"/5"));
   article.append(person,rating,node("p","review-copy",r.comment));
   if(r.canDelete){const form=node("form"),button=node("button","btn btn-outline-danger btn-sm","Delete review");form.method="POST";form.action=dialog.dataset.reviewsUrl+"/"+encodeURIComponent(r.id)+"?_method=DELETE";button.type="submit";form.append(button);article.append(form)}
   return article
 }
 async function load(wanted){
   request?.abort();const controller=new AbortController();request=controller;
   prev.disabled=next.disabled=true;cards.replaceChildren();status.textContent="Loading reviews…";pageNumber.textContent="";
   try{
     const params=new URLSearchParams({page:wanted,rating:filter.value,sort:sort.value});
     const response=await fetch(dialog.dataset.reviewsUrl+"?"+params,{signal:controller.signal,headers:{Accept:"application/json"}});
     if(!response.ok)throw new Error("Could not load reviews");
     const result=await response.json();if(request!==controller)return;
     page=result.page;status.textContent=result.count?result.count+" matching "+(result.count===1?"review":"reviews"):"No reviews match this rating.";
     cards.replaceChildren(...result.reviews.map(card));pageNumber.textContent="Page "+result.page+" of "+result.pages;
     prev.disabled=result.page<=1;next.disabled=result.page>=result.pages;
     dialog.querySelector(".review-dialog-scroll").scrollTop=0;
   }catch(e){if(e.name==="AbortError"||request!==controller)return;status.textContent="Unable to load reviews. Close and reopen to retry."}
 }
 open.addEventListener("click",()=>{dialog.showModal();filter.value="";sort.value="recent";load(1);close.focus()});
 close.addEventListener("click",()=>dialog.close());
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 dialog.addEventListener("close",()=>{request?.abort();open.focus()});
 filter.addEventListener("change",()=>load(1));sort.addEventListener("change",()=>load(1));prev.addEventListener("click",()=>load(page-1));next.addEventListener("click",()=>load(page+1));
})();