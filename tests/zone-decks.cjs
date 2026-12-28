// node tests/zone-decks.cjs
// The slab lives in the static list. Furniture can be replaced separately.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
const first=src.indexOf("const ITEM="),last=src.indexOf("function placeItem(",first);
assert(first>0&&last>first);
const place=Function("groundY","kind","x","v","yaw",`
 const API={},G_={},proto=k=>k,quad=()=>{},C_MENU=()=>null;
 const box=(color,x,y,z,w,h,d,rx,a)=>({color,x,y,z,w,h,d,a});
 const bake=(dst,id,x,y,z,a)=>dst.push({id,x,y,z,a});
 ${src.slice(first,last)}
 const zone={st:[],sm:[],yd:[],fl:[]};
 lay(zone,kind,x,groundY(x,v),v,yaw,0);
 return {base:zone.st[0],row:YARD.at[0],parts:zone.yd,flora:zone.fl};
`);
const kit=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const swap=Function("yard",`
 const heights=[],record=(x,z,a,o)=>heights.push(o?.y),SET={pergola:record,table:record};
 const put=(k,x,y)=>heights.push(y),planter=(x,y)=>heights.push(y);
 const loc=()=>()=>[0,0],PI=Math.PI;
 ${kit.slice(kit.indexOf("const ZONE="),kit.indexOf("function* swapZone("))}
 const [k,x,y,z,a,i]=yard;
 ZONE[k][1](x,z,a,i,y);
 return heights;
`);
for(const [kind,W,D,r] of [["pergola",4.4,3.2,.04],["cafe",6.2,4.2,.10]]){
 for(const slope of [0,.157,-.135])for(const yaw of [0,.73,-1.5]){
   const X=12,V=41,ground=(x,z)=>43+slope*(x-X-.2*(z-V));
   const {base:b,row:q,parts,flora}=place(ground,kind,X,V,yaw);
   assert(b,"missing permanent deck");
   assert.deepEqual([b.x,b.z,b.a,b.w,b.d],[X,V,yaw,W,D]);
   const top=b.y+b.h/2,bottom=b.y-b.h/2;
   for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
     const h=ground(X+i*W*Math.cos(yaw)+j*D*Math.sin(yaw),V+j*D*Math.cos(yaw)-i*W*Math.sin(yaw));
     assert(bottom<h&&top>h,kind+" leaves a visible gap or buried surface");
   }
   if(!slope)assert(Math.abs(b.h-2*r)<1e-6);
   assert(Math.abs(q[2]+r-top)<1e-6,"replacement furniture");
   const heights=swap(q);
   assert.equal(heights.length,kind==="cafe"?7:1);
   for(const y of heights)assert(Math.abs(y-top)<1e-6,"new furniture is off the deck");
   assert.equal(parts[0].id,kind);
   assert(Math.abs(parts[0].y+(kind==="cafe"?.16:.07)-top)<1e-6,"initial furniture");
   if(kind==="pergola")assert.equal(flora[0][2],parts[0].y);
 }
}
console.log("PASS sloped and level decks, furniture swap and canopy");
