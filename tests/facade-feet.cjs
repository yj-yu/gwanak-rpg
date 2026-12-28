// node tests/facade-feet.cjs
// The facade generator writes a floor unit, sometimes its hose, then its pad.
// A wall unit uses a bracket. Shared VRF rails are not individual pads.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const file=fs.readFileSync(require.resolve("../kit-facade.js"),"utf8");
const start=file.indexOf("const ground="),end=file.indexOf("async function start(");
assert(start>0&&end>start);
const make=Function("Roads","Kit","FAM","API",file.slice(start,end)+"return place;");
const parts=["ac-1fan","ac-2fan","ac-tail","ac-base","ac-bracket","ac-vrf","louver"];
const defs={parts,low:[],age:[1,.9],colors:[]};
function build(h,sh,tail=true,u=0){
  const placed=[];
  const put=(name,x,y,z,o)=>placed.push({name,x,y,z,...o});
  const kit={batch:()=>({put,done(){}})};
  const api={stats:{buildings:0,placed:0}};
  const place=make({surfaceH:h},kit,"facade",api);
  const i=tail?2:1;
  const q={p:[1,...(tail?[2]:[]),3,0,4,2,3,3,5,6],
    u:[0,...(tail?[0]:[]),u,110,110,110,310,310,310,440],
    d:[280,...(tail?[0]:[]),280,280,0,0,510,850,680,0],
    v:[22,...(tail?[22]:[]),0,175,175,175,0,0,22,355],
    s:[i,98,22,100,i+2,54,100,100,i+4,276,22,100,i+5,276,22,100]};
  const line=JSON.stringify([[5,7,11900,1000,q]]);
  for(const _ of place(null,{line,shift:sh},defs)){}
  assert.equal(placed.length,q.p.length);
  assert.deepEqual(placed.map(p=>p.name),q.p.map(k=>parts[k]));
  assert.equal(api.stats.placed,placed.length);
  return placed;
}
for(const tail of [true,false])for(const [name,h,sh] of [
  ["flat",()=>10.06,0],["floating",()=>9.21,0],["uphill",(x,z)=>9.89+.13*(x-5)-.21*(z-7),.32],
  ["split",()=>9.76,-1.8],["buried",()=>9.19,-1.65],
  ["valley",(x,z)=>9.2+.31*Math.abs((x-5)*Math.cos(1.19)-(z-7)*Math.sin(1.19)),0],
  ["ridge",(x,z)=>9.7-.38*Math.abs((x-5)*Math.cos(1.19)-(z-7)*Math.sin(1.19)),0]
]){
  const items=build(h,sh,tail),fan=items[0],base=items[tail?2:1];
  const near=(a,b)=>assert(Math.abs(a-b)<1e-5,name+" "+a+" vs "+b);
  near(base.x,fan.x);near(base.z,fan.z);
  near(base.y+base.size[1],fan.y);
  if(tail)near(items[1].y,fan.y);
  assert.equal(base.size[0],.98);assert.equal(base.size[2],1);
  const s=Math.sin(base.yaw),c=Math.cos(base.yaw);
  for(const a of [-.49,0,.49])for(const b of [-.21,0,.21]){
    const y=h(base.x+a*c+b*s,base.z-a*s+b*c);
    assert(base.y<=y+.015,name+" base above "+y+" at "+base.y);
    assert(fan.y>=y-.015,name+" fan below "+y+" at "+fan.y);
  }
  if(name==="flat"){near(fan.y,10.22);near(base.y,10);}
  const rest=items.slice(-7);
  rest.forEach((o,i)=>{
    const y=[11.75,11.75,11.75,10,10,10.22,13.55][i];
    near(o.y,y+(y-h(o.x,o.z)>.35?sh:0));
  });
}
for(const h of [()=>NaN,()=>{throw Error("not ready");}]){
  const a=build(h,0);
  assert.equal(a[0].y,10.22);assert.equal(a[2].y,10);
}
const unmatched=build(()=>9,0,true,100);
assert.equal(unmatched[0].y,10.22);assert.equal(unmatched[2].y,10);
console.log("OK ground units, hose, slope, shifted wall, shared strips and unavailable ground");
