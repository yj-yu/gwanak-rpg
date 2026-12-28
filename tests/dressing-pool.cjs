// node tests/dressing-pool.cjs
// Unchanged scenery off camera should not keep all the other pools dirty.
"use strict";
const T=require("../three.min.js"),fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const i=src.indexOf("const PC="),j=src.indexOf("const _c=",i);
assert(i>0&&j>i);
const Pool=new Function("T",`
  const root=new T.Group(),LOW=true,_c=new T.Color();
  ${src.slice(i,j)}
  return Pool;
`)(T);
const create=(name,r1)=>new Pool(name,new T.PlaneGeometry(),new T.MeshBasicMaterial(),{
  r1,sp:true,color(k,r,sea,c){c.setRGB(sea==="winter"?.25:1,r,.5);return k;}
});
const shrub=create("shrub",110),leaf=create("shrub-leaf",30);
leaf.cells=shrub.cells;
const add=x=>{
  shrub.add(new T.Matrix4().makeTranslation(x,1,2).elements,x,2,null,3,.75);
  leaf.dirty=true;
};
const fill=(x,season="spring")=>{
  shrub.fill(x,2,season);leaf.fill(x,2,season);
  assert(!leaf.dirty&&!shrub.dirty,"no repeated refresh while standing still");
};
add(92);
fill(0);
assert.equal(shrub.shown,1);assert.equal(leaf.shown,0);assert(!leaf.mesh);
fill(92);
assert.equal(leaf.shown,1);assert.equal(leaf.mesh.instanceMatrix.array[12],92);
assert.equal(leaf.mesh.geometry.attributes.aSp.array[0],3);
fill(92,"winter");
assert.equal(leaf.mesh.instanceColor.array[0],.25);
add(172);fill(92);
assert.equal(shrub.shown,2);assert.equal(leaf.shown,1);
add(315);fill(500);
assert.equal(leaf.shown,0);assert.equal(leaf.mesh.count,0);assert(!leaf.mesh.visible);
add(499);fill(500);
assert(leaf.mesh.visible&&leaf.shown===1&&shrub.shown===1);
assert.equal(leaf.mesh.instanceMatrix.array[12],499);
shrub.dispose();leaf.dispose();
console.log("PASS empty, hidden and re-entered pools, late additions and season changes");
