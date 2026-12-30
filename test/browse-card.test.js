const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
test("browse card has one cover and normal detail link; gallery controls are detail-only",()=>{
 const card=fs.readFileSync(path.join(__dirname,"../views/includes/stay-card.ejs"),"utf8");
 const gallery=fs.readFileSync(path.join(__dirname,"../views/includes/property-photos.ejs"),"utf8");
 assert.match(card,/href="\/listing\/<%= listing\._id %>"/);
 assert.match(card,/listing\.image\.url/);
 assert(!card.includes("data-gallery-index"));assert(!card.includes("data-gallery-urls"));
 assert.match(card,/save-stay/);assert.match(gallery,/data-gallery-index/);assert.match(gallery,/data-gallery-urls/);
});