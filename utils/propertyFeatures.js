const amenityOptions=[
 {key:"wifi",label:"Wi-Fi",icon:"wifi"},{key:"parking",label:"Free parking",icon:"p-circle"},
 {key:"air-conditioning",label:"Air conditioning",icon:"snow"},{key:"private-bathroom",label:"Private bathroom",icon:"droplet"},
 {key:"breakfast",label:"Breakfast available",icon:"cup-hot"},{key:"pool",label:"Swimming pool",icon:"water"},
 {key:"balcony",label:"Balcony or terrace",icon:"sun"},{key:"workspace",label:"Dedicated workspace",icon:"laptop"},
 {key:"garden",label:"Garden",icon:"flower1"},{key:"outdoor-seating",label:"Outdoor seating",icon:"tree"},
 {key:"room-view",label:"Scenic room view",icon:"image"},{key:"kitchen",label:"Kitchen access",icon:"egg-fried"}
];
const ruleOptions=[
 {key:"no-smoking",label:"No smoking indoors",icon:"slash-circle"},
 {key:"no-parties",label:"No parties or events",icon:"volume-mute"},
 {key:"pets-on-request",label:"Pets on request",icon:"heart"},
 {key:"quiet-hours",label:"Respect quiet hours",icon:"moon-stars"},
 {key:"check-in-after-2pm",label:"Check-in after 2:00 PM",icon:"box-arrow-in-right"},
 {key:"check-out-before-11am",label:"Check-out before 11:00 AM",icon:"box-arrow-right"}
];
function normalizeKeys(raw,options){
 const allowed=new Set(options.map(x=>x.key));
 const list=Array.isArray(raw)?raw:typeof raw==="string"?raw.split(","):[];
 return [...new Set(list.filter(v=>typeof v==="string"&&allowed.has(v)))];
}
module.exports={amenityOptions,ruleOptions,normalizeKeys};