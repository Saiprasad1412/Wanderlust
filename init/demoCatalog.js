const PHOTO_IDS = {"21":"photo-1564501049412-61c2a3083791","30":"photo-1744869524920-f0efc925b82f","3":"photo-1571896349842-33c89424de2d","10":"photo-1493246507139-91e8fad9978e","28":"photo-1517248135467-4c7edcad34c4","15":"photo-1602391833977-358a52198938","16":"photo-1521401830884-6c03c1c87ebb","2":"photo-1501785888041-af3ef285b470","34":"photo-1733829994889-4a224e674c7b","13":"photo-1602088113235-229c19758e9f","36":"photo-1719101683541-f47dc8751123","32":"photo-1789121274502-84fe89234993","9":"photo-1502784444187-359ac186c5bb","19":"photo-1518684079-3c830dcef090","14":"photo-1533619239233-6280475a633a","6":"photo-1571003123894-1f0594d2b5d9","24":"photo-1542314831-068cd1dbfeeb","11":"photo-1504280390367-361c6d9f38f4","8":"photo-1622396481328-9b1b78cdd9fd","20":"photo-1586375300773-8384e3e4916f","18":"photo-1585543805890-6051f7829f98","5":"photo-1520250497591-112f2f40a3f4","23":"photo-1566665797739-1674de7a421a","12":"photo-1618140052121-39fc6db33972","22":"photo-1618773928121-c32242e63f39","1":"photo-1552733407-5d5c46c3bb3b","7":"photo-1464822759023-fed622ff2c3b","25":"photo-1590490360182-c33d57733427","29":"photo-1797679332213-141b50258d61","27":"photo-1584132967334-10e028bd69f7","4":"photo-1566073771259-6a8506099945","17":"photo-1470165301023-58dab8118cc9","35":"photo-1700807309047-aee933b0db12"};
const POOLS={
 beach:[5,6,27,13,22,23,3,4,21,24],
 mountain:[12,17,20,7,22,25,10,2],
 city:[21,22,23,25,28,24,3,4],
 heritage:[25,4,28,3,22,24,21,23],
 adventure:[11,15,16,12,7,20,2,17],
 forest:[16,20,12,15,1,11,17,7]
};
const EXAMPLES={
 beach:{names:["Azure Bay Resort","Palm Grove Beach Retreat","Coastal Haven Villa","Ocean Breeze Homestay"],base:2400,spread:5200,description:"A coastal retreat concept with comfortable rooms, a poolside lounge, air conditioning, Wi-Fi and breakfast options. Enjoy a relaxed beach break."},
 mountain:{names:["Cedar Ridge Lodge","Pinecrest Mountain Cottage","Valley View Retreat","Cloudline Hill Homestay"],base:1700,spread:3900,description:"A mountain escape concept with cosy rooms, valley views, Wi-Fi, warm bedding and outdoor seating. Ideal for quiet hill getaways."},
 city:{names:["Urban Nest Hotel","Metro View Suites","Citylight Serviced Apartment","Central Park Boutique Hotel"],base:1700,spread:4900,description:"A city accommodation concept with comfortable beds, air conditioning, Wi-Fi, a work desk and convenient access to local attractions."},
 heritage:{names:["Amber Courtyard Haveli","Royal Courtyard Boutique Hotel","Heritage Manor","Old Town Residency"],base:2400,spread:5800,description:"A heritage-inspired lodging concept with welcoming rooms, traditional design details, breakfast options, Wi-Fi and a courtyard setting."},
 adventure:{names:["Trailhead Camp","Summit Adventure Lodge","Wild Trail Cabin","Adventure Base Hostel"],base:1100,spread:2700,description:"An outdoor adventure stay concept with simple accommodation, open-air seating, camping or trekking inspiration and a relaxed nature setting."},
 forest:{names:["Canopy Forest Lodge","Greenleaf Treehouse","Woodland Retreat","Wild Grove Eco Stay"],base:1500,spread:3800,description:"A forest getaway concept surrounded by greenery, featuring cosy cabins, walking trail inspiration, quiet outdoor spaces and a nature-first atmosphere."}
};
function galleryFor(category,index){
 const exterior={
  beach:[3,4,5,21,24],mountain:[12,17,20],city:[21,24,3],heritage:[4,21,3],adventure:[12,16,11],forest:[16,12,20]
 }[category]||[21,24,3];
 const view={beach:[27,35,36,13],mountain:[34,7,17,20],city:[34,35,36],heritage:[34,35,27],adventure:[2,7,15,20],forest:[20,1,15,17]}[category]||[34,35,36];
 const rooms=[22,23,25,34],baths=[29,30,32],interiors=[22,23,25,28,34],common=[3,4,6,21,24,27,28,20,12],used=[];
 function pick(pool,offset){const clean=pool.filter(n=>PHOTO_IDS[n]&&!used.includes(n));if(!clean.length)throw Error("Insufficient illustrative gallery photographs");const n=clean[offset%clean.length];used.push(n);return n}
 pick(exterior,index);pick(rooms,index);pick(baths,index);pick(interiors,index+1);pick(view,index+2);pick(common,index+3);
 return used.map((n,i)=>({filename:"demo-photo-"+n+".jpg",url:"https://images.unsplash.com/"+PHOTO_IDS[n]+"?fit=crop&w=1000&q=75&fm=jpg",assetIndex:n,role:["Exterior","Bedroom","Bathroom","Interior","Balcony or view","Common area"][i]}));
}
const AMENITIES={beach:["wifi","parking","air-conditioning","private-bathroom","breakfast","pool","balcony","outdoor-seating"],mountain:["wifi","parking","private-bathroom","breakfast","room-view","balcony","outdoor-seating"],city:["wifi","parking","air-conditioning","private-bathroom","workspace","breakfast"],heritage:["wifi","private-bathroom","breakfast","garden","outdoor-seating"],adventure:["wifi","parking","private-bathroom","outdoor-seating","room-view"],forest:["parking","private-bathroom","outdoor-seating","garden","room-view"]};
const PROPERTY_NAMES=["Sai","Veranda","Aaranya","The Marigold","Lunara","Cedarlight","Coralbell","Ivory Grove","The Fernwell","Mira Vista","Olive Canopy","Sunshore","Oakmere","Velora","Lotus Haven","Wild Ember","Nirvana Terrace","Silverleaf","Saffron House","Bluebell","Auric","Palmspire","Willowmere","Sylvan Nest","The Amara","Rivermist","Golden Aster","Orchid Vale","Solstice","The Banyan Loft","Moonridge","Roselle","Cloverfield","Serene Bloom","Sandalwood","Pebblebrook","Amberstone","Evermist","Vanya","The Juniper","Meadowglow","Copperleaf","Wildsway","Aster Cove","Cypress Court","Breezehaven","Moss & Maple","The Sunrise","Indigo Canopy","Quiet Willow","Dewstone","Lilyvale","Terra Bloom","Nectarwood","The Zephyr","Casa Aria","Magnolia Bend","Serein","Pine & Pearl","The Camellia","Crestview","Morning Fern","Violet Oak","Azura"];
const PROPERTY_SUFFIXES={beach:["Beach Resort","Seaside Retreat","Coastal Villas","Bay Resort"],mountain:["Hill Retreat","Mountain Lodge","View Cottage","Highland Homestay"],city:["Boutique Hotel","Suites","Urban Hotel","Residence"],heritage:["Heritage House","Manor","Courtyard Hotel","Haveli"],adventure:["Adventure Lodge","Trail Base","Nature Camp","Cabins"],forest:["Eco Retreat","Forest Lodge","Treehouse Stay","Nature Resort"]};
function demoTitle(category,index){const safeIndex=Math.max(0,Math.floor(index)||0),suffixes=PROPERTY_SUFFIXES[category]||PROPERTY_SUFFIXES.city;const prefix=PROPERTY_NAMES[safeIndex%PROPERTY_NAMES.length];const cycle=Math.floor(safeIndex/PROPERTY_NAMES.length);return prefix+" "+suffixes[(safeIndex+cycle)%suffixes.length]+(cycle?" "+(cycle+1):"");}
function demoListing(existing,index){
 const category=Object.hasOwn(EXAMPLES,existing.category)?existing.category:"city",example=EXAMPLES[category];
 const title=demoTitle(category,index);
 const photos=galleryFor(category,index),price=Math.round((example.base+((index*637)%example.spread))/100)*100;
 return {title,description:example.description+" Illustrative demo listing; photos and prices are examples, not actual property offers.",category,price,images:photos,isDemo:true,amenities:AMENITIES[category],houseRules:["no-smoking","no-parties","quiet-hours","check-in-after-2pm","check-out-before-11am"]};
}
module.exports={PHOTO_IDS,POOLS,demoListing,galleryFor,demoTitle};