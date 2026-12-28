// node tests/zone-decks.cjs
// The slab lives in the static list. Furniture can be replaced separately.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
const first=src.indexOf("const ITEM="),last=src.indexOf("function placeItem(",first);
assert(first>0&&last>first);
const place=Function("groundY","kind","x","v","yaw","index",`
 const API={},G_={},proto=k=>k,labels=[],quad=(z,c,x,y)=>labels.push(y),C_MENU=()=>null,C_SMALL=()=>null,C_FENCE=()=>null;
 ${src.split("\n").find(l=>l.startsWith("const lw="))}
 const box=(color,x,y,z,w,h,d,rx,a)=>({color,x,y,z,w,h,d,a});
 const bake=(dst,id,x,y,z,a)=>dst.push({id,x,y,z,a});
 ${src.slice(first,last)}
 const zone={st:[],sm:[],yd:[],fl:[],dyn:{},gl:[]};
 lay(zone,kind,x,groundY(x,v),v,yaw,index||0);
 return {st:zone.st,gl:zone.gl,labels,dyn:zone.dyn,base:zone.st[0],row:YARD.at[0],parts:zone.yd,flora:zone.fl};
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

// Scale-model cars and demonstration arms have permanent bases too.
// The moving arm pivot and yellow edge must stay on the same plinth.
for(const [kind,index,id,w,d,offset] of [
 ["armCell",0,"armBase",3.2,3.2,.11],
 ["vehicle",0,"formula",2.4,4,.11],
 ["vehicle",1,"solarCar",2.6,4.4,.05]
]){
 for(const gradient of [0,.165,-.135])for(const yaw of [0,.69,2.87]){
   const ground=(x,z)=>14+gradient*(x-.7*z);
   const {base:b,st,dyn}=place(ground,kind,0,0,yaw,index);
   assert.equal(st.length,2,"missing plinth "+id);
   assert.deepEqual([b.x,b.z,b.w,b.d,b.a],[0,0,w,d,yaw]);
   const top=b.y+b.h/2,p=st[1];
   assert.equal(p.id,id);
   assert(Math.abs(p.y+offset-top)<1e-6);
   if(!gradient)assert(Math.abs(top-14-(kind==="vehicle"?.12:.11))<1e-6);
   if(kind==="armCell")assert(Math.abs(dyn.arms[0].y-p.y-.76)<1e-6);
   for(const i of [-.5,.5])for(const j of [-.5,.5]){
     const h=ground(i*w*Math.cos(yaw)+j*d*Math.sin(yaw),j*d*Math.cos(yaw)-i*w*Math.sin(yaw));
     assert(b.y-b.h/2<h&&top>h);
   }
 }
}

// Measure the actual wings and wheels, not just the nominal base dimensions.
const lib=fs.readFileSync(require.resolve("../assets.js"),"utf8");
const models=Function("THREE",`
  ${lib.slice(lib.indexOf("const T=THREE;"),lib.indexOf("\n",lib.indexOf("const cyl=")))}
  ${src.slice(src.indexOf("const ICO0="),src.indexOf("const TOR="))}
  const WHITE="#ffffff";
  return {${src.slice(src.indexOf(" formula:()=>"),src.indexOf(" booth:k=>"))}};
`)(require("../three.min.js"));
for(const [k,half,tyre] of [["formula",2,.11],["solarCar",2.2,.05]]){
 const g=models[k]();
 g.computeBoundingBox();
 const {min,max}=g.boundingBox;
 assert(min.z>=-half&&max.z<=half,k+" overhangs the edge");
 assert(Math.abs(min.y-tyre)<1e-6,k+" wheel height");
 g.dispose();
}

// The arch and glazing share an origin, as do the sign, field and crop row.
for(const [k,r,half] of [["plot",.09,2.58],["tunnel",.06,3.65]]){
 for(const yaw of [0,.61,1.83]){
  const ground=(x,z)=>10+.082*x-.11*z;
  const {base:b,st,gl,flora,labels}=place(ground,k,0,0,yaw);
  assert(b.h>0,"soil missing for "+k);
  assert.equal(b.d,2*half);
  const top=b.y+b.h/2,q=st[1];
  assert(Math.abs(q.y+r-top)<1e-6);
  if(k==="tunnel"){
    assert.equal(gl[0].id,"tunnelSkin");assert.equal(gl[0].y,q.y);
  }else{
    assert.equal(st[2].id,"plotSign");assert.equal(st[2].y,q.y);
    assert.equal(flora[0][2],q.y);assert.equal(labels[0],q.y);
  }
  for(const i of [-.5,.5])for(const j of [-.5,.5]){
    const x=i*b.w*Math.cos(yaw)+j*b.d*Math.sin(yaw),z=j*b.d*Math.cos(yaw)-i*b.w*Math.sin(yaw);
    assert(b.y-b.h/2<ground(x,z)&&ground(x,z)<top);
  }
 }
}
// Two intersecting rails share one post at each corner.
const posts=Function(`
 const WHITE="",box=(c,x,y,z,w,h)=>({x,z,w,h}),merge=a=>a,part=()=>({}),BOX=0;
 const make={${src.slice(src.indexOf(" plotBase:()=>"),src.indexOf(" weather:()=>"))}};
 return make.plotBase().filter(p=>p.w===.06&&p.h===.6);
`)();
assert.equal(posts.length,16);
assert.equal(new Set(posts.map(p=>p.x.toFixed(2)+","+p.z.toFixed(2))).size,posts.length);
// The pipe stack and track sit on the pad, the cones outside it.
const works=Function(`
 const part=()=>({}),BOX=0,CONE=1,merge=a=>a;
 const box=(c,x,y,z,w,h)=>({c,y,h}),cyl=(c,x,y,z,r,h)=>({pipe:[x,y,z,r,h]});
 const make={${src.slice(src.indexOf(" construct:()=>"),src.indexOf(" bedRim:()=>"))}};
 return make.construct();
`)();
const pipes=works.filter(p=>p.pipe).map(p=>p.pipe);
assert.equal(new Set(pipes.map(p=>p.join(","))).size,pipes.length,"coincident pipes");
assert.equal(pipes.length,2);
const track=works.find(p=>p.c==="#2b2b2b");
assert(Math.abs(track.y-track.h/2-.03)<1e-6);
for(const yaw of [0,.7,-1.82]){
 const h=(x,z)=>80-.086*x+.04*z,{base:b,st,labels}=place(h,"construct",2,-4,yaw);
 assert(b.h>0&&st[1].id==="construct","pad under fence");
 const top=b.y+b.h/2;
 assert(Math.abs(st[1].y+.03-top)<1e-6);
 assert.equal(labels.length,5);
 assert(labels.every(y=>Math.abs(y-top)<1e-6));
 for(const i of [-.5,.5])for(const j of [-.5,.5]){
  const v=h(b.x+i*b.w*Math.cos(yaw)+j*b.d*Math.sin(yaw),b.z+j*b.d*Math.cos(yaw)-i*b.w*Math.sin(yaw));
  assert(b.y-b.h/2<v&&v<top);
 }
 const cones=st.filter(p=>p.id==="workCone");
 assert.equal(cones.length,5);
 for(const p of cones){
  assert(h(p.x,p.z)-p.y<.075);
  for(const i of [-.19,.19])for(const j of [-.19,.19])assert(p.y<h(p.x+i,p.z+j));
 }
}
console.log("PASS work sites, decks, seats, display plinths, crops, signs, unique posts and glazing");
