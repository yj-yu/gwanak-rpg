// node tests/road-grade-packed.cjs
// Exercise the actual interpolator while the dense mesh becomes per-cell data.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const i=src.indexOf("function meshGrade("),j=src.indexOf("/*",i);
const a=src.indexOf("function* compactGrades("),b=src.indexOf("if(PCELL)yield* compactGrades();",a);
assert(i>0&&j>i&&a>j&&b>a,"grade compaction after construction");
const make=Function("nx","nz","PN","PCELL","PH",`
  const X0=0,Z0=0,X1=nx,Z1=nz,GP={widthSegments:nx,heightSegments:nz};
  let PNX=nx*PN+1;
  const GA=Float32Array.from({length:3*(nx+1)*(nz+1)},(_,i)=>-i);
  ${src.slice(i,j)}
  ${src.slice(a,b)}
  return {pack:compactGrades,query:(x,z)=>meshGrade(x,z,PCELL),grid:()=>PH,stride:()=>PNX};
`);
let probes=0;
for(const n of [3,4])for(const mode of ["empty","sparse","full"]){
  const w=79,h=29,stride=w*n+1;
  const raw=Float32Array.from({length:stride*(h*n+1)},(_,k)=>Math.sin(k/89)*200);
  const cells=Uint32Array.from({length:w*h},(_,k)=>
    mode==="empty"||mode==="sparse"&&k%5!==0?0:1+n*(Math.floor(k/w)*stride+k%w));
  const before=cells.slice(),g=make(w,h,n,cells,raw);
  const samples=[];
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    for(const [u,v] of [[0,0],[1,1],[1-Number.EPSILON,1-Number.EPSILON],[.17,.68],[.41,.96],[.5,.5]]){
      const value=g.query(x+u,z+v);
      assert(Number.isFinite(value));
      samples.push([x+u,z+v,value]);
    }
  }
  function check(){
    for(const [x,z,value] of samples){assert.equal(g.query(x,z),value);probes++;}
  }
  let ticks=0;
  for(const _ of g.pack()){
    ticks++;
    assert.equal(g.grid(),raw);assert.deepEqual(cells,before);check();
  }
  check();
  if(mode==="sparse"){
    assert(ticks>0);
    assert.equal(g.stride(),n+1);
    let at=0;
    for(let k=0;k<cells.length;k++){
      if(!before[k]){assert.equal(cells[k],0);continue;}
      assert.equal(cells[k],at+1);
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)
        assert.equal(g.grid()[at++],raw[before[k]-1+j*stride+i]);
    }
    assert.equal(g.grid().length,at);assert(at<raw.length);
  }else{
    assert.equal(g.stride(),stride);assert.equal(g.grid(),raw);
    assert.deepEqual(cells,before);
  }
}
console.log("PASS packed grades, shared edges, partial copies and dense fallback",probes);
