// node tests/facade-paint.cjs
// Replay the actual mobile and desktop tile generators in alternating turns.
// The drawing trace covers colors, clip origins, signs, materials and night masks.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),{createHash}=require("node:crypto");
const source=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const env={};
new Function("window",source("facade-opening.js"))(env);
new Function("window",source("sign-lettering.js"))(env);
const T={CanvasTexture:class{constructor(c){this.image=c;}},SRGBColorSpace:"srgb",RepeatWrapping:"repeat"};
function atlasSource(src){
  const i=src.indexOf("const clamp="),k=src.indexOf("/* ───────── 지오메트리 누적기",i);
  if(i<0||k<=i)throw Error("atlas boundary");
  return src.slice(i,k)+(src.match(/^const numberInk=.*$/m)?.[0]||"")+"\nreturn {atlas,nightMask,seed:()=>sd};";
}
function model(file,size,density){
  const hash=createHash("sha256");
  let next=0;
  const note=(...a)=>hash.update(JSON.stringify(a)+"\n");
  function context(){
    const id=next++;
    return new Proxy({},{
      set(o,k,v){note(id,k,typeof v==="object"?v.id:v);o[k]=v;return true;},
      get(o,k){
        if(k in o)return o[k];
        if(k==="id")return id;
        return (...a)=>{
          note(id,k,...a);
          if(k==="createLinearGradient")return context();
          if(k==="measureText")return {width:12*a[0].length};
        };
      }
    });
  }
  const doc={createElement:()=>({getContext:context})},window=env;
  window.WallWear={sharp:()=>density};
  const make=new Function("window","T","document","FacadeOpening","SignLettering",atlasSource(source(file)));
  const m=make(window,T,doc,env.FacadeOpening,env.SignLettering),it=m.atlas(size);
  let yields=0;
  return ()=>{
    const r=it.next();
    if(!r.done){yields++;note("step",m.seed());return;}
    for(const t of [r.value.map,r.value.rm,m.nightMask()]){
      const c=t.image;
      note(c.width,c.height,c.translate,t.anisotropy,t.channel,t.wrapS,t.wrapT,t.colorSpace);
    }
    return [yields,m.seed(),hash.digest("hex").slice(0,24)];
  };
}
const sizes=[[512,1],[1024,1],[1024,2]],expected=[[[45,2591,"ad322f9c6d66ba100b83cc7e"],[49,1808295190,"a7a069c2b32f52be232ae4b0"]],[[45,2591,"8cfd215665274e1aae2689e4"],[49,1808295190,"2324d892c7da94f4be161ad2"]],[[45,2591,"6cbda982efb14f8a6d6f7072"],[49,1808295190,"4cbce92893ac4b20b1724fd8"]]];
const results=[];
for(const [s,d] of sizes){
  const generators=["bld-plus.js","zone-natsci.js"].map(f=>model(f,s,d));
  const pair=[];
  for(let n=0;n<70&&(!pair[0]||!pair[1]);n++)
    generators.forEach((advance,i)=>{pair[i]??=advance();});
  results.push(pair);
}
console.log(JSON.stringify(results));
assert.deepEqual(results,expected);
assert.equal(typeof env.FacadeOpening.tilePainter,"function");
