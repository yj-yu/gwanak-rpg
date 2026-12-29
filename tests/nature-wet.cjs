// node tests/nature-wet.cjs
// Use the production planting and triangle sampler together, including tile edges
// on the negative side of the campus and points supplied by more than one mesh.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
function cut(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return src.slice(i,j);
}
const {soak,zone,ST,WET,dirty}=Function(`
  const G={D:{bounds:[-5000,-5000,5000,5000]}},R={blocked:()=>false},window={},API={};
  const ST={},dirty=[],stale=(...bounds)=>dirty.push(bounds);
  ${cut("const HC=","const stale=")}
  ${cut("let FORD=","function ford(")}
  ${cut("function* soak(","const TRUNK=")}
  ${cut("const inMap=","function wall(")}
  return {soak,zone,ST,WET,dirty};
`)();
const seen=new Set(),tiles=new Set(),points=[];
for(let x=-65;x<=65;x++)for(let z=-65;z<=65;z++){
  if((x+z*3)%5&&x!==31&&z!==-1)continue;
  points.push([x+.25,z+.75]);
  seen.add(x+","+z);
  tiles.add(Math.floor(x/32)+","+Math.floor(z/32));
}
function mark(indexed){
  const point=i=>points[indexed?i:Math.floor(i/3)],count=points.length*(indexed?1:3);
  const position={count,getX:i=>point(i)[0]-8,getZ:i=>point(i)[1]+7,getY:()=>0};
  const index=indexed?{count:count*3,getX:i=>Math.floor(i/3)}:null;
  const o={updateWorldMatrix(){},geometry:{attributes:{position},index},
    matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,8,0,-7,1]}};
  const steps=Array.from(soak(o)).length;
  assert.equal(steps,Math.ceil(points.length/120));
  assert.equal(ST.wet,seen.size);
}
assert.equal(zone(-1,-.01,0),3);
mark(false);mark(true);
assert.deepEqual(dirty,[[-64.75,-64.25,65.25,65.75],[-64.75,-64.25,65.25,65.75]]);
for(let x=-67;x<=67;x++)for(let z=-67;z<=67;z++){
  const want=seen.has(x+","+z)?0:3;
  assert.equal(zone(x,z,0),want);
  assert.equal(zone(x+.999,z+.999,0),want);
}
assert.equal(WET.size,tiles.size,"one storage entry per occupied block, not per metre");
console.log("PASS ground and stream coverage,",seen.size,"cells,",tiles.size,"blocks");
