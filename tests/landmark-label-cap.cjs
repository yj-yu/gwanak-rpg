// node tests/landmark-label-cap.cjs
// A landmark can finish before the UI starts or after makeLabel is wrapped.
"use strict";
const fs=require("node:fs"),T=require("../three.min.js"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../polish.js"),"utf8");
const run=Function("window","location","document","innerHeight","setInterval","matchMedia",src);
const doc={head:{appendChild(){}},createElement:()=>({})};
const blank=()=>new T.Sprite(new T.SpriteMaterial());
for(const [width,height] of [[360,720],[320,480],[1024,768]]){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,width/height,.1,600);
  camera.updateMatrixWorld();
  const root=new T.Group();root.name="landmarks";scene.add(root);
  const original=()=>{
    const s=blank();s.userData.informationLabel=true;
    s.scale.set(8,4.2,1).multiplyScalar(.62);s.position.z=-14;
    return s;
  };
  const early=original(),icon=blank(),other=blank();
  root.add(early,icon);scene.add(other);early.visible=false;
  let calls=0;early.onBeforeRender=()=>calls++;
  const g={scene,camera,P:{obj:new T.Group()},NAMED:[],STOPS:[],makeLabel:original};
  const w={THREE:T,__g:g};
  run(w,{search:""},doc,height,()=>{},()=>({matches:width<=760}));
  const late=g.makeLabel();root.add(late);
  assert(!early.visible&&!icon.userData.plOn&&!other.userData.plOn);
  early.visible=true;
  assert(early.userData.plOn,"landmark created before polish escaped the screen limit");
  w.Polish.attach(early,false);
  for(const s of [early,late]){
    s.onBeforeRender(null,scene,camera);
    assert(s.userData.plOn);
    const px=s.matrixWorld.elements[5]*height*camera.projectionMatrix.elements[5]/28;
    assert(Math.abs(px-Math.min(30,.05*height))<1e-5);
    s.position.z=-180;s.onBeforeRender(null,scene,camera);
    assert.equal(s.scale.y,4.2*.62);
  }
  assert.equal(calls,2);
  console.log(width,height,"cap",Math.min(30,.05*height));
}
