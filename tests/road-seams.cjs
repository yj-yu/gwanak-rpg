// node tests/road-seams.cjs
// Every corner may have a different subset of refined terrain neighbours.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const s=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const start=s.indexOf("// At a corner four cells meet"),end=s.indexOf("return {tiles,sub,nx,cw,ch,sharedVertex,",start);
assert(start>=0&&end>start);
const seams=Function("tiles","sub","baseGrade",`
  const nx=2,nz=2,steps=sub+1,X0=0,Z0=0,cw=sub,ch=sub;
  return (function*(){
    ${s.slice(start,end)}
    return sharedVertex;
  })();
`);
const base=(x,z)=>x*.25-z*.5;
let checked=0;
for(const sub of [8,9])for(let mask=1;mask<16;mask++){
  const size=(sub+1)**2;
  const cells=Array.from({length:4},(_,i)=>({changed:!!(mask&(1<<i)),levels:new Float32Array(size).fill(10+i)}));
  const runner=seams(cells,sub,base);
  let step;do{step=runner.next();}while(!step.done);
  const lookup=step.value;
  for(let z=0;z<=2*sub;z++)for(let x=0;x<=2*sub;x++){
    const edgeX=x%sub===0,edgeZ=z%sub===0;if(!edgeX&&!edgeZ)continue;
    const refs=[];
    for(let i=0;i<4;i++){
      const u=x-i%2*sub,v=z-Math.floor(i/2)*sub;
      if(u<0||u>sub||v<0||v>sub||!cells[i].changed)continue;
      refs.push([i,v*(sub+1)+u]);
    }
    if(!refs.length)continue;
    const h=refs.length===(edgeX&&edgeZ?4:2)?refs.reduce((sum,[i])=>sum+10+i,0)/refs.length:base(x,z);
    for(const [i,k] of refs){assert.equal(cells[i].levels[k],h);checked++;}
  }
  assert(lookup(sub,sub)===lookup(0,0),"new temporary storage at every road vertex");
}
console.log("PASS terrain seams",checked,"edge heights, including diagonal neighbours");
