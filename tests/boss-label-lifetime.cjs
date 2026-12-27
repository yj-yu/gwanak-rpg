// node tests/boss-label-lifetime.cjs
// Real boss groups, reusable damage sprites, detached victory group and label registry.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const ui=read("ui-options.js"),code=ui.slice(ui.indexOf("const KINDS="),ui.indexOf("const EXT="));
let t=0,scheduled=null,enabled=true;
const intervals=[],ctx=new Proxy({measureText:()=>({width:100})},{
  get:(o,k)=>o[k]??(()=>ctx)
});
const w={
  THREE:require("../three.min.js"),location:{search:"?bossglb=0"},console,
  document:{createElement:()=>({getContext:()=>ctx})},performance:{now:()=>t},
  get:()=>enabled,setTimeout:f=>f(),setInterval:f=>intervals.push(f),
  requestAnimationFrame:f=>{scheduled=f;return 1;}
};
w.window=w;
vm.createContext(w);
vm.runInContext(code,w);
vm.runInContext(read("boss-fx.js"),w);
const boss=w.GwanakBoss,scene=new w.THREE.Scene(),count=()=>w.Labels.count("damage");
function drain(){
  for(let i=0;scheduled&&i<180;i++){
    const f=scheduled;scheduled=null;f(t+=50);
  }
  assert(!scheduled);
  for(let i=0;i<4;i++)for(const f of intervals)f();
}
const other=new w.THREE.Sprite();scene.add(other);w.Labels.register("damage",other);
assert.equal(count(),1);
for(const kind of ["wifi","shuttle","midterm","storm","deadline","queue"]){
  const g=boss.make(kind);scene.add(g);
  const n=g.userData.boss.pops.length;
  assert.equal(count(),1+n);
  for(let i=0;i<12;i++)boss.hit(g,i*3);
  enabled=false;w.Labels.apply("damage");
  for(const p of g.userData.boss.pops)assert.equal(p.layers.mask,1<<30);
  enabled=true;w.Labels.apply("damage");
  for(const p of g.userData.boss.pops)assert.equal(p.layers.mask,1);
  boss.down(g);
  assert.equal(count(),2+n);
  boss.dispose(g);boss.dispose(g);
  assert.equal(count(),2,"only victory and unrelated label should remain");
  drain();
  assert.equal(count(),1,"victory group retained by registry");
  assert.deepEqual(scene.children,[other]);
}
console.log("PASS six bosses, hit reuse, victory effect and disposal");
