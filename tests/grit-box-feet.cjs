// node tests/grit-box-feet.cjs
// Follow the real bends() candidate loop. At these two steep roads the
// old outer slot straddles the curb. Test the final site, including blockers.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
const start=src.indexOf("function* bends()"),loop=src.indexOf("for(let s=16;",start);
const stop=src.indexOf("let run=null;",loop);
assert(start>=0&&loop>start&&stop>loop);
const build=Function("p","free","out",`
  const CH=[{len:40,S:[{a:{camp:true}}]}],S=null,grits=[];
  const at=(c,s)=>s===16?p:{x:s,z:0},road=x=>x*.1,near=()=>false;
  const yawOf=Math.atan2,H=(x,z)=>{out.paint=[x,z];return .5;};
  const lean=(id,x,z,yaw,r)=>out.items.push({id,x,z,yaw,r});
  ${src.slice(start,stop)}
  }}
  for(const _ of bends()){}
  return grits;
`);
const close=(x,y)=>Math.abs(x-y)<1e-5;
function check(x,z,rx,rz,dz,blocked=false){
  const p={x,z,rx,rz,h:6.2},bx=x+rx*8.8,bz=z+rz*8.8;
  const out={items:[]},free=(ax,az,r,o)=>{
    assert.equal(r,.68);assert(o.path&&o.slope);
    return close(ax,bx)&&(!blocked||!close(az,bz+dz));
  };
  const used=build(p,free,out);
  if(blocked){
    assert.deepEqual(out.items,[],"a blocked replacement cannot fall back onto the edge");
    assert.deepEqual(used,[]);return;
  }
  assert.equal(out.items.length,1);
  const a=out.items[0];
  assert.equal(a.id,"grit-box");
  assert(close(a.x,bx)&&close(a.z,bz+dz),"both feet need the same surface");
  assert(close(out.paint[0],bx)&&close(out.paint[1],bz),"retain original colour");
  assert.equal(a.yaw,Math.atan2(-rx,-rz));
  assert.equal(a.r,.6);
  assert.deepEqual(used,[[a.x,a.z]]);
}
for(const [x,z,rx,rz,dz] of [
  [291.354133,-463.957782,.314962763,-.949104029,.30],
  [22.538538,-437.250664,-.022324403,-.999750779,-1.10]
]){
  check(x,z,rx,rz,dz);
  check(x,z,rx,rz,dz,true);
  check(x+.12,z,rx,rz,0);
  check(x,z-.12,rx,rz,0);
}
console.log("PASS grit boxes, curb anchors, occupied sites and neighbours");
