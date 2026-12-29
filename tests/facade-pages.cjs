// node tests/facade-pages.cjs
// Reuse the same wall writer for a reference batch and the south atlas.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const w={THREE:T},read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
let peak=0,bytes=0;
const observed=[Float32Array,Int8Array,Uint16Array,Uint32Array];
const measure=K=>new Proxy(K,{construct(Type,args){
  const a=new Type(...args);
  peak=Math.max(peak,a.byteLength);bytes+=a.byteLength;return a;
}});
new Function("window",read("building-geometry.js"))(w);
new Function("window",...observed.map(t=>t.name),read("facade-opening.js"))(w,...observed.map(measure));
const {quad,tri,acc}=w.BuildingGeometry,{atlasBuilder,geometry}=w.FacadeOpening;
const atlasBatch=atlasBuilder();
function wall(paged,n,editable=false,dx=0){
  const a=paged?atlasBatch(editable):Object.assign(acc(),{u1:[]});
  for(let i=0;i<n;i++){
    const v=(x,y)=>[x+i*.2+dx,y,-3,.18,-.25,1.04,x-.02,y+.03,(i%7+.2)/4,i*.1,x+y];
    const left=v(0,0),right=v(1,0),top=v(1,1),other=v(0,1);
    if(i%23===0)tri(a,left,top,right);
    else if(i%29===0)quad(a,left,right,top,top);
    else quad(a,left,right,top,other);
  }
  if(editable)for(let i=a.c.length-12;i<a.c.length;i+=3){a.c[i+1]*=.34;a.c[i+2]*=.095;}
  return a;
}
for(const count of [13,17000]){
  const groups=(paged,dx=0)=>[[wall(paged,count,false,dx),1],[wall(paged,0),2],[wall(paged,1222,true,dx),3]];
  const expected=geometry(groups(false),true);
  peak=bytes=0;
  const input=groups(true);
  assert(peak<=8192&&peak>0);
  assert(bytes<expected.attributes.position.count*43+100000);
  assert.throws(()=>geometry(input,false),/compact/);
  const actual=geometry(input,true);
  // Creating the next wall reuses the scratch space. A finished mesh
  // must be independent of writes to it, including the very last page.
  bytes=0;
  const next=groups(true,13);
  assert.equal(bytes,0);
  assert(input.every(([a])=>a.p.length===0));
  geometry(next,true);
  for(const key of ["position","normal","color","uv","uv1","index"]){
    const a=actual.attributes[key]||actual.index,b=expected.attributes[key]||expected.index;
    assert.equal(a.array.constructor,b.array.constructor,key);
    assert.equal(a.normalized,b.normalized,key);
    assert.equal(a.itemSize,b.itemSize,key);
    assert(Buffer.from(a.array.buffer).equals(Buffer.from(b.array.buffer)),key);
  }
  assert.deepEqual(actual.groups,expected.groups);
  assert.deepEqual(actual.boundingBox,expected.boundingBox);
  assert.deepEqual(actual.boundingSphere,expected.boundingSphere);
  console.log(count,actual.index.array.constructor.name,actual.attributes.position.count,"vertices");
}
console.log("PASS: paged atlas geometry matches both index widths and editable trim");
// Full-precision windows must not keep all their inputs in growable JS arrays
// or round the normals, atlas coordinates and bright colours used for glass.
for(const count of [0,7,65535,65536]){
  peak=bytes=0;
  const a=w.FacadeOpening.windowBatch();
  for(let i=0;i<count;i++){
    a.p.push(i*.2,-i,3);a.n.push(.23,.12,-.53);a.u.push(i/29,-.3);
    a.c.push(.17,.052,1.04);a.ix.push(i);
  }
  if(count){
    assert(peak>0&&peak<=8192);
    assert(bytes>=count*48&&bytes<count*48+5*8192);
  }
  let step;const it=a.geometry();
  do step=it.next();while(!step.done);
  const g=step.value;
  assert.equal(g.index.array.constructor,count>65535?Uint32Array:Uint16Array);
  assert.equal(g.index.count,count);
  for(const key of ["p","n","u","c","ix"])assert.equal(a[key].length,0);
  for(let i=0;i<count;i++){
    assert.equal(g.index.array[i],i);
    assert.equal(g.attributes.position.getX(i),Math.fround(i*.2));
    assert.equal(g.attributes.normal.getZ(i),Math.fround(-.53));
    assert.equal(g.attributes.uv.getX(i),Math.fround(i/29));
    assert.equal(g.attributes.color.getZ(i),Math.fround(1.04));
  }
}
console.log("PASS full precision window columns");
// A distant wall can have either or both columns packed before approach.
// Reading the type through MemDiet must not unfold a cold wall.
new Function("window",read("facade-opening.js"))(w);
for(const norm of [false,true])for(const half of [false,true]){
  const wall=new T.BufferGeometry();
  const normal=new T.BufferAttribute(norm?new Int8Array(3):new Float32Array(3),3,norm);
  const color=half?new T.Float16BufferAttribute(3,3):new T.BufferAttribute(new Float32Array(3),3);
  wall.setAttribute("normal",normal).setAttribute("color",color);
  const Type=normal.array.constructor;
  w.MemDiet={peek(a){assert.equal(a,normal);return {constructor:Type};}};
  Object.defineProperty(normal,"array",{get(){throw Error("woke the cold wall");}});
  const batch=w.FacadeOpening.windowBatch(wall);
  const n=[.5/127-1e-12,-.5/127-1e-12,-1],c=[1.04,.75-1e-12,.23];
  batch.p.push(1,2,3);batch.u.push(.31,.42);batch.n.push(...n);batch.c.push(...c);batch.ix.push(0);
  const it=batch.geometry();
  let r;do r=it.next();while(!r.done);
  const a=r.value.attributes,ref=new T.BufferAttribute(new Type(3),3,norm);
  ref.setXYZ(0,...n.map(Math.fround));color.setXYZ(0,...c.map(Math.fround));
  assert.equal(a.normal.normalized,norm);
  assert.equal(!!a.color.isFloat16BufferAttribute,half);
  assert.deepEqual(a.normal.array,ref.array);
  assert.deepEqual(a.color.array,color.array);
  assert.deepEqual(a.uv.array,new Float32Array([.31,.42]));
  delete w.MemDiet;
}
console.log("PASS window columns follow the installed wall");
