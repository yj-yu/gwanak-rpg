// node tests/mountain-packing.cjs — compare the shipped terrain through both public loading paths.
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {gunzipSync} = require("node:zlib");
const THREE = require("../three.min.js");

const root = path.join(__dirname, "..");
const script = fs.readFileSync(path.join(root, "mountain-terrain.js"), "utf8");
const current = "terrain/gwanak-mountain-v3.bin.gz", previous = "terrain/gwanak-mountain.bin.gz";
const files = new Map([current, previous].map(url => [url, fs.readFileSync(path.join(root, url))]));

function session(reply) {
  const requests = [];
  // Geometry mounts before the optional image requests resolve. Keep those
  // requests pending, as they are in a cold browser, with no network or DOM.
  const images = [];
  class TextureLoader {
    load(url) { images.push(url); return new THREE.Texture(); }
  }
  const window = {THREE:{...THREE,TextureLoader}, Forest:{}, DecompressionStream};
  vm.runInNewContext(script, {
    window, Blob, Response, DecompressionStream, URLSearchParams, location:{search:""}, matchMedia:() => ({matches:false}),
    Image:class { async decode() { throw Error("No land-cover texture in the geometry test"); } },
    console:{warn() {}}, fetch:async url => { requests.push(url); return reply(url); }
  });
  return {terrain:window.MountainTerrain, requests, images};
}

