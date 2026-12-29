// node tests/facade-drains.cjs
// The surveyed pipe starts at the ground, but the next floor moves with the wall.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),zlib=require("node:zlib");
const code=fs.readFileSync(require.resolve("../kit-facade.js"),"utf8");
const make=Function("Roads","Kit","FAM","API",code.slice(code.indexOf("const ground="),code.indexOf("async function start("))+"return place;");
const [header,...lines]=zlib.gunzipSync(fs.readFileSync(require.resolve("../kit/facade-place.gz"))).toString().split("\n");
const defs=JSON.parse(header);
function build(line,shift,h){
  const placed=[];
  const kit={batch:()=>({done(){},put(k,x,y,z,o){placed.push({k,x,y,z,h:o.size?.[1]});}})};
  const run=make({surfaceH:()=>h},kit,"facade",{stats:{placed:0,buildings:0}});
  for(const _ of run({}, {line,shift},defs)){}
  return placed;
}
const close=(a,b)=>assert(Math.abs(a-b)<.011,"pipe connection "+a+" vs "+b);
const row=lines[defs.b.findIndex(b=>b[1]==="925")];
const column=sh=>build(row,sh,59.114).filter(p=>p.k==="dp-round"&&Math.hypot(p.x-672.669,p.z+233.307)<.02);
const flat=column(0);
assert(flat.length>1);
for(const dy of [.32581949,-1.55]){
  const a=column(dy);
  assert.equal(a.length,flat.length);
  close(a[0].y,flat[0].y);
  for(let i=1;i<a.length;i++){
    close(a[i-1].y+a[i-1].h,a[i].y);
    close(a[i].y,flat[i].y+dy);
  }
}
function line(kind,n,foot,cap){
  const q={p:[],u:[],v:[],d:[],s:[]};
  const add=(k,y,u=50,d=0)=>{
    const i=defs.parts.indexOf(k);assert(i>=0);
    q.p.push(i);q.u.push(u);q.v.push(y);q.d.push(d);
  };
  const t=foot?42:-6;
  for(let i=0;i<n;i++){q.s.push(i,20,300,100);add(kind,t+i*300);}
  if(foot)add("dp-foot",0);
  if(cap)add("dp-head",t+n*300);
  add("dp-foot",5,90);
  add("dp-foot",5,50,130);
  add("vent-cap",190);
  return JSON.stringify([[1,2,9000,1000,q]]);
}
for(const name of ["dp-round","dp-rect"])for(const n of [1,3])for(const foot of [false,true])for(const cap of [false,true]){
  const data=line(name,n,foot,cap);
  for(const sh of [0,.33,-1.6,2.4]){
    const a=build(data,sh,10);
    const drain=a.slice(0,n);
    assert(drain.every(t=>t.k===name&&t.h>0));
    close(drain[0].y,foot?a[n].y+.42:9.94);
    for(let i=1;i<n;i++)close(drain[i-1].y+drain[i-1].h,drain[i].y);
    const top=drain.at(-1).y+drain.at(-1).h;
    close(top,(foot?10.42:9.94)+n*3+sh);
    if(cap)close(top,a.find(t=>t.k==="dp-head").y);
    close(a.at(-1).y,11.9+sh);close(a.at(-2).y,10.05);close(a.at(-3).y,10.05);
  }
}
console.log("PASS 925 and 64 vertical drain cases");
