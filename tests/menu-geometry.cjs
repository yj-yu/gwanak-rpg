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
const make=Function("T","document","scene","G","boards","lean",`
  const window={__lean:lean},PR={},MAT=new T.MeshBasicMaterial(),merge=()=>new T.BoxGeometry(),box=()=>{},hAt=()=>0;
  ${cut("const texCache=","// 식판")}
  ${cut("function menuTex(","// 배식대")}
  ${cut("PR.place=","PR.fair=")}
  ${cut("const MENU=[","const boards=[];")}
  ${cut("let menuDay=","\nmenuRefresh();")}
  return {menuRefresh,MENU,host:window,drawn:()=>Object.keys(texCache).length};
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

// A low-memory session starting at the gate should not draw distant menus.
// The camera crosses the preparation margin, the original 140 m boundary,
// and returns on a different day after the deck has changed height.
const phone=new T.Scene(),c=new T.Vector3(-219,5,-438),sites=[
  [266,453],[-197,610],[-194,647],[-34,529],[112,100],[400,148],[680,-642],[758,-646],[699,-616]
].map(([x,z],k)=>({x,z,k,rot:k*.3}));
let date=0;
const mobile=make(T,doc,phone,{camera:{position:c},dayIdx:()=>date,standingHeight:()=>mobile.host.B75?.walkingSurface()??13},sites,true);
const near=sites[4];
mobile.menuRefresh();
assert.equal(mobile.drawn(),0,"distant dining menus painted at the gate");
assert.equal(near.menu,mobile.MENU[8]);
c.set(near.x,5,near.z+160);mobile.menuRefresh();
assert.equal(mobile.drawn(),1);
const original=near.obj,tex=original.children[1].material.map;
assert(!original.visible);
for(const d of [140,139,230,0]){
  c.z=near.z+d;mobile.menuRefresh();
  assert.equal(near.obj,original);
  assert.equal(original.visible,d<140);
  assert.equal(mobile.drawn(),1);
}
mobile.host.B75={walkingSurface:()=>16};
mobile.menuRefresh();
assert.equal(near.obj,original);
assert.equal(original.position.y,16-.007);
c.set(-219,5,-438);
for(date=1;date<=21;date++){
  mobile.menuRefresh();
  assert.equal(near.menu,mobile.MENU[(date*3+28)%10]);
  assert.equal(mobile.drawn(),1);
}
date=21;c.set(near.x,5,near.z);mobile.menuRefresh();
assert(near.obj.visible);
assert.equal(mobile.drawn(),2);
assert.equal(original.parent,null);
assert.deepEqual(near.obj.children[1].material.map.image.printed,
  ["오늘의 학식","A "+near.menu[0],"B "+near.menu[1],"+ "+near.menu[2]]);
date=30;mobile.menuRefresh();
assert.equal(near.obj.children[1].material.map,tex);
assert.equal(phone.children.length,1);
c.set(680,5,-642);mobile.menuRefresh();
assert(!near.obj.visible);
assert.equal(sites.filter(b=>b.obj?.visible).length,3);
for(const b of sites.slice(-3))assert.equal(b.obj.position.y,16-.007);
console.log("PASS phone gate, distance, height, new day, matching menu reuse and relocation");
