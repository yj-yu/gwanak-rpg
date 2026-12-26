// node tests/npc-outfits.cjs
// Offline coverage for KO-OP (replaced npc-looks.js and npc-art.js).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname,'..');
const manifest = require('../avatar-assets/manifest.json');
const templates = require('../koop/data/npc/templates.json');
const parts = new Map(manifest.parts.map(p => [p.id,p]));
const win = {console, URL, ArrayBuffer, TextDecoder, setTimeout, clearTimeout, Blob, performance};
win.window = win.self = win;
const ctx = vm.createContext(win);
for (const file of ['three.min.js','gltf-loader.js']) {
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
}
const T = win.THREE;
// Use the same conversion of KHR_mesh_quantization attributes as the manager.
const manager = fs.readFileSync(path.join(root,'koop/avatar/avatar.js'),'utf8');
const src = manager.match(/function\* floatGeoG\(g\) \{[\s\S]+?\n\}/);
assert(src,'expected the avatar loader to handle quantized clothing');
const unpack = vm.runInContext('(' + src[0] + ')',ctx);
async function load(id) {
  const data = fs.readFileSync(path.join(root,'avatar-assets',parts.get(id).file));
  const {scene} = await new T.GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const pieces = [];
  scene.traverse(m => { if (m.isSkinnedMesh) pieces.push(m); });
  for (const m of pieces) Array.from(unpack(m.geometry));
  return pieces;
}

(async () => {
  const {setNpcTemplates,hashString,pickCitizenArchetype} = await import('../koop/npc/core.js');
  const {citizenAvatar} = await import('../koop/npc/citizen-avatar.js');
  const {batchOutfit} = await import('../koop/avatar/outfit-batch.js');
  setNpcTemplates(templates);
  const student = (id,sex) => ({uuid:'gwanak-campus-'+id,sex,age:20,occupation:'대학생',districtShort:'Gwanak'});
  const look = n => citizenAvatar(n,pickCitizenArchetype(n),hashString(n.uuid));
  function drawPose() {} function endPose() {}
  for (const sex of templates.ch.sx.slice(0,2)) {
    const p = look(student(130,sex));
    assert.deepEqual(look(student(130,sex)),p,'stable outfit across re-entry');
    const wearer = {local:true, profile:p};
    assert.equal(look(wearer),p,'a local profile takes precedence');
    for (let i=0; i<48; i++) {
      const a = look(student(300+i,sex));
      for (const slot of ['head','top','legs','feet']) {
        const m = parts.get(a[slot]);
        assert(m && m.body===a.body && m.slot===slot, a[slot]);
        assert(fs.existsSync(path.join(root,'avatar-assets',m.file)),m.file);
      }
    }
    const pieces = [];
    for (const sl of ['top','legs','feet']) {
      for (const src of await load(p[sl])) pieces.push({sl,src});
    }

    // Bind the actual clothes to one set of bones per wearer, like avatar.js.
    function instance(color, broken=false) {
      const bones = new Map(pieces[0].src.skeleton.bones.map(b => [b.name,new T.Bone()]));
      const group = new T.Group();
      const pc = pieces.map(({sl,src}) => {
        const material = new T.MeshToonMaterial({color, side:T.DoubleSide});
        material.name = src.material.name;
        const m = new T.SkinnedMesh(src.geometry,material);
        const joints = src.skeleton.bones.map(b => bones.get(b.name));
        assert(joints.every(Boolean),'all clothing joints exist on the same rig');
        if (broken && sl==='feet') joints[0] = new T.Bone();
        m.bind(new T.Skeleton(joints,src.skeleton.boneInverses),src.bindMatrix);
        // avatar.js localSkin 이 부품마다 다는 고리(뼈 팔레트의 원점을 되돌림). 묶은 옷도 같은 고리를 가져야 제자리에 그려진다
        m.onBeforeRender = m.onBeforeShadow = drawPose; m.onAfterRender = m.onAfterShadow = endPose;
        group.add(m);
        return {sl,m};
      });
      const ins = {pc};
      const it = batchOutfit(T,ins,m=>m,{});
      const start = it.next();
      if (!start.done) {
        assert(pc.every(o=>o.m.visible),'no partial swap at the first yield');
        for (const _ of it) assert(pc.every(o=>o.m.visible),'keep the old outfit until complete');
      }
      return {ins,group,batch:group.getObjectByName('npc-outfit')};
    }
    const first = instance(0xff0000);
    const second = instance(0x0000ff);
    assert(first.batch && second.batch,'expected a real batched outfit');
    assert.equal(first.batch.geometry,second.batch.geometry);
    assert.notEqual(first.batch.skeleton,second.batch.skeleton);
    assert.notEqual(first.batch.material,second.batch.material);
    for (const {batch} of [first,second]) {
      assert(batch.onBeforeRender===drawPose && batch.onBeforeShadow===drawPose,'the batched outfit restores the pose origin before drawing');
      assert(batch.onAfterRender===endPose && batch.onAfterShadow===endPose,'and puts the inverse bind matrix back afterwards');
    }
    const palette = ({batch}) => {
      const shader = {uniforms:{},vertexShader:'',fragmentShader:''};
      batch.material.onBeforeCompile(shader);
      return Array.from(shader.uniforms.uDye.value.slice(0,3));
    };
    assert.deepEqual(palette(first),[1,0,0]);
    assert.deepEqual(palette(second),[0,0,1]);
    const clothes = first.ins.pc.filter(o=>!/^skin/i.test(o.m.material.name));
    assert(clothes.length >= 2 && clothes.every(o=>!o.m.visible));
    assert(first.ins.pc.some(o=>/^skin/i.test(o.m.material.name) && o.m.visible));
    const g = first.batch.geometry;
    assert.equal(g.index.count,clothes.reduce((sum,o)=>sum+o.m.geometry.index.count,0));
    assert(g.attributes.position.array.every(Number.isFinite));
    for (const key of ['skinIndex','skinWeight']) {
      let offset = 0;
      for (const {m} of clothes) {
        const data = m.geometry.attributes[key].array;
        assert.deepEqual(Array.from(g.attributes[key].array.subarray(offset,offset+data.length)),Array.from(data));
        offset += data.length;
      }
      assert.equal(offset,g.attributes[key].array.length);
    }
    let disposals = 0;
    g.addEventListener('dispose',()=>disposals++);
    first.ins.outfit();
    assert.equal(disposals,0);
    assert.equal(second.batch.parent,second.group);
    second.ins.outfit();
    assert.equal(disposals,1);
    const bad = instance(0xabcdef,true);
    assert(!bad.batch && bad.ins.pc.every(o=>o.m.visible),'incompatible rigs retain individual pieces');
  }
  console.log('PASS NPC profiles, GLB bindings, incremental outfit swaps, dyes and shared geometry lifetime');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
