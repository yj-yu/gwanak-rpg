// node tests/plinth-views.cjs
// Compare the skirt generated for a wall on a slope, with and without a
// packed position/index. Reading an ordinary array retires the backup.
"use strict";
const T=require("../three.min.js"),fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../plinth-fix.js"),"utf8");
function check(indexed,world,packed){
  let g=new T.BoxGeometry(6,3,4);
  if(!indexed)g=g.toNonIndexed();
  const m=new T.Mesh(g);
  if(world)m.position.set(4,2,3);
  else g.translate(4,2,3);
  const w={THREE:T,__g:{scene:new T.Scene(),hAt:(x,z)=>.012*x+.02*z,
    B:[{mesh:m,p:[[1,1],[7,1],[7,5],[1,5]],ground:.5,dong:"101"}]}};
  const cold=new Map();
  let wakes=0,borrowed=0;
  if(packed){
    for(const a of [g.index,g.attributes.position])if(a){
      const v=a.array;cold.set(a,v);
      Object.defineProperty(a,"array",{configurable:true,get(){wakes++;return v;}});
    }
    w.MemDiet={batchView(a){if(!cold.has(a))return a.array;borrowed++;return cold.get(a);}};
  }
  Function("window","location","setTimeout",src)(w,{search:""},()=>{});
  const q=w.PlinthFix;
  assert(!q.error&&q.ready&&q.stats.segments>0);
  if(packed){
    assert.equal(wakes,0,"wall scan retired a cold buffer");
    assert.equal(borrowed,cold.size);
  }
  const out=q.mesh.geometry.attributes;
  return [q.stats.segments,q.stats.worstM,out.position.array,out.normal.array];
}
const expected=check(true,false,false);
for(const indexed of [true,false])for(const world of [false,true]){
  assert.deepEqual(check(indexed,world,false),expected);
  assert.deepEqual(check(indexed,world,true),expected);
}
console.log("OK plinth walls: indexed and plain, local and world, identical cold geometry");
