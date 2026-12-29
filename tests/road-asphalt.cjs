// node tests/road-asphalt.cjs
// Count reads of the actual sparse tile directory, then compare against a
// dense reference at map and tile edges, both before and after inspection.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const w=67,h=47,x0=-1148.7,z0=-1105.7,raw=new Uint8Array(w*h);
let reads=0,queries=0;
class Slots extends Uint16Array{
  constructor(n){super(n);return new Proxy(this,{get(t,k){
    if(typeof k==="string"&&/^\d+$/.test(k))reads++;
    return t[k];
  }});}
}
const begin=src.indexOf("const RW_=Math.ceil("),end=src.indexOf("function stamp(ax,az,",begin);
const at=src.indexOf("API.nearAsphalt="),last=src.indexOf("\n};",at);
assert(begin>0&&end>begin&&at>0&&last>at);
const api=Function("Uint16Array","X0","Z0","X1","Z1","nearestSample",`
  const API={};
  ${src.slice(begin,end)}
  ${src.match(/^const ras=.*$/m)[0]}
  ${src.match(/const pavedHalf=[^;]+;/)[0]}
  ${src.slice(at,last+3)}
  return {near:API.nearAsphalt,mask:RAS};
`)(Slots,x0,z0,x0+w,z0+h,()=>{queries++;return {d:3.86,a:{h:3}};});
function put(i,j,v){raw[i+j*w]=v;api.mask.stamp(i,j,0);api.mask.stamp(i,j,v);}
put(7,8,5);reads=0;
assert.equal(api.near(x0+7.5,z0+8.5),false);
assert.equal(queries,1);assert.equal(reads,1,"nine adjacent samples fit in one tile");
for(let z=0;z<h;z++)for(let x=0;x<w;x++)if(x<32||z>=32)put(x,z,((x*71+z*113)^(x*z))&63);
function cell(x,z){return x>=0&&x<w&&z>=0&&z<h?raw[x+z*w]&1:0;}
function verify(){
  for(let z=-1;z<=h;z++)for(let x=-1;x<=w;x++){
    let sum=0;
    for(let j=z-1;j<=z+1;j++)for(let i=x-1;i<=x+1;i++)sum+=cell(i,j);
    const valid=x>=0&&x<w&&z>=0&&z<h;
    const reached=valid&&!!(sum||cell(x-2,z)||cell(x+2,z)||cell(x,z-2)||cell(x,z+2));
    queries=0;
    assert.equal(api.near(x0+x+.37,z0+z+.71),valid&&sum>=4,x+","+z);
    assert.equal(queries,+reached);
  }
}
verify();
put(48,12,1);put(32,31,5);verify();
const live=api.mask.inspect();
assert.deepEqual(live,raw);live[101]=raw[101]=33;verify();
console.log("PASS asphalt",3*(w+2)*(h+2),"positions and nearest calls");
