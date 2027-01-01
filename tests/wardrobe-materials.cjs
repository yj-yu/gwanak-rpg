// node tests/wardrobe-materials.cjs
// Run the wardrobe manager without downloads, DOM or a WebGL context.
"use strict";
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const read = name => readFileSync(join(__dirname, "..", name), "utf8");
const box = { console: { warn(){}, error: console.error } };
vm.runInNewContext(read("three.min.js"), box);
const T = box.THREE, cfg = JSON.parse(read("koop/data/avatar-ui.json"));
const meta = JSON.parse(read("koop/data/avatar-meta.json"));
const textile = new T.Texture(), sources = {};
function base(name) {
  return sources[name] ||= new T.MeshToonMaterial({name, map: textile});
}
// Use a multi-material face and share skin and cloth across slots.
function fixture(p) {
  const hb = new T.Bone(); hb.name = cfg.ui.av.c[23];
  const pc = [];
  function part(sl, ...names) {
    const src = names.map(base);
    const m = new T.SkinnedMesh(new T.BufferGeometry(), src);
    m.bind(new T.Skeleton([hb]), new T.Matrix4());
    pc.push({m, src, sl, mn:0});
  }
  part("head","Skin","SkinDarker","Hair");
  part("top","Cloth","Skin");
  part("legs","Cloth");
  part("feet","Shoe");
  const sp = { l: new T.Vector3(-.1,0,0), r: new T.Vector3(.1,0,0), d:.2,
    u:new T.Vector3(0,1,0), f:new T.Vector3(0,0,1) };
  return {p,pc,sp,hb,sh:[],am:[],hId:p.head,lite:false,w:new T.Group(),
    mx:{update(){}, stopAllAction(){}, uncacheRoot(){}}};
}
const g = { __koopLib: { THREE:T, GLTFLoader:class {}, getSh:()=>cfg },
  __game: {renderer:{capabilities:{isWebGL2:true}}} };
// Instrument only the test copy. The real wear, paint, face, preview and disposal paths run.
const code = read("koop/avatar/avatar.js").replace(/^import .*$/gm,"").replace(/^export /gm,"")
  .replace(/import\.meta\.url/g,'""')
  .replace("if (D) ensureUI();", [
    "buildInst=fixture; dressInst=()=>{}; drawFT=()=>{};",
    "buildFaceMesh=()=>new THREE.Mesh(new THREE.BufferGeometry(),faceMat);",
    "wOpen=true;",
    "return { wear,paintInst,dispInst,paintC,doubleC,nightMats,previewMats,previewFill,",
    "get act(){return act;},setOpen(v){ wOpen=v; if(!v)previewFill(null); } };"
  ].join("\n"));
const build = Function("globalThis","cfg","meta","fixture",'"use strict";\n'+
  "const LK={}, plainView=()=>false, playClip=()=>{}, createMotion=()=>({}), newPeople=()=>false,"+
  "onGiveUp=()=>()=>{}, performance={now:()=>0};\n"+code+"\n"+
  "AM=meta;PARTS=meta.parts;COP=meta.colorOfPart;AVC=cfg.ui.av.c;AVRE=cfg.ui.av.re.map(s=>new RegExp(s,'i'));"+
  "setAvatarUi(cfg.avatarUi);return createAvatarManager({skins:{casual:new THREE.Group()}});");
const mgr = build(g,cfg,meta,fixture);
const look = n => ({body:"m",head:"m-head",top:"m-top",legs:"m-legs",feet:"m-feet",face:1,
  colors:{skin:"#"+(0xb07050+n).toString(16),top:"#"+(0x116690+n).toString(16),
    hair:"#774422",bottom:"#333333",shoes:"#777777"}});

