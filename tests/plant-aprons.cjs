// node tests/plant-aprons.cjs
// Render-only aprons (including 310) keep the normal vehicle mask. Physical
// pavement must exclude plants all the same, even on a narrow wall strip.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const road=read("roads.js"),nature=read("kit-nature.js");
const at=road.indexOf("const pavedLots=[];"),stop=road.indexOf("  const pip=",road.indexOf("function drawParking(",at));
assert(at>0&&stop>at);
const R={blocked:()=>false,groundHeight:()=>3};
const pave=Function("T","API",`
  const D={a:[]};
  const X0=-2100,Z0=-2100,X1=2100,Z1=2100,computerApron=null,gH=()=>3,LIFT=.05,AU=1,UP={},ASP={v(){},tri(){}};
  ${road.slice(at,stop)}}
  return (ar,visual=true)=>drawParking(ar,visual);
`)(T,R);
const start=road.indexOf("[9.4,1454]"),end=road.indexOf("]},true)",start);
assert(start>0&&end>start);
const P=JSON.parse("["+road.slice(start,end)+"]");
pave({t:"parking",p:P});
pave({t:"parking",p:[[-64,-28.2],[64,-28.2],[64,-28.02],[-64,-28.02]]});
assert.equal(R.isParkingApron(12.6954,1501.5063),true);
assert(R.isParkingApron(18,1460));
const library=road.match(/const libraryParking=\{t:"parking",p:(\[.*\])\};/);
assert(library);
pave({t:"parking",p:JSON.parse(library[1])},false);
assert(R.isParkingApron(113.89,395.181));
const slice=(a,b)=>{
  const i=nature.indexOf(a),j=nature.indexOf(b,i);
  assert(i>=0&&j>i);return nature.slice(i,j);
};
const G={D:{bounds:[-2100,-2100,2100,2100],r:[],a:[]},NODES:[],
 B:[{bb:[-28,-28,28,28],p:[[-28,-28],[28,-28],[28,28],[-28,28]]}]};
const N=Function("G","R",`
  const window={},API={},layers=[],Group=class{},Q={small:40},FK=1,leafC=()=>0,season=2,LEAFY=[],GREENS=[];
  ${slice("const h32=","function vn(")}
  ${slice("const HC=","function ford(")}
  ${slice("const inMap=","function wall(")}
  ${slice("function* feet(","function* curbs(")}
  return {ground,zone,feet};
`)(G,R);
for(const _ of N.ground()){}
assert.equal(N.zone(18,1460,.28),0,"grass would grow through the parking apron");
assert.equal(N.zone(12,1445,1.1),0);
assert.equal(N.zone(113.89,395.181,.28),0,"library parking at the edge of the driving mask");
assert.equal(N.zone(12.6954,1501.5063,.28),0);
assert.equal(N.zone(8.5,1440,.28),3,"the open verge beside the sloped boundary remains plantable");
assert.equal(N.zone(40,1460,.28),3);
let n=0;
const dst={put(_,id,x,y,z){n++;assert(!R.isParkingApron(x,z),id+" on a narrow strip");}};
for(const _ of N.feet(dst,-32,-32,32,32)){}
assert(n>12);
assert(!R.isRoad&&R.blocked(18,1460)===false);
console.log("PASS parking apron vegetation, walls and open verge",n);
