// Play a takeover with the clothes and limbs of the two people at the door.
// Both the ordinary campus cars and the network replicas use merged bodywork.
(function(){
"use strict";
const scenes=new Set(),hidden=new Set(),entering=new Set();
const unit=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{n=unit(n);return n*n*(3-2*n);};
const mix=(a,b,t)=>a+(b-a)*t;
function local(car,side,forward){
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  return {x:car.x+c*side+s*forward,z:car.z-s*side+c*forward};
}
function actor(body){
  const original=body?.userData.model||body;
  if(!original){
    const model=ASSETS.makePerson("staff",{top:"#43647c",lite:true});
    ASSETS.forget(model);
    return {model,rig:model.userData.rig,dispose:()=>ASSETS.disposeCharacter(model)};
  }
  // Copy the transforms, retaining the character's shared geometry and materials.
  // Three's Object3D.clone serializes userData, which here contains live rig nodes.
  const parts=new Map();
  function copy(node){
    const o=node.isMesh?new THREE.Mesh(node.geometry,node.material):new THREE.Group();
    parts.set(node,o);o.position.copy(node.position);o.quaternion.copy(node.quaternion);
    o.scale.copy(node.scale);o.castShadow=node.castShadow;o.visible=node.visible;
    for(const child of node.children)if(!child.isSprite&&!child.isLine) o.add(copy(child));
    return o;
  }
  const model=copy(original);model.visible=true;original.getWorldScale(model.scale);
  const rig={},source=original.userData.rig;
  for(const key of ["aL","aR","lL","lR"]){
    const limb=parts.get(source?.[key]);if(limb){limb.visible=true;rig[key]=limb;}
  }
  return {model,rig};
}
let panelGeometry,windowGeometry,trim,glass;
function makeDoor(){
  if(!trim){
    panelGeometry=new THREE.BoxGeometry(.065,.51,.94);
    windowGeometry=new THREE.BoxGeometry(.04,.4,.84);
    trim=new THREE.MeshLambertMaterial({color:0x374451});
    glass=new THREE.MeshLambertMaterial({color:0x819fb3,transparent:true,opacity:.62});
  }
  const hinge=new THREE.Group(),panel=new THREE.Mesh(panelGeometry,trim),pane=new THREE.Mesh(windowGeometry,glass);
  panel.position.set(0,.69,-.47);pane.position.set(0,1.12,-.44);
  hinge.add(panel,pane);return hinge;
}
function pose(actor,lean,reach,knee,stride=0){
  if(!actor)return;
  const r=actor.rig;
  actor.model.rotation.x=lean;
  if(r.aL)r.aL.rotation.x=-reach+stride;
  if(r.aR)r.aR.rotation.x=-reach-stride;
  if(r.lL)r.lL.rotation.x=-knee-stride;
  if(r.lR)r.lR.rotation.x=-knee+stride;
}
function start(g,car,body,side,drop,newBody){
  if(!g||!window.ASSETS?.makePerson||!drop)return;
  if(Math.hypot(g.P.x-car.x,g.P.z-car.z)>110)return;
  for(const seq of [...scenes])if((body&&seq.body===body)||(newBody&&seq.newBody===newBody))finish(seq);
  const bike=car.kind==="moto",half=bike ? .42 : (/hatchback|kei/.test(car.model) ? .81 : .94);
  const victim=actor(body),entrant=newBody&&actor(newBody);
  victim.model.name="vehicle-ejected-driver";g.scene.add(victim.model);
  if(entrant){entrant.model.name="vehicle-entry-actor";g.scene.add(entrant.model);entering.add(newBody);hidden.add(newBody);}
  if(body)hidden.add(body);
  const door=bike?null:makeDoor();
  if(door){door.name="vehicle-opening-door";g.scene.add(door);}
  const seat=local(car,side*half*.48,.23),handle=local(car,side*half,.75);
  const beside=local(car,side*(half+.75),.57),contact=local(car,side*(half+.12),.37);
  const back=local(car,side*(half+1.12),1.02);
  const seq={g,car:{...car},body,newBody,victim,entrant,door,side,seat,handle,beside,contact,back,
    drop:{x:drop.x,z:drop.z},walk:{x:drop.x,z:drop.z},elapsed:0};
  if(!body){
    const out=local(car,side*(half+4),-1.7);
    for(let i=1;i<=8;i++){
      const x=mix(drop.x,out.x,i/8),z=mix(drop.z,out.z,i/8);
      if(!g.walkable(x,z)||g.buildingAt(x,z,.2)||Math.abs(g.standingHeight(x,z)-g.standingHeight(seq.walk.x,seq.walk.z))>.55)break;
      seq.walk={x,z};
    }
  }
  scenes.add(seq);animate(seq);
}
function animate(s){
  const {g,car,side,victim,entrant,door,seat,handle,beside,contact,back,drop,walk,elapsed:t}=s;
  const reach=smooth((t-.15)/.36),pull=smooth((t-.5)/.52),board=smooth((t-1.02)/.43),close=smooth((t-1.39)/.29);
  const ground=(x,z)=>g.standingHeight(x,z);
  if(door){
    door.position.set(handle.x,ground(car.x,car.z),handle.z);
    door.rotation.y=car.yaw-side*1.12*smooth(t/.32)*(1-close);
    door.visible=t>.03&&close<1;
  }
  const rise=smooth((t-1.08)/.55),stumble=Math.sin(pull*Math.PI*.5)*(1-rise);
  const walking=s.body?0:smooth((t-1.72)/1.85);
  const vx=mix(mix(seat.x,drop.x,pull),walk.x,walking),vz=mix(mix(seat.z,drop.z,pull),walk.z,walking);
  const vm=victim.model;vm.visible=t>.23;
  vm.position.set(vx,mix(ground(car.x,car.z)-.37,ground(vx,vz),pull)+stumble*.32,vz);
  vm.rotation.order="YXZ";vm.rotation.y=car.yaw+(walk.x!==drop.x||walk.z!==drop.z?
    Math.atan2(Math.sin(Math.atan2(walk.x-drop.x,walk.z-drop.z)-car.yaw),Math.cos(Math.atan2(walk.x-drop.x,walk.z-drop.z)-car.yaw))*rise:0);
  vm.rotation.z=-side*1.12*stumble;
  pose(victim,-.13*stumble,.55*(1-rise),.93*(1-pull),walking>0&&walking<1?Math.sin(t*10)*.48:0);
  if(entrant){
    const ex=mix(mix(mix(beside.x,contact.x,reach),back.x,pull),seat.x,board);
    const ez=mix(mix(mix(beside.z,contact.z,reach),back.z,pull),seat.z,board);
    const m=entrant.model;m.visible=board<.95;m.rotation.order="YXZ";
    m.position.set(ex,ground(ex,ez)-.4*board,ez);const inside=car.yaw-side*Math.PI/2;
    const faceVictim=Math.atan2(vx-ex,vz-ez),turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
    const heading=inside+turn(inside,faceVictim)*smooth((t-.42)/.3);
    m.rotation.y=heading+turn(heading,car.yaw)*board;
    pose(entrant,.35*reach*(1-pull)-.19*pull+.28*board,1.55*reach*(1-.55*pull),.15*reach+.75*board);
  }
  if(s.newBody&&t>=1.67){entering.delete(s.newBody);hidden.delete(s.newBody);s.newBody=null;}
  if(s.body&&t>=1.68||!s.body&&t>=3.7)finish(s);
}
function camera(cam,g,body){
  if(!body||!hidden.has(body))return false;
  for(const s of scenes)if(s.body===body||s.newBody===body){
    const eye=local(s.car,s.side*5.9,-4.5),center=local(s.car,s.side*.91,.25);
    const floor=g.standingHeight(center.x,center.z);
    cam.position.set(eye.x,Math.max(floor+3.1,g.hAt(eye.x,eye.z)+1.4),eye.z);
    cam.lookAt(center.x,floor+.91,center.z);return true;
  }
  return false;
}
function finish(s){
  for(const a of [s.entrant,s.victim])if(a){a.model.removeFromParent();a.dispose?.();}
  s.door?.removeFromParent();hidden.delete(s.body);hidden.delete(s.newBody);entering.delete(s.newBody);scenes.delete(s);
}
window.VehicleEntry={start,camera,step(dt){if(!window.__g?.speed)return;for(const s of scenes){s.elapsed+=dt;animate(s);}},
  cancelBoarding(body){for(const s of scenes)if(s.newBody===body)finish(s);},
  pulling:body=>hidden.has(body),boarding:body=>entering.has(body)};
})();
