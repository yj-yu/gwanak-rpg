// node tests/dressing-pool.cjs
// Unchanged scenery off camera should not keep all the other pools dirty.
"use strict";
const T=require("../three.min.js"),fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const i=src.indexOf("const PC="),j=src.indexOf("const _c=",i);
assert(i>0&&j>i);
const created=new WeakMap();
const gl={...T,InstancedMesh:class extends T.InstancedMesh{
  constructor(...args){super(...args);created.set(this,this.instanceMatrix);}
}};
const Pool=new Function("T",`
  const root=new T.Group(),LOW=true,_c=new T.Color();
  ${src.slice(i,j)}
  return Pool;
`)(gl);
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

// The first upload initializes a full WebGL buffer. Later writes, including
// two moves before the next draw, only need the visible prefix.
const grass=create("grass",35);
function check(n){
  const m=grass.mesh;assert.equal(m.count,n);
  for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.aSp]){
    assert.equal(a.usage,T.DynamicDrawUsage);
    assert.deepEqual(a.updateRanges,[{start:0,count:n*a.itemSize}]);
    assert(n<=a.count);
  }
}
const plant=x=>grass.add(new T.Matrix4().makeTranslation(x,1,2).elements,x,2,null,2,.75);
plant(0);plant(19);grass.fill(0,2,"spring");check(2);
const m=grass.mesh;
assert.equal(m.instanceMatrix,created.get(m),"use the matrix already made by Three");
const initial=grass.cap;
for(let n=0;n<initial;n++)plant(25);
grass.fill(0,2,"winter");check(initial+2);
assert.notEqual(m.instanceMatrix,created.get(m));
assert.equal(m.instanceColor.array[0],.25);
grass.fill(-25,2,"summer");check(1);
assert.equal(m.instanceMatrix.array[12],0);
const v=m.instanceMatrix.version;
grass.fill(-36,2,"summer");
assert.equal(m.count,0);assert(!m.visible);assert.equal(m.instanceMatrix.version,v);
grass.fill(0,2,"spring");check(initial+2);
assert.equal(m.instanceMatrix.array[(initial+1)*16+12],25);
assert.equal(m.instanceColor.array[(initial+1)*3],1);
assert.equal(m.geometry.attributes.aSp.array[initial+1],2);
grass.dispose();
console.log("PASS empty, hidden and re-entered pools, late additions and season changes");
