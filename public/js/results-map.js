(()=>{
 const area=document.getElementById('resultsArea'),panel=document.getElementById('resultsMapPanel'),listBtn=document.getElementById('listView'),mapBtn=document.getElementById('mapView'),close=document.getElementById('closeMap'),label=document.getElementById('mapCount'),fallback=document.getElementById('mapFallback');
 if(!area||!panel)return; const filters=document.querySelector(".search-filters");if(filters&&matchMedia("(max-width: 640px)").matches)filters.open=false;
 const stays=[...document.querySelectorAll('.result-item')].map(el=>({el,id:el.dataset.id,title:el.dataset.title,city:el.dataset.location,country:el.dataset.country,price:Number(el.dataset.price),coordinates:JSON.parse(el.dataset.area||'null')}));
 const groups=new Map();
 for(const s of stays){if(!Array.isArray(s.coordinates)||s.coordinates.length!==2)continue;const k=s.city.toLowerCase();if(!groups.has(k))groups.set(k,{city:s.city,coords:s.coordinates,stays:[]});groups.get(k).stays.push(s)}
 let map;
 function returnPath(){return location.pathname+location.search} function linkToStay(id){return '/listing/'+encodeURIComponent(id)+'?from='+encodeURIComponent(returnPath())} function rememberView(enabled){const url=new URL(location.href);if(enabled)url.searchParams.set('view','map');else url.searchParams.delete('view');history.replaceState(null,'',url.pathname+url.search);for(const stay of stays){const link=stay.el.querySelector('h3 a');if(link)link.href=linkToStay(stay.id)}} const money=n=>'₹'+n.toLocaleString('en-IN');
 function listingLinks(group){const el=document.createElement('div');el.className='map-popup';const heading=document.createElement('strong');heading.textContent=group.city+' · '+group.stays.length+' '+(group.stays.length===1?'stay':'stays');el.append(heading);for(const s of group.stays){const a=document.createElement('a');a.href=linkToStay(s.id);a.textContent=s.title+' — '+money(s.price)+'/night';el.append(a)}return el}
 function openMap(){
   panel.hidden=false;rememberView(true);area.classList.add('map-enabled');listBtn.setAttribute('aria-pressed','false');mapBtn.setAttribute('aria-pressed','true');
   const mapped=[...groups.values()].reduce((sum,g)=>sum+g.stays.length,0);
   label.textContent=mapped+' of '+stays.length+' stays mapped';
   if(!window.L||!groups.size){fallback.hidden=false;fallback.replaceChildren();const p=document.createElement('p');p.textContent=groups.size?'Interactive map temporarily unavailable. Explore the destinations below.':'No known area coordinates for these listings. Open a property for its area map.';fallback.append(p);for(const g of groups.values())fallback.append(listingLinks(g));return;}
   if(!map){map=L.map('resultsMap',{scrollWheelZoom:true,dragging:true,touchZoom:true,doubleClickZoom:true}).setView([22.8,79.2],5);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
    const bounds=[];
    for(const g of groups.values()){bounds.push(g.coords);const min=Math.min(...g.stays.map(s=>s.price));const icon=L.divIcon({className:'map-price-pin',html:'<span>'+money(min)+(g.stays.length>1?'+':'')+'</span>',iconSize:[78,30],iconAnchor:[39,15]});const m=L.marker(g.coords,{icon,title:g.city}).addTo(map);m.bindPopup(listingLinks(g));m.on('click',()=>{for(const stay of stays)stay.el.classList.toggle('map-highlight',g.stays.includes(stay));});}
    if(bounds.length===1)map.setView(bounds[0],11);else map.fitBounds(bounds,{padding:[30,30],maxZoom:9});map.on('popupclose',()=>stays.forEach(s=>s.el.classList.remove('map-highlight')));
   }
   requestAnimationFrame(()=>map.invalidateSize());
 }
 function closeIt(){panel.hidden=true;rememberView(false);area.classList.remove('map-enabled');listBtn.setAttribute('aria-pressed','true');mapBtn.setAttribute('aria-pressed','false')}
 listBtn.addEventListener('click',closeIt);close.addEventListener('click',closeIt);mapBtn.addEventListener('click',openMap);if(!panel.hidden)openMap();else rememberView(false);
})();