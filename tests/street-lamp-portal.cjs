// node tests/street-lamp-portal.cjs
// The two lanes at 917 have their own floor outside the ordinary road grid.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(require.resolve("../"+f+".js"),"utf8");
const src=read("streetscape");
const start=src.indexOf("  const PADS="),end=src.indexOf("  const covered=new Map()",start);
assert(start>0&&end>start);
const build=Function("window","G","R",`
  const inside=()=>true,flags=()=>0,busy=()=>false,inWater=()=>false,nearCW=()=>false;
  ${src.slice(start,end)}
  return lampOK;
`);
const w={};
Function("globalThis",read("fleet-specs"))(w);
Function("window","location","PondTerrain",read("parking-917"))(w,{search:""},{refine:()=>({})});
const no=()=>false;
const G={buildingAt:no},R={isRoad:no,isCrosswalk:no};
const x=588.70505,z=-423.25420,p=w.Parking917;
assert(build({},G,R)(x,z),"old pages without this portal still work");
p.mount(null,null,()=>41.8);
const fits=build(w,G,R);
assert(Math.abs(z-(p.centre-1.8))<w.FleetSpecs.avante.width/2,"the old post is in the car body");
assert.equal(fits(x,z),false,"normal lamp in the inbound lane");
for(let u=p.front;u<=p.road;u+=.25){
  for(const side of [-1,1]){
    assert(!fits(u,p.centre+side*1.8));
    assert(!fits(u,p.centre+side*(p.halfWidth(u)-.02)));
    assert(fits(u,p.centre+side*(p.halfWidth(u)+2)));
  }
}
assert(!build(w,G,{...R,isRoad:()=>true})(x,z-10));
assert(!build(w,{buildingAt:()=>true},R)(x,z+10));
console.log("PASS portal lane clearance and ordinary roadside lamps");
