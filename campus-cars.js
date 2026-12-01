// Keep parked cars batched until a player opens a door. The same body then
// stays where the driver leaves it, even if its original lot leaves the LOD.
(function(){
"use strict";
const T=window.THREE,cells=new Map(),byId=new Map(),moved=new Set(),traffic=new WeakMap();
const cell=v=>Math.floor(v/32);
const close=(x,z,p,r)=>Math.abs(p.x-x)<=r&&Math.abs(p.z-z)<=r;
function shown(mesh){for(let o=mesh;o;o=o.parent){if(!o.visible)return false;if(o.isScene)return true;}return false;}
function register(poses,visible,take){
  poses.forEach((p,i)=>{
    const key=cell(p.x)+","+cell(p.z);
    if(!cells.has(key))cells.set(key,[]);
    const id="p:"+p.x.toFixed(1)+":"+p.z.toFixed(1);
    const car={id,x:p.x,y:p.y,z:p.z,ry:p.ry,model:p.model||"sedan",visible:()=>visible(i),take:()=>take(i),source:"parked"};
    cells.get(key).push(car);byId.set(id,car);
  });
}
function* parked(x=0,z=0,r=Infinity){
  function* inCell(cars){for(const c of cars)if(!c.lease&&close(x,z,c,r)&&c.visible())yield c;}
  if(Number.isFinite(r)){
    for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
      const cars=cells.get(i+","+j);if(cars)yield* inCell(cars);
    }
  }else for(const cars of cells.values())yield* inCell(cars);
  for(const c of moved)if(!c.held&&close(x,z,c,r)&&shown(c.lease.mesh))yield c;
}
function trafficCar(t,index){
  const mesh=t.o;
  if(t.lane>3||/taxi|garbage|delivery/i.test(mesh.name))return null;
  let c=traffic.get(t);
  if(!c){
    c={id:"t:"+index,t,model:mesh.name||"sedan",source:"traffic",take(){
      const pos=mesh.position.clone(),rotation=mesh.quaternion.clone(),parent=mesh.parent,visible=mesh.visible;
      t.taken=true;
      return {mesh,restore(){
        t.taken=false;t.yaw=null;mesh.position.copy(pos);mesh.quaternion.copy(rotation);mesh.visible=visible;
        if(parent&&mesh.parent!==parent)parent.add(mesh);
        delete mesh.userData.vp;delete mesh.userData.vid;
      }};
    }};
    traffic.set(t,c);
  }
  if(!c.lease)Object.assign(c,{x:mesh.position.x,y:mesh.position.y,z:mesh.position.z,ry:mesh.rotation.y});
  return c;
}
function resolve(id){
  if(byId.has(id))return byId.get(id);
  if(typeof id!=="string"||!/^t:\d+$/.test(id))return null;
  const i=Number(id.slice(2)),t=window.ASSETS?.traffic?.[i];
  return t?trafficCar(t,i):null;
}
function* candidates(x,z,r){
  yield* parked(x,z,r);
  for(const [i,t] of (window.ASSETS?.traffic||[]).entries()){
    if(t.taken||!close(x,z,t.o.position,r)||!shown(t.o))continue;
    const c=trafficCar(t,i);if(c)yield c;
  }
}
function claim(c,network=false){
  if(c.held)return;
  if(!c.lease){
    const lease=c.take();if(!lease?.mesh)return;
    c.home={x:c.x,y:c.y,z:c.z,ry:c.ry,source:c.source};
    c.lease=lease;moved.add(c);
  }
  c.network=network;c.held=true;return c.lease.mesh;
}
function leave(c,x,z,yaw){
  Object.assign(c,{held:false,source:"parked",x,z,y:c.lease.mesh.position.y,ry:yaw});
}
function release(c){
  if(!c?.lease)return;
  window.Vehicles?.paintCondition?.(c.lease.mesh,100);delete c.hp;
  c.lease.restore();Object.assign(c,c.home);c.lease=null;c.held=false;c.network=false;c.home=null;moved.delete(c);
}
function reset(){for(const c of moved)if(!c.network)release(c);}
// Each instance can have several submeshes with different materials and local
// transforms. Keep those and the per-instance body paint when lifting a car out.
function fromInstances(meshes,poses,model){
  if(!meshes.length)return;
  if(!poses){
    // AssetLib accepts local matrices as well as poses. Read the final batch
    // transforms so the source scene graph determines position and orientation.
    const im=meshes[0],world=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),angles=new T.Euler();
    im.updateWorldMatrix(true,false);poses=[];
    for(let i=0;i<im.count;i++){
      im.getMatrixAt(i,world);world.premultiply(im.matrixWorld);world.decompose(v,q,scale);angles.setFromQuaternion(q,"YXZ");
      poses.push({x:v.x,y:v.y,z:v.z,rx:angles.x,ry:angles.y,rz:angles.z});
    }
  }
  register(poses.map(p=>({...p,model})),()=>shown(meshes[0]),i=>{
    const group=new T.Group(),p=poses[i],states=[];
    const rootPose=new T.Matrix4().compose(new T.Vector3(p.x,p.y,p.z),new T.Quaternion().setFromEuler(new T.Euler(p.rx||0,p.ry||0,p.rz||0,"YXZ")),new T.Vector3(1,1,1));
    const inverse=rootPose.clone().invert(),zero=new T.Matrix4().makeScale(0,0,0);
    for(const im of meshes){
      const m=new T.Matrix4();im.getMatrixAt(i,m);
      let material=im.material,tint;
      if(im.instanceColor){
        const color=new T.Color();im.getColorAt(i,color);
        if(color.getHex()!==0xffffff){tint=material.clone();tint.color.multiply(color);material=tint;}
      }
      const body=new T.Mesh(im.geometry,material);
      body.castShadow=im.castShadow;body.receiveShadow=im.receiveShadow;
      im.updateWorldMatrix(true,false);body.applyMatrix4(inverse.clone().multiply(im.matrixWorld).multiply(m));group.add(body);
      states.push({im,m,tint});im.setMatrixAt(i,zero);im.instanceMatrix.needsUpdate=true;
    }
    return {mesh:group,restore(){
      group.removeFromParent();for(const {im,m,tint} of states){im.setMatrixAt(i,m);im.instanceMatrix.needsUpdate=true;tint?.dispose();}
    }};
  });
}
// fill.js and the 303 car park share one coloured mesh with other geometry.
// Only the selected triangles leave that batch; retain the unmodified attributes.
function fromMerged(mesh,poses){
  register(poses,()=>shown(mesh),i=>{
    const p=poses[i],src=mesh.geometry,geo=new T.BufferGeometry();
    const attr=src.getAttribute("position"),start=p.first*3,end=(p.first+p.count)*3;
    const original=attr.array.slice(start,end);
    for(const [key,a] of Object.entries(src.attributes)){
      const data=a.array.slice(p.first*a.itemSize,(p.first+p.count)*a.itemSize);
      geo.setAttribute(key,new T.BufferAttribute(data,a.itemSize,a.normalized));
    }
    const pose=new T.Matrix4().compose(new T.Vector3(p.x,p.y,p.z),new T.Quaternion().setFromEuler(new T.Euler(p.rx||0,p.ry,p.rz||0,"YXZ")),new T.Vector3(1,1,1));
    geo.applyMatrix4(pose.invert());
    for(let j=start;j<end;j+=3){attr.array[j]=p.x;attr.array[j+1]=p.y;attr.array[j+2]=p.z;}
    attr.needsUpdate=true;
    const body=new T.Mesh(geo,mesh.material);body.castShadow=mesh.castShadow;body.receiveShadow=mesh.receiveShadow;
    return {mesh:body,restore(){body.removeFromParent();attr.array.set(original,start);attr.needsUpdate=true;geo.dispose();}};
  });
}
window.CampusCars={register,fromInstances,fromMerged,parked,candidates,id:c=>c?.id,resolve,claim,leave,release,reset};
})();
