(()=>{
 const search=document.querySelector("[data-stay-search]");if(!search)return;
 const input=search.querySelector('input[type="search"]'),suggestions=search.querySelector("ul"),status=search.querySelector('[role="status"]');let request,timer;
 const groups=[{types:["destination"],name:"Destinations",icon:"geo-alt"},{types:["category"],name:"Stay types",icon:"grid"},{types:["property"],name:"Matching properties",icon:"house-door"},{types:["correction","budget","search"],name:"Search suggestions",icon:"search"}];
 function clear(){clearTimeout(timer);request?.abort();suggestions.hidden=true;suggestions.replaceChildren();status.textContent="";input.setAttribute("aria-expanded","false");}
 function linkFor(result){
  const params=new URLSearchParams(),budget=search.querySelector('[name="maxPrice"]')?.value;
  if(budget)params.set("maxPrice",budget);
  if(result.type==="property"){const returnQuery=new URLSearchParams({search:input.value});if(budget)returnQuery.set("maxPrice",budget);return "/listing/"+encodeURIComponent(result._id)+"?from="+encodeURIComponent("/listing?"+returnQuery);}
  if(result.type==="category")params.set("category",result.category);if(result.search)params.set("search",result.search);
  return "/listing"+(params.size?"?"+params.toString():"");
 }
 function render(results){
   suggestions.replaceChildren();let count=0;
   for(const group of groups){
     const items=results.filter(result=>group.types.includes(result.type));if(!items.length)continue;
     const header=document.createElement("li");header.className="suggestion-group";header.textContent=group.name;suggestions.append(header);
     for(const result of items){const item=document.createElement("li"),link=document.createElement("a"),icon=document.createElement("span"),copy=document.createElement("span"),title=document.createElement("strong"),subtitle=document.createElement("small"),arrow=document.createElement("i");
       link.href=linkFor(result);link.className="suggestion-row";icon.className="suggestion-icon bi bi-"+group.icon;icon.setAttribute("aria-hidden","true");title.textContent=result.title;subtitle.textContent=result.subtitle||"";copy.append(title,subtitle);arrow.className="bi bi-arrow-up-right suggestion-arrow";arrow.setAttribute("aria-hidden","true");link.append(icon,copy,arrow);item.append(link);suggestions.append(item);count++;}
   }
   suggestions.hidden=!count;input.setAttribute("aria-expanded",String(Boolean(count)));status.textContent=count?count+" suggestions available. Press Down Arrow to navigate.":"No matching suggestions. Submit your search to explore.";
 }
 function load(){clear();const query=input.value.trim();if(query.length===1)return;timer=setTimeout(async()=>{const pending=new AbortController();request=pending;status.textContent="Loading suggestions";try{const response=await fetch("/listing/suggestions?q="+encodeURIComponent(query),{signal:pending.signal});if(!response.ok)throw Error();const results=await response.json();if(!pending.signal.aborted)render(results)}catch{if(!pending.signal.aborted)status.textContent="Suggestions unavailable. Submit to search."}},query?180:0);}
 input.addEventListener("input",load);input.addEventListener("focus",load);
 search.addEventListener("keydown",event=>{const links=[...suggestions.querySelectorAll("a")];if(event.key==="Escape"&&!suggestions.hidden){event.preventDefault();input.focus();clear();return;}if(!links.length||!["ArrowDown","ArrowUp"].includes(event.key))return;if(document.activeElement!==input&&!links.includes(document.activeElement))return;event.preventDefault();const index=links.indexOf(document.activeElement),next=event.key==="ArrowDown"?index+1:index-1;(links[next]||input).focus();});
 search.addEventListener("focusout",event=>{if(!search.contains(event.relatedTarget)||(event.relatedTarget!==input&&!suggestions.contains(event.relatedTarget)))clear();});
 search.addEventListener("submit",clear);
})();