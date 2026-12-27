// node tests/wall-plants.cjs
// Run the wall-foot generator and actual exclusion test with a sloped terrain.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
function part(a,b){
  const lo=src.indexOf(a),hi=src.indexOf(b,lo);
  assert(lo>=0&&hi>lo);return src.slice(lo,hi);
}
const init=Function("G","R","season",`
const window={},API={},layers=[],Q={small:40},FK=1,GREENS=[],LEAFY=[],leafC=()=>0;
${part("const h32=","function vn(")}
${part("const HC=","const FOOT=")}
${part("let FORD=","function ford(")}
${part("const inMap=","function wall(")}
${part("function* feet(","function* curbs(")}
return {feet,into,BH};`);
const base=(x,z)=>12+.75*x-.63*z;
function place(deny=()=>false,season=2){
  let reads=0;
  const G={D:{bounds:[-100,-100,100,100]},NODES:[]};
  const R={groundHeight:(x,z)=>{reads++;return base(x,z);},blocked:deny};
  const {feet,BH,into}=init(G,R,season);
  const b={p:[[-28,-28],[28,-28],[28,28],[-28,28]]};
  into(BH,-30,-30,30,30,[b,3]);
  const plants=[],dst={put:(_,id,x,y,z)=>plants.push({id,x,y,z})};
  for(let x=-32;x<32;x+=16)for(let z=-32;z<32;z+=16)
    for(const _ of feet(dst,x,z,x+16,z+16)){}
  assert.equal(reads,plants.length,"one height query per plant");
  return plants;
}
const original=place();
for(const id of ["foot-weed","leaf-row"]){
  const all=original.filter(p=>p.id===id);
  assert(all.length>=6,id);
  for(const {x,y,z} of all){
    const off=id==="foot-weed"?-.02:.004;
    assert(Math.abs(y-base(x,z)-off)<1e-8,`${id} floats or sinks at ${x}, ${z}`);
  }
}
const summer=place(undefined,1);
assert.deepEqual(summer,original.filter(p=>p.id==="foot-weed"));
// Block exactly the pivot on a thin strip beside the wall. The wider
// clearance probe alone cannot see this row, or an entrance further out.
const pivot=(x,z)=>Math.abs(Math.max(Math.abs(x),Math.abs(z))-28.1)<.01;
assert.equal(place(pivot).length,0);
assert.equal(place((x,z)=>Math.max(Math.abs(x),Math.abs(z))>28.5).length,0);
assert.deepEqual(place(),original);
console.log("PASS seeded wall plants",original.length,"placements");
