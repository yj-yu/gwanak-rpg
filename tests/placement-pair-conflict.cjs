// node tests/placement-pair-conflict.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const THREE = require("../three.min.js");
const source = fs.readFileSync(path.resolve(__dirname, "../placement-fix.js"), "utf8");

async function check(notifyRenderer) {
  const scene = new THREE.Scene();
  function pair(z) {
    const root = new THREE.Group();
    scene.add(root);
    return [3, 0.6].map(height => {
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3,height,0.3), new THREE.MeshBasicMaterial(), notifyRenderer ? 8192 : 20);
      if(notifyRenderer){
        mesh.count=20;
        mesh.setMatrixAt(6401,new THREE.Matrix4().makeTranslation(-999,0,0));
      }
      for (let i=0;i<mesh.count;i++) mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0,height/2,z+2*i));
      root.add(mesh);
      return mesh;
    });
  }
  const [pole,lamp] = pair(3), unaffected = pair(103);
  const hidden = new THREE.Matrix4().makeScale(0,0,0);
  const flattened = new THREE.Matrix4().makeScale(1,0.6,1).setPosition(0,2.9,11);
  let staged = false, edited = false;
  const compute = pole.geometry.computeBoundingSphere.bind(pole.geometry);
  pole.geometry.computeBoundingSphere = () => { compute(); staged = true; };
  const BuildQueue = {slices(name,step) {
    function resume() {
      const done = step(-Infinity);
      if (name==="PFIX.apply" && staged && !edited) {
        // B303 clears instances, and flowerbeds also changes scale. Both can yield before requesting upload.
        edited = true;
        pole.setMatrixAt(3,hidden);
        lamp.setMatrixAt(4,flattened);
        if (notifyRenderer) {
          pole.instanceMatrix.needsUpdate=true;
          lamp.instanceMatrix.needsUpdate=true;
        }
      }
      if (!done) setImmediate(resume);
    }
    setImmediate(resume);
  }};
  const Roads = {ready:true, isRoad:x=>Math.abs(x)<3, isCrosswalk:()=>false, lift:()=>0,
    roadAt:x=>({half:3,nx:1,nz:0,tx:0,tz:1,dist:Math.abs(x),side:x>=0?1:-1})};
  const window = {BuildQueue,Roads,ASSETS:{ready:true},__g:{scene,B:[],standingHeight:()=>0,buildingAt:()=>false}};
  vm.runInNewContext(source,{window,BuildQueue,THREE,Roads,performance,URLSearchParams,location:{search:""},
    innerWidth:1440,innerHeight:900,setTimeout:(fn,ms)=>{if(ms===900)setImmediate(fn);}});
  const placement = window.PlacementFix;
  const get = (mesh,i) => new THREE.Matrix4().fromArray(mesh.instanceMatrix.array,i*16);
  await placement.sweep();
  assert(edited);
  assert.deepEqual(get(pole,3).elements,hidden.elements);
  assert.deepEqual(get(lamp,4).elements,flattened.elements.map(Math.fround));
  for (const mesh of [pole,lamp]) {
    assert.equal(placement._seen.has(mesh),false);
    assert.equal(get(mesh,2).elements[12],0);
  }
  assert(unaffected.every(mesh=>placement._seen.has(mesh) && get(mesh,2).elements[12]!==0));
  assert.equal(placement.stats.moved,40);
  if(notifyRenderer)assert(unaffected.every(mesh=>get(mesh,6401).elements[12]===-999));
  await placement.sweep();
  assert([pole,lamp].every(mesh=>placement._seen.has(mesh) && get(mesh,2).elements[12]!==0));
  assert.deepEqual(get(pole,3).elements,hidden.elements);
}

(async () => {
  await check(false);
  await check(true);
  console.log("Concurrent matrix edits survive paired placement and the following rescan.");
})().catch(error=>{console.error(error);process.exitCode=1;});
