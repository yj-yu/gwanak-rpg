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
let masks=0,bytes=0,work=0,reads,borrowed,paint,allocated=0;
class Output extends Uint8Array{
  constructor(...args){
    super(...args);bytes+=this.byteLength;
    if(typeof args[0]==="number")allocated+=this.byteLength;
  }
}
class Dist extends Float32Array{
  constructor(...args){
    super(...args);
    if(typeof args[0]==="number")work+=this.byteLength;
    else borrowed=this;
  }
}
const ctx={
  createImageData(x,y){
    assert.deepEqual([x,y],[W,H]);
    const storage=new Uint8ClampedArray(n*4+48).fill(37);
    paint=storage.subarray(19,19+n*4);
    return {data:paint};
  },
  putImageData(){},drawImage(){},fillRect(){},
  getImageData(x,y,w,h){
    assert.deepEqual([x,y,w,h],[0,0,W,H]);
    const kind=masks++,data=new Uint8ClampedArray(new ArrayBuffer(4*n+40),12,4*n);
    data.fill(255);
    if(kind===1)reads=data;
    for(let i=0;i<n;i++)data[i*4]=kind===0?90:kind===1?i%211:kind===2?60:i%113;
    if(kind===0)data[0]=89;
    if(kind===2)data[(n-1)*4]=61;
    return {data};
  }
};
const canvases=[];
const document={createElement:()=>{
  const c={getContext:()=>Object.create(ctx)};
  canvases.push(c);return c;
}};
const build=Function("document","window","Uint8Array","Float32Array",code.slice(a,b)+"\nreturn buildMask;")(document,{},Output,Dist);
const D={bounds,r:[],a:[],b:[],campus:[],landCover:()=>0};
const m=build(D,()=>0,40);
assert.equal(m,build(D,()=>10,40));assert.equal(masks,4);
assert.equal(canvases.length,2,"redundant forest canvases");
assert(canvases.every(c=>c.width===0&&c.height===0),"canvas not released");
assert.equal(new Set([m.road,m.edge,m.camp,m.dens]).size,4);
const gap=(x,z)=>Math.min(255,Math.floor(4*(Math.max(x,z)+.4142*Math.min(x,z))));
for(let i=0;i<n;i++){
  const x=i%W,z=Math.floor(i/W);
  assert.equal(m.edge[i],gap(x,z));assert.equal(m.road[i],gap(W-1-x,H-1-z));
  assert.equal(m.dens[i],i%211);assert.equal(m.camp[i],i%113);
}
console.log("forest grids",W,H,bytes,work);
assert.equal(bytes,n*4);assert.equal(work,0,"extra distance buffer");
assert.equal(borrowed.buffer,reads.buffer);assert.equal(borrowed.byteOffset,reads.byteOffset);
assert.equal(borrowed.length,n);
assert.equal(allocated,0,"reallocate the four forest grids after drawing");
const planes=[m.road,m.edge,m.camp,m.dens];
for(const out of planes){
  assert.notEqual(out.buffer,reads.buffer);
  assert.equal(out.buffer,paint.buffer);
  assert.equal(out.length,n);
}
assert.deepEqual(planes.map(a=>a.byteOffset).sort((a,b)=>a-b),[0,1,2,3].map(i=>paint.byteOffset+i*n));
const storage=new Uint8ClampedArray(paint.buffer);
assert(storage.subarray(0,19).every(x=>x===37)&&storage.subarray(19+n*4).every(x=>x===37));

// The two canopy textures share no data. The temporary height grid can be
// overwritten after making the slope map. Preserve slope and blur bytes.
{
 const start=code.indexOf("function canopyTex(R)"),end=code.indexOf("const VS_HEAD=",start);
 assert(start>0&&end>start);
 const width=Math.ceil(W/2),height=Math.ceil(H/2),count=width*height;
 const pixels=new Uint8ClampedArray(4*count+16).subarray(8,-8);
 const canvas={createElement:()=>({getContext:()=>({getImageData:()=>({data:pixels})})})};
 const env={__g:{D:{a:[]},hAt:(x,z)=>.07*x+.18*z+((x+z)&31)}};
 const state={},T=require("../three.min.js");
 const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 const build=Function("document","window","T","M","CAN","ST","sstep","Float32Array",
   code.slice(start,end)+"\nreturn canopyTex;")(canvas,env,T,m,state,{},sstep,Dist);
 for(const webgl2 of [false,true]){
   for(let i=0;i<count;i++)pixels[i*4]=(i*29)%256;
   const last=work,tx=build({capabilities:{isWebGL2:webgl2}}),color=tx.image.data,mask=state.campTex;
   const bytes=mask.image.data;
   assert(color instanceof Uint8Array);assert.equal(color.length,count*4);assert.equal(bytes.length,count);
   assert.equal(mask.format,webgl2?T.RedFormat:T.LuminanceFormat);
   assert.notEqual(color.buffer,bytes.buffer);
   const digest=a=>require("node:crypto").createHash("sha256").update(a).digest("hex");
   assert.equal(digest(color),"344453ef8293a0581fb0cbd73876e5cbfb5a77aacef600c7b115bf1f5402d624");
   assert.equal(digest(bytes),"5e1bfab74701c7ea7e908ea40883661c8eb812375fbc93b72207076e4c40c48e");
   console.log("canopy",width,height,work-last,color.buffer===pixels.buffer);
   assert.equal(work-last,count*8);
   assert.equal(color.buffer,pixels.buffer);
   tx.dispose();mask.dispose();
 }
}
