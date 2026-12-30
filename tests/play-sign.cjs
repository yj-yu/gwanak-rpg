// node tests/play-sign.cjs
// Check the actual ray hits on the two reading sides, including a rotated sign.
"use strict";
const assert=require("node:assert/strict"),THREE=require("../three.min.js");
const {window:w,g}=require("./_playstub")(["play-kit.js"]);
w.THREE=THREE;g.scene=new THREE.Scene();g.hAt=()=>11;
const ink=[];
w.document.createElement=tag=>{
  assert.equal(tag,"canvas");
  const ctx={fillRect(){},fillText(...a){ink.push(a);}};
  return {getContext:()=>ctx};
};
const ko=["138동 컴퓨터연구소","5F SNUPI 512 / 6F 민상렬 홀"];
const en=["Bldg 138 ICT","5F SNUPI 512 / 6F Hall"];
const signs=[w.PlayKit.sign(340.3,708.4,ko),w.PlayKit.sign(10.8,738.8,en,{ry:.7})];
for(const s of signs){
  s.updateMatrixWorld(true);
  const hits=(x,y,side)=>{
    const from=s.localToWorld(new THREE.Vector3(x,y,side));
    const dir=new THREE.Vector3(0,0,-side).transformDirection(s.matrixWorld);
    return new THREE.Raycaster(from,dir).intersectObject(s)[0];
  };
  assert.equal(s.position.y,11);
  for(const d of [1,-1]){
    const left=hits(-.55*d,1.75,d),right=hits(.55*d,1.75,d);
    assert(left.uv.x<.1&&right.uv.x>.9,"text reads left to right from "+d);
    const low=hits(.01,1.52,d),top=hits(.01,2,d);
    assert(low.uv.y<.2&&top.uv.y>.8&&low.object.material.map,"uncovered by post");
    assert(!hits(0,-.01,d));assert(hits(0,.01,d));
  }
}
assert.deepEqual(ink.map(t=>t[0]),ko.concat(en));
assert(ink.every(([,x,,max])=>max>0&&max<2*x&&x===128),"horizontal insets");
const [a,b]=signs.map(s=>s.children.find(m=>m.material.map));
assert.notEqual(a.material.map,b.material.map);
assert.equal(a.geometry,b.geometry);
assert.equal(a.material.map.image.width,256);
assert.equal(a.material.map.image.height,128);
console.log("ok both reading directions, margins, post height and shared geometry");
