// node --expose-gc tests/gate-retired.cjs
// Keep both the gate and its one-second scan alive while removing old scenery.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js");
const src=require("node:fs").readFileSync(require.resolve("../gate-plaza.js"),"utf8");
const a=src.indexOf("const PROT="),b=src.indexOf("let beSea=",a);
assert(a>0&&b>a);
const watch=Function("T","scene","G","setInterval",`
  const window={},root={},API={hidden:[]},ST={},GATE=[0,0],R=null;
  const hideGate=()=>{},inDeck=(x,z)=>Math.abs(x)<5&&Math.abs(z)<5,setTimeout=()=>{};
  ${src.slice(a,b)}
  return {ST,scheduleSweep};
`);
const scene=new T.Scene(),G={CATS:[]},geometry=new T.BoxGeometry(1,1,1),material=new T.MeshBasicMaterial();
const mesh=x=>{const o=new T.Mesh(geometry,material);o.position.x=x;scene.add(o);return o;};
let tick;
function scan(){
  const protectedMeshes=Array.from({length:48},()=>mesh(1));
  G.CATS=protectedMeshes.map(obj=>({obj}));
  const h=watch(T,scene,G,(fn,ms)=>{assert.equal(ms,1000);tick=fn;});
  const props=Array.from({length:48},()=>mesh(0)),distant=Array.from({length:48},()=>mesh(70));
  tick();
  assert(props.every(o=>o.visible),"wait for a second observation");
  props[0].position.z=1;
  tick();
  assert(props[0].visible&&props.slice(1).every(o=>!o.visible));
  h.scheduleSweep();
  assert(!props[0].visible);
  assert(protectedMeshes.concat(distant).every(o=>o.visible));
  assert.equal(h.ST.hiddenMeshes,48);
  const retired=props.concat(distant,protectedMeshes);
  G.CATS=[];scene.remove(...retired);tick();
  return {h,refs:retired.map(o=>new WeakRef(o))};
}
(async()=>{
  const {h,refs}=scan();
  if(global.gc){
    for(let i=0;i<10;i++){await new Promise(done=>setImmediate(done));global.gc();}
    const alive=refs.map(r=>r.deref()).filter(Boolean);
    console.log("retained after scene removal",alive.length,"of",refs.length);
    assert.equal(alive.length,0);
  }
  const another=mesh(-1);
  tick();assert(another.visible);
  tick();assert(!another.visible);
  assert.equal(h.ST.hiddenMeshes,49);
  console.log("PASS gate cleanup, motion and protected objects");
})().catch(e=>{console.error(e);process.exitCode=1;});
