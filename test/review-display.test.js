const test=require("node:test"),assert=require("node:assert/strict"),ejs=require("ejs"),path=require("path");
test("review summary renders real average and counts, no fabricated ratings when empty",async()=>{
 const file=path.resolve(__dirname,"../views/includes/review-score.ejs");
 const rated=await ejs.renderFile(file,{reviews:[{rating:5},{rating:4},{rating:5}]});
 assert.match(rated,/4\.7/);assert.match(rated,/3 guest reviews/);assert.match(rated,/66\.666/);
 const empty=await ejs.renderFile(file,{reviews:[]});assert.match(empty,/No guest reviews yet/);assert(!empty.includes("review-score-number"));
});