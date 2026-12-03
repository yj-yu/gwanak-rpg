// Shared flight primitives for the fictional D-03 prototype. Not loaded by the game until integration.
globalThis.DroneFlight=(function droneFlight(){
  "use strict";
  // Fictional in-game vehicle, not a real aircraft controller.
  const spec=Object.freeze({model:"drone",code:9,seats:1,radius:2.4,maxAlt:32,maxSpeed:18,climb:5,descent:4,accel:6,turn:1.4,clearance:2.4,landingSlope:.5});
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const finite=Number.isFinite;
  const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const approach=(x,t,d)=>x+clamp(t-x,-d,d);
  function valid(p){
    return !!p&&[p.x,p.z,p.yaw,p.alt,p.v].every(finite)&&Math.abs(p.x)<=3000&&Math.abs(p.z)<=3000&&Math.abs(p.yaw)<=100000&&p.alt>=0&&p.alt<=spec.maxAlt&&p.v>=0&&p.v<=spec.maxSpeed;
  }
  // The adapter supplies the active region bounds, standing ground height,
  // absolute building top (null for no building), and legal landing predicate.
  function validEnv(env){
    return !!env&&typeof env.ground==="function"&&typeof env.roof==="function"&&typeof env.landing==="function";
  }
  // Bridge to the active campus without retaining a stale region or duplicating
  // terrain logic. surface is the existing vehicle surfY; landingAllowed is
  // supplied by the vehicle adapter (roads, pedestrians, parked vehicles).
  // The existing buildingAt API returns null for an empty footprint.
  function campusEnvironment(game,surface,landingAllowed){
    if(!game||typeof game.buildingAt!=="function"||typeof surface!=="function"||typeof landingAllowed!=="function")return null;
    return Object.freeze({
      get bounds(){return game.D?.bounds;},
      ground:(x,z)=>surface(x,z),
      roof:(x,z)=>{
        const b=game.buildingAt(x,z);
        return b===null?null:finite(b?.top)?b.top:undefined;
      },
      landing:(x,z)=>landingAllowed(x,z)===true
    });
  }
  function footprint(x,z,env){
    // Region teardown or a transient unavailable terrain provider must not
    // crash the game frame or authorize a landing on an unknown surface.
    try{return sampleFootprint(x,z,env);}catch(_){return null;}
  }
  function sampleFootprint(x,z,env){
    if(!validEnv(env))return null;
    const b=env.bounds,r=spec.radius;
    if(!Array.isArray(b)||b.length!==4||!b.every(finite)||x-r<b[0]||z-r<b[1]||x+r>b[2]||z+r>b[3])return null;
    const ground=env.ground(x,z);
    if(!finite(ground))return null;
    let lo=ground,hi=ground,roof=-Infinity,pad=true;
    // Include the interior ring: a small obstacle between the center and
    // outer rotor tips must not be ignored. Still a sampled approximation.
    for(let i=-1;i<16;i++){
      const a=(i%8)*Math.PI/4,rr=i<8?r:r*.5,
        px=i<0?x:x+rr*Math.cos(a),pz=i<0?z:z+rr*Math.sin(a);
      const g=env.ground(px,pz),top=env.roof(px,pz);
      if(!finite(g)||(top!==null&&!finite(top)))return null;
      lo=Math.min(lo,g);hi=Math.max(hi,g);
      if(top!==null)roof=Math.max(roof,top);
      if(!env.landing(px,pz))pad=false;
    }
    const land=pad&&roof===-Infinity&&hi-lo<=spec.landingSlope;
    return {ground,land,floor:Math.max(hi,roof)+spec.clearance};
  }
  // Translate the existing vehicle keyboard/joystick axes to the D-03
  // controls. W/up moves forward; A/left turns left (negative yaw).
  // Space ascends, Ctrl descends, opposing vertical commands hold altitude.
  // Touch axes use the same normalized throttle/steer values.
  function pilotInput(controls){
    const axis=k=>finite(controls?.[k])?clamp(controls[k],-1,1):0;
    const ascend=controls?.ascend===true,descend=controls?.descend===true;
    return {forward:controls?.brake===true?0:Math.max(0,axis("throttle")),
      turn:-axis("steer"),lift:Number(ascend)-Number(descend)};
  }
  function stepPilot(p,controls,seconds,env){
    return step(p,pilotInput(controls),seconds,env);
  }
  function step(p,input,seconds,env){
    if(!valid(p)||!finite(seconds)||seconds<0||!validEnv(env))return null;
    const initial=footprint(p.x,p.z,env);
    if(!initial)return null;
    // A paused frame must not modify velocity or altitude, even below clearance.
    if(seconds===0)return {x:p.x,z:p.z,yaw:p.yaw,alt:p.alt,v:p.v,blocked:false};
    const command=k=>finite(input?.[k])?clamp(input[k],-1,1):0;
    const lift=command("lift"),forward=clamp(command("forward"),0,1),turn=command("turn");
    const t=Math.min(.25,seconds),n=Math.max(1,Math.ceil(t/.02)),h=t/n;
    let x=p.x,z=p.z,yaw=angle(p.yaw),alt=p.alt,v=p.v,blocked=false;
    for(let i=0;i<n;i++){
      const f=footprint(x,z,env);
      if(!f)return null;
      yaw=angle(yaw+turn*spec.turn*h);
      const desired=alt+lift*h*(lift>=0?spec.climb:spec.descent);
      // Never snap upward to clear a roof. Hold the current height when an
      // obstruction prevents descending, and permit climbing out of a bad pose.
      const minAlt=f.land?0:f.floor-f.ground;
      alt=clamp(lift<0?Math.max(desired,Math.min(alt,minAlt)):desired,0,spec.maxAlt);
      const y=f.ground+alt;
      if(y<f.floor){if(forward>0||v>0)blocked=true;v=0;continue;}
      v=approach(v,forward*spec.maxSpeed,spec.accel*h);
      const nx=x+Math.sin(yaw)*v*h,nz=z+Math.cos(yaw)*v*h;
      const next=footprint(nx,nz,env);
      if(!next||y<next.floor||y-next.ground>spec.maxAlt){
        v=0;blocked=true;continue;
      }
      const newAlt=y-next.ground;
      // Preserve absolute height over slopes without sending implausible
      // relative-altitude changes to the existing shared-vehicle protocol.
      if(Math.abs(newAlt-alt)>3*h){v=0;blocked=true;continue;}
      x=nx;z=nz;alt=newAlt;
    }
    return {x,z,yaw,alt,v,blocked};
  }
  function canExit(p,env){
    if(!valid(p)||p.alt>.15||p.v>.15)return false;
    return !!footprint(p.x,p.z,env)?.land;
  }
  // Additional server envelope for this model. The server must still enforce
  // session/ownership, channel, map and seat checks in SharedVehicles.
  function acceptsPose(previous,next,seconds){
    if(!valid(previous)||!valid(next)||!finite(seconds)||seconds<0||next.boost===true)return false;
    const dt=Math.min(3,seconds),dz=next.z-previous.z,dx=next.x-previous.x;
    return Math.hypot(dx,dz)<=.75+spec.maxSpeed*dt&&
      next.alt-previous.alt<=.5+(spec.climb+3)*dt&&
      previous.alt-next.alt<=.5+(spec.descent+3)*dt&&
      Math.abs(angle(next.yaw-previous.yaw))<=.25+spec.turn*dt&&
      Math.abs(next.v-previous.v)<=.75+spec.accel*dt+(previous.v>next.v?spec.maxSpeed:0);
  }
  return Object.freeze({spec,step,stepPilot,pilotInput,canExit,acceptsPose,campusEnvironment});
})();
