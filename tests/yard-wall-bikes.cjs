// node tests/yard-wall-bikes.cjs
// Keep wall fixtures clear of both ends of the decorative bike rows.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const {hypot,PI,sin,cos,abs}=Math;
const {items}=require("../kit/yard-spots.json");
const kit=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const bikes=[];
const {leaning}=Function("bike",`
  const {sin,cos,PI,min,max,floor}=Math;
  ${kit.slice(kit.indexOf("const hash="),kit.indexOf("const low="))}
  return {${kit.match(/^  leaning\(.*$/m)[0]}};
`)((x,z)=>bikes.push([x,z]));
const walls=items.filter(([k])=>k==="leaning");
const fixtures=items.filter(([k])=>k==="box"||k==="tap");
for(const [,x,z,a,o] of walls){
  const yaw=a*PI/180;
  bikes.length=0;
  leaning(x,z,yaw,o);
  assert.equal(bikes.length,o.n);
  for(const [type,u,v,b] of fixtures){
    if(a!==b||abs((x-u)*sin(yaw)+(z-v)*cos(yaw))>1)continue;
    const edge=type==="box"?.61:.21;
    for(const [p,q] of bikes){
      // A city bike extends 0.896 m. Include the small yaw jitter.
      const gap=abs((p-u)*cos(yaw)-(q-v)*sin(yaw))-.92-edge;
      assert(gap>.04,`${type} by ${x},${z} overlaps bike row`);
    }
  }
}
// Use the planner's actual candidate rejection, with the rest of the wall empty.
const src=fs.readFileSync(require.resolve("../tools/blender/kit/yard_plan.js"),"utf8");
const planner=new Function(`
  const {min,max,hypot}=Math,P={items:[],log:{}},Y={hit:()=>false};
  const r2=x=>x,deg=x=>x,open=()=>true,clear=()=>true;
  ${src.slice(src.indexOf("const FOOT="),src.indexOf("const LOTS="))}
  ${src.slice(src.indexOf("function add("),src.indexOf("const beside="))}
  return {add,leaningSpace};
`);
for(const [type,x,z,u,v] of [["box",229.67,-605.16,227.02,-604.24],["tap",871.57,-457.43,872.81,-458.6]]){
  const [,,,a,o]=walls.find(r=>r[1]===x&&r[2]===z);
  const next=fixtures.find(r=>r[0]===type&&hypot(r[1]-u,r[2]-v)<1);
  const {add,leaningSpace}=planner();
  assert(add("leaning",x,z,a,o,leaningSpace(o.n)));
  assert.equal(add(type,u,v,a),false);
  assert(add(...next));
}
console.log("PASS wall bicycle rows, utility cabinet and garden tap, planner rejection");
