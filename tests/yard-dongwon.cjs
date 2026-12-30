// node tests/yard-dongwon.cjs
// Replay Streetscape's four anchors at 113. Check the outer edges, including
// both wheels, against the two clear strips measured beside the sidewalk.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),zlib=require("node:zlib");
const T=require("../three.min.js"),{fix}=require("../kit/yard-spots.json");
const boxes={};
for(const name of ["yard","yard-ride","yard-booth"]){
  const b=zlib.gunzipSync(fs.readFileSync(require.resolve("../kit/"+name+".kit.gz")));
  for(const p of JSON.parse(b.subarray(8,8+b.readUInt32LE(4))).parts)boxes[p.id]=p.box;
}
const e=new T.Matrix4().makeRotationY(-1.6550122492959265).elements;
const layer=(...rows)=>({items:rows.map(([x,z])=>({x,z,e}))});
const layers={
  rack:layer([39.316221,-339.557021]),bins:layer([41.65401,-343.474257]),
  vend:layer([41.925771,-341.343847],[41.837449,-340.297569])
};
const src=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const run=Function("window","Kit","Roads","Streetscape","location","fix","batch",
  src.slice(0,src.indexOf("boot().catch"))+`
  G=window.__g;R=Roads;A={};FIX=fix;
  B.test=batch;
  for(const id of batch.ids)OWN[id]="test";
  for(const step of swapStreet())void step;
})();`);
const Kit={families:{yard:{idx:new Map(),cells:new Map()}}},Streetscape={ready:true,layers};
const Roads={isRoad:x=>x<37.3,isCrosswalk:()=>false};
const __g={buildingAt:()=>false,standingHeight:(x,z)=>40+.045*(z+358)};
const parts=[];
run({THREE:T,__g,Kit,Streetscape},Kit,Roads,Streetscape,{search:""},fix,{
  ids:Object.keys(boxes),hide(){},put(id,x,y,z,o){return parts.push({id,x,y,z,o})-1;}
});
for(const {id,x,y,z,o} of parts){
  const rack=/^(bike-|rack-hoop)/.test(id),box=boxes[id], [rx=0,rz=0]=o.tilt||[];
  const rot=new T.Euler(rx,o.yaw,rz,"XZY");
  for(let i=0;i<8;i++){
    const p=new T.Vector3(...[0,1,2].map(k=>box[i&(1<<k)?k+3:k])).applyEuler(rot);
    const u=p.x+x,v=p.z+z;
    // North of the building number sign, or in the recess before the shop.
    const free=rack ? u>40.5&&u<43.5&&v>-357&&v<-353 : u>39.5&&v>-344.9&&v<-338&&u<41.1-.18*(v+343);
    assert(free,id+" outside the clear strip at "+u+","+v);
  }
}
const count=re=>parts.filter(p=>re.test(p.id)).length;
assert.equal(count(/^rack-hoop$/),4);
assert.equal(count(/^bike-/),2);
assert.equal(count(/^sort-/),3);
assert.equal(count(/^vend-/),2);
console.log("PASS Dongwon Hall sidewalk, doorway and curved glass clearance");
