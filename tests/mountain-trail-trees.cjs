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
// The same tile may hold a path, a boulder and a crest pocket. Change it
// between passes at a negative z boundary. Only neighbouring reads can be shared.
test.crestPines=[];
const positions=()=>{
  const out=[];
  for(const [variant,m] of test.trees.entries())for(let i=0;i<m.count;i++){
    const a=m.instanceMatrix.array,j=16*i;
    out.push({x:a[j+12],z:a[j+14],height:a[j+5],variant});
  }
  return out;
};
step(480,-64,"low");
const all=positions();
const tile=(x,z)=>Math.floor(x/64)+","+Math.floor(z/64);
const target=all.find(p=>p.x>465&&p.x<500&&p.z>-63&&p.z<-55);
assert(target);
const {x,z}=target,k=tile(x,z);
const contains=()=>positions().find(p=>p.x===x&&p.z===z);
let reads=0;
test.segments.get=function(q){reads++;return Map.prototype.get.call(this,q);};
test.segments.set(k,[{a:[x-1,z],dx:2,dz:0,len:2,width:1}]);
step(480,-64,"low");check();
assert(!contains(),"path must stay clear");
assert(reads>0&&reads<all.length/2,"adjacent trees should share tile lookups");
test.segments.clear();
const rocks=[{cx:x+5,cz:z,width:1,length:1,crest:true}];
test.cells.set(k,{outcrops:rocks});
step(480,-64,"low");
const scrub=contains();
assert(scrub&&scrub.variant===0&&scrub.height<.49);
rocks.push({cx:x,cz:z,width:1,length:1});
step(480,-64,"low");
assert(!contains(),"a second rock can block a crest pine");
test.cells.clear();
step(480,-64,"low");
assert.deepEqual(positions(),all);
console.log("PASS campus, ridge, partial tree updates, shared tile reads and new obstacles");
