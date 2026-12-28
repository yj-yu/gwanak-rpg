// node tests/zone-matrix.cjs
// The placement pass yields between batches. Recheck the matrix source
// after each yield, and keep custom placement accessors authoritative.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../zone-match.js"),"utf8");
const i=src.indexOf("const OCC="),j=src.indexOf("const USED=",i);
assert(i>0&&j>i);
const scan=Function("window","T","scene","Z0","Z1",
  "return (function*(){"+src.slice(i,j)+"return (x,z)=>OCC.has(cell(x,z));})();");
const scene=new T.Scene(),parent=new T.Group();
parent.position.set(10,0,2);scene.add(parent);
const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),65);
parent.add(mesh);
const m=new T.Matrix4();
mesh.setMatrixAt(0,m.makeTranslation(4,0,7));
mesh.setMatrixAt(1,m.makeScale(0,0,0).setPosition(-33,0,22));
mesh.setMatrixAt(64,m.makeTranslation(20,0,17));
const alt=new T.InstancedMesh(mesh.geometry,mesh.material,1);
alt.getMatrixAt=(i,out)=>out.makeTranslation(-21,0,-33);
scene.add(alt);scene.updateMatrixWorld(true);
let wakes=0,loans=0;
const a=mesh.instanceMatrix,values=a.array;
Object.defineProperty(a,"array",{configurable:true,get(){wakes++;return values;}});
const w={MemDiet:{batchView(o){
  if(o===a){loans++;return values;}
  assert.equal(o,mesh.instanceMatrix,"custom placement accessor bypassed");
  return o.array;
}}};
const it=scan(w,T,scene,-100,100);
let part=it.next();
while(!part.done&&loans===0&&wakes===0)part=it.next();
assert(!part.done);
mesh.instanceMatrix=new T.InstancedBufferAttribute(values.slice(),16);
mesh.setMatrixAt(64,m.makeTranslation(39,0,17));
while(!part.done)part=it.next();
const has=part.value;
assert(has(14,9)&&has(49,19)&&has(-21,-33));
assert(!has(30,19)&&!has(-23,24));
assert.equal(wakes,0,"unnecessary instance matrix wake");
assert.equal(loans,1);
// A following batch may disappear before its turn.
const second=scan({},T,scene,-100,100);
second.next(); // mesh
second.next(); // first batch
second.next(); // the last batch is still pending
mesh.count=64;
let done;
do{done=second.next();}while(!done.done);
assert(!done.value(49,19),"retired instance must leave the spot available");
console.log("OK placement: compressed matrix, source replacement and custom access");
