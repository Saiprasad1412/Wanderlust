const CHECK_IN_OFFSET=8.5*60*60*1000; // 14:00 IST on the calendar date stored at UTC midnight
const CHECK_OUT_OFFSET=5.5*60*60*1000; // 11:00 IST
function policy(booking,now=new Date()){
 const start=booking.startDate?new Date(booking.startDate).getTime():NaN;
 const end=booking.endDate?new Date(booking.endDate).getTime():NaN;
 const cutoff=new Date(start+CHECK_IN_OFFSET),checkout=new Date(end+CHECK_OUT_OFFSET);
 const beforeCheckIn=Number.isFinite(+cutoff)&&+now<+cutoff;
 const paid=booking.status==="confirmed"&&!!booking.paymentId;
 const legacyPending=booking.status==="pending"&&!booking.orderId&&!booking.checkoutKey;
 return {eligible:beforeCheckIn&&(booking.status==="confirmed"||legacyPending),
   cutoff:Number.isFinite(+cutoff)?cutoff:null,
   checkedIn:Number.isFinite(+cutoff)&&+now>=+cutoff,
   completed:Number.isFinite(+checkout)&&+now>=+checkout,
   paid,refundNote:booking.testMode?"Test booking only. No real money was charged or refunded.":paid?"Cancellation does not issue an automatic refund. Contact support for refund eligibility.":"No verified payment to refund."};
}
module.exports={policy,CHECK_IN_OFFSET};