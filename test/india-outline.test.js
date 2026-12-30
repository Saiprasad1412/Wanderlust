const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
test("official Survey of India geometry covers claimed northern areas and not adjacent foreign cities",()=>{
 const geo=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../public/maps/india-official.geojson"),"utf8")),polygons=geo.features[0].geometry.coordinates;
 const inRing=([x,y],ring)=>{let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside}return inside};
 const covers=point=>polygons.some(p=>inRing(point,p[0])&&!p.slice(1).some(r=>inRing(point,r)));
 for(const p of [[73.47,34.37],[74.31,35.92],[79.8,35.1],[77.2,28.6]])assert(covers(p),String(p));
 for(const p of [[74.35,31.55],[116.4,39.9]])assert(!covers(p),String(p));
 const source=fs.readFileSync(path.resolve(__dirname,"../public/js/openmap-entry.js"),"utf8");
 assert.match(source,/layer\["source-layer"\]!=="boundary"/);assert.match(source,/india-official\.geojson/);
});