// node tests/dressing-matrices.cjs
// Keep the matrix at draw precision even if the camera has never reached this
// part of the map. The far view shares cells with the near view.
"use strict";
const T=require("../three.min.js"),fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const i=src.indexOf("const PC="),j=src.indexOf("const _c=",i);
assert(i>0&&j>i);
const Pool=new Function("T",`
  const root=new T.Group(),LOW=true,_c=new T.Color();
  ${src.slice(i,j)}
  return Pool;
`)(T);
const make=(r0,r1)=>new Pool("pine",new T.PlaneGeometry(),new T.MeshBasicMaterial(),{
  r0,r1,color(k,v,s,c){c.setRGB(k/11,v,.3);return 0;}
});
const near=make(0,55),far=make(55,380);
far.cells=near.cells;
const m=new T.Matrix4(),all=[],color=[];
function add(n){
  while(all.length<n){
    const t=all.length+1,r=t/117,x=-224.031+r*2,z=1201.93+r;
    m.makeRotationY(r).scale(new T.Vector3(r*1.2,r*2.5,r*1.2)).setPosition(x,29+r,z);
    all.push(Float32Array.from(m.elements));
    color.push((t%11)/11,r,.3);
    near.add(m.elements,x,z,null,t%11,r);
    m.identity();
  }
}
const cell=()=>near.cells.values().next().value;
function check(p,x,n){
  p.fill(x,1202,"spring");assert.equal(p.shown,n);
  if(!n)return;
  const mm=p.mesh.instanceMatrix,cc=p.mesh.instanceColor;
  assert.deepEqual(mm.array.slice(0,n*16),Float32Array.from(all.flatMap(a=>Array.from(a))));
  assert.deepEqual(cc.array.slice(0,n*3),Float32Array.from(color));
  assert.equal(cell().m.length,16*n);
  assert.deepEqual(mm.updateRanges,[{start:0,count:16*n}]);
}
add(47);check(near,500,0);check(far,500,0);
assert.equal(near.cells.size,1);
assert(cell().m instanceof Float32Array,"distant matrices still use growable JS number arrays");
assert(cell().m.length>=47*16&&cell().m.length<=47*16*1.5);
check(far,-75,47);check(near,-224,47);
for(const n of [48,49,103]){
  add(n);assert(cell().m instanceof Float32Array);
  check(near,-224,n);check(far,-224,0);check(far,-75,n);
}
near.dispose();far.dispose();console.log("PASS unseen and revisited matrices",all.length);
