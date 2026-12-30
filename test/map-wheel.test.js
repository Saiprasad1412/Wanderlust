const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
test("map click activates wheel, double-click exits rather than zooming, Esc and leave also exit",()=>{
 const window=new EventTarget(),document=new EventTarget(),container=new EventTarget(),hint={textContent:""};
 container.dataset={};container.parentElement={querySelector:()=>hint};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../public/js/map-engine.js"),"utf8"),{window,document});
 const changes=[],wheel=window.bindWanderMapWheel(container,active=>changes.push(active));
 function click(pointerType="mouse"){const e=new Event("pointerdown");Object.assign(e,{button:0,pointerType});container.dispatchEvent(e)}
 assert.equal(wheel.active,false);
 click("touch");assert.equal(wheel.active,false);
 click();assert.equal(wheel.active,true);assert.match(hint.textContent,/Double-click/);
 const dbl=new Event("dblclick",{cancelable:true});container.dispatchEvent(dbl);assert.equal(dbl.defaultPrevented,true);assert.equal(wheel.active,false);
 click();const esc=new Event("keydown");esc.key="Escape";document.dispatchEvent(esc);assert.equal(wheel.active,false);
 click();container.dispatchEvent(new Event("pointerleave"));assert.equal(wheel.active,false);
 click();wheel.disengage();assert.equal(wheel.active,false);
 wheel.dispose();click();assert.equal(wheel.active,false);
});
test("explore map activates on mouse hover while property map requires click",()=>{
 const window=new EventTarget(),document=new EventTarget(),container=new EventTarget(),hint={textContent:""};
 container.id="resultsMap";container.dataset={};container.parentElement={querySelector:()=>hint};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../public/js/map-engine.js"),"utf8"),{window,document});
 const wheel=window.bindWanderMapWheel(container);
 assert.equal(wheel.active,false);assert.match(hint.textContent,/Scroll over/);
 const touch=new Event("pointerenter");touch.pointerType="touch";container.dispatchEvent(touch);assert.equal(wheel.active,false);
 const mouse=new Event("pointerenter");mouse.pointerType="mouse";container.dispatchEvent(mouse);assert.equal(wheel.active,true);
 container.dispatchEvent(new Event("pointerleave"));assert.equal(wheel.active,false);
});