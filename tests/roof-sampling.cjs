// node tests/roof-sampling.cjs
// Fallback (non-baked) roof grid. Keep packed geometry cold while walking its triangles.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
function part(name,from,to){
  const s=fs.readFileSync(require.resolve("../"+name),"utf8"),i=s.indexOf(from),j=s.indexOf(to,i+1);
  assert(i>=0&&j>i,from);return s.slice(i,j);
}
const src=part("campus-dressing.js","const box2=","const area=")+
  part("campus-dressing.js","const roofSig=","function gardenCells(");
const diet=part("mem-diet.js","API.batchView=","/* 아직 올라가지");
const API={},slim=new WeakMap();
Function("API","slim","LEAN","gl",diet)(API,slim,true,{isContextLost:()=>false});
const build=Function("window","T","G","const RS=.5,LOW=true,root=null;"+src+"return roofGrid");
let wakes=0,bytes=0,reads=0,packed=0,probes=0;
function fold(a){
  const v=a.array;packed++;
  const s={packed:1,read(){reads++;return v;},ref:{deref(){}}};
  slim.set(a,s);
  Object.defineProperty(a,"array",{configurable:true,get(){
    wakes++;bytes+=v.byteLength;slim.delete(a);
    Object.defineProperty(a,"array",{configurable:true,writable:true,value:v});
    return v;
  }});
}
const b={p:[[-5,-4],[5,-4],[5,4],[-5,4]],c:[0,0],ground:0,top:8};
function roof(win,scene){
  const it=build(win,T,{scene,P:{}})(b);
  let step;
  do{step=it.next();}while(!step.done);
  assert(step.value?.levels.length);
  const {levels,H,mask}=step.value;return {levels,H,mask};
}
const attrs=[];
for(const kind of ["indexed","plain","half","norm","stride","instances"]){
  const scene=new T.Scene();
  let g=new T.PlaneGeometry(1,1,kind==="instances"?10:37,kind==="instances"?8:32);
  g.rotateX(-Math.PI/2);
  if(kind==="plain")g=g.toNonIndexed();
  const p=g.attributes.position.array;
  if(kind==="half")g.setAttribute("position",new T.Float16BufferAttribute(Uint16Array.from(p,T.DataUtils.toHalfFloat),3));
  if(kind==="norm")g.setAttribute("position",new T.Int16BufferAttribute(Int16Array.from(p,x=>Math.round(x*32767)),3,true));
  if(kind==="stride"){
    const d=new Float32Array(p.length/3*4);
    for(let i=0;i<p.length;i+=3)d.set(p.subarray(i,i+3),i/3*4+1);
    g.setAttribute("position",new T.InterleavedBufferAttribute(new T.InterleavedBuffer(d,4),3,1));
  }
  const m=new T.MeshBasicMaterial(),o=kind==="instances"?new T.InstancedMesh(g,m,1):new T.Mesh(g,m);
  if(o.isInstancedMesh)o.setMatrixAt(0,new T.Matrix4());
  o.position.set(0,8,0);o.scale.set(10,1,8);scene.add(o);scene.updateMatrixWorld();
  g.computeBoundingSphere();
  const expected=roof({},scene);
  assert.equal(expected.levels[0].y,8);
  const far=new T.Mesh(g.clone(),m);far.position.x=999;far.updateMatrixWorld();
  far.geometry.computeBoundingSphere();scene.add(far);
  const own=[g.attributes.position.data||g.attributes.position,g.index].filter(Boolean);
  for(const a of own){fold(a);attrs.push(a);}
  const distant=far.geometry.attributes.position;
  Object.defineProperty(distant.data||distant,"array",{get(){assert.fail("read a distant roof");}});
  for(let i=0;i<3;i++){assert.deepEqual(roof({MemDiet:API},scene),expected);probes++;}
}
console.log(JSON.stringify({probes,packed,reads,wakes,bytes}));
assert.equal(wakes,0);assert.equal(reads,packed);
assert(attrs.every(a=>API.slim(a)));
assert(Number.isFinite(attrs[0].getX(0)));assert.equal(wakes,1);
assert.equal(API.slim(attrs[0]),false);
console.log("PASS roof samples, bounded reads, early rejects and ordinary attribute access");
