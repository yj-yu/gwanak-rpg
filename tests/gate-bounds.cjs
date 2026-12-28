// node tests/gate-bounds.cjs
// Gate cleanup may inspect a folded attribute. Only a real edit should wake it.
"use strict";
const T=require("../three.min.js"),assert=require("node:assert/strict"),fs=require("node:fs");
const s=fs.readFileSync(require.resolve("../gate-plaza.js"),"utf8");
const folded=new WeakMap(),window={MemDiet:{slim:a=>folded.has(a),batchView:a=>folded.get(a)??a.array}};
let wakes=0;
function fold(a){
  const values=a.array;
  folded.set(a,values);
  Object.defineProperty(a,"array",{configurable:true,get(){
    wakes++;folded.delete(a);
    Object.defineProperty(a,"array",{configurable:true,value:values,writable:true});
    return values;
  }});
}
const make=Function("T","window",`
  const box3=new T.Box3(),m4=new T.Matrix4();
  ${s.slice(s.indexOf("// Large batches arrive"),s.indexOf("function* checkGate("))}
  return {geometryBounds,boundsUntil};
`);
const {geometryBounds,boundsUntil}=make(T,window);
function finish(it){for(;;){const r=it.next();if(r.done)return r.value;}}
function fresh(p){const g=new T.BufferGeometry();g.setAttribute("position",p);return g;}
for(const n of [464,1024,1025,15371]){
  const coords=Float32Array.from({length:3*n},(_,i)=>Math.sin(i*.897)*29+i%5);
  const g=fresh(new T.BufferAttribute(coords,3)),p=g.attributes.position;
  g.computeBoundingBox();const ref=g.boundingBox;g.boundingBox=null;
  fold(p);
  assert(finish(geometryBounds(g)).equals(ref));
  assert.equal(wakes,0);
  assert(folded.has(p));
}
const g=new T.BoxGeometry(.7,.5,1.5),o=new T.InstancedMesh(g,new T.MeshBasicMaterial(),260);
for(let i=0;i<o.count;i++)o.setMatrixAt(i,new T.Matrix4().makeRotationY(i*.13).setPosition(i-73,3,i%37-8));
o.position.set(3,-7,1);o.updateMatrixWorld();o.computeBoundingBox();
const ref=o.boundingBox.clone().applyMatrix4(o.matrixWorld);o.boundingBox=null;
fold(o.instanceMatrix);
assert(finish(boundsUntil([o],()=>false)).equals(ref));
assert.equal(wakes,0);
assert(folded.has(o.instanceMatrix));
o.boundingBox=null;
const scan=boundsUntil([o],()=>false);
for(let i=0;i<3;i++)assert(!scan.next().done);
o.setMatrixAt(4,new T.Matrix4().makeTranslation(669,1,15));o.instanceMatrix.needsUpdate=true;
assert.equal(wakes,1);
assert.equal(finish(scan),undefined);
assert.equal(o.boundingBox,null);
assert(finish(boundsUntil([o],()=>false)).max.x>670);
const changed=fresh(new T.BufferAttribute(new Float32Array(1200*3),3));
fold(changed.attributes.position);
const job=geometryBounds(changed);job.next();job.next();
changed.setAttribute("position",new T.BufferAttribute(new Float32Array([1,2,3]),3));
assert.equal(finish(job).max.z,3);
assert.equal(wakes,1);
// Three handles normalized, interleaved and morph data.
for(const p of [
  new T.BufferAttribute(Int16Array.from({length:3300},(_,i)=>i%2?-32767:32767),3,true),
  new T.InterleavedBufferAttribute(new T.InterleavedBuffer(Float32Array.from({length:4400},(_,i)=>i%4?i:22222),4),3,1),
  new T.Float16BufferAttribute(Uint16Array.from({length:3300},(_,i)=>i%2?15360:0),3)
]){
  const g=fresh(p);
  g.computeBoundingBox();const ref=g.boundingBox;g.boundingBox=null;
  assert(finish(geometryBounds(g)).equals(ref));
}
const morph=fresh(new T.BufferAttribute(new Float32Array(3600),3));
morph.morphAttributes.position=[new T.BufferAttribute(new Float32Array([45,0,0]),3)];
assert.equal(finish(geometryBounds(morph)).max.x,45);
// Also use the second, per-instance pass: an off-site block is read only,
// but a single object inside the plaza must still be hidden and uploaded.
const scene=new T.Scene(),API={hidden:[]},ST={};
const sweep=Function("T","window","scene","API","ST",`
  const root={},G={},GATE=[0,0],R=null,hideGate=()=>{},inDeck=(x,z)=>Math.abs(x)<5&&Math.abs(z)<5;
  ${s.slice(s.indexOf("const PROT="),s.indexOf("const pendingSweeps="))}
  return sweep;
`)(T,window,scene,API,ST);
function block(edit){
  const o=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),135);
  for(let i=0;i<o.count;i++)o.setMatrixAt(i,new T.Matrix4().makeTranslation(edit&&i===130?1:80+i,0,0));
  fold(o.instanceMatrix);scene.add(o);
  const before=wakes;
  finish(sweep([o]));
  assert.equal(wakes-before,edit?1:0);
  assert.equal(o.instanceMatrix.version,edit?1:0);
  if(edit){
    const m=new T.Matrix4();
    o.getMatrixAt(130,m);assert.equal(m.elements[0],0);
    o.getMatrixAt(134,m);assert.equal(m.elements[12],214);
    assert.equal(ST.zeroedInstances,1);
  }
}
block(false);block(true);
console.log("PASS gate bounds, packed views and changes between slices");
