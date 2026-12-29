// node tests/dressing-trace.cjs
// Scan, bisect at gaps, then walk the length again to place points and split at stairs.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const resample="),b=src.indexOf("const inB=",a);
const i=src.indexOf("function* trace("),j=src.indexOf("const css=",i);
assert(a>0&&b>a&&i>b&&j>i);
function build(){
  let reads=0;
  function track(){return new Proxy([],{get(q,k){if(k!=="length"&&typeof k==="string"&&/^\d+$/.test(k))reads++;return q[k];}});}
  const source=src.slice(a,b)+src.slice(i,j).replace("U=[]","U=track()");
  const inB=(x,z)=>x>199&&x<205||x>337.5&&x<338.5;
  const params={API:{},track,inB,near4:p=>p.join(","),onRoad:()=>0,key:x=>x|0,PH:new Map([[150,[{a:[151,-4],b:[151,4],w:.8,hidden:false,first:false,last:false}]]]),DH:new Map(),cnt(){}};
  const trace=Function(...Object.keys(params),source+";return trace;")(...Object.values(params));
  return {trace,reads:()=>reads};
}
function measure(n){
  const {trace,reads}=build();
  const part=(a,b,h)=>({P:[[a,0],[b,0]],half:.12,stay:true,h});
  const L=[part(0,100,.9),part(200,100,.95),part(200,300,1.5),part(300,n,3.1)];
  const out=[...trace(L,1,"Y","wall")].filter(Boolean);
  assert(out.every(g=>g.S.length===g.N.length&&g.h.length===g.S.length&&g.q.length+1===g.S.length));
  const bounds=out.map(g=>[g.S[0][0],g.S.at(-1)[0],g.h[0],g.h.at(-1),...g.open].map(x=>typeof x==="number"?+x.toFixed(5):x));
  for(const g of out){
    for(let i=1;i<g.S.length;i++)assert(g.S[i][0]>g.S[i-1][0]);
    for(const [x,z] of g.N)assert(x===0&&z===1);
  }
  assert.deepEqual(bounds,[
    [0,150.1,.9,.95,true,true],[151.9,199.05,.95,1.18146,true,false],
    [204.95,300,1.45187,1.5,false,false],[300,337.55,3.1,3.1,true,false],[338.45,n,3.1,3.1,false,true]
  ]);
  console.log("length, distance reads",n,reads());
  return reads();
}
const short=measure(512),long=measure(2048);
assert(short>0&&long<short*5&&long<2048*55,"repeated scan from start of every wall");
