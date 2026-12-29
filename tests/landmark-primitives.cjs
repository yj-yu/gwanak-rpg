// node tests/landmark-primitives.cjs
// Repeated landmark parts must be independent even though they are built
// from the same template. Reuse the real box, cylinder and stone.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const s=fs.readFileSync(require.resolve("../landmarks.js"),"utf8");
const start=s.indexOf("const UP=new T.Vector3(0,1,0),M4="),end=s.indexOf("function shadeY(",start);
assert(start>=0&&end>start);
let expanded=0,ico=0;
const count=K=>class extends K{
  toNonIndexed(){expanded++;return super.toNonIndexed();}
};
const env={...T,BoxGeometry:count(T.BoxGeometry),CylinderGeometry:count(T.CylinderGeometry),
  ConeGeometry:count(T.ConeGeometry),IcosahedronGeometry:class extends T.IcosahedronGeometry{
    constructor(...a){super(...a);ico++;}
  }};
const parts=new Function("T",s.slice(start,end)+"return {box,cyl,rockGeo,merge};")(env);
const make=()=>[parts.box("#e8d496",12,.4,0,3.5,.8,.14,1.22,.01,.4),
  parts.cyl("#2b3252",4,2,1,.35,1.2),parts.rockGeo("#f5fbff",3,.65)];
const a=make(),b=make();
for(let i=0;i<a.length;i++){
  for(const key of ["position","normal","color"]){
    const lhs=a[i].attributes[key].array,rhs=b[i].attributes[key].array;
    assert.deepEqual(lhs,rhs);assert.notEqual(lhs.buffer,rhs.buffer);lhs[0]+=10;assert.notEqual(lhs[0],rhs[0]);
  }
  assert.equal(a[i].attributes.uv,undefined);
  if(i===2)assert.equal(a[i].index,null);
  else{
    const source=i?new T.CylinderGeometry(.5,.5,1,8):new T.BoxGeometry();
    assert.ok(a[i].index,"the shared corners of the box and cylinder were expanded");
    assert.deepEqual(a[i].index.array,source.index.array);
    assert.deepEqual(a[i].index.array,b[i].index.array);
    assert.notEqual(a[i].index.array.buffer,b[i].index.array.buffer);
    assert.equal(a[i].attributes.position.count,source.attributes.position.count);
  }
}
const flat=b.map(g=>g.index?g.toNonIndexed():g);
const reference=parts.merge(b),joined=reference.toNonIndexed();
assert.equal(reference.index.array.BYTES_PER_ELEMENT,2);
for(const key of ["position","normal","color"]){
  const expected=new Float32Array(flat.flatMap(g=>Array.from(g.attributes[key].array)));
  assert.deepEqual(joined.attributes[key].array,expected,"mixed part order: "+key);
}
const prev=[expanded,ico];
for(let k=0;k<12;k++){
  const g=parts.merge(make());
  assert.deepEqual(g.index.array,reference.index.array);
  for(const key of ["position","normal","color"])assert.deepEqual(g.attributes[key].array,reference.attributes[key].array);
}
// One large non-indexed part followed by a cap must not wrap the offset.
const large=new T.BufferGeometry();
for(const key of ["position","normal","color"])large.setAttribute(key,new T.BufferAttribute(new Float32Array(65535*3),3));
const cap=parts.box("#ffeedd",0,0,0,1,1,1),wide=parts.merge([large,cap]);
assert.equal(wide.index.array.BYTES_PER_ELEMENT,4);
assert.equal(wide.index.getX(65534),65534);
for(let j=0;j<cap.index.count;j++)assert.equal(wide.index.getX(65535+j),65535+cap.index.getX(j));
console.log({expanded,ico,prev});
assert.deepEqual([expanded,ico],prev,"a repeated planter recreated the primitive or expanded the index");
console.log("PASS independently transformed landmark parts");
