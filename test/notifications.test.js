const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),ejs=require("ejs");
test("welcome toast has an accessible 5-second timer and errors stay visible",async()=>{
 const template=path.resolve(__dirname,"../views/includes/flash.ejs");
 const html=await ejs.renderFile(template,{success:["Welcome To WanderLust"],error:["Check your details"]});
 assert.match(html,/Welcome to WanderLust/);assert.match(html,/data-auto-dismiss="5000"/);assert.equal((html.match(/data-auto-dismiss/g)||[]).length,1);assert.match(html,/role="alert"/);
});
test("notification exits with animation after five seconds and is removed after transition",()=>{
 const timers=[],classes=[],parent={querySelector:()=>null,remove(){this.removed=true}};
 const notice={dataset:{autoDismiss:"5000"},parentElement:parent,classList:{add:x=>classes.push(x)},querySelector:()=>({addEventListener(){}}),remove(){this.removed=true}};
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../public/js/notifications.js"),"utf8"),{document:{querySelectorAll:()=>[notice]},setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length},clearTimeout(){}});
 assert.equal(timers[0].ms,5000);assert(!notice.removed);timers[0].fn();assert.deepEqual(classes,["notice-leaving"]);assert.equal(timers[1].ms,260);timers[1].fn();assert(notice.removed);assert(parent.removed);
});