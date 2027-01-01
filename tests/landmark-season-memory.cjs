// node --expose-gc tests/landmark-season-memory.cjs
// Run the real landmark builder and season check. Count explicit texture
// releases separately from objects still reachable after a collection.
"use strict";
const assert=require("node:assert/strict");
const exercise=require("./landmark-water-init.cjs");
function run(lean) {
  let tick,now=0,closed=0,peak=0;
  const refs=[],disposed=new WeakSet(),issues=[];
  const world=exercise(false,b=>{
    b.__lean=lean;b.__isMobile=lean;
    b.performance={now:()=>now};
    b.requestAnimationFrame=f=>{if(f.name==="tick")tick=f;};
    b.console.warn=(...args)=>issues.push(args[0]);
    b.THREE.CanvasTexture=class extends b.THREE.CanvasTexture {
      constructor(canvas){
        super(canvas);
        if(canvas.width!==512||canvas.height!==512)return;
        refs.push(new WeakRef(this));peak=Math.max(peak,refs.length-closed);
        this.addEventListener("dispose",()=>{
          assert.ok(!disposed.has(this),"duplicate disposal");
          disposed.add(this);closed++;
        });
      }
    };
  });
  const mats=new Set();
  world.__g.scene.traverse(o=>{if(o.material?.userData?.kind)mats.add(o.material);});
  const maps=()=>[...mats].map(m=>m.map);
  assert.equal(mats.size,5);
  assert.equal(refs.length,5);
  const change=s=>{
    world.document.body.dataset.season=s;
    world.Landmarks._dbg.applySeason(s);
    assert.equal(world.Landmarks.stats.season,s);
    for(const tex of maps())assert(!disposed.has(tex));
  };
  const first=maps();
  change("winter");change("spring");
  assert(maps().every((m,i)=>m===first[i]),"rapid return repainted a recent season");
  first.length=0; // The comparison itself must not keep the first set alive.
  for(let i=0;i<2;i++) {
    for(const s of ["summer","autumn","winter","spring"]) {
      change(s);
      for(let n=0;n<24;n++)tick(now+=110);
      assert.deepEqual(issues,[]);
      assert(maps().every(t=>!disposed.has(t)));
    }
  }
  return {world,maps,refs,closed,peak};
}
(async()=>{
  for(const lean of [false,true]){
    const {world,maps,refs,closed,peak}=run(lean);
    let reachable;
    if(global.gc) {
      for(let i=0;i<7;i++){await new Promise(r=>setImmediate(r));global.gc();}
      reachable=refs.filter(r=>r.deref()).length;
    }
    console.log({lean,painted:refs.length,closed,peak,reachable});
    assert.equal(refs.length-closed,lean?5:20,"unused seasonal textures");
    if(global.gc)assert.equal(reachable,lean?5:20);
    assert(peak<=(lean?10:20));
    assert.equal(world.Landmarks.stats.season,"spring");
    assert(maps().every(t=>t.image.width===512&&t.image.height===512));
  }
  console.log("PASS rapid season reversal, active textures and desktop cache");
})().catch(e=>{console.error(e);process.exitCode=1;});
