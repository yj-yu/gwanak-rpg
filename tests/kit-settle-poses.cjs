// node tests/kit-settle-poses.cjs
// A tile may invalidate earlier members of its row. Check that the delayed
// writes preserve order, height and orientation, without retaining pose lists.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
const start=src.indexOf("function* settle(list)"),end=src.indexOf("API.flush=0",start);
assert(start>0&&end>start);
const bad={},good={},list=[],hits=[],counts={},API={flush:0};
const n=1536,road=(x,z)=>3+.125*x-.0625*z;
for(let i=0;i<n;i++){
  const x=(i%40)*.013-1,z=(i%33)*.01-.55;
  list.push(Object.freeze({kind:"walk",id:i,x,z,rx:.45,rz:.085,yaw:i*.0073,
    grp:i%5?good:bad,must:true,flat:true,top:i%3===0,s:i+.5,age:i*.23}));
}
list.push(Object.freeze({kind:"walk",id:n,x:8,z:0,rx:.4,rz:.1,yaw:0,paved:true,grp:bad}));
Object.freeze(list);
const state={
  T,API,list,road,surf:road,window:{},R:{root:{traverse(){}}},
  put:(id,x,y,z,opt)=>hits.push({id,x,y,z,...opt}),
  cnt:k=>counts[k]=(counts[k]||0)+1
};
// Instrument only the isolated builder's array appends, never the host.
const nested=vm.runInNewContext(`
  const refs=new Set(list),push=Array.prototype.push;
  let pairs=0;
  Array.prototype.push=function(row){
    if(Array.isArray(row)&&refs.has(row[0]))pairs++;
    return push.apply(this,arguments);
  };
  const UP=new T.Vector3(0,1,0),_n=new T.Vector3(),_q=new T.Quaternion(),_y=new T.Quaternion();
  ${src.slice(start,end)}
  for(const _ of settle(list)){}
  pairs;
`,state);
const kept=list.slice(0,-1).filter(p=>p.grp===good);
assert.deepEqual(counts,{flushSkip:1,flushGroup:n-kept.length});
assert.equal(API.flush,n+1);
assert.deepEqual(hits.map(h=>h.id),kept.map(t=>t.id));
const up=new T.Vector3(0,1,0),normal=new T.Vector3(-.125,1,.0625).normalize();
for(const [i,t] of kept.entries()){
  const h=hits[i],q=new T.Quaternion().fromArray(h.q);
  assert.equal(h.x,t.x);assert.equal(h.z,t.z);assert.equal(h.age,t.age);assert.equal(h.s,t.s);
  assert(Math.abs(h.y-road(t.x,t.z)-.001-(t.top?.026:.0006))<1e-10);
  const expected=new T.Quaternion().setFromUnitVectors(up,normal)
    .multiply(new T.Quaternion().setFromAxisAngle(up,t.yaw));
  assert(1-Math.abs(q.dot(expected))<1e-10);
}
assert.equal(nested,0,"queued a separate pose array for every accepted fitting");
console.log("PASS grouped fittings in order with no nested pose queue");
