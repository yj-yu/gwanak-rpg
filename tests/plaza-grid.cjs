// node tests/plaza-grid.cjs
// Read the evolving surface during construction, then compare the packed grid.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../landmarks.js"),"utf8");
const i=src.indexOf("function plazaGrid(){"),j=src.indexOf("const plaza=plazaGrid();",i);
assert(i>0&&j>i);
const make=Function(src.slice(i,j)+"return plazaGrid;")();
const triangle=(x,y,z,indices)=>({
  attributes:{position:{array:new Float32Array([x,y,z,x+3,y+1,z,x,y+2,z+3])}},
  index:indices?{array:new Uint32Array(indices)}:null
});
const floor=make();
assert.equal(floor.at(-2,151),undefined);
floor.add(triangle(-3,4,150));
assert.equal(floor.at(-2,151),5);
floor.add(triangle(-3,12,150,[0,1,2]));
floor.add(triangle(0,8,150,[2,1,0]));
floor.add(triangle(-1,40,147,[0,0,0]));
assert.equal(floor.at(-2,151),13);
assert.equal(floor.at(1,151),9);
const queries=[];
for(let iz=-16;iz<=16;iz++)for(let ix=-13;ix<=13;ix++){
  const x=ix/4,z=150+iz/4;
  queries.push([x,z,floor.at(x,z)]);
}
assert.equal(typeof floor.compact,"function");
floor.compact();
for(const [x,z,y] of queries)assert.equal(floor.at(x,z),y);
const empty=make();
empty.compact();assert.equal(empty.at(0,150),undefined);
// A large index and a heavily populated cell can each exceed 16 bits.
for(const dense of [false,true]){
  const grid=make(),n=dense?17000:22000;
  const mesh=triangle(-3,6,150);
  const ix=new Uint32Array(n*3);
  ix.set([0,1,2],ix.length-3);
  mesh.index={array:ix};
  if(dense)grid.add(triangle(-3,2,150,ix));
  grid.add(mesh);
  assert.equal(grid.at(-2,151),7);
  grid.compact();
  assert.equal(grid.at(-2,151),7);
}
console.log("PASS plaza buffers, slopes, overlapping meshes, boundaries and wide indices");
