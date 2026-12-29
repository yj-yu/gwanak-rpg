// node tests/road-sidewalk-samples.cjs
// Compare both sides before and after sidewalk smoothing. The original
// five-sample average uses original widths even when a wall caps the result.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=src.indexOf("const RUNS=[];"),b=src.indexOf("// Two approaches",a),marker="for(const R of RUNS){";
assert(a>=0&&b>a&&src.slice(a,b).includes(marker));
const code=src.slice(a,b).replace(marker,`
  for(const r of RUNS){
    for(const p of r.pts)initial.set(p,{keys:Object.keys(p),width:p.ws});
    r.pts.map=function(...args){copies++;return Array.prototype.map.apply(this,args);};
  }
  ${marker}`);
const build=Function("CH","G","initial",`
  const CURB=.15,window={},ras=()=>0;let copies=0;
  function at(c,s){return {x:s,z:0,nx:0,nz:1,a:c.S[0].a};}
  function mappedWidth(p,side){return p.a.h+1+((p.x*.67+(side+1))%3.5);}
  return (function*(){
    ${code}
    return {RUNS,copies};
  })();`);
const S=[{a:{sw:true,left:true,right:true,h:3,major:true}}];
const cw=[{s:6.1,h:3,skew:.35,w:3},{s:7.5,h:3,skew:0,w:4}];
const roads=[3.1,5,7.4,12.5,66].map((len,k)=>({len,S,cw:k?cw:[],trimS:[0,0],trimE:[0,0]}));
const initial=new Map(),iter=build(roads,{buildingAt:(x,z)=>x===5&&z>4.3},initial);
let step=iter.next(),waits=0;
while(!step.done){waits++;step=iter.next();}
const {RUNS,copies}=step.value;
assert.equal(RUNS.length,roads.length*2);
assert.equal(waits,roads.length+RUNS.length);
let grown=0,ramp=0,limited=0;
for(const r of RUNS)for(const [k,p] of r.pts.entries()){
  const widths=r.pts.slice(Math.max(0,k-2),k+3).map(u=>initial.get(u).width);
  const average=widths.reduce((a,b)=>a+b,0)/widths.length;
  assert.equal(p.ws,Math.min(average,p.wallLimit));
  if(average>p.wallLimit)limited++;
  const o=r.c.cw.find(t=>Math.abs(t.s+r.side*t.h*t.skew-p.s)<t.w/2+1.2);
  let top=.15;
  if(o){
    const d=Math.abs(o.s+r.side*o.h*o.skew-p.s)-o.w/2;
    top=d<=0?0.03:0.03+(.15-.03)*Math.min(1,d/1.2);
    ramp++;
  }
  assert.equal(p.top,top,"first matching crossing in survey order");
  if(Object.keys(p).length!==initial.get(p).keys.length)grown++;
}
assert(ramp>0&&limited>0);
assert.equal(grown,0,"sidewalk points should reserve the final curb height");
assert.equal(copies,0,"preserve the original width window without copying the run");
console.log("PASS sidewalk samples",initial.size,"ramps",ramp,"wall limits",limited);
