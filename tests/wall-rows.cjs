// node tests/wall-rows.cjs
// Mirror the height texture, including full uploads by Three on the next draw.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../wall-wear.js"),"utf8");
let atlas,tick,gpu,lost=false,full=0,bytes=0,calls=0,current;
const p={},handle={},queue=[];
let copied=0;
class MapPixels extends Uint16Array{
  set(a,offset){
    if(a.buffer===atlas?.image.data.buffer)copied+=a.byteLength;
    return super.set(a,offset);
  }
}
const gl={
  TEXTURE0:33984,TEXTURE_2D:3553,RG:33319,HALF_FLOAT:5131,
  isContextLost:()=>lost,pixelStorei(){},
  texSubImage2D(target,level,x,y,w,h,fmt,type,data,offset){
    assert(!lost&&current===handle&&p.__version===atlas.version);
    assert.deepEqual([target,level,x,w,fmt,type],[3553,0,0,atlas.image.width,33319,5131]);
    assert.equal(offset,2*w*y);assert(data instanceof Uint16Array);
    gpu.set(data.subarray(offset,offset+2*w*h),offset);bytes+=w*h*4;calls++;
  }
};
const renderer={capabilities:{isWebGL2:true},properties:{get:t=>{assert.equal(t,atlas);return p;}},
  state:{activeTexture(k){assert.equal(k,gl.TEXTURE0);},bindTexture(k,v){assert.equal(k,gl.TEXTURE_2D);current=v;}},
  getContext:()=>gl};
const B=[5,5,150,290].map((z,i)=>({top:130+i,bb:[15,z,36,z+12],p:[[15,z],[36,z],[36,z+12],[15,z+12]]}));
const window={THREE:{...T,DataTexture:class extends T.DataTexture{constructor(...args){super(...args);atlas=this;}}},
  __g:{renderer,scene:{},B,D:{bounds:[0,0,303,321]},hAt:()=>81}};
new Function("window","location","navigator","performance","setTimeout","setInterval","Uint16Array",src)(
  window,{search:""},{userAgent:"Android"},{now:()=>0},f=>queue.push(f),f=>tick=f,MapPixels);
function run(){
  for(let i=0;i<8;i++)tick();
  while(queue.length)queue.shift()();
  assert(!window.WallWear.error,window.WallWear.error);
}
function draw(){
  const a=atlas.image.data;
  if(!p.__webglTexture||p.__version!==atlas.version){
    full++;gpu=new Uint16Array(a);p.__webglTexture=handle;p.__version=atlas.version;
  }
  assert.equal(Buffer.compare(Buffer.from(gpu.buffer),Buffer.from(a.buffer)),0,"all visible texels match the CPU map");
}
run();draw();assert.equal(full,1);
B[0].top+=15;B[3].top-=4;run();draw();
assert.equal(full,1,"two distant roofs should not upload the entire map");
assert(calls===2&&bytes<gpu.byteLength/4,"coalesce nearby changed rows only");
assert.equal(copied,gpu.byteLength,"first spare starts with the full map");
copied=0;
const used=bytes;
B[1].top+=.01;run();draw();
assert.equal(bytes,used,"a lower overlapping roof does not change the surface");
assert.equal(copied,used,"only the two previous roof strips need copying");
copied=0;
B[1].top+=24;run();draw();assert(bytes>used);
assert.equal(copied,0,"a hidden lower roof left both maps identical");
for(const drop of ["pending","lost","missing"]){
  const old=calls;
  if(drop==="pending")atlas.needsUpdate=true;
  if(drop==="lost")lost=true;
  if(drop==="missing")delete p.__webglTexture;
  B[2].top+=3;run();assert.equal(calls,old);
  lost=false;draw();
}
assert.equal(full,4);
B.pop();run();draw();assert.equal(full,5,"footprint changes rebuild the map");
copied=0;
B[2].top+=3;run();draw();assert.equal(full,5);
assert.equal(copied,gpu.byteLength,"a footprint rebuild must invalidate the old strips");
console.log({full,calls,bytes,map:gpu.byteLength});
