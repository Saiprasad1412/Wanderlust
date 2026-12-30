const coverCatalog=require("./coverCatalog.json");
const PHOTO_IDS = {"21":"photo-1564501049412-61c2a3083791","30":"photo-1744869524920-f0efc925b82f","3":"photo-1571896349842-33c89424de2d","10":"photo-1493246507139-91e8fad9978e","28":"photo-1517248135467-4c7edcad34c4","15":"photo-1602391833977-358a52198938","16":"photo-1521401830884-6c03c1c87ebb","2":"photo-1501785888041-af3ef285b470","34":"photo-1733829994889-4a224e674c7b","13":"photo-1602088113235-229c19758e9f","36":"photo-1719101683541-f47dc8751123","32":"photo-1789121274502-84fe89234993","9":"photo-1502784444187-359ac186c5bb","19":"photo-1518684079-3c830dcef090","14":"photo-1533619239233-6280475a633a","6":"photo-1571003123894-1f0594d2b5d9","24":"photo-1542314831-068cd1dbfeeb","11":"photo-1504280390367-361c6d9f38f4","8":"photo-1622396481328-9b1b78cdd9fd","20":"photo-1586375300773-8384e3e4916f","18":"photo-1585543805890-6051f7829f98","5":"photo-1520250497591-112f2f40a3f4","23":"photo-1566665797739-1674de7a421a","12":"photo-1618140052121-39fc6db33972","22":"photo-1618773928121-c32242e63f39","1":"photo-1552733407-5d5c46c3bb3b","7":"photo-1464822759023-fed622ff2c3b","25":"photo-1590490360182-c33d57733427","29":"photo-1797679332213-141b50258d61","27":"photo-1584132967334-10e028bd69f7","4":"photo-1566073771259-6a8506099945","17":"photo-1470165301023-58dab8118cc9","35":"photo-1700807309047-aee933b0db12"};
Object.assign(PHOTO_IDS,coverCatalog.extra); const COVER_POOLS=coverCatalog.pools;
const POOLS={
 beach:[5,6,27,13,22,23,3,4,21,24],
 mountain:[12,17,20,7,22,25,10,2],
 city:[21,22,23,25,28,24,3,4],
 heritage:[25,4,28,3,22,24,21,23],
 adventure:[11,15,16,12,7,20,2,17],
 forest:[16,20,12,15,1,11,17,7]
};
const EXAMPLES={
 beach:{names:["Azure Bay Resort","Palm Grove Beach Retreat","Coastal Haven Villa","Ocean Breeze Homestay"],base:2400,spread:5200,description:"An illustrative shore-side retreat concept with comfortable rooms, a poolside lounge, air conditioning, Wi-Fi and breakfast options."},
 mountain:{names:["Cedar Ridge Lodge","Pinecrest Mountain Cottage","Valley View Retreat","Cloudline Hill Homestay"],base:1700,spread:3900,description:"A mountain escape concept with cosy rooms, valley views, Wi-Fi, warm bedding and outdoor seating. Ideal for quiet hill getaways."},
 city:{names:["Urban Nest Hotel","Metro View Suites","Citylight Serviced Apartment","Central Park Boutique Hotel"],base:1700,spread:4900,description:"An illustrative city accommodation concept with comfortable beds, air conditioning, Wi-Fi, a work desk and easy access to urban attractions."},
 heritage:{names:["Amber Courtyard Haveli","Royal Courtyard Boutique Hotel","Heritage Manor","Old Town Residency"],base:2400,spread:5800,description:"A heritage-inspired lodging concept with welcoming rooms, traditional design details, breakfast options, Wi-Fi and a courtyard setting."},
 adventure:{names:["Trailhead Camp","Summit Adventure Lodge","Wild Trail Cabin","Adventure Base Hostel"],base:1100,spread:2700,description:"An outdoor adventure stay concept with simple accommodation, open-air seating, camping or trekking inspiration and a relaxed nature setting."},
 forest:{names:["Canopy Forest Lodge","Greenleaf Treehouse","Woodland Retreat","Wild Grove Eco Stay"],base:1500,spread:3800,description:"A forest getaway concept surrounded by greenery, featuring cosy cabins, walking trail inspiration, quiet outdoor spaces and a nature-first atmosphere."}
};
const COVER_IDS=new Set(Object.values(COVER_POOLS).flat());
const MARINE_PHOTOS=new Set([6,8,9,13,18,27,34,35,36,3,4,5,21,24,110,113,114,115,117,216]);
function demoCategory(existing){
 if(String(existing._id)==="6b352aa210ed6b5f619152c7"&&String(existing.location).toLowerCase()==="goa")return "city";
 return Object.hasOwn(EXAMPLES,existing.category)?existing.category:"city";
}
function photoSource(n){
 const url=coverCatalog.commons[n]?.url||(PHOTO_IDS[n]?"https://images.unsplash.com/"+PHOTO_IDS[n]+"?fit=crop&w=1000&q=75&fm=jpg":"");
 if(!url)throw Error("Photo source unavailable "+n);
 return {filename:"demo-photo-"+n+".jpg",url,assetIndex:n};
}
function galleryFor(category,index,coverSlot=index,location=""){
 const covers=COVER_POOLS[category]||COVER_POOLS.city;
 const cover=covers[coverSlot%covers.length],used=[cover],goaCity=category==="city"&&String(location).toLowerCase()==="goa";
 const rooms=goaCity?[121,22,23,25]:[22,23,25],baths=[29,30,32],interior=goaCity?[22,23,25,28]:category==="city"?[22,23,25,39,28]:[22,23,25,28];
 const views=category==="beach"?[6,13,35,36,8,18,34]:category==="mountain"?(/leh|srinagar/i.test(location)?[7,10,17,20]:[20,17,7]):category==="city"?(goaCity?[28,25,22,23,121]:[39,40,28]):category==="heritage"?[42,28,25]:category==="forest"?[20,147]:[/sikkim|tirthan|rishikesh/i.test(location)?7:20,20,17];
 const common=category==="beach"?[28,22,23,25,34]:goaCity?[28,25,22,23,121]:[28,22,23,25,42].filter(n=>n!==42||category==="heritage");
 function pick(pool,offset){const choices=pool.filter(n=>!used.includes(n)&&!COVER_IDS.has(n)&&(category==="beach"||!MARINE_PHOTOS.has(n)));if(!choices.length)throw Error("Insufficient suitable photos for "+category);const n=choices[offset%choices.length];used.push(n);}
 pick(rooms,index);pick(baths,index);pick(interior,index+1);pick(views,index+2);pick(common,index+3);
 return used.map((n,i)=>({...photoSource(n),role:["Exterior or property view","Bedroom","Bathroom","Interior","Setting or view","Common area"][i]}));
}
function allocateDemoCovers(items){
 const counters={},seen=new Set();
 return items.map((item,index)=>{
   const category=demoCategory(item),slot=counters[category]||0;
   if(slot>=COVER_POOLS[category].length)throw Error("Not enough distinct "+category+" covers");
   counters[category]=slot+1;const data=demoListing(item,index,slot);
   if(seen.has(data.images[0].filename))throw Error("Cover duplicate");seen.add(data.images[0].filename);return data;
 });
}
const AMENITIES={beach:["wifi","parking","air-conditioning","private-bathroom","breakfast","pool","balcony","outdoor-seating"],mountain:["wifi","parking","private-bathroom","breakfast","room-view","balcony","outdoor-seating"],city:["wifi","parking","air-conditioning","private-bathroom","workspace","breakfast"],heritage:["wifi","private-bathroom","breakfast","garden","outdoor-seating"],adventure:["wifi","parking","private-bathroom","outdoor-seating","room-view"],forest:["parking","private-bathroom","outdoor-seating","garden","room-view"]};
const PROPERTY_NAMES=["Sai","Veranda","Aaranya","The Marigold","Lunara","Cedarlight","Coralbell","Ivory Grove","The Fernwell","Mira Vista","Olive Canopy","Sunspire","Oakmere","Velora","Lotus Haven","Wild Ember","Nirvana Terrace","Silverleaf","Saffron House","Bluebell","Auric","Palmspire","Willowmere","Sylvan Nest","The Amara","Rivermist","Golden Aster","Orchid Vale","Solstice","The Banyan Loft","Moonridge","Roselle","Cloverfield","Serene Bloom","Sandalwood","Pebblebrook","Amberstone","Evermist","Vanya","The Juniper","Meadowglow","Copperleaf","Wildsway","Aster Vale","Cypress Court","Breezehaven","Moss & Maple","The Sunrise","Indigo Canopy","Quiet Willow","Dewstone","Lilyvale","Terra Bloom","Nectarwood","The Zephyr","Casa Aria","Magnolia Bend","Serein","Pine & Pearl","The Camellia","Crestview","Morning Fern","Violet Oak","Azura"];
const PROPERTY_SUFFIXES={beach:["Resort","Seaside Retreat","Villas","Bay Resort","Beach House","Retreat"],mountain:["Retreat","Lodge","Cottage","Homestay","Inn"],city:["Boutique Hotel","Suites","Hotel","Residence"],heritage:["House","Manor","Courtyard","Haveli"],adventure:["Adventure Lodge","Trail Base","Camp","Cabins"],forest:["Eco Retreat","Lodge","Nature Stay","Resort"]};
function demoTitle(category,index){if(category==="city"&&index===36)return "Amberstone Suites";const safeIndex=Math.max(0,Math.floor(index)||0),suffixes=PROPERTY_SUFFIXES[category]||PROPERTY_SUFFIXES.city;const prefix=PROPERTY_NAMES[safeIndex%PROPERTY_NAMES.length];const cycle=Math.floor(safeIndex/PROPERTY_NAMES.length);return prefix+" "+suffixes[(safeIndex+cycle)%suffixes.length]+(cycle?" "+(cycle+1):"");}
function demoListing(existing,index,coverSlot=index){
 const category=demoCategory(existing),example=EXAMPLES[category];
 const title=demoTitle(category,index);
 const photos=galleryFor(category,index,coverSlot,existing.location),price=Math.round((example.base+((index*637)%example.spread))/100)*100;
 return {title,description:example.description+" Illustrative demo listing; photos and prices are examples, not actual property offers.",category,price,images:photos,isDemo:true,amenities:AMENITIES[category],houseRules:["no-smoking","no-parties","quiet-hours","check-in-after-2pm","check-out-before-11am"]};
}
module.exports={PHOTO_IDS,POOLS,COVER_POOLS,MARINE_PHOTOS,demoCategory,demoListing,galleryFor,demoTitle,allocateDemoCovers};