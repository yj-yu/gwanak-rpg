// node tests/trail-boundary.cjs
// Keep the sampled join and texture distance when a dirt trail leaves the ground
// mesh, bends outside it and comes back through a different cell.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../trail-surfaces.js"),"utf8");
const begin=src.indexOf("function* build(owners)"),end=src.indexOf("    const surfaceMaterial=",begin);
assert(begin>0&&end>begin);
const section=src.slice(begin,end);
function sample(source,p,paths=[]){
  const build=Function("window","roads",source+"}\nreturn build;");
  let reads=0;
  const rows=[],D={bounds:[-10,-10,10,10],r:[{p,t:"path"}]};
  const host={__g:{D,scene:new T.Scene()},THREE:T,NatureKit:{trailSoilTexture:()=>null},
    CampusWalkways:{isDirtTrail:()=>true,pavedSurface:()=>null,width:()=>1.8}};
  const roads={crossings:()=>[],groundHeight(x,z){reads++;return Math.sin(x*.16)+z*.15},
    *fitTrailGeometrySteps(fill){
      const b={p:[],u:[],i:[],c:[]};yield* fill(b);rows.push(b);
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));
      g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));
      return g.setIndex(b.i);
    }};
  for(const pause of build(host,roads)([{paths}])){}
  return {reads,rows};
}
const p=[[-2,3],[10,1],[14,2],[73,37],[26,1.7],[10,-4],[-11,-1]];
// Force the original 1.6 m sampling from the first subdivision on every segment.
const full=section.replace(/const first=n>1&&outside\(.*?;/,"const first=1;");
for(let k=0,pts=p;k<4;k++,pts=pts.map(([x,z])=>[-z,x])){
  const raw=sample(full,pts),cut=sample(section,pts);
  assert(cut.rows.length>0);
  assert.deepEqual(cut.rows,raw.rows,"returning segment changed");
  assert(cut.reads<raw.reads-150,"unseen interior samples");
  const owner=[pts.slice(2,4)];
  assert.deepEqual(sample(section,pts,owner).rows,sample(full,pts,owner).rows);
}
const rim=[[-11,10],[-7,10],[7,10],[12,10]];
assert.deepEqual(sample(section,rim),sample(full,rim));
console.log("PASS all four map edges, return, boundary and shared path");
