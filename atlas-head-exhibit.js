/* Atlas-0: original virtual exhibit. No collision, map edits, network traffic or extra save keys. */
(function(root){
"use strict";
const ID="atlas0_head_expedition", flags=["atlas0_optical","atlas0_acoustic","atlas0_shell"];
const stages=[null,{dong:"301",kind:"optical"},{dong:"62",kind:"acoustic"},{dong:"63",kind:"shell"},{dong:"138",kind:"head"}];
function target(s){
  if(!s)return null;
  if(s.done?.[ID])return stages[4];
  const n=s.step?.[ID];
  if(n===4&&!flags.every(f=>s.flags?.[f]===true))return null;
  return Number.isInteger(n)?stages[n]||null:null;
}
function makeModel(T,kind){
  if(!["optical","acoustic","shell","head"].includes(kind))throw Error("Unknown Atlas exhibit");
  const g=new T.Group();g.name="atlas0-"+kind;
  const mat=(color,metalness=.35)=>new T.MeshStandardMaterial({color,metalness,roughness:.48});
  const dark=mat(0x263b4b),white=mat(0xdbe6e8),yellow=mat(0xe9b13c),steel=mat(0x728b99);
  const teal=new T.MeshBasicMaterial({color:0x51f5dc});
  function part(geo,m,x,y,z,rx=0,ry=0,rz=0,name=""){
    const p=new T.Mesh(geo,m);p.position.set(x,y,z);p.rotation.set(rx,ry,rz);p.name=name;g.add(p);return p;
  }
  const box=(w,h,d,m,x,y,z,rz=0,name="")=>part(new T.BoxGeometry(w,h,d),m,x,y,z,0,0,rz,name);
  const ring=(r,t,m,x,y,z)=>part(new T.TorusGeometry(r,t,8,24),m,x,y,z);
  function eye(x,y,z){
    part(new T.CylinderGeometry(.46,.52,.23,24),dark,x,y,z,Math.PI/2);
    ring(.36,.09,steel,x,y,z+.14);
    ring(.23,.065,teal,x,y,z+.19);
    part(new T.SphereGeometry(.13,12,8),teal,x,y,z+.18);
  }
  function ear(x,y,z,side){
    part(new T.CylinderGeometry(.55,.55,.24,18),steel,x,y,z,0,0,Math.PI/2);
    for(let j=-2;j<=2;j++)box(.07,.07,.78- Math.abs(j)*.11,dark,x+side*.14,y+j*.17,z);
  }
  function panel(x,y,z){
    box(1.4,.95,.28,white,x,y,z,0,"atlas-shell");
    box(1.27,.16,.31,yellow,x,y+.24,z);
    box(.12,.52,.32,dark,x-.51,y-.11,z);
  }
  // Pedestal is a small virtual projection indicator, not physical scenery.
  const radius=kind==="head"?1.7:.85;
  part(new T.CylinderGeometry(radius,radius*.87,.13,24),dark,0,.065,0);
  const r=ring(radius*.86,.035,teal,0,.17,0);r.rotation.x=Math.PI/2;
  if(kind==="optical")eye(0,1.05,0);
  if(kind==="acoustic")ear(0,1.05,0,1);
  if(kind==="shell")panel(0,1.1,0);
  if(kind==="head"){
    const body=part(new T.SphereGeometry(1,24,16),white,0,2.05,0);
    body.scale.set(1.54,1.22,1.04);
    box(2.28,.74,.39,dark,0,2.24,.83,0,"atlas-visor");
    eye(-.64,2.24,1.09);eye(.64,2.24,1.09);
    ear(-1.5,2.03,0,-1);ear(1.5,2.03,0,1);
    panel(0,1.38,.76);
    box(1.55,.19,.63,steel,0,1.05,.34);
    box(1.0,.22,.85,dark,0,3.23,-.12);
    box(.62,.13,.58,yellow,0,3.4,-.12);
    box(.13,.55,.13,steel,.82,3.18,-.22);
    part(new T.SphereGeometry(.11,10,8),teal,.82,3.49,-.22);
  }
  // Release materials that were not used by a smaller fragment.
  const used=new Set();g.traverse(p=>{if(p.isMesh)used.add(p.material);});
  for(const m of [dark,white,yellow,steel,teal])if(!used.has(m))m.dispose();
  return g;
}
function dispose(g){
  if(!g)return;
  if(g.parent)g.parent.remove(g);
  const geos=new Set(),mats=new Set();
  g.traverse(p=>{if(p.isMesh){geos.add(p.geometry);for(const m of [].concat(p.material))mats.add(m);}});
  geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());
}
function findSpot(G,b,kind){
  if(!b?.c||b.collapsed)return null;
  const d=G.NODES?.[b.door]||b.c, a0=Math.atan2(d[1]-b.c[1],d[0]-b.c[0]);
  const clearance=kind==="head"?2.1:1.05;
  // Offset to the side of the existing entrance. Sample the whole footprint.
  for(const r of [6,9,12,16,20,25])for(const a of [1.05,-1.05,.5,-.5,1.57,-1.57,0]){
    const x=d[0]+r*Math.cos(a0+a),z=d[1]+r*Math.sin(a0+a);
    if(Math.hypot(x-d[0],z-d[1])>9.5&&Math.hypot(x-b.c[0],z-b.c[1])>=34)continue;
    const y=G.hAt(x,z);if(!Number.isFinite(y))continue;
    let ok=G.walkable(x,z)&&!G.buildingAt(x,z,0);
    for(let i=0;ok&&i<8;i++){
      const ang=i*Math.PI/4,px=x+clearance*Math.cos(ang),pz=z+clearance*Math.sin(ang);
      const py=G.hAt(px,pz);
      ok=G.walkable(px,pz)&&!G.buildingAt(px,pz,0)&&Number.isFinite(py)&&Math.abs(py-y)<1.25;
    }
    if(ok)return {x,y:y+.08,z,yaw:Math.atan2(x-b.c[0],z-b.c[1])};
  }
  return null;
}
function controller(T){
  let active=null,key=null,scene=null,building=null;
  function clear(){dispose(active);active=null;key=null;scene=null;building=null;}
  function refresh(G,s,otherRegion=false){
    const t=target(s),p=G?.P,b=t&&G?.BYDONG?.get(t.dong);
    if(!G?.scene||!p||otherRegion||p.inside||!b?.c||b.collapsed||
       !Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.hypot(p.x-b.c[0],p.z-b.c[1])>110){clear();return null;}
    const k=t.dong+":"+t.kind;
    if(active&&k===key&&scene===G.scene&&building===b)return active;
    clear();
    const spot=findSpot(G,b,t.kind);if(!spot)return null;
    active=makeModel(T,t.kind);active.position.set(spot.x,spot.y,spot.z);active.rotation.y=spot.yaw;
    G.scene.add(active);key=k;scene=G.scene;building=b;return active;
  }
  return {refresh,clear,get root(){return active;}};
}
const api={target,makeModel,findSpot,controller,dispose};
if(typeof module==="object"&&module.exports)module.exports=api;
else {
  root.AtlasHeadExhibit=api;
  let c=null;
  api.refresh=function(){
    if(!root.THREE)return null;
    if(!c)c=controller(root.THREE);
    return c.refresh(root.__g,root.Legends?.S,!!root.Yeongeon?.active);
  };
  api.clear=()=>c?.clear();
  // Only a proximity check twice a second, no extra render loop or mesh animation.
  root.setInterval(()=>{if(!root.document.hidden)api.refresh();},500);
}
})(typeof window!=="undefined"?window:globalThis);
