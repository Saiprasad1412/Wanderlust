const test=require("node:test"),assert=require("node:assert/strict"),ejs=require("ejs"),path=require("node:path");
const {amenityOptions,ruleOptions}=require("../utils/propertyFeatures");
test("new hosting editor keeps actual listing field names and multi-photo upload",async()=>{
 const file=path.resolve(__dirname,"../views/includes/listing-form.ejs"),html=await ejs.renderFile(file,{listing:null,amenityOptions,ruleOptions});
 for(const field of ["title","description","category","location","country","price","image"])assert.match(html,new RegExp('name="'+field+'"'));
 assert.match(html,/action="\/listing"/);assert.match(html,/id="image" type="file" name="image"[^>]*multiple/);assert.match(html,/id="hostPreviewName"/);assert.match(html,/hostCompletion/);assert.match(html,/name="amenities\[\]"/);assert.match(html,/name="houseRules\[\]"/);
});
test("edit hosting editor retains existing photos, revision and cover controls",async()=>{
 const file=path.resolve(__dirname,"../views/includes/listing-form.ejs"),html=await ejs.renderFile(file,{listing:{_id:"123",title:"A stay",location:"Hyderabad",country:"India",category:"city",price:2000,description:"Edit",images:[{url:"/one.png"},{url:"/two.png"}],amenities:["wifi"]},photoRevision:"test-revision",amenityOptions,ruleOptions});
 assert.match(html,/action="\/listing\/123\?_method=PUT"/);assert.match(html,/name="listing\[title\]"/);assert.match(html,/name="listing\[image\]"/);assert.match(html,/name="photoRevision" value="test-revision"/);assert.match(html,/id="currentGallery"/);assert.match(html,/Make cover/);assert.match(html,/name="featuresPresent"/);
});
test("signed in navbar offers one unified menu, with hosting and profile controls inside",async()=>{
 const file=path.resolve(__dirname,"../views/includes/navbar.ejs"),html=await ejs.renderFile(file,{currUser:{username:"Demo",email:"demo@example.invalid"},currentPath:"/"});
 const nav=html.slice(0,html.indexOf("</header>"));assert.equal((nav.match(/data-bs-toggle="offcanvas"/g)||[]).length,1);assert(!nav.includes("/listing/create"));assert.match(html,/id="siteMenu"/);assert.match(html,/href="\/listing\/create"/);assert.match(html,/href="\/listing\/mylistings"/);assert.match(html,/id="editProfileSidebar"/);assert(!html.includes('id="profileSidebar"'));
});