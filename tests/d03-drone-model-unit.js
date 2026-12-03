const THREE=require("../three.min.js");
require("../drone-flight.js");
require("../drone-model.js");
let count=0;
function ok(v,msg){if(!v)throw Error(msg);count++;}
const M=globalThis.DroneModel,a=M.create(THREE),b=M.create(THREE);
const rotors=root=>{const out=[];root.traverse(n=>{if(n.name==="d03-rotor")out.push(n);});return out;};
const meshes=root=>{const out=[];root.traverse(n=>{if(n.isMesh)out.push(n);});return out;};
const ar=rotors(a),br=rotors(b),am=meshes(a),bm=meshes(b);
ok(a!==b&&ar.length===4&&br.length===4,"four independent rotors");
ok(am.length===bm.length&&am.every((m,i)=>m!==bm[i]&&m.geometry===bm[i].geometry&&m.material===bm[i].material),"share immutable geometry and materials");
ok(am.length<=48,"bounded draw calls");
ok(M.seatAnchor(a)?.parent===a&&M.seatAnchor(a)!==M.seatAnchor(b),"independent rider anchors");
ok(M.seatAnchor(null)===null,"unknown root");
ok(M.update(a,.1,true)&&ar.every(n=>Math.abs(n.rotation.y)>0),"active rotors turn");
ok(ar.filter(n=>n.rotation.y>0).length===2&&ar.filter(n=>n.rotation.y<0).length===2,"counter-rotating pairs");
ok(br.every(n=>n.rotation.y===0),"parked copy remains still");
const angles=ar.map(n=>n.rotation.y);
ok(!M.update(a,5,false)&&ar.every((n,i)=>n.rotation.y===angles[i]),"idle remains still");
ok(!M.update(a,NaN,true)&&!M.update(a,-1,true)&&!M.update(null,.1,true),"invalid update ignored");
const c=M.create(THREE),d=M.create(THREE);
M.update(c,200,true);M.update(d,.25,true);
ok(rotors(c).every((n,i)=>n.rotation.y===rotors(d)[i].rotation.y),"frame hitch capped");
const v=new THREE.Vector3();
let maxRadius=0,minY=Infinity;
for(let frame=0;frame<12;frame++){
  M.update(a,.017,true);a.updateMatrixWorld(true);
  for(const mesh of am){
    const attr=mesh.geometry.attributes.position;
    for(let i=0;i<attr.count;i++){
      v.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
      maxRadius=Math.max(maxRadius,Math.hypot(v.x,v.z));minY=Math.min(minY,v.y);
    }
  }
}
ok(maxRadius<=globalThis.DroneFlight.spec.radius,"model stays within flight collision radius: "+maxRadius);
ok(Math.abs(minY)<1e-6,"skids rest on ground: "+minY);
console.log("PASS: "+count+" D-03 model assertions; "+am.length+" meshes; radius "+maxRadius.toFixed(3)+" m");
