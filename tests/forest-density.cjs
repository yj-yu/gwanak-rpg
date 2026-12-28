// node tests/forest-density.cjs
// Rasterization is stubbed. Run the shipped edge/road distance transforms
// with separate source pixels and verify that only the four result grids live.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../forest.js"),"utf8");
const a=code.indexOf("const M={};"),b=code.indexOf("const mIdx=",a);
assert(a>0&&b>a);
const bounds=require("../campus.json").bounds;
const W=Math.ceil((bounds[2]-bounds[0])/4),H=Math.ceil((bounds[3]-bounds[1])/4),n=W*H;
let masks=0,bytes=0,work=0;
class Output extends Uint8Array{constructor(n){super(n);bytes+=this.byteLength;}}
class Dist extends Float32Array{constructor(n){super(n);work+=this.byteLength;}}
const ctx={
  createImageData:()=>({data:new Uint8ClampedArray(n*4)}),
  putImageData(){},drawImage(){},fillRect(){},
  getImageData(x,y,w,h){
    assert.deepEqual([x,y,w,h],[0,0,W,H]);
    const data=new Uint8ClampedArray(4*n),kind=masks++;
    for(let i=0;i<n;i++)data[i*4]=kind===0?90:kind===1?i%211:kind===2?60:i%113;
    if(kind===0)data[0]=89;
    if(kind===2)data[(n-1)*4]=61;
    return {data};
  }
};
const document={createElement:()=>({getContext:()=>Object.create(ctx)})};
const build=Function("document","window","Uint8Array","Float32Array",code.slice(a,b)+"\nreturn buildMask;")(document,{},Output,Dist);
const D={bounds,r:[],a:[],b:[],campus:[],landCover:()=>0};
const m=build(D,()=>0,40);
assert.equal(m,build(D,()=>10,40));assert.equal(masks,4);
assert.equal(new Set([m.road,m.edge,m.camp,m.dens]).size,4);
const gap=(x,z)=>Math.min(255,Math.floor(4*(Math.max(x,z)+.4142*Math.min(x,z))));
for(let i=0;i<n;i++){
  const x=i%W,z=Math.floor(i/W);
  assert.equal(m.edge[i],gap(x,z));assert.equal(m.road[i],gap(W-1-x,H-1-z));
  assert.equal(m.dens[i],i%211);assert.equal(m.camp[i],i%113);
}
console.log("forest grids",W,H,bytes,work);
assert.equal(bytes,n*4);assert.equal(work,n*4);
