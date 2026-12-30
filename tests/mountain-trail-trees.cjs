// node tests/mountain-trail-trees.cjs
// A move may replace the active prefix twice before Three.js sees either update.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../mountain-trail-art.js"),"utf8");
const end=src.lastIndexOf("  start();");
assert(end>0);
const window={THREE:T,MountainTerrain:{landCover:()=>10}},document={body:{dataset:{season:"summer"}}};
const template={geometry:new T.BoxGeometry(),material:new T.MeshBasicMaterial(),userData:{woodlandReady:true}};
const test={g:{D:{bounds:[-300,-300,300,300]},campusTrees:{broad:template,pine:template}},
  ground:(x,z)=>.1*x-.02*z,inCampus:(x,z)=>Math.abs(x)<=300&&Math.abs(z)<=300,
  segments:new Map(),cells:new Map(),root:new T.Group(),stats:{}};
Function("window","document","test",src.slice(0,end)+
  "state=test;api.trees=updateTrees;"+src.slice(end+10))(window,document,test);
const step=window.MountainTrailArt.trees;
step(0,0,"low");
assert.equal(test.stats.trees,0);
assert.equal(test.root.children.length,0,"do not allocate mountain trees deep inside campus");
function check(){
  let total=0;
  for(const m of test.trees){
    assert.equal(m.visible,!!m.count);
    if(!m.visible)continue;
    total+=m.count;
    for(const a of [m.instanceMatrix,m.instanceColor]){
      assert.deepEqual(a.updateRanges,[{start:0,count:m.count*a.itemSize}]);
      assert(m.count<=a.count);
      assert(a.array.subarray(0,m.count*a.itemSize).every(Number.isFinite));
    }
  }
  assert(total>0);assert.equal(test.stats.trees,total);
}
step(450,0,"high");check();
step(317,-6,"low");check();
const versions=test.trees.map(m=>[m.instanceMatrix.version,m.instanceColor.version]);
for(const t of ["high","mid","low"])step(0,0,t);
assert(test.trees.every(m=>!m.count&&!m.visible));
assert.deepEqual(test.trees.map(m=>[m.instanceMatrix.version,m.instanceColor.version]),versions);
test.crestPines=[[20,30],[100,0]];
step(0,0,"low");check();
assert.deepEqual(test.trees.map(m=>m.count),[1,0]);
const meshes=test.root.children.slice();
for(const m of test.trees)for(const a of [m.instanceMatrix,m.instanceColor])a.clearUpdateRanges();
for(const season of ["autumn","winter","spring"]){
  document.body.dataset.season=season;
  step(-350,0,"high");check();
  assert.equal(test.root.children.length,2);
  test.root.children.forEach((m,i)=>assert.equal(m,meshes[i]));
}
console.log("PASS campus, ridge, partial tree updates, return and seasonal reuse");
