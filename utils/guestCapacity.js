const MAX_ROOMS=5,MAX_ADULTS=4,MAX_CHILDREN=2;
function validRoomGuests(adults,children,rooms=1){
 return Number.isInteger(rooms)&&rooms>=1&&rooms<=MAX_ROOMS&&Number.isInteger(adults)&&Number.isInteger(children)&&adults>=rooms&&children>=0&&children<=MAX_CHILDREN*rooms&&adults<=MAX_ADULTS*rooms-Math.ceil(children/MAX_CHILDREN);
}
function prefillRoomGuests(adults,children,rooms){
 const r=rooms===undefined?1:Number(rooms),a=adults===undefined?2:Number(adults),c=children===undefined?0:Number(children);
 if(validRoomGuests(a,c,r))return {rooms:r,adults:a,children:c,guestNotice:""};
 const safeRooms=Number.isInteger(r)?Math.min(MAX_ROOMS,Math.max(1,r)):1;
 const safeChildren=Number.isInteger(c)?Math.min(MAX_CHILDREN*safeRooms,Math.max(0,c)):0;
 const safeAdults=Number.isInteger(a)?Math.min(MAX_ADULTS*safeRooms-Math.ceil(safeChildren/MAX_CHILDREN),Math.max(safeRooms,a)):safeRooms;
 return {rooms:safeRooms,adults:safeAdults,children:safeChildren,guestNotice:"Please review your guest selection. Each room requires at least one adult and accommodates four adults, or up to three adults and two children."};
}
module.exports={validRoomGuests,prefillRoomGuests,MAX_ROOMS};