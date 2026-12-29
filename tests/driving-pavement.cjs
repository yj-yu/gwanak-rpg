// node tests/driving-pavement.cjs
// Use the browser check's actual rays on both sides of a mixed paving seam.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),THREE=require("../three.min.js");
const src=fs.readFileSync(require.resolve("./driving-navtest.js"),"utf8");
const a=src.indexOf("const proj=new THREE.Vector3()"),b=src.indexOf("let visible=0",a);
assert(a>0&&b>a);
const cast=Function("g","Roads","THREE","Survey",src.slice(a,b)+"return pavedAt;");
const half=4.4,span=2*(half+.25)*1.03;
function surface({kind,width=span,road=true,gap=.002,badCorner=false,oneSide=0,nearest=half,end=half}={}){
  const scene=new THREE.Scene();
  for(const side of [-1,1]){
    const geo=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
    const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial());
    if(side===1&&kind){
      const tags=new Float32Array(12);
      for(let i=0;i<4;i++){
        tags[3*i+1]=kind*64+(i%2?width:width+2.06*(end-half));
        tags[3*i+2]=i%2?0:3;
      }
      if(badCorner)tags[1]=tags[10]=width;
      geo.setAttribute("gwLane",new THREE.BufferAttribute(tags,3));
    }
    o.name=side<0?"roads-asphalt":"roads-sidewalk";
    o.position.set(side*(1+gap),7,0);o.rotation.y=Math.PI/4;
    o.position.applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI/4);
    scene.add(o);
  }
  scene.updateMatrixWorld(true);
  const S=[{x:0,z:-1,s:0,a:{i:42,h:half}},{x:0,z:2,s:3,a:{i:42,h:end}}];
  const roads={vehH:()=>7,isRoad:()=>road,roadAt:()=>({half:nearest}),chains:()=>[{S}]};
  return cast({scene},roads,THREE,{finish:i=>i===42?[kind-9,oneSide]:null});
}
for(const kind of [11,12,13]){
  const height=surface({kind});
  assert.equal(height(-.25,0),7);
  assert.equal(height(.25,0),7,"surveyed full-width block road");
  assert.equal(height(0,0),7,"asphalt and block paving on four sides");
  assert.equal(surface({kind,nearest:2.3})(.25,0),7,"branch by a wider road");
  assert.equal(surface({kind,end:3.6})(.25,0),7,"tapered road");
  assert.equal(surface({kind,oneSide:1})(.25,0),null,"only a strip at the side");
  assert.equal(surface({kind,gap:.03})(0,0),null,"real gap");
  assert.equal(surface({kind,road:false})(.25,0),null,"off the road");
  assert.equal(surface({kind,width:2})(.25,0),null,"same stone on an ordinary sidewalk");
  assert.equal(surface({kind,badCorner:true})(.25,0),null,"mixed triangle");
}
for(const kind of [0,1,4,10,14])assert.equal(surface({kind})(.25,0),null);
console.log("PASS full-width drive surfaces, actual gaps and pedestrian-only paving");
