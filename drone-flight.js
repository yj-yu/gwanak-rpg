// Shared flight primitives for the fictional D-03 prototype. Not loaded by the game until integration.
globalThis.DroneFlight=(function droneFlight(){
  "use strict";
  // Fictional in-game vehicle, not a real aircraft controller.
  const spec=Object.freeze({model:"drone",code:9,seats:1,radius:2.4,maxAlt:32,maxSpeed:18,climb:5,descent:4,accel:6,turn:1.4,clearance:2.4,landingSlope:1.3});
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
    const brake=controls?.brake===true;
    return {forward:brake?0:Math.max(0,axis("throttle")),
      turn:-axis("steer"),lift:Number(ascend)-Number(descend),brake};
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
    const lift=command("lift"),forward=clamp(command("forward"),0,1),turn=command("turn"),brake=input?.brake===true;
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
      // Below rotor clearance: on a pad this is takeoff or landing (no taxiing);
      // elsewhere something moved under the rotors, so rise out at climb rate.
      if(f.ground+alt<f.floor){
        if(!f.land)alt=Math.min(spec.maxAlt,alt+spec.climb*h);
        if(forward>0||v>0)blocked=true;v=0;continue;
      }
      // Hover drift brakes gently; S/brake stops in about a second.
      const rate=brake?spec.accel*2.5:forward>0&&forward*spec.maxSpeed>=v?spec.accel:spec.accel*1.4;
      v=approach(v,forward*spec.maxSpeed,rate*h);
      if(v<=0)continue;
      const nx=x+Math.sin(yaw)*v*h,nz=z+Math.cos(yaw)*v*h;
      const next=footprint(nx,nz,env);
      if(!next){v=0;blocked=true;continue;}
      // Terrain following: the pilot holds height above ground, so hills no
      // longer stall the drone (uphill) or push it past the ceiling (downhill).
      const need=next.floor-next.ground;
      if(alt<need){
        // Climb over a roof or rise ahead while the pilot keeps pushing forward;
        // otherwise stop at the obstacle. Horizontal motion waits for clearance.
        if(forward>0&&need<=spec.maxAlt){alt=Math.min(need,alt+spec.climb*h);v=Math.min(v,6);}
        else{v=0;blocked=true;}
        continue;
      }
      x=nx;z=nz;
    }
    return {x,z,yaw,alt,v,blocked};
  }
  // Nearest pad reachable by sliding sideways at the current height, own spot first.
  function landingSpot(p,env,reach=12){
    if(!valid(p))return null;
    const here=footprint(p.x,p.z,env);
    if(here?.land)return {x:p.x,z:p.z};
    for(let r=1.5;r<=reach;r+=1.5){
      const n=Math.max(8,Math.ceil(r*3));
      for(let i=0;i<n;i++){
        const a=p.yaw+i/n*Math.PI*2,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
        if(!footprint(x,z,env)?.land)continue;
        const need=glideHeight(p,{x,z},env);
        if(need!==null&&need<=spec.maxAlt)return {x,z};
      }
    }
    return null;
  }
  // Absolute height that clears everything between the drone and the pad.
  function glideHeight(p,to,env){
    const d=Math.hypot(to.x-p.x,to.z-p.z),n=Math.max(1,Math.ceil(d/1.2));let top=0;
    for(let i=0;i<=n;i++){
      const f=footprint(p.x+(to.x-p.x)*i/n,p.z+(to.z-p.z)*i/n,env);
      if(!f)return null;
      top=Math.max(top,f.floor-f.ground);
    }
    return top;
  }
  // Automatic landing: brake, clear obstacles, slide over the pad, then descend.
  function stepLanding(p,to,seconds,env){
    if(!valid(p)||!to||!finite(seconds)||seconds<0)return null;
    const f=footprint(p.x,p.z,env);if(!f)return null;
    const h=Math.min(.25,seconds),dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz);
    if(d<.02||f.land&&d<.3){
      if(!f.land)return null;// someone walked onto the pad
      return {x:p.x,z:p.z,yaw:p.yaw,alt:Math.max(0,p.alt-spec.descent*h),v:0,blocked:false};
    }
    const need=glideHeight(p,to,env);if(need===null||need>spec.maxAlt)return null;
    if(p.alt<need-1e-6)return {x:p.x,z:p.z,yaw:p.yaw,alt:Math.min(need,p.alt+spec.climb*h),v:0,blocked:false};
    const k=Math.min(1,Math.max(1.2,Math.min(5,d*1.6))*h/d);
    return {x:p.x+dx*k,z:p.z+dz*k,yaw:p.yaw,alt:p.alt,v:0,blocked:false};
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
  return Object.freeze({spec,step,stepPilot,pilotInput,canExit,landingSpot,stepLanding,acceptsPose,campusEnvironment});
})();
