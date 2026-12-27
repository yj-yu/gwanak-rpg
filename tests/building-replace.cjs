// Replacing a frozen shell must not apply the old hillside offset to world coordinates.
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const THREE=require('../three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function section(name,open,close){
  const s=read(name),i=s.indexOf(open),j=s.indexOf(close,i);
  assert.ok(i>=0&&j>i,name);
  return s.slice(i,j+close.length);
}
const window={THREE,BuildQueue:{pending:0}};
vm.runInNewContext(read('building-geometry.js'),{window});
const freeze=section('render.js','let tickP=0,staticFrozen=','\n  }\n  setInterval(').split('setInterval(')[0];
function setup(y){
  const geo=window.BuildingGeometry.shell([[0,0],[0,8],[12,8],[12,0]],12,false);
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial());
  mesh.position.y=y;
  const b={mesh},G={B:[b],scene:new THREE.Scene(),SM:{on:false}};
  G.scene.add(mesh);
  const tick=vm.runInNewContext(freeze+'\nfreezeStatic',{G,window,BuildQueue:window.BuildQueue});
  tick();
  assert.equal(mesh.matrixAutoUpdate,false);
  assert.equal(mesh.matrixWorld.elements[13],y);
  return {b,G,mesh,tick};
}
for(const name of ['b138.js','b200.js','bld-plus.js','zone-humsoc.js','zone-natsci.js']){
  const swap=vm.runInNewContext('('+section(name,'function useMesh(','return m;}')+')');
  test(name+' uses the world-space mesh position on the first frame after replacement',()=>{
    const {b,G,mesh,tick}=setup(65);
    const body=new THREE.BoxGeometry(8,12,10).translate(0,71,0);
    swap(b,body,mesh.material);
    G.scene.updateMatrixWorld();
    const bb=new THREE.Box3().setFromObject(mesh);
    assert.equal(bb.min.y,65);
    assert.equal(bb.max.y,77);
    tick();
    assert.equal(mesh.matrixAutoUpdate,false,'freeze the replacement without adding scene nodes');
    assert.equal(mesh.matrixWorld.elements[13],0);
  });
}
test('a replacement that retires the old shell last works before the next frame',()=>{
  const {mesh,G,tick}=setup(129);
  const old=mesh.geometry;
  mesh.geometry=new THREE.BoxGeometry(8,12,8);
  mesh.position.y=0;
  old.dispose();
  G.scene.updateMatrixWorld();
  assert.equal(mesh.matrixWorld.elements[13],0);
  tick();
  assert.equal(mesh.matrixAutoUpdate,false);
});
test('static buildings stay frozen except during destruction',()=>{
  const {G,mesh,tick}=setup(46);
  G.SM.on=true;tick();
  assert.equal(mesh.matrixAutoUpdate,true);
  G.SM.on=false;tick();
  assert.equal(mesh.matrixAutoUpdate,false);
  assert.equal(mesh.matrixWorld.elements[13],46);
});
test('a shell may release its GPU buffers before the building is ready',()=>{
  const {mesh,G,tick}=setup(78);
  const shell=mesh.geometry;
  // A batch or a lost context frees GPU handles without replacing the mesh.
  for(let i=0;i<2;i++){
    shell.dispose();
    tick();
    assert.equal(mesh.matrixWorld.elements[13],78);
    assert.equal(mesh.matrixAutoUpdate,false);
  }
  const body=new THREE.BoxGeometry(8,12,8).translate(0,84,0);
  const swap=vm.runInNewContext('('+section('zone-natsci.js','function useMesh(','return m;}')+')');
  swap(G.B[0],body,mesh.material);
  G.scene.updateMatrixWorld();
  assert.equal(new THREE.Box3().setFromObject(mesh).min.y,78);
  tick();
  assert.equal(mesh.matrixAutoUpdate,false);
  assert.equal(mesh.matrixWorld.elements[13],0);
});
