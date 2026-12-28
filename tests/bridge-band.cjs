// node tests/bridge-band.cjs
// Both blends are used when the same terrain is sampled again after roads load.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const w={},math=Object.create(Math);
let calls=0;
math.hypot=(...p)=>{calls++;return Math.hypot(...p);};
new Function("window","location","Math",fs.readFileSync(require.resolve("../sports-pad.js"),"utf8"))(w,{search:""},math);
const api=w.SportsPads,o=api.overpass;
const fade=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};
let count=0;
function sample([a,b],under){
  const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
  const check=(x,z)=>{
    const rx=x-a[0],rz=z-a[1];
    if(under){
      const s=(rx*dx+rz*dz)/L,d=Math.abs((rz*dx-rx*dz)/L);
      const k=Math.max(0,Math.min(1,(o.half+5-d)/2));
      const cut=fade(Math.min(s-1,L-1-s)/4)*k*k*(3-2*k);
      assert.equal(api.overpassUnder(x,z),cut);
    }else{
      const s=rx*ux+rz*uz,d=Math.abs(-rx*uz+rz*ux);
      assert.equal(api.overpassKeep(x,z),s<-6||s>L+6?0:fade((o.half+1.5-d)/1.5));
    }
    count++;
  };
  for(let i=-50;i<=(L+10)*5;i++){
    for(let j=-79;j<=79;j++){
      const s=i/5,d=j/5;
      check(a[0]+ux*s-uz*d,a[1]+uz*s+ux*d);
    }
  }
  for(const s of [-6,0,1,5,L-5,L-1,L,L+6])for(const d of [0,o.half,o.half+1.5,o.half+3,o.half+5]){
    check(a[0]+ux*s-uz*d,a[1]+uz*s+ux*d);
  }
  check(-300,-500);
  check(425,1800);
}
calls=0;
sample([o.A,o.B],false);
sample(o.bridge,true);
console.log("bridge samples",count,"length calculations after init",calls);
assert.equal(calls,0);
