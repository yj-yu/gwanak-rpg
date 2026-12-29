// node tests/library-buffers.cjs
// The shell and the distant windows share one index buffer. Compare the
// compact writer with the compatibility path across partial pages and 64K.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=name=>fs.readFileSync(require.resolve("../"+name),"utf8");
const w={THREE:T};
Function("window",read("facade-opening.js"))(w);
const source=read("central-library.js");
const start=source.indexOf("function Acc("),end=source.indexOf("\n}",source.indexOf("function toGeo(",start));
assert(start>=0&&end>start);
const funcs=Function("FacadeOpening","T","API",source.slice(start,end+2)+"\nreturn {Acc,wall,toGeo}");
function build(compact,n){
  const stats={},lib=funcs(compact?w.FacadeOpening:{},T,{stats});
  const shell=lib.Acc(),panels=lib.Acc(128);
  const normal=[-.6,.8],fy=y=>y-71;
  for(const a of [shell,panels]){
    if(compact)for(const v of Object.values(a))assert.equal(typeof v.move,"function","expanded library column");
    const count=a===shell?n:9;
    for(let i=0;i<count;i++){
      const x=i*.73;
      lib.wall(a,[x,2],[x+.8,2.6],71.13,71.13,74.5,74.5,normal,a===shell?10:35,fy,.3,1.4);
    }
  }
  const g=lib.toGeo(shell,70.567,panels);
  if(compact)for(const a of [shell,panels])for(const v of Object.values(a))assert.equal(v.length,0);
  assert.equal(stats.tris,2*(n+9));
  assert.equal(g.attributes.fuv,g.attributes.uv);
  assert.equal(g.index.count,6*(n+9));
  assert.equal(g.index.array.BYTES_PER_ELEMENT,(n+9)*4>65535?4:2);
  assert.equal(g.attributes.position.count,4*(n+9));
  assert(g.index.array.slice(6*n).every(j=>j>=n*4&&j<(n+9)*4));
  return g;
}
for(const n of [476,16374,16377]){
  const g=build(true,n),ref=build(false,n);
  for(const k of Object.keys(ref.attributes)){
    const a=g.attributes[k],r=ref.attributes[k];
    assert.equal(a.normalized,r.normalized);
    assert.equal(a.itemSize,r.itemSize);
    assert.deepEqual(a.array,r.array);
  }
  assert.deepEqual(g.index.array,ref.index.array);
  assert.deepEqual(g.boundingBox,ref.boundingBox);
  assert.deepEqual(g.boundingSphere,ref.boundingSphere);
  console.log("PASS library wall and window vertices",g.attributes.position.count);
}
