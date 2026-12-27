// node tests/kerb-plants.cjs
// The metre mask straddles the edge. Decorative grass needs the actual
// stone, and must not fall back to a raised, missing or cut crossing.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const nature=read("kit-nature.js"),road=read("roads.js");
const cut=(a,b)=>{
  const i=nature.indexOf(a),j=nature.indexOf(b,i);
  assert(i>=0&&j>i);
  return nature.slice(i,j);
};
const make=Function("G","R",`
const window={},API={},Group=class{},layers=[],Q={small:40},FK=1,GREENS=[],leafC=()=>0;
${cut("const h32=","function vn(")}
${cut("const HC=","function ford(")}
${cut("const inMap=","function zone(")}
${cut("function* curbs(","function* build(")}
return {ground,curbs,RH};`);
function roadRows(opt){
  const R={ready:true};
  const a=road.search(/(?:const|let) KERBS=\[\]/),b=road.indexOf("function sidewalkStrip(",a);
  assert(a>0&&b>a);
  new Function("API","window","qs",road.slice(a,b))(R,{},new URLSearchParams(opt));
  return R;
}
const path=z=>Array.from({length:201},(_,i)=>[i*2-200,z]);
const kerb=(z,top)=>Float32Array.from(path(z).flatMap(([x,k])=>[x,k,0,1,top,top===.15?2.1:0]));
const floor=(x,z)=>13+x*.02+z*.11;
function place(){
  const R=roadRows("");
  const stones=[[0,kerb(4,.15)],[1,kerb(26,.13)],[0,kerb(42,.03)]];
  R.kerbs().push(...stones);
  const taken=R.takeKerbs("rail");
  R.takeKerbs("queue");
  let calls=0;
  const G={B:[],D:{a:[],bounds:[-210,-9,210,60],r:[0,22,38,48].map(z=>({p:path(z),t:"residential"}))},
    buildingAt:x=>x>=180};
  Object.assign(R,{
    isRoad:x=>x< -180,isCrosswalk:x=>Math.abs(x)<22,
    roadAt(){calls++;return {half:4,side:1,dist:0};},
    surfaceH:(x,z)=>floor(x,z)+.2,groundHeight:floor
  });
  const {ground,curbs}=make(G,R);
  let steps=0;
  for(const _ of ground())steps++;
  const placed=[],dst={put(_,name,x,y,z,opts){
    assert.equal(name,"crack-weed");
    assert(Math.abs(x)>=22&&x>=-180&&x<180);
    const walk=z>4&&z<4.18,edge=z>26&&z<26.15;
    assert(walk||edge,"planted off the visible strip");
    assert(Math.abs(y-floor(x,z)-(walk?.2:.18)+.006)<1e-6,"incorrect kerb height");
    placed.push([x,y,z,opts.s]);
  }};
  for(let x=-224;x<224;x+=16)for(let z=-16;z<64;z+=16)
    for(const _ of curbs(dst,x,z,x+16,z+16)){}
  assert(placed.filter(p=>p[2]<20).length>4&&placed.filter(p=>p[2]>20).length>4);
  assert.equal(placed.length,new Set(placed.map(p=>p[0]+","+p[2])).size);
  assert(steps>0,"never yielded during indexing");
  assert.equal(calls,0,"repeated the road centre search");
  assert.equal(taken.length,3,"invalidated a running builder");
  assert.equal(R.kerbs().length,0,"retained the original strips");
  return placed;
}
const plants=place();
assert.deepEqual(place(),plants);
for(const order of [["nature","queue","rail"],["rail","nature","queue"],["queue","rail","nature"]]){
  const R=roadRows("");
  R.kerbs().push([0,kerb(4,.15)]);
  for(const key of order)assert.equal(R.takeKerbs(key).length,1);
  assert.equal(R.kerbs().length,0);
}
const off=roadRows("rail=0&kitnature=0");
off.kerbs().push([1,kerb(26,.13)]);
assert.equal(off.takeKerbs("queue").length,1);
assert.equal(off.kerbs().length,0);
console.log("PASS raised strips, lowered crossing, missing edge, disabled modules and",plants.length,"stable placements");
