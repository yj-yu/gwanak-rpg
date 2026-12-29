// node tests/nature-mirror.cjs
// Resume the actual planting queue after the source mesh leaves the scene.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
const end=src.indexOf("(function wait(n)");assert(end>0);
const scene=new T.Scene(),w={THREE:T};
let planted=0,freed=0;
const Kit=w.Kit={batch(){return {
  n:0,put(){planted++;return this.n++;},show(){},remove(){freed+=this.n;this.n=0;}
};}};
Function("window","Kit","scene","location","document","addEventListener","requestAnimationFrame",src.slice(0,end)+`
  R={groundHeight:()=>1};G={scene,camera:new T.PerspectiveCamera()};
  season=0;layers.length=0;nextSweep=Infinity;API.live=true;
  API.test={sweep,slow,groups,mirrors,poll(){frame=1;tick();}};
})();`)(w,Kit,scene,{search:""},{body:{dataset:{season:"spring"}}},()=>{},()=>1);
const api=w.KitNature,{sweep,slow,groups,mirrors,poll}=api.test;
function start(name,n){
  const o=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),n);
  o.name=name;
  for(let i=0;i<n;i++){
    o.setMatrixAt(i,new T.Matrix4().makeTranslation(i%60,1.5,i<60?1:68));
    o.setColorAt(i,new T.Color(.1,.2,.1));
  }
  scene.add(o);
  for(const _ of sweep()){}
  poll();assert(!api.error,api.error);
  assert(mirrors.has(o));assert.equal(slow.length,1);
  return o;
}
const step=()=>{if(slow[0].next().done)slow.shift();};
function check(o,phase){
  scene.remove(o);poll();assert.equal(mirrors.size,0);
  const held=planted-freed,n=planted;
  while(slow.length)step();
  assert.equal(planted-freed,0,"detached "+phase+" left live plants");
  assert.equal(planted,n,"detached "+phase+" planted more items");
  assert.equal(held,0,"detached "+phase+" held unfinished work");
  assert.equal(groups.size,0);assert.equal(api.stats().mirrored,0);
  o.geometry.dispose();o.material.dispose();
}
for(const name of ["zm-shrub","zm-rock"]){
  for(const pause of [0,1,2,3,4,5]){
    const o=start(name,88);
    for(let i=0;i<pause;i++)step();
    check(o,"at step "+pause);
  }
  const o=start(name,88);
  while(slow.length)step();
  assert.equal(planted-freed,88);assert.equal(groups.size,2);
  assert.equal(api.stats().mirrored,88);
  o.visible=false;poll();o.visible=true;poll();
  assert.equal(slow.length,0);assert.equal(planted-freed,88);
  o.count=48;o.instanceMatrix.needsUpdate=true;poll();
  step();step();step();
  check(o,"while replacing a tile");
}
// Keep a completed tile through a failed replacement. Release only the partial one.
const source=start("zm-rock",36);
while(slow.length)step();
const current=mirrors.get(source),put=current.fn;
let calls=0;
current.fn=(...args)=>{put(...args);if(++calls===7)throw Error("test interruption");};
source.count=30;source.instanceMatrix.needsUpdate=true;poll();step();
assert.throws(step,/test interruption/);
assert.equal(planted-freed,36);assert.equal(groups.size,1);
check(source,"after an exception");
// Source buffers and the parent transform can change before the next work slice.
// Compare every component exactly, including uncoloured and non-standard attributes.
let cloneCount=0,records=0,maxColors=0;
for(const color of [true,false])for(const Wide of [false,true]){
  const o=start("zm-shrub",103),m=mirrors.get(o),a=o.instanceMatrix;
  if(!color)o.instanceColor=null;
  const C=o.instanceColor;
  if(Wide){
    a.array=Float64Array.from(a.array);
    if(C)C.array=Float64Array.from(C.array);
  }
  o.position.set(5.21,5.01,-1.753);o.rotation.set(.13,.98,.01);o.updateWorldMatrix(true,false);
  const seen=[],expected=[],colors=new Set(),matrix=new T.Matrix4();
  for(let i=0;i<o.count;i++){
    if(i===9){o.setMatrixAt(i,matrix.makeScale(0,0,0));continue;}
    matrix.makeRotationY(Math.sin(i)*.751).scale(new T.Vector3(.2+i*.01,1.235,3.456));
    o.setMatrixAt(i,matrix.setPosition(.5+i*.31,1.0000000001*i,i<60?.7:68.9));
    if(C)o.setColorAt(i,new T.Color(i/109,.737103,.26));
    const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
    o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld).decompose(p,q,s);
    const c=new T.Color(1,1,1);if(C)o.getColorAt(i,c);
    expected.push([...p,...s,new T.Euler().setFromQuaternion(q,"YXZ").y,...c.toArray()]);
  }
  m.fn=(_,p,s,y,c)=>{colors.add(c);seen.push([...p,...s,y,...c.toArray()]);};
  const clone=T.Matrix4.prototype.clone;
  try{
    T.Matrix4.prototype.clone=function(){cloneCount++;return clone.call(this);};
    step();
    a.array.fill(0);if(C)C.array.fill(.9);o.matrixWorld.identity();
    while(slow.length)step();
  }finally{T.Matrix4.prototype.clone=clone;}
  assert.deepEqual(seen,expected);
  records+=seen.length;maxColors=Math.max(maxColors,colors.size);
  check(o,"after a source change");
}
assert.equal(records,408);
assert(cloneCount<=4,"matrix clones during 4 syncs: "+cloneCount);
assert.equal(maxColors,1,"retain no per-instance temporary colours");
console.log("PASS mirror snapshots",records,cloneCount,maxColors);
assert.equal(planted,freed);
console.log("PASS detached vegetation",planted,freed);
