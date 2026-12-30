// node tests/road-walk-storage.cjs
// Simulate the collector deterministically, while another reader keeps one strip alive.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const roads=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const kit=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
function take(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>=0&&j>i,"missing "+a);
  return s.slice(i,j);
}
const attach=Function("RUNS","API",take(roads,"API.packWalkSamples=","API.chains="));
const prepare=Function("window","WeakRef","R","run",
  take(kit,"function saveWalkSamples(","\n}")+"\n}\n"+
  take(kit,"    if(window.__lean&&typeof WeakRef","\n  });"));
function strip(n,links=n){
  const pts=Array.from({length:n},(_,i)=>({
    x:i*-Math.PI,z:i/3,s:i*2.5,ux:i?1:-0,uz:-i/29,mit:1.004,h:4.427,
    ws:i/17,wallLimit:i%2?Infinity:.73,major:!!(i%3),top:i%5?.15:.03
  }));
  const r={c:{id:77},side:-1,pts};
  if(links)r.ids=Array.from({length:links},(_,i)=>({id:2**29+i,s:pts[i].s}));
  return r;
}
const seen=[];
class Ref{
  constructor(a){this.a=a;seen.push(this);}
  deref(){return this.a;}
}
const pending=[];
function queue(name,work){pending.push(work);}
const list=[strip(9),strip(10),strip(71,23),strip(27,0),strip(13,5)];
const saved=structuredClone(list);
const R={},w={__lean:true,BuildQueue:{slices(){}}};
attach(list,R);
prepare({...w,__lean:false},Ref,R,queue);
prepare(w,undefined,R,queue);
prepare(w,Ref,{},queue);
prepare({...w,BuildQueue:{off:true,slices(){}}},Ref,R,queue);
prepare({__lean:true},Ref,R,queue);
assert.equal(pending.length,0);
prepare(w,Ref,R,queue);
assert.equal(pending.length,1);
const original=list[2].pts;
const yielded=[...pending[0]];
assert.equal(yielded.length,list.length);
assert.equal(seen.length,6);
assert.equal(list[2].pts,original);
assert.deepEqual(list,saved);
for(let i=0;i<3;i++){
  for(const ref of seen)if(ref.a!==original)ref.a=null;
  const count=seen.length;
  assert.equal(list[2].pts,original);
  assert.equal(seen.length,count);
  for(const r of list)for(const k of ["pts","ids"])if(r[k]){
    assert.equal(r[k],r[k]);
    assert.deepEqual(Object.keys(r[k][0]),Object.keys(saved[list.indexOf(r)][k][0]));
  }
  assert.deepEqual(list,saved);
  assert.equal(seen.length,count+5);
}
assert.equal(Object.getOwnPropertyDescriptor(list[0],"pts").get,undefined);
assert.equal("ids" in list[3],false);
assert.equal(Object.getOwnPropertyDescriptor(list[4],"ids").get,undefined);
console.log("PASS sidewalk storage: short, missing, held and re-read samples, disabled paths");
