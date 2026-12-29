// node tests/street-lamp-range.cjs
// Run the street builder's actual exclusion tests on both sides of each radius.
"use strict";
const assert=require("node:assert/strict");
const src=require("node:fs").readFileSync(require.resolve("../streetscape.js"),"utf8");
const start=src.indexOf("  const CH=R.chains?"),end=src.indexOf("    const y=",src.indexOf("  const lamp=(tall",start));
assert(start>0&&end>start);
const prepare=Function("window","R","Math",`
  let skip=false;
  const API={lamps:[]},surf=()=>0,add=()=>{},L_glow={},cnt=()=>{skip=true;};
  ${src.slice(start,end)}
  };
  return {nearCW,seen:(x,z)=>{skip=false;lamp(false,x,z,1,0);return skip;},lamps:API.lamps};
`);
const math=Object.create(Math);let calls=0,reads=0;
math.hypot=(x,z)=>{calls++;return Math.hypot(x,z);};
const lamps=[],crossings=[];
for(let i=0;i<179;i++){
  const x=(i*43%179)*25.4-2110,z=(i*29%11-5)*28;
  lamps.push(Object.freeze([x,z,4+i%3]));
  crossings.push(Object.freeze({get x(){reads++;return x;},z:z+3,length:i%7*2.5+2}));
}
crossings.push({x:-33,z:-432,length:134});
const list=Object.freeze(lamps),cw=Object.freeze(crossings);
const w={Survey:{lamps:list,cut:()=>false}},r={crossings:()=>cw};
const {nearCW,seen,lamps:placed}=prepare(w,r,math);
assert.deepEqual(placed.map(q=>[q.x,q.z]),list.map(p=>p.slice(0,2)));
const inputs=[];
for(const [x,z] of list)for(const k of [-1,1])for(const d of [0,7,16-1e-8,16,16+1e-8,55]){
  inputs.push([x+k*d,z,7],[x,z+k*d,3],[x+k*d,z-d,10]);
}
inputs.push([-33,-362,3],[-33,-362.0000001,3],[-10000,2000,3]);
let refs=0;
for(const [x,z,d] of inputs){
  const expected=list.some(p=>Math.hypot(p[0]-x,p[1]-z)<16);
  const cross=cw.some(p=>Math.hypot(p.x-x,p.z-z)<d+p.length/2);
  const before=reads;
  assert.equal(nearCW(x,z,d),cross);
  assert.equal(seen(x,z),expected);
  refs+=reads-before;
}
console.log({checks:inputs.length,distances:calls,crossingReads:refs});
assert(calls<inputs.length*4&&refs<inputs.length*24,"skip distant posts and crossings");
const empty=prepare({}, {},math);
assert(!empty.nearCW(0,0,9)&&!empty.seen(0,0));
w.Survey.cut=()=>true;assert(seen(1e4,1e4));
