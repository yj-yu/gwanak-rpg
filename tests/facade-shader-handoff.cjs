// Run with node tests/facade-shader-handoff.cjs.
const assert = require('node:assert/strict');
const THREE = require('../three.min.js');
global.window = global;
global.THREE = THREE;
require('../facade-instances.js');

const geometry = new THREE.BoxGeometry();
const original = new THREE.MeshLambertMaterial();
const replacement = new THREE.MeshStandardMaterial();
const shell = new THREE.Mesh(geometry, original);
const api = {stats:{}};
let advance, finish, submissions = 0;
global.BuildQueue = {slices(name, step) { advance = step; }};
global.Render = {
  prepareDetail(mesh, {keepVisible, onReady}) {
    submissions++;
    assert.notEqual(mesh, shell);
    assert.equal(mesh.geometry, geometry);
    assert.equal(mesh.material, replacement);
    assert.equal(mesh.receiveShadow, true);
    assert.equal(keepVisible, true);
    finish = onReady;
    return true;
  }
};

function* build(material) {
  yield* FacadeInstances.prepareSurface(geometry, material);
  shell.material = material;
  yield* FacadeInstances.prepareSurface(geometry, material);
}
FacadeInstances.buildZone('test', build(replacement), api);
assert.equal(advance(performance.now() + 5), false);
assert.equal(advance(performance.now() + 5), false);
assert.equal(shell.material, original);
finish();
assert.equal(advance(performance.now() + 5), true);
assert.equal(shell.material, replacement);
assert.equal(submissions, 1);

// The south district should not wait behind distant work while a player
// is already standing in the courtyard. A change of direction must not
// restart the building currently being drawn.
{
  const js = require('node:fs').readFileSync(require.resolve('../zone-south.js'),'utf8');
  const src = js.slice(js.indexOf('function southQueue('),js.indexOf('function* build(targets)'));
  const game = {__rpg:{started:false}}, player = {x:0,z:0};
  const make = new Function('window',src+';return southQueue;')(game);
  const targets = make({P:player},[600,40,950,75].map(x=>({c:[x,0]})));
  const drawn = [];
  function* visit(){for(const b of targets){drawn.push(b.c[0]);yield;}}
  let priority;
  global.BuildQueue.slices=(name,step,rank)=>{advance=step;priority=rank;};
  FacadeInstances.buildZone('south',visit(),api,false,targets.priority);
  assert.equal(priority(),Number.MAX_VALUE,'title still uses the background queue');
  game.__rpg.started=true;
  assert.equal(priority(),40);
  assert.equal(advance(0),false);
  assert.deepEqual(drawn,[40]);
  player.x=610;
  assert.equal(priority(),10);
  assert.equal(advance(0),false);
  assert.deepEqual(drawn,[40,600]);
  player.x=260;
  assert.equal(priority(),Number.MAX_VALUE);
  assert.equal(advance(Infinity),true);
  assert.deepEqual(drawn,[40,600,75,950]);
  assert.equal(priority(),Number.MAX_VALUE);
  global.BuildQueue.off=true;
  FacadeInstances.buildZone('synchronous',visit(),api,false,targets.priority);
  assert.equal(priority,undefined,'the all-at-once option must stay synchronous');
}
delete global.BuildQueue;
FacadeInstances.buildZone('immediate', build(original), api, true);
assert.equal(shell.material, original);
assert.equal(submissions, 1);
