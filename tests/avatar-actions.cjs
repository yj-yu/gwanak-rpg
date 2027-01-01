// node tests/avatar-actions.cjs
// AVATAR_MEMORY=1 node --expose-gc tests/avatar-actions.cjs also measures a group of 24.
// Load the shipped rigs and clothing through the campus manager. Only file I/O,
// storage and the renderer are absent. No DOM, external service or user profile.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const {fileURLToPath,pathToFileURL} = require("node:url");
const root = path.resolve(__dirname,"..");
const url = p => pathToFileURL(path.join(root,p));
function read(s) {
  const f = fileURLToPath(s);
  assert.ok(["koop/data","avatar-assets"].some(dir=>f.startsWith(path.join(root,dir)+path.sep)));
  return fs.readFileSync(f);
}
const T = require("../three.min.js");
Function("window","TextDecoder",fs.readFileSync(url("gltf-loader.js"),"utf8"))({THREE:T},TextDecoder);
T.GLTFLoader.prototype.loadAsync = function(s) {
  const b=read(s);
  return this.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");
};
const cfg = require("../koop/data/avatar-ui.json");
globalThis.window = globalThis;
globalThis.location = {search:"?people=0"};
globalThis.fetch = async s=>new Response(read(s));
globalThis.__lean = globalThis.__isMobile = globalThis.__koopFaceDecal = true;
globalThis.__koopLib = {
  THREE:T, GLTFLoader:T.GLTFLoader, getSh:()=>cfg,
  lruG(m,k) { const v=m.get(k); if(v!==undefined){m.delete(k);m.set(k,v);} return v; },
  ldJ:(k,v)=>v, svJ(){},
  makeGeo(pk) {
    const g=new T.BufferGeometry();
    for(const [k,a,n] of cfg.ui.stS.ga) if(pk[k])g.setAttribute(a,new T.BufferAttribute(pk[k],n));
    if(pk.idx)g.setIndex(new T.BufferAttribute(pk.idx,1));
    g.computeBoundingSphere();
    return g;
  }
};
const keys = Object.keys({...require("../koop/data/avatar-meta.json").clips,...require("../avatar-assets/manifest.json").clips});
const common = ["idle","walk","run"];
const tracks = ins => Object.values(ins.ac).reduce((n,a)=>n+a.getClip().tracks.length,0);
async function main() {
  const AV=await import("../koop/avatar/avatar.js");
  const {batchOutfit}=await import("../koop/avatar/outfit-batch.js");
  const {switchClip}=await import("../koop/avatar/avatar-motion.js");
  const {citizenLook}=await import("../koop/avatar/look.js");
  await AV.loadAvatarMeta();
  AV.setAvatarUi(cfg.avatarUi);
  const host=new T.Group();
  const mgr=AV.createAvatarManager({st:{mode:"walk"},camera:null,coll:{push:()=>null},
    skins:{casual:host},getPerson:()=>host,assetUrl:p=>url(p).href});
  assert.ok(await mgr.ensureReady());

  async function create(i, hat=true, lite=true) {
    const p=citizenLook({id:"local-"+(i%4),sex:i%2?"f":"m",age:21},{month:4});
    p.acc={};
    let body;
    function* observe(...args) { body=args[1]; yield* batchOutfit(...args); }
    const actor=await mgr.makeDouble(p,{batchOutfit:observe,lite,deferFace:true,
      hat:hat?"#344136":null,mask:hat && i%2?"#ffffff":null});
    assert.ok(actor.obj);
    return {actor,body};
  }
  function retire({actor,body}) {
    actor.dispose();
    assert.equal(body.mx.stats.actions.total,0);
    assert.equal(body.mx.stats.bindings.total,0);
  }
  // Isolate the retained group from initial GLB parsing. Heap sizes vary by
  // runtime, so this is a measurement and not a byte threshold for CI.
  if(process.env.AVATAR_MEMORY==="1") {
    assert.ok(global.gc,"run with --expose-gc");
    const group=[], retired=[];
    async function add(i) {
      const pair=await create(i);
      group.push(pair);
      for(const v of [0,1.2,3.2,1.2,0])pair.actor.step(.016,v);
    }
    function clear() {
      for(const pair of group){
        retired.push(new WeakRef(pair.body.w),new WeakRef(pair.body.mx));
        retire(pair);
      }
      group.length=0;
    }
    async function memory() {
      for(let i=0;i<4;i++){global.gc();await new Promise(r=>setImmediate(r));}
      const m=process.memoryUsage();
      return {heap:m.heapUsed,arrays:m.arrayBuffers};
    }
    for(let i=0;i<4;i++)await add(i);
    clear();
    const before=await memory();
    for(let i=0;i<24;i++)await add(i);
    const after=await memory();
    console.log(JSON.stringify({count:group.length,tracks:tracks(group[0].body),
      heap:after.heap-before.heap,arrays:after.arrays-before.arrays}));
    clear();
    // Leave the player's action table alive so it can reveal hidden references
    // to an early double through a shared property descriptor.
    await memory();
    const remaining=retired.filter(ref=>ref.deref()).length;
    console.log("remaining actor and mixer references",remaining);
    assert.equal(remaining,0);
    mgr.dispose();return;
  }
  // Compare the same model with all clips bound up front and on demand.
  // Interrupted fades must not eagerly activate the other getters.
  const sequence=["idle","walk","run","idle","unknown","walk","run","walk","wave","idle",
    "interact","wave","walk","hit","punchL","punchR","death","run",...keys];
  const joints=b=>{ const out=[]; b.m.traverse(o=>out.push(o)); return out; };
  for(let i=0;i<4;i++) {
    const eager=await create(i,i<2,i!==3), cold=await create(i,i<2,i!==3);
    const a=eager.body, b=cold.body, x=joints(a), y=joints(b);
    for(const k of keys)assert.ok(a.ac[k]);
    assert.ok(x.length>10 && x.length===y.length);
    assert.equal(b.hx,null);
    assert.equal(b.sh0,null);
    if(i<2)assert.ok(b.am.some(o=>o.geometry.attributes.position.count>0));
    assert.deepEqual(Object.keys(b.ac),common);
    for(const k of keys)if(!common.includes(k)){
      assert.equal(Object.hasOwn(b.ac,k),false,"per-actor descriptor for "+k);
      assert.ok(k in b.ac);
    }
    assert.equal(b.mx.stats.actions.total,common.length);
    assert.ok(tracks(b)<tracks(a));
    if(i===0)console.log("bound tracks at spawn",tracks(a),"->",tracks(b));
    const seen=new Set(common);
    for(const k of sequence) {
      if(keys.includes(k))seen.add(k);
      for(let frame=0;frame<5;frame++) {
        for(const ins of [a,b]) {
          switchClip(ins,k,1,.016);
          ins.mx.update(.016);
          ins.w.updateMatrixWorld(true);
        }
        assert.equal(b.cl,keys.includes(k)?k:"idle");
        const clip=b.ac[b.cl];
        assert.equal(clip.getClip(),a.ac[a.cl].getClip());
        assert.equal(clip,b.mx.existingAction(clip.getClip()));
        assert.equal(clip.clampWhenFinished,b.cl==="death");
        if(["wave","interact","death"].includes(b.cl))assert.equal(clip.loop,T.LoopOnce);
        assert.equal(b.mx.stats.actions.total,seen.size);
        assert.equal(Object.keys(b.ac).length,seen.size);
        for(let j=0;j<x.length;j++) {
          const expected=x[j].matrixWorld.elements;
          assert.ok(y[j].matrixWorld.elements.every((v,h)=>Math.abs(v-expected[h])<1e-9),k+" "+x[j].name);
        }
      }
    }
    retire(eager);retire(cold);
  }
  retire(await create(0)); // unplayed actions must not appear during cleanup
  mgr.dispose();
  console.log("Avatar actions OK");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
