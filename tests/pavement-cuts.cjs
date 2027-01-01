// node tests/pavement-cuts.cjs
// Run the real subdivision routine before clipping. Storage must grow with
// the touched pages, keeping the original tolerance and first match.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const start=code.indexOf("function* fitPavement("),end=code.indexOf("  const cellX=",start);
assert(start>0&&end>start);
let bytes=0,keys=0,max=0;
const meter=Type=>class extends Type{
  constructor(n){super(n);bytes+=this.byteLength;max=Math.max(max,this.byteLength);}
};
class Keys extends Map{set(k,v){keys++;return super.set(k,v);}}
const create=Function("Float64Array","Uint32Array","Map",`
  const GP={},vertexArrays=m=>[[m.p,3],[m.u,2]];
  ${code.slice(start,end)}
    return divide;
  }
  return m=>fitPavement(m,0,()=>0).next().value;
`)(meter(Float64Array),meter(Uint32Array),Keys);
const n=12000,m={p:[],u:[],i:[]};
for(let i=0;i<=n;i++){m.p.push(i,3,0);m.u.push(.5,i);}
const split=create(m),before=bytes;
for(let i=0;i<n;i++){
  const j=split(i,i+1,.1);
  assert.equal(j,n+1+i);
  assert.equal(m.p[j*3],i+.1);
  assert.equal(m.u[j*2+1],i+.1);
  assert.equal(split(i+1,i,.9),j);
}
assert(keys<10,"one map entry per edge");
assert(max<=16384&&bytes-before<=26*n,"temporary storage");
console.log({cuts:n,bytes:bytes-before,keys,max});
const first=split(0,1,.6),second=split(0,1,.60000017);
assert.notEqual(first,second);
assert.equal(split(0,1,.60000009),first,"first one within tolerance");
assert.equal(split(0,1,.60000011),second,"keep double precision");
// A fan with a very high common endpoint crosses both a page and the
// overflow boundary. Different edges to that endpoint must stay distinct.
const fan=[];
for(let i=0;i<1600;i++)fan.push(split(i,n,.25));
assert.equal(new Set(fan).size,fan.length);
for(let i=1599;i>=0;i--){
  assert.equal(split(n,i,.75),fan[i]);
  assert.equal(split(i,n,.25),fan[i]);
}
assert.equal(split(n-1,n,.1),n*2);
assert.equal(split(0,1,.6),first);
console.log("PASS shared seams, ordering, precision, high degree and reversed endpoints");
