const test=require("node:test"),assert=require("node:assert/strict"),{policy}=require("../utils/cancellationPolicy");
const b={startDate:new Date("2090-01-31"),endDate:new Date("2090-02-01"),status:"confirmed",paymentId:"pay_test",testMode:true};
test("cancellation closes on check-in day at 14:00 IST and completed stays are read-only",()=>{
 assert.ok(policy(b,new Date("2090-01-31T08:29:59Z")).eligible);
 assert.equal(policy(b,new Date("2090-01-31T08:30:00Z")).eligible,false);
 assert.ok(policy(b,new Date("2090-01-31T08:30:00Z")).checkedIn);
 assert.equal(policy(b,new Date("2090-02-01T05:29:59Z")).completed,false);
 assert.ok(policy(b,new Date("2090-02-01T05:30:00Z")).completed);
 assert.equal(policy({...b,status:"cancelled"},new Date("2090-01-30")).eligible,false);
 assert.equal(policy({...b,status:"pending",checkoutKey:"claim"},new Date("2090-01-30")).eligible,false);
 assert.match(policy(b).refundNote,/No real money/);
});