function fingerprint(terrain) {
  const geometryWorld = {D:{bounds:require("../campus.json").bounds}, BASE:40, scene:new THREE.Scene(),
    renderer:{capabilities:{getMaxAnisotropy:()=>8}}};
  const mesh = terrain.mount(geometryWorld);
  const {position,uv,normal}=mesh.geometry.attributes;
  // Compare every component with Three's area-weighted result on the
  // exact loaded index. Quantization must only happen after accumulation.
  const ref=new THREE.BufferGeometry();
  ref.setAttribute("position",position);
  ref.setIndex(mesh.geometry.index);
  ref.computeVertexNormals();
  const base=ref.getAttribute("normal").array;
  assert.equal(normal.count,position.count);
  assert.equal(normal.array.byteLength,position.count*6);
  assert(normal.normalized&&normal.array instanceof Int16Array);
  let drift=0;
  for(let i=0;i<base.length;i++){
    assert.equal(normal.array[i],Math.round(base[i]*32767)||0);
    drift=Math.max(drift,Math.abs(normal.array[i]/32767-base[i]));
  }
  assert(drift<=.5/32767);
  console.log("shared normal bytes, max change",base.byteLength,normal.array.byteLength,drift);
  const [w,n,e,s]=geometryWorld.D.bounds,r=8320;
  assert.equal(uv.count,position.count);
  let maxPx=0;
  for(let i=0;i<uv.count;i++){
    const u=Math.fround((position.getX(i)-w+r)/(e-w+2*r));
    const v=Math.fround((s+r-position.getZ(i))/(s-n+2*r));
    maxPx=Math.max(maxPx,1792*Math.abs(uv.getX(i)-u),1870*Math.abs(uv.getY(i)-v));
  }
  console.log("shared terrain UV bytes, max drift on the 1792 x 1870 map",uv.array.byteLength,maxPx);
  assert(maxPx<.015);
  assert.equal(uv.array.byteLength,position.count*4);
  assert(uv.normalized);
  const fine=mesh.getObjectsByProperty("name","gwanak-walkable-slope");
  const coarse=mesh.getObjectsByProperty("name","gwanak-distant-slope");
  const batches=mesh.getObjectsByProperty("name","gwanak-distant-slope-batch");
  assert.equal(fine.length,coarse.length);
  assert.ok(batches.length>0);
  // The shipped ground is static. Moving it in a test also requires updating its local matrix.
  mesh.position.x=12;
  mesh.rotation.y=.03;
  mesh.updateMatrix();
  geometryWorld.scene.updateMatrixWorld(true);
  // Changing the parent refreshes every range once. Stationary ground shares those results.
  const tile=fine[0], update=tile.updateMatrixWorld;
  let visits=0;
  tile.updateMatrixWorld=function(force){ visits++;return update.call(this,force); };
  geometryWorld.scene.updateMatrixWorld();
  assert.equal(visits,0);
  mesh.position.z+=5;
  mesh.updateMatrix();
  geometryWorld.scene.updateMatrixWorld();
  assert.equal(visits,1);
  assert.ok(tile.matrixWorld.equals(mesh.matrixWorld));
  mesh.position.z-=5;
  mesh.updateMatrix();
  geometryWorld.scene.updateMatrixWorld();
  delete tile.updateMatrixWorld;
  const camera=new THREE.PerspectiveCamera(55,1.68,.3,7000);
  // The ground stays put as the camera moves. Every view still needs fresh
  // visibility tests, but the same tile centers are already in world space.
  const surface=tile.parent;
  function projected(){
    const fn=THREE.Vector3.prototype.applyMatrix4;
    let count=0;
    THREE.Vector3.prototype.applyMatrix4=function(m){count++;return fn.call(this,m);};
    try{surface.update(camera);}finally{THREE.Vector3.prototype.applyMatrix4=fn;}
    return count;
  }
  projected();
  camera.position.set(-227,89,-450);
  camera.lookAt(12,50,90);camera.updateMatrixWorld();
  assert.equal(projected(),0,"camera movement transformed the static terrain again");
  const changed=[];
  const test=THREE.Frustum.prototype.intersectsSphere;
  const checkCenters=()=>{
    changed.length=0;
    THREE.Frustum.prototype.intersectsSphere=function(s){changed.push(s.clone());return test.call(this,s);};
    try{surface.update(camera);}finally{THREE.Frustum.prototype.intersectsSphere=test;}
    assert.equal(changed.length,fine.length);
    for(let i=0;i<fine.length;i++){
      const local=fine[i].geometry.boundingSphere;
      assert(changed[i].equals(local.clone().applyMatrix4(mesh.matrixWorld)));
      assert(coarse[i].geometry.boundingSphere.equals(local));
    }
  };
  mesh.scale.set(.8,1.4,1);mesh.position.z+=3;
  mesh.updateMatrix();geometryWorld.scene.updateMatrixWorld(true);
  checkCenters();assert.equal(projected(),0);
  mesh.scale.setScalar(1);mesh.position.z-=3;
  mesh.updateMatrix();geometryWorld.scene.updateMatrixWorld(true);
  checkCenters();
  const lod=new THREE.LOD(), near=new THREE.Object3D(), far=new THREE.Object3D();
  lod.addLevel(near,0); lod.addLevel(far,1);
  const frustum=new THREE.Frustum(), projection=new THREE.Matrix4();
  let savedCalls=0, sawNear=false, sawFar=false;
  for(const [x,y,z] of [[-230,90,-424],[1190,550,1800],[-3800,170,-3800]]) {
    for(let view=0;view<8;view++) {
      camera.position.set(x,y,z);
      camera.lookAt(x+Math.sin(view*Math.PI/4),y-.15,z+Math.cos(view*Math.PI/4));
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const expected=[],rendered=[];
      let visibleTiles=0,draws=0;
      for(let i=0;i<fine.length;i++) {
        const tile=fine[i],sphere=tile.geometry.boundingSphere;
        assert.ok(tile.matrixWorld.equals(mesh.matrixWorld));
        if(!frustum.intersectsObject(tile))continue;
        // Legacy renderer put the LOD origin at the bounding sphere center.
        lod.position.copy(sphere.center).applyMatrix4(mesh.matrixWorld);
        lod.updateMatrixWorld(); lod.levels[1].distance=620+sphere.radius; lod.update(camera);
        const range=(near.visible?tile:coarse[i]).geometry.drawRange;
        for(let j=range.start;j<range.start+range.count;j+=3)expected.push(near.visible?j:~j);
        visibleTiles++;
      }
      mesh.traverseVisible(o=>{
        if(o.isLOD)o.update(camera);
        if(o===mesh||!o.isMesh)return;
        assert.ok(o.matrixWorld.equals(mesh.matrixWorld));
        assert.equal(o.castShadow,false);
        assert.equal(o.geometry.getAttribute("normal"),mesh.geometry.getAttribute("normal"));
        assert.equal(o.geometry.getAttribute("uv"),mesh.geometry.getAttribute("uv"));
        const r=o.geometry.drawRange;
        for(let j=r.start;j<r.start+r.count;j+=3)rendered.push(o.receiveShadow?j:~j);
        draws++;
      });
      assert.ok(draws<=visibleTiles);
      savedCalls+=visibleTiles-draws;
      sawNear||=rendered.some(i=>i>=0);sawFar||=rendered.some(i=>i<0);
      assert.deepEqual(rendered.sort((a,b)=>a-b),expected.sort((a,b)=>a-b));
    }
  }
  assert.ok(savedCalls>0&&sawNear&&sawFar);
  const hash = createHash("sha256");
  function add(array) {
    hash.update(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
  }
  add(mesh.geometry.attributes.position.array);
  add(mesh.geometry.index.array);
  for (let i=0;i<fine.length;i++) for (const tile of [fine[i],coarse[i]]) {
    const geo=tile.geometry,range=geo.drawRange;
    add(Uint32Array.of(range.count));
    add(geo.index.array.subarray(range.start,range.start+range.count));
  }
  const side = gunzipSync(files.get(previous)).readUInt32LE(20);
  const campus = {hm:{n:side,v:new Float64Array(side*side)}};
  terrain.applyCampus(campus);
  add(campus.hm.v);
  add(Float32Array.from(terrain.bounds));
  return hash.digest("hex");
}

(async () => {
  const fresh = session(url => new Response(files.get(url)));
  await Promise.all([fresh.terrain.load(), fresh.terrain.load()]);
  assert.deepEqual(fresh.requests, [current]);

  const offlineUpgrade = session(url => {
    if (url === current) throw Error("New terrain unavailable offline");
    return new Response(files.get(previous));
  });
  await offlineUpgrade.terrain.load();
  assert.deepEqual(offlineUpgrade.requests, [current, previous]);
  assert.equal(fingerprint(fresh.terrain), fingerprint(offlineUpgrade.terrain));
  assert.ok(fresh.images.includes("terrain/gwanak-ecology.webp"));
  assert.deepEqual(offlineUpgrade.images, fresh.images);

  // A corrupt, already HTTP-inflated v3 must recover even after reading its header.
  const truncated = gunzipSync(files.get(current)).subarray(0, -1);
  const recovery = session(url => new Response(url === current ? truncated : files.get(previous)));
  await recovery.terrain.load();
  assert.deepEqual(recovery.requests, [current, previous]);
  assert.deepEqual([...recovery.terrain.bounds], [...fresh.terrain.bounds]);

  const missing = session(url => url === current ? new Response(truncated) : new Response(null,{status:404}));
  await assert.rejects(missing.terrain.load());
  assert.equal(missing.terrain.contains(0,0), false);
  assert.equal(missing.terrain.mount({}), null);
  console.log("Mountain geometry, tile LODs, campus heights, offline upgrade and truncated response verified.");
})().catch(error => { console.error(error); process.exitCode = 1; });