async function main() {
  const palette = new Map();
  function watch() {
    for(const m of [...mgr.paintC.values(), ...(mgr.act.ft?.mats.values() || [])]) {
      if(!palette.has(m)) {
        palette.set(m,0);
        m.addEventListener("dispose", () => palette.set(m,palette.get(m)+1));
      }
    }
  }
  let lost = 0;
  textile.addEventListener("dispose", () => lost++);
  assert.ok(await mgr.wear(look(0),true));
  watch();
  for (const m of Object.values(sources)) m.addEventListener("dispose", () => lost++);
  const foot = mgr.act.pc[3].m.material, rt = mgr.act.ft.rt;
  rt.addEventListener("dispose", () => lost++);
  const total = mgr.paintC.size, faces = mgr.act.ft.mats.size;
  assert.ok(total > 1 && faces > 0);
  const current = () => mgr.act.pc.flatMap(x => [].concat(x.m.material));
  const initial = current();
  assert.ok(await mgr.wear(look(0),true));
  assert.ok(initial.every((m,i) => m === current()[i]), "no-op must reuse all painted materials");
  assert.ok(await mgr.wear({...look(0), colors:{...look(0).colors,top:"#442277"}},true));
  assert.equal(initial[0],current()[0],"changing a shirt must not rebuild the face");
  watch();
  for(let i=1;i<=128;i++){
    const p = look(i);
    assert.ok(await mgr.wear(p,true));
    watch();
    const [head,top,,feet] = mgr.act.pc;
    assert.equal("#"+head.m.material[0].color.getHexString(),p.colors.skin);
    assert.equal("#"+top.m.material[0].color.getHexString(),p.colors.top);
    assert.equal(feet.m.material,foot);
    assert.equal(mgr.act.ft.rt,rt);
    assert.equal(mgr.previewMats.size,new Set(current()).size);
    assert.ok(current().every(m=>mgr.previewMats.has(m) && m.map===textile));
  }
  console.log("After 128 recolours",mgr.paintC.size,mgr.act.ft.mats.size,mgr.nightMats.size);
  assert.equal(mgr.paintC.size,total,"wardrobe kept previous dyes");
  assert.equal(mgr.act.ft.mats.size,faces,"face kept previous skin colours");
  assert.equal(mgr.nightMats.size,total+faces,"obsolete materials still receive lighting updates");
  assert.equal(lost,0);
  const late = mgr.wear({...look(20),top:"m-pending"},true);
  assert.ok(await mgr.wear(look(128),true));
  assert.equal(await late,false,"cancelled outfit must not retire the active palette");
  assert.equal(mgr.act.pc[3].m.material,foot);
  assert.equal(mgr.act.ft.rt,rt);
  const active = new Set([...mgr.paintC.values(),...mgr.act.ft.mats.values()]);
  for(const [m,n] of palette) assert.equal(n,active.has(m)?0:1,"dispose obsolete material exactly once");
  // A separate character can be wearing exactly the same colours.
  const peer = fixture(look(128));
  peer.dyes=[];
  mgr.paintInst(peer,peer.p,true);
  const peerMats = [...mgr.doubleC.values()];
  assert.ok(peerMats.length);
  assert.ok(peerMats.every(m => !active.has(m)));
  for (const m of peerMats) m.addEventListener("dispose",()=>lost++);
  mgr.setOpen(false);
  assert.equal(mgr.previewMats.size,0);
  assert.ok(await mgr.wear(look(0))); // cancel the preview
  assert.equal(mgr.paintC.size,total);
  assert.ok(peerMats.every(m=>mgr.nightMats.has(m)));
  assert.equal(lost,0);
  mgr.dispInst(peer);
  assert.equal(lost,peerMats.length);
  assert.equal(mgr.doubleC.size,0);
  assert.equal(mgr.nightMats.size,total+faces);
  // Replace the outfit, keeping the same shoes. Simulate the path without a face atlas.
  g.__koopFaceDecal=true;
  for(let i=0;i<24;i++)assert.ok(await mgr.wear({...look(i),top:"m-second"}));
  assert.equal(mgr.act.pc[3].m.material,foot);
  assert.equal(mgr.paintC.size,total);
  assert.equal(mgr.nightMats.size,total);
  assert.equal(lost,peerMats.length+1,"only the old face target should also retire");
  console.log("Wardrobe material lifetime OK");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
