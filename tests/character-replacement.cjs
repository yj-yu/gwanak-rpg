// Execute the real character builders with Three r160, without a renderer.
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const THREE=require("../three.min.js");
const source=fs.readFileSync(path.join(__dirname,"..","assets.js"),"utf8");
const win={};
const document={currentScript:{hasAttribute:n=>n==="data-preview"},createElement(){
  return {getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})};
}};
new Function("THREE","window","document","location","URLSearchParams",source)(
  THREE,win,document,{search:""},URLSearchParams);
const A=win.ASSETS;
const obj=new THREE.Group();obj.scale.setScalar(1.25);
const body=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,1),new THREE.MeshLambertMaterial());
const head=new THREE.Mesh(new THREE.SphereGeometry(.2),new THREE.MeshLambertMaterial());
body.position.y=.55;head.position.y=1.38;
const label=new THREE.Group();label.name="label";obj.add(body,head,label);
win.__g={P:{obj}};
let checks=0;
function check(ok,name){assert.ok(ok,name);checks++;}
function fails(fn){assert.throws(fn);}
A.playerOpt=()=>({extra:42}); // invalid custom options: real new Set() fails
fails(()=>A.setPlayerLook("fresh"));
check(body.parent===obj&&head.parent===obj,"failed first appearance preserves fallback torso and head");
check(obj.scale.x===1.25,"failed first appearance restores fallback scale");
check(!obj.userData.model,"failed build does not publish a new model");
A.playerOpt=()=>null;
const first=A.setPlayerLook("fresh");
check(first.parent===obj&&obj.userData.model===first,"new avatar installed");
check(body.parent===null&&head.parent===null&&label.parent===obj,"fallback removed only after successful build; label kept");
check(first.userData.rig.torso.material.transparent===false&&first.userData.rig.torso.material.opacity===1,"human torso and face material is opaque");
A.playerOpt=()=>({extra:42});
fails(()=>A.setPlayerLook("prof"));
check(obj.userData.model===first&&first.parent===obj&&A.stats.player==="fresh","failed role change preserves existing avatar and role");
const catBuild=A.NONHUMAN.cat.build;
A.NONHUMAN.cat.build=()=>{throw Error("injected cat build failure");};
fails(()=>A.setPlayerLook("cat"));
check(obj.userData.model===first&&first.parent===obj&&obj.scale.x===1,"failed cat build preserves human model and scale");
A.NONHUMAN.cat.build=catBuild;
const cat=A.setPlayerLook("cat");
check(cat.parent===obj&&first.parent===null&&obj.scale.x===.5,"successful cat change removes old model");
A.playerOpt=()=>({extra:42});
fails(()=>A.setPlayerLook("fresh"));
check(cat.parent===obj&&obj.userData.model===cat&&obj.scale.x===.5,"failed return to human preserves cat scale");
A.playerOpt=()=>null;
const last=A.setPlayerLook("prof");
check(last.parent===obj&&cat.parent===null&&obj.scale.x===1&&A.stats.player==="prof","successful return to human");
check(label.parent===obj&&obj.userData.halo.parent===obj&&obj.userData.cShadow.parent===obj,"label and ground effects preserved");
console.log("PASS: "+checks+" character replacement checks");
