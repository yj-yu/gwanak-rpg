// Shared closed-door meshes are an optional draw optimization after the first frame.
(function(){
"use strict";
const T=window.THREE;
// At rest every hinge is a translation. Pack just the moving panels so opening a
// door never duplicates or uploads the much larger chassis. Cache per model finish.
const closedPanels=new WeakMap();
function doorGeometry(parts){
  const first=parts[0].geometry;
  if(closedPanels.has(first))return closedPanels.get(first);
  const geo=new T.BufferGeometry();
  const count=parts.reduce((n,p)=>n+p.geometry.attributes.position.count,0);
  for(const [name,src] of Object.entries(first.attributes)){
    const values=new src.array.constructor(count*src.itemSize);
    let offset=0;
    for(const p of parts){
      const data=p.geometry.attributes[name].array;
      values.set(data,offset);
      if(name==="position")for(let i=offset;i<offset+data.length;i+=3){
        values[i]+=p.position.x;values[i+1]+=p.position.y;values[i+2]+=p.position.z;
      }
      offset+=data.length;
    }
    geo.setAttribute(name,new T.BufferAttribute(values,src.itemSize,src.normalized));
  }
  if(first.index){
    const indices=[];
    // Panels with glass keep two draw groups: every opaque skin first, then every pane.
    const layers=first.groups.length?[0,1]:[null];
    for(const layer of layers){
      const start=indices.length;
      let offset=0;
      for(const p of parts){
        const index=p.geometry.index.array;
        for(const g of layer===null?[{start:0,count:index.length}]:p.geometry.groups.filter(g=>g.materialIndex===layer))
          for(let i=g.start;i<g.start+g.count;i++)indices.push(index[i]+offset);
        offset+=p.geometry.attributes.position.count;
      }
      if(layer!==null&&indices.length>start)geo.addGroup(start,indices.length-start,layer);
    }
    geo.setIndex(indices);
  }
  geo.computeBoundingSphere();closedPanels.set(first,geo);
  return geo;
}
function showDoorBatch(r){
  const batch=r.batch;
  // Damage deforms private copies of the named panels. Keep the proxy out of that traversal.
  if(r.damaged)batch.removeFromParent();else if(!batch.parent)r.model.add(batch);
  const closed=!r.openDoors&&!r.damaged;
  if(batch.visible===closed)return;
  batch.visible=closed;
  for(const p of r.panels)p.visible=!closed;
}
function installDoorBatch(r){
  if(r.batch)return;
  const parts=r.restModel.children.filter(p=>/^(bus-)?door-/.test(p.name)),first=parts[0];
  if(parts.length<2||parts.some(p=>p.children.length||p.material!==first.material||
    p.castShadow!==first.castShadow||p.receiveShadow!==first.receiveShadow))return;
  const mesh=new T.Mesh(doorGeometry(parts),first.material);
  mesh.name="closed-doors";mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
  mesh.raycast=()=>{}; // Ray queries always hit the original named hinges, including at rest.
  mesh.visible=false;r.batch=mesh;r.panels=parts.map(p=>r.parts.get(p.name));
  r.refreshDoors=showDoorBatch;
  showDoorBatch(r);
}
function prepare(r){
  if(r.id==="shuttle"&&!r.restModel.userData.kit&&!FleetShuttle.textured)
    FleetShuttle.ready?.then(loaded=>{if(loaded)installDoorBatch(r);});
  else installDoorBatch(r);
}
const waiting=FleetModels.enableDoorBatches(prepare);
function next(){
  const r=waiting.pop().deref();
  if(r)prepare(r);
  return !waiting.length;
}
if(waiting.length){
  if(window.BuildQueue?.slices)BuildQueue.slices("fleet-doors",next);
  else while(!next()){}
}
})();
