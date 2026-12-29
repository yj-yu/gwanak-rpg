// node tests/dressing-shifts.cjs
// Long hedges can advance in alternating slices. Each path owns only its last two cost rows.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const PIN=new Map()"),b=src.indexOf("API.short=",a);
const i=src.indexOf("function* shifts("),j=src.indexOf("/* list:",i);
assert(a>0&&b>a&&i>b&&j>i);
let peak=0,bytes=0,calls=0;
class Row extends Float64Array{constructor(n){super(n);peak=Math.max(peak,n);bytes+=this.byteLength;}}
function toll(x,z,n,m,low){
  calls++;
  if(Math.abs(z)<m&&(x>4&&x<33||x>103&&x<113))return 48;
  if(x>55&&x<70&&z<.42)return low?4:7;
  if(x>151&&x<176&&z>-.83)return 19;
  return 0;
}
const {shifts,K}=Function("Float64Array","toll",src.slice(a,b)+src.slice(i,j)+";return {shifts,K:SHIFT.length};")(Row,toll);
const sample=(n,low,free=false)=>{
  const S=Array.from({length:n},(_,i)=>[i*1.5,free?7:0]),N=S.map(()=>[0,1]);
  return shifts(S,N,.61,free?null:{x:0,z:.75},free?null:{x:S.at(-1)[0],z:-.5},low);
};
const a0=sample(257,false),b0=sample(126,true);
function run(g){
  let v=g.next(),n=0;
  while(!v.done){n++;v=g.next();}
  return [n,v.value];
}
assert.deepEqual(run(sample(23,false,true)),[1,new Array(23).fill(0)]);
assert.equal(bytes,0);
assert.equal(calls,45,"the last point has no following segment to sample");
let x,y,l=0,r=0;
do{
  if(!x?.done){x=a0.next();if(!x.done)l++;}
  if(!y?.done){y=b0.next();if(!y.done)r++;}
}while(!x.done||!y.done);
// Original two paths, including the .25 m shifts after three smoothing passes.
const checksum=v=>v.reduce((h,d)=>Math.imul(31,h)+d*256|0,0);
assert.deepEqual([l,r,calls,checksum(x.value),checksum(y.value)],[62,50,13635,1084777862,-1105713918]);
assert.deepEqual([x.value[0],x.value[27],x.value[40],x.value[72],x.value[104],x.value.at(-1)],[.75,0,.5,.75,-1,-.5]);
console.log("cost bytes",bytes,"peak cells",peak);
assert(peak<=K*2&&bytes<=K*4*8,"cost matrix grows with fence length");
