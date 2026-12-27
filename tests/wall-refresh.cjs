// node tests/wall-refresh.cjs
// 13 changing roofs, matching the number of wall-map refreshes in the phone
// startup trace. The baseline function deliberately uses full precision arrays.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const T=require("../three.min.js"),D=require("../campus.json");
const src=fs.readFileSync(path.resolve(__dirname,"..","wall-wear.js"),"utf8");
const [x0,z0,x1,z1]=D.bounds,w=Math.ceil((x1-x0)/3),h=Math.ceil((z1-z0)/3);
const B=D.b.map((b,i)=>{
  const xs=b.p.map(a=>a[0]),zs=b.p.map(a=>a[1]);
  return {p:b.p,top:100+(b.h||i%8),bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
});
const ground=(x,z)=>Math.sin(x*.01)+Math.cos(z*.01)+80;
const reference=new Function("T","B","w","h","x0","z0","ground",src.slice(src.indexOf("const pip="),src.indexOf("function raster("))+`
  return function(){
    const data=new Uint16Array(w*h*2).fill(T.DataUtils.toHalfFloat(-1000));
    const top=new Float32Array(w*h).fill(-1000);
    for(const b of B){
      if(!b.p||b.p.length<3||!Number.isFinite(b.top))continue;
      for(let r=Math.max(0,Math.floor((b.bb[1]-z0-4.5)/3));r<=Math.min(h-1,Math.ceil((b.bb[3]-z0+4.5)/3));r++)
      for(let c=Math.max(0,Math.floor((b.bb[0]-x0-4.5)/3));c<=Math.min(w-1,Math.ceil((b.bb[2]-x0+4.5)/3));c++){
        const x=x0+(c+.5)*3,z=z0+(r+.5)*3,q=r*w+c,inside=pip(x,z,b.p);
        if(!inside&&!near(x,z,b.p,4.5))continue;
        data[q*2]=T.DataUtils.toHalfFloat(Math.fround(ground(x,z))-110);
        if(b.top>top[q]&&(inside||top[q]===-1000)){top[q]=b.top;data[q*2+1]=T.DataUtils.toHalfFloat(b.top-110);}
      }
    }
    return data;
  }`)(T,B,w,h,x0,z0,ground);
const queue=[],used=new Set();
let atlas,tick,bytes=0,samples=0,max=0,maps=0,reads=0;
const wrap=C=>class extends C{
  constructor(...args){super(...args);if(typeof args[0]==="number")bytes+=this.byteLength;}
};
const THREE={...T,DataTexture:class extends T.DataTexture{
  constructor(...args){super(...args);atlas=this;maps++;}
}};
let checks=0;
const W={THREE,__g:{B,D,scene:{},renderer:{},hAt(x,z){samples++;return ground(x,z);}}};
new Function("window","location","navigator","performance","setTimeout","setInterval","Float32Array","Uint16Array","Uint32Array","Float64Array","count",src.replace("const pip=(x,z,p)=>{","const pip=(x,z,p)=>{count();"))(
  W,{search:""},{userAgent:"Android"},{now:()=>samples*.025},fn=>queue.push(fn),fn=>tick=fn,wrap(Float32Array),wrap(Uint16Array),wrap(Uint32Array),wrap(Float64Array),()=>checks++);
function turn(){
  for(let i=0;i<8;i++)tick();
  let steps=0;
  while(queue.length){
    const prev=samples;queue.shift()();max=Math.max(max,samples-prev);
    assert(++steps<3000);
    assert(!W.WallWear.error,W.WallWear.error);
  }
  return steps;
}
let saved;
for(let j=0;j<13;j++){
  B[(j*43)%B.length].top+=1.375+j*.013;
  if(j===3)saved=B.splice(30,60);
  if(j===5)B.splice(30,0,...saved);
  const prev=atlas,initial=prev?.image.data;
  const orig=initial&&new Uint16Array(initial);
  const before=checks,steps=turn();
  if(j===0||j===3||j===5)assert(steps&&checks>before);
  else assert.equal(checks,before,"a roof-only change should not rasterize footprints");
  assert.equal(atlas.version,j+1);
  if(initial)assert.equal(Buffer.compare(Buffer.from(initial.buffer),Buffer.from(orig.buffer)),0);
  const ref=reference(),actual=atlas.image.data;
  assert.equal(Buffer.compare(Buffer.from(actual.buffer),Buffer.from(ref.buffer)),0,"wall-map pass "+j);
  used.add(actual.buffer);reads+=actual.length;
}
assert.equal(turn(),0);
const footprintChecks=checks;
function compare(){
  const v=atlas.version;
  turn();
  assert.equal(atlas.version,v+1);
  assert.equal(Buffer.compare(Buffer.from(atlas.image.data.buffer),Buffer.from(reference().buffer)),0);
}
// A sum key misses this swap. A reference-only key misses the edited corner.
B[50].top+=12;B[150].top-=12;compare();
assert.equal(checks,footprintChecks);
B[80].p[0][0]+=1.4;compare();
assert(checks>footprintChecks);
console.log({maps,bytes,buffers:used.size,samples,max,reads,footprintChecks});
assert(max<=144);
assert.equal(maps,1);assert.equal(used.size,2);assert(bytes<=8*w*h+840*1024);
