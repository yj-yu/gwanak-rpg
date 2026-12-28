// node tests/facade-packed.cjs
// Compare the same delayed facade with the real memory pass before/after joining.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=file=>fs.readFileSync(require.resolve("../"+file),"utf8");
const mem=read("mem-diet.js"),begin=mem.indexOf("const squeezed="),end=mem.indexOf("/* 아직 그린 적 없는",begin);
assert(begin>=0&&end>begin);
const squeeze=new Function("T", "const on=()=>true,API={},ST={},slim=new WeakMap(),bufOf=new WeakMap();\n"+mem.slice(begin,end)+"\nreturn API.squeeze;")(T);
const w={THREE:T,BuildQueue:{slices(){}}};
new Function("window",read("facade-opening.js"))(w);
function wall(tilt){
  const g=new T.PlaneGeometry(20,15,16,12).rotateY(tilt);
  const count=g.attributes.position.count;
  const c=new T.Float32BufferAttribute(count*3,3);
  for(let i=0;i<count;i++)c.setXYZ(i,.34+i/401,.912,1.105);
  g.setAttribute("color",c);
  g.setAttribute("uv1",g.attributes.uv);
  return g;
}
// Borrow the distant wall while a delayed facade is assembled. Model a
// getter whose first ordinary read would permanently unpack the buffer.
function coldWall(g){
  g.computeBoundingBox();g.computeBoundingSphere();
  const slim=new WeakMap(),api={};
  const i=mem.indexOf("API.batchView="),j=mem.indexOf("API.slim=",i);
  assert(i>0&&i<j);
  Function("API","slim","LEAN","gl",mem.slice(i,j))(api,slim,true,{isContextLost:()=>false});
  let wakes=0,reads=0;
  const attrs=new Set([...Object.values(g.attributes),g.index]);
  for(const a of attrs){
    const v=a.array;
    slim.set(a,{packed:64,ref:{deref(){}},read(){reads++;return v.slice();}});
    Object.defineProperty(a,"array",{configurable:true,get(){wakes++;return v;}});
  }
  w.MemDiet=api;
  return ()=>{
    delete w.MemDiet;
    assert.equal(wakes,0,"joining windows woke distant wall buffers");
    assert.equal(reads,attrs.size,"shared UVs read once");
  };
}
function join(early,cold=false){
  const far=wall(-.3),mesh=new T.Mesh(far);
  let d=0;
  const update=w.FacadeOpening.streamFacade({mesh},far,far.index.count,100,()=>d,function*(){
    const detail=wall(.79);if(early==="both")squeeze(detail);yield;return detail;
  });
  if(early==="far"||early==="both")squeeze(far);
  const verify=cold&&coldWall(far);
  const near=update.finish();if(verify)verify();squeeze(near);
  assert.equal(mesh.geometry,near);
  assert.equal(near.attributes.uv,near.attributes.uv1);
  for(const k in near.attributes)assert.ok(near.attributes[k]===far.attributes[k]);
  d=200;update();assert.equal(mesh.geometry,far);
  d=20;update();assert.equal(mesh.geometry,near);
  return near;
}
const late=join("late");
for(const mode of ["far","both"])for(const cold of [false,true]){
  const early=join(mode,cold);
  for(const name of ["color","normal","position","uv","index"]){
    const a=early.attributes[name]||early.index,b=late.attributes[name]||late.index;
    assert.equal(a.array.constructor,b.array.constructor,name);
    assert.equal(a.normalized,b.normalized,name);
    assert.ok(Buffer.from(a.array.buffer).equals(Buffer.from(b.array.buffer)),name+" bytes differ under "+mode);
  }
}
console.log("PASS: early, late and prepacked window joins retain identical colors, normals and UVs");
