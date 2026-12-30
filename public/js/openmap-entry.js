import Map from 'ol/Map.js';
import View from 'ol/View.js';
import LayerGroup from 'ol/layer/Group.js';
import Overlay from 'ol/Overlay.js';
import VectorLayer from 'ol/layer/Vector.js';
import VectorSource from 'ol/source/Vector.js';
import GeoJSON from 'ol/format/GeoJSON.js';
import Style from 'ol/style/Style.js';
import Stroke from 'ol/style/Stroke.js';
import Fill from 'ol/style/Fill.js';
import {fromLonLat} from 'ol/proj.js';
import {apply} from 'ol-mapbox-style';
import {defaults as defaultControls} from 'ol/control.js';
import {defaults as interactions,MouseWheelZoom} from 'ol/interaction.js';
import {platformModifierKeyOnly} from 'ol/events/condition.js';
import {boundingExtent} from 'ol/extent.js';
import 'ol/ol.css';
const money=n=>'\u20b9'+Number(n).toLocaleString('en-IN');
function popup(g,link){const el=document.createElement('div');el.className='map-stays-popup';for(const s of g.stays){const a=document.createElement('a');a.href=link(s.id);a.className='map-stay-link';if(s.image){const img=document.createElement('img');img.src=s.image;img.alt='';a.append(img)}const text=document.createElement('span'),title=document.createElement('strong'),price=document.createElement('small');title.textContent=s.title;price.textContent=money(s.price)+' / night';text.append(title,price);a.append(text);el.append(a)}return el}
window.createStyledWanderMap=({container,groups,linkToStay,select=()=>{},fallback=()=>{},onFailure})=>{
 if(!groups.length){fallback();return {resize(){},disengage(){}}}
 let styleGroup=new LayerGroup(),view=new View({center:fromLonLat([79,22]),zoom:5,minZoom:3,maxZoom:19}),map,alternative,failed=false,loaded=false,timer,wheel;
 function fail(){if(failed)return;failed=true;clearTimeout(timer);wheel?.dispose();map?.setTarget(undefined);container.replaceChildren();if(provider)provider.textContent="Map unavailable";fallback();}
 const provider=container.parentElement.querySelector('[data-map-provider]');if(provider)provider.textContent='Loading OpenFreeMap';
 const boundarySource=new VectorSource({attributions:'National outline: <a href="https://surveyofindia.gov.in/pages/outline-maps-of-india" target="_blank" rel="noopener">Survey of India</a> (generalised)'});
 const boundaryLayer=new VectorLayer({source:boundarySource,zIndex:20,style:new Style({stroke:new Stroke({color:"#295f72",width:2.2})})});
 function outlineOnly(){styleGroup.getLayers().clear();boundaryLayer.setStyle(new Style({stroke:new Stroke({color:"#295f72",width:2.2}),fill:new Fill({color:"rgba(39,126,144,.10)"})}));if(provider)provider.textContent="Survey of India (outline only)";map.updateSize()}
 try{
 wheel=window.bindWanderMapWheel(container); map=new Map({target:container,layers:[styleGroup,boundaryLayer],view,controls:defaultControls({rotate:false,attributionOptions:{collapsible:false}}),interactions:interactions({mouseWheelZoom:false,doubleClickZoom:false,altShiftDragRotate:false,pinchRotate:false}).extend([new MouseWheelZoom({condition:e=>wheel.active||platformModifierKeyOnly(e),timeout:80})])});
 const coordinates=groups.map(g=>fromLonLat([g.coords[1],g.coords[0]])),current=groups.find(g=>g.current);
 if(current&&coordinates.length>1){view.fit(boundingExtent(coordinates),{padding:[65,65,65,65],maxZoom:10.5})}else if(current){view.setCenter(fromLonLat([current.coords[1],current.coords[0]]));view.setZoom(11)}else if(coordinates.length===1){view.setCenter(coordinates[0]);view.setZoom(11)}else view.fit(boundingExtent(coordinates),{padding:[45,45,45,45],maxZoom:9});
 let selected;
 for(let i=0;i<groups.length;i++){
   const g=groups[i],c=coordinates[i];
   // Separate visual overlays for identical approximate coordinates. Coordinates remain unchanged.
   for(let j=0;j<g.stays.length;j++){
     const stay=g.stays[j],current=!!stay.current,wrap=document.createElement('div');
     wrap.className='stay-map-marker'+(current?' current-stay-marker':'');
     const pin=document.createElement('button');pin.type='button';pin.className='vector-price-pin'+(current?' current-price-pin':'');pin.textContent=money(stay.price);pin.setAttribute('aria-label',stay.title+' '+pin.textContent);
     const card=popup({city:g.city,stays:[stay]},linkToStay);card.hidden=true;wrap.append(pin,card);
     const offset=g.stays.length===1?[0,0]:j===0?[0,-23]:[Math.ceil(j/2)*45*(j%2?1:-1),24+Math.floor((j-1)/4)*36];
     const overlay=new Overlay({element:wrap,positioning:'center-center',offset,stopEvent:true,position:c});map.addOverlay(overlay);
     let hideTimer;function open(){clearTimeout(hideTimer);if(selected&&selected!==card){selected.hidden=true;selected.parentElement.classList.remove('marker-active');}const pixel=map.getPixelFromCoordinate(c),size=map.getSize();if(pixel&&size){const x=pixel[0]+offset[0],y=pixel[1]+offset[1];card.classList.toggle('popup-below',y<Math.min(160,size[1]/2));card.style.marginLeft=Math.max(0,125-x)-Math.max(0,x-(size[0]-125))+'px';}card.hidden=false;selected=card;wrap.classList.add('marker-active');select({...g,stays:[stay]});}
     function close(){hideTimer=setTimeout(()=>{if(!wrap.matches(':hover')&&!wrap.contains(document.activeElement)){card.hidden=true;wrap.classList.remove('marker-active');select(null)}},160)}
     wrap.addEventListener('pointerenter',open);wrap.addEventListener('pointerleave',close);pin.addEventListener('focus',open);wrap.addEventListener('focusout',close);pin.addEventListener('click',()=>location.assign(linkToStay(stay.id)));
   }
 }
 // Official Indian national outline; the global terrain, streets, labels and stay pins
 // remain unchanged. Exclude conflicting administrative borders from the global style.
 async function loadMap(){
   try{
     const outlineResponse=await fetch("/maps/india-official.geojson",{signal:AbortSignal.timeout(10000)});
     if(!outlineResponse.ok)throw Error("Official outline unavailable");
     const outline=await outlineResponse.json();
     const features=new GeoJSON().readFeatures(outline,{dataProjection:"EPSG:4326",featureProjection:"EPSG:3857"});
     if(!features.length)throw Error("Official outline is empty");boundarySource.addFeatures(features);
     if(provider)provider.textContent="Survey of India";
   }catch{fail();return}
   try{
     const response=await fetch("https://tiles.openfreemap.org/styles/liberty",{signal:AbortSignal.timeout(10000)});
     if(!response.ok)throw Error("Basemap unavailable");
     const style=await response.json();style.layers=style.layers.filter(layer=>layer["source-layer"]!=="boundary");
     await apply(styleGroup,style);
     if(failed)return;
     if(provider)provider.textContent="OpenFreeMap + Survey of India";
     map.updateSize();
   }catch{if(!failed)outlineOnly()}
 }
 loadMap();
 }catch{fail()}
 return {resize(){if(failed)alternative?.resize();else map?.updateSize()},disengage(){if(failed)alternative?.disengage?.();else wheel?.disengage();}};
};