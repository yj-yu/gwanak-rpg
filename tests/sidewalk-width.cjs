// node tests/sidewalk-width.cjs
// Sample the centre and both neighbouring half-spans when the ground rises.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=code.indexOf("function* clearWalkWidth("),b=code.indexOf("\n}\n",a)+3;
assert(a>0&&b>a);
const source=code.slice(a,b);
const paths=[1,2,3,49,102].map(n=>Array.from({length:n},(_,i)=>({
  x:i*2.7,z:i*.2,h:1+i%3*.2,mit:1+i%5*.2,ux:Math.sin(i)*.2,uz:Math.cos(i*.1),ws:i%2?2.45:3
})));
const rise=(x,z)=>Math.sin(x*.27)*Math.cos(z*1.4)*.55+Math.max(0,z-3)*.22;
function expected(P,height){
  const widths=P.map((q,i)=>{
    const rows=[[q,0]];
    for(const p of [P[i-1],P[i+1]])if(p)for(const f of [.17,.33,.5])rows.push([p,f]);
    function at([p,f],d){
      const x=q.x+q.ux*(q.h+d)*q.mit,z=q.z+q.uz*(q.h+d)*q.mit;
      return height(x+(p.x+p.ux*(p.h+d)*p.mit-x)*f,z+(p.z+p.uz*(p.h+d)*p.mit-z)*f);
    }
    const base=rows.map(r=>at(r,.2));
    if(rows.every((r,k)=>Math.abs(at(r,q.ws)-base[k])<.2&&Math.abs(at(r,q.ws*.5)-base[k])<.15))return q.ws;
    let w=.35;
    for(let d=.5;d<=q.ws+.001;d+=.15){
      if(rows.some((r,k)=>at(r,d)-base[k]>.08+.13*d))break;
      w=d;
    }
    return w>q.ws-.16?q.ws:w;
  });
  return widths.map((v,i)=>Math.min(P[i].ws,(Math.min(v,widths[i-1]??v)+v*2+Math.min(v,widths[i+1]??v))/4));
}
let reads=0,lists=0;
for(const pts of paths)for(const edges of [true,false])for(const h of [rise,()=>.4]){
  const reference=[],actual=[];
  const want=edges?expected(pts,(x,z)=>{reference.push([x,z]);return h(x,z);}):pts.map(q=>q.ws);
  const build=vm.runInNewContext(`
    for(const key of ["map","flatMap"]){
      const original=Array.prototype[key];
      Array.prototype[key]=function(...args){count();return original.apply(this,args);};
    }
    ${source}
    clearWalkWidth`,{
      EDGES:edges,count:()=>lists++,
      gH(x,z){actual.push([x,z]);return h(x,z);}
    });
  const it=build({pts});
  let step=it.next(),pauses=0;
  while(!step.done){pauses++;step=it.next();}
  assert.equal(pauses,edges?Math.floor((pts.length-1)/24):0);
  assert.deepEqual(Array.from(step.value),want);
  assert.deepEqual(actual,reference);
  reads+=actual.length;
}
assert(reads>2000);
assert(lists<=paths.length*4,"per-point sample arrays: "+lists);
console.log("PASS curb widths and ordered height samples",reads,"temporary list passes",lists);
