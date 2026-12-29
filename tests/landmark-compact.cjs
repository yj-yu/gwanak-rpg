// node tests/landmark-compact.cjs
// Compare the actual scene to MemDiet's encoding of the full-precision
// meshes, including multi-axis rotations, Y shading and repeated props.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const exercise=require("./landmark-water-init.cjs");
const diet=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const start=diet.indexOf("const squeezed=new WeakSet();"),end=diet.indexOf("/*",start);
assert(start>=0&&end>start);
const squeeze=new Function("T","API","ST","on","slim","bufOf",diet.slice(start,end)+"return API.squeeze;")(
  T,{},{},()=>true,new WeakMap(),new WeakMap());
function meshes(packGeometry){
  let bytes=0;
  const measured=new Proxy(Float32Array,{construct(T,args){const a=Reflect.construct(T,args);bytes+=a.byteLength;return a;}});
  const {scene}=exercise(true,b=>{
    Object.assign(b,{MemDiet:{packGeometry},Float32Array:measured,Int8Array,Uint16Array,Uint32Array,
      innerWidth:360,innerHeight:720,__isMobile:true});
    b.location.search="?gfx=low";
  }).__g;
  const list=[];
  scene.traverse(o=>{if(o.isMesh)list.push(o.geometry);});
  list.floatBytes=bytes;
  return list;
}
const base=meshes(false),lean=meshes(true);
assert.equal(base.length,lean.length);
let count=0,points=0,bytes=0;
for(let i=0;i<base.length;i++){
  const g=base[i],h=lean[i],a=g.attributes,b=h.attributes;
  assert.deepEqual(Object.keys(a),Object.keys(b));
  assert.deepEqual(g.index?.array,h.index?.array);
  if(b.color?.isFloat16BufferAttribute&&!a.color?.isFloat16BufferAttribute){
    assert.ok(a.position.count>100);
    assert.ok(a.normal.array instanceof Float32Array&&a.color.array instanceof Float32Array);
    assert.ok(b.normal.normalized&&b.normal.array instanceof Int8Array);
    assert.deepEqual(g.boundingSphere,h.boundingSphere);
    points+=a.position.count;count++;
    bytes+=a.normal.array.byteLength+a.color.array.byteLength-b.normal.array.byteLength-b.color.array.byteLength;
    squeeze(g);
  }
  for(const name of Object.keys(a)){
    assert.equal(a[name].itemSize,b[name].itemSize);
    assert.equal(a[name].normalized,b[name].normalized);
    assert.deepEqual(a[name].array,b[name].array,"mesh "+i+" "+name);
  }
}
assert.ok(count>0&&points>100000,"build detailed landmark batches in the target format");
assert.equal(bytes,points*15);
assert.equal(base.floatBytes-lean.floatBytes,points*24,"avoid a full-size normal or colour staging array");
console.log("Float32",base.floatBytes,lean.floatBytes);
console.log("PASS compact landmarks",count,points,bytes);
