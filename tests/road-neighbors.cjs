// node tests/road-neighbors.cjs
// The vegetation, bollard and tree clearances use the same 1 m road mask.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const w=79,h=57,x0=-1148.7,z0=-1105.7,raw=new Uint8Array(w*h);
let reads=0,cover=false;
class Slots extends Uint16Array{
  constructor(n){super(n);return new Proxy(this,{get(t,k){
    if(typeof k==="string"&&/^\d+$/.test(k))reads++;
    return t[k];
  }});}
}
const begin=src.indexOf("const RW_=Math.ceil("),end=src.indexOf("function stamp(ax,az,",begin);
const at=src.indexOf("API.blocked=(x,z,pad)"),last=src.indexOf("\n//",at);
assert(begin>0&&end>begin&&at>0&&last>at);
const api=Function("Uint16Array","X0","Z0","X1","Z1","window",`
  const API={},museumCourt=null;
  ${src.slice(begin,end)}
  ${src.match(/^const ras=.*$/m)[0]}
  ${src.slice(at,last)}
  return {blocked:API.blocked,mask:RAS};
`)(Slots,x0,z0,x0+w,z0+h,{CommonsPad:{covers:()=>cover}});
function put(i,j,v){raw[j*w+i]=v;api.mask.stamp(i,j,0);api.mask.stamp(i,j,v);}
const x=x0+6.25,z=z0+7.5;
put(5,6,16);reads=0;
assert.equal(api.blocked(x,z,1),false);
assert(reads<=2,"the centre and its neighbours use one tile, got "+reads+" slot reads");
cover=true;assert.equal(api.blocked(x,z,0),true);cover=false;
put(5,6,4);
assert.equal(api.blocked(x,z,.8),false);
assert.equal(api.blocked(x,z,1),true);
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  if((i<32||j>=32)&&((i*71+j*53)^(i*j*217))%11===2)put(i,j,1<<((i+j)%6));
}
function reference(x,z,pad=0){
  const n=Math.ceil(pad),radius=(pad+.5)**2;
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
    if(i*i+j*j>radius)continue;
    const u=Math.floor(x+i-x0),v=Math.floor(z+j-z0);
    if(u>=0&&v>=0&&u<w&&v<h&&(raw[v*w+u]&45))return true;
  }
  return false;
}
let probes=0;
function verify(){
  for(let u=-1;u<=w;u++)for(let v=-1;v<=h;v++){
    for(const delta of [0,1e-12,-1e-12,.125,.9999999999999]){
      const X=x0+u+delta,Z=z0+v+delta;
      for(const pad of [undefined,0,.499,.5,.8,Math.SQRT2-.5,1,1.2,1.499,1.5,2.5]){
        const got=api.blocked(X,Z,pad);
        if(got!==reference(X,Z,pad))assert.fail("clearance at "+[X,Z,pad]);
        probes++;
      }
    }
  }
}
verify();
const full=api.mask.inspect();
full[6*w+5]=raw[6*w+5]=0;
full[8*w+7]=raw[8*w+7]=32;
verify();
console.log("PASS road clearance",probes,"tile boundaries, sparse map and edited live array");
