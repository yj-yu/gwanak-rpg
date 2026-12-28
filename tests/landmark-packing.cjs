// node tests/landmark-packing.cjs
// Real flatParts with a counter on its own typed buffers and all final attributes.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../building-geometry.js"),"utf8");
let bytes=0;
const count=K=>class extends K{
  constructor(...args){super(...args);if(!ArrayBuffer.isView(args[0])&&typeof args[0]!=="number")return;bytes+=this.byteLength;}
};
class Half extends T.Float16BufferAttribute{
  constructor(n,k){super(n,k);bytes+=this.array.byteLength;}
}
const types=[Int8Array,Int32Array,Uint16Array,Uint32Array,Float32Array];
const pack=new Function("T","window",...types.map(t=>t.name),
  src.slice(src.indexOf("  function flatParts("),src.indexOf("  // Add optional frame/trim"))+"return flatParts;"
)({...T,Float16BufferAttribute:Half},{},...types.map(count));
function panel(n,seam=false){
  const p=[],u=[],c=[],w=[],t=[];
  for(let y=0;y<n;y++){
    for(const [x,z]of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      p.push(x,y,z);u.push(x,z);c.push(.5,1.25,.25);w.push(3);t.push(2,3,4,5);
    }
  }
  if(seam){w[3]=6;t[16]=11;}
  return {p,u,c,w,t};
}
const base=panel(1),empty=panel(0),degenerate=panel(1);
degenerate.p.fill(0);
const shell=panel(1,true);shell.r=shell.u;delete shell.u;
const g=pack([base,degenerate,empty,shell],{windowKey:true,tile:true});
assert.deepEqual(g.groups,[{start:0,count:6,materialIndex:0},{start:6,count:6,materialIndex:3}]);
assert.deepEqual(Array.from(g.index.array),[0,1,2,0,2,3,4,5,6,7,8,9]);
assert(g.attributes.normal.normalized);
assert.equal(g.attributes.normal.array[1],-127);
assert.equal(g.attributes.wk.getX(7),6);
assert.equal(g.attributes.tile.getX(8),11);
assert.equal(g.attributes.color.getY(9),1.25);
assert.equal(g.attributes.uv.getY(9),1);
assert.equal(g.attributes.position.count,10);
assert.equal(pack([degenerate]).index.count,0);
for(const n of [512,11500,16500]){
  const q=panel(n);bytes=0;
  const mesh=pack([q]);
  assert.equal(mesh.attributes.position.count,4*n);
  assert.equal(mesh.index.count,6*n);
  assert.equal(mesh.index.array.BYTES_PER_ELEMENT,n*4>65535?4:2);
  assert.equal(mesh.index.getX(n*6-1),n*4-1);
  let live=0;
  for(const a of [...Object.values(mesh.attributes),mesh.index]){
    assert.equal(a.array.byteLength,a.array.buffer.byteLength);
    live+=a.array.byteLength;
  }
  console.log("panels",n,"final bytes",live,"extra",bytes-live);
  const narrow=n*6>65535&&n*4<=65535;
  assert(bytes>=live);
  assert(bytes-live<=6*n*(narrow?5:1)+32,"excess staging buffers");
}
