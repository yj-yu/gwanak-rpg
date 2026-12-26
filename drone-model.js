// Original fictional D-03 model. No asset downloads or independent animation loop.
// The vehicle adapter owns the root pose, occupant and lifetime.
globalThis.DroneModel=(function(){
  "use strict";
  const caches=new WeakMap(),instances=new WeakMap();
  const TAU=Math.PI*2;
  function kit(T){
    if(caches.has(T))return caches.get(T);
    const box=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(1,1,1,12),
      ring=new T.TorusGeometry(.60,.04,6,24);
    const mat=color=>new T.MeshLambertMaterial({color});
    const k={box,cylinder,ring,body:mat(0xd8e3e6),frame:mat(0x283644),
      accent:mat(0xe4a63b),seat:mat(0x495665),blade:mat(0x202832),
      red:new T.MeshBasicMaterial({color:0xf44848}),
      green:new T.MeshBasicMaterial({color:0x4dd8a0})};
    caches.set(T,k);
    return k;
  }
  function create(T=globalThis.THREE){
    if(!T||typeof T.Group!=="function")throw new TypeError("D-03 needs THREE");
    const k=kit(T),root=new T.Group(),rotors=[];
    root.name="veh-drone-d03";root.rotation.order="YXZ";
    function part(parent,geo,mat,x,y,z,sx=1,sy=1,sz=1){
      const m=new T.Mesh(geo,mat);
      m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
    }
    const box=(p,m,x,y,z,sx,sy,sz)=>part(p,k.box,m,x,y,z,sx,sy,sz);
    box(root,k.body,0,.48,0,1.04,.48,2.05).castShadow=true;
    box(root,k.frame,0,.78,.28,.86,.18,1.04);
    box(root,k.seat,0,.99,-.13,.48,.14,.52);
    box(root,k.seat,0,1.24,-.42,.48,.52,.11);
    box(root,k.accent,0,.82,.84,.72,.23,.22);
    box(root,k.frame,0,1.06,.76,.56,.08,.13);
    // Anchor for the existing rider adapter, intentionally not an avatar mesh.
    const seat=new T.Group();seat.name="d03-seat-anchor";
    seat.position.set(0,1.06,-.13);root.add(seat);
    for(const side of [-1,1]){
      box(root,k.frame,side*.48,.12,0,.14,.24,1.74);
      box(root,k.frame,side*.48,.31,.58,.12,.38,.12);
      box(root,k.frame,side*.48,.31,-.58,.12,.38,.12);
      for(const front of [-1,1]){
        const x=side*1.32,z=front*1.08, arm=box(root,k.frame,x/2,.61,z/2,.16,.18,Math.hypot(x,z));
        arm.rotation.y=Math.atan2(x,z);
        const pod=new T.Group();pod.position.set(x,.79,z);root.add(pod);
        part(pod,k.cylinder,k.accent,0,0,0,.20,.22,.20);
        const guard=part(pod,k.ring,k.frame,0,.16,0);
        guard.rotation.x=Math.PI/2;
        box(pod,front===1?k.green:k.red,0,.16,front*.59,.12,.08,.08);
        const rotor=new T.Group();rotor.name="d03-rotor";
        rotor.position.y=.16;pod.add(rotor);
        box(rotor,k.blade,0,0,0,1.10,.035,.09);
        box(rotor,k.blade,0,0,0,.09,.035,1.10);
        part(rotor,k.cylinder,k.body,0,.03,0,.13,.09,.13);
        rotors.push({node:rotor,dir:side*front});
      }
    }
    instances.set(root,{seat,rotors});
    return root;
  }
  // Detailed bodies (ride-models.js) hand over their own rotors.
  function register(root,parts){instances.set(root,parts);}
  function seatAnchor(root){return instances.get(root)?.seat||null;}
  // Call from the vehicle frame with simulation seconds, never wall-clock time.
  // Idle/parked meshes stay still, and large frame gaps are bounded.
  function update(root,dt,active){
    const inst=instances.get(root);
    if(inst?.discs)for(const d of inst.discs)d.visible=!!active;
    if(!inst||!active||!Number.isFinite(dt)||dt<=0)return false;
    const delta=Math.min(dt,.25)*24;
    for(const r of inst.rotors)r.node.rotation.y=(r.node.rotation.y+r.dir*delta)%TAU;
    return true;
  }
  return Object.freeze({create,register,seatAnchor,update});
})();
