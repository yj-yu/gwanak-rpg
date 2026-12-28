// node tests/menu-geometry.cjs
// Cycle the actual menu and both sides of the A-frame without a browser.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../critters.js"),"utf8");
function cut(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return src.slice(i,j);
}
const doc={createElement(){
  const printed=[];
  const ctx={measureText:()=>({width:90}),fillText:s=>printed.push(s),fillRect(){},strokeRect(){}};
  return {printed,getContext:()=>ctx};
}};
const make=Function("T","document","scene","G","boards",`
  const window={},PR={},MAT=new T.MeshBasicMaterial(),merge=()=>new T.BoxGeometry(),box=()=>{},hAt=()=>0;
  ${cut("const texCache=","// 식판")}
  ${cut("function menuTex(","// 배식대")}
  ${cut("PR.place=","PR.fair=")}
  ${cut("const MENU=[","const boards=[];")}
  ${cut("let menuDay=","\nmenuRefresh();")}
  return {menuRefresh,MENU};
`);
const scene=new T.Scene(),boards=Array.from({length:9},(_,k)=>({x:k,z:-k,rot:k*.3,k}));
let day=0;
const {menuRefresh,MENU}=make(T,doc,scene,{dayIdx:()=>day},boards);
const shapes=new Set(),materials=new Set();
for(;day<100;day++){
  menuRefresh();
  assert.equal(scene.children.length,boards.length);
  for(const b of boards){
    const {k,obj}=b,[frame,front,back]=obj.children;
    assert.equal(obj.parent,scene);
    assert.equal(obj.rotation.y,b.rot);
    assert.notEqual(front,back);
    assert.equal(front.position.z,-back.position.z);
    assert.equal(front.rotation.x,-back.rotation.x);
    assert.equal(back.rotation.y,Math.PI);
    assert.equal(front.material,back.material);
    const m=MENU[(day*3+k*7)%MENU.length];
    assert.equal(b.menu,m);
    assert.deepEqual(front.material.map.image.printed,["오늘의 학식","A "+m[0],"B "+m[1],"+ "+m[2]]);
    for(const face of [front,back]){
      assert.notEqual(face.geometry,frame.geometry);
      assert.equal(face.geometry.parameters.width,.52);
      assert.equal(face.geometry.parameters.height,.84);
      shapes.add(face.geometry.id);materials.add(face.material.id);
    }
  }
  const first=boards[0].obj;
  menuRefresh();
  assert.equal(boards[0].obj,first);
}
assert.equal(materials.size,MENU.length);
assert.equal(shapes.size,1,"the same face geometry should serve both sides and every menu");
console.log("OK menu geometry: 9 boards x 100 days, one plane, 10 menu materials");
