// node tests/rail-near.cjs
// Load in slices, including work added to a visible tile while stationary.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../kit-rail.js"),"utf8");
const a=source.indexOf("const NC=32"),b=source.indexOf("/* 경계석:",a);
assert(a>0&&b>a);
function world(low){
  let batches=0;
  const live=new Set(),actions=[],pending=[],camera={position:{x:1,z:1}};
  const env={G:{camera},F:{},window:{},document:{hidden:false},ST:{},LOW:()=>low,
    Kit:{batch(name){
      assert.equal(name,"rail");const id=++batches;live.add(id);
      return {id,remove(){assert(live.delete(id),"duplicate eviction");}};
    }},run(name,steps){pending.push(steps);}};
  const state=Function("env",`
    const {G,F,window,document,ST,LOW,Kit,run}=env;
    ${source.slice(a,b)}
    if(LOW())NEAR=32;
    return {near,look,cells};`)(env);
  const add=(x,z,label)=>state.near(x,z,group=>actions.push([label,group.id]));
  function advance(){
    const it=pending[0];if(it&&it.next().done)pending.shift();
  }
  function flush(){while(pending.length)advance();assert(!env.ST.nearError);}
  return {...state,add,advance,flush,env,pending,actions,live,camera};
}
for(const low of [true,false]){
  const w=world(low);
  w.add(1,2,"first");w.look();w.flush();
  w.add(2,3,"second");w.look();w.flush();
  assert.deepEqual(w.actions,[["first",1],["second",1]],"late job in an existing cell");
  w.look();w.flush();assert.equal(w.actions.length,2);
  w.add(-9,0,"west");w.look();w.advance();
  w.add(3,4,"third");w.look();w.flush();w.look();w.flush();
  assert.deepEqual(w.actions.slice(2),[["west",2],["third",1]]);
  w.env.document.hidden=true;
  w.env.window.FieldLink={view:{eye:[800,0,880]}};
  w.look();w.flush();assert.equal(w.live.size,2);
  w.env.document.hidden=false;
  w.look();w.flush();assert.equal(w.live.size,0);
  for(const c of w.cells.values())assert.equal(c.b,null,"offscreen tile retained the removed batch");
  delete w.env.window.FieldLink;
  w.look();w.flush();
  assert.deepEqual(w.actions.slice(4),[["first",3],["second",3],["third",3],["west",4]]);
  assert.equal(w.live.size,2);
}
console.log("PASS stationary rail jobs, deferred additions and camera return");
