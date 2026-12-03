// D-03 client adapter: no timer or independent game loop.
globalThis.DroneClient=(function(){
  "use strict";
  const F=globalThis.DroneFlight;
  function available(multi,connected,server){return !multi||!!(connected&&server);}
  // Snapshots of nearby actors are supplied by the existing vehicle frame.
  function environment(game,surface,pad,people=[],cars=[]){
    if(!game||typeof game.buildingAt!=="function"||typeof surface!=="function"||typeof pad!=="function")return null;
    function obstacles(x,z){
      let top=null;
      for(const person of people){
        if(Math.hypot(x-person[0],z-person[1])<=.9){
          const y=surface(person[0],person[1]);
          if(!Number.isFinite(y))return undefined;
          top=Math.max(top??-Infinity,y+2.1);
        }
      }
      for(const car of cars){
        if(Math.hypot(x-car.x,z-car.z)<=Math.max(0,car.h||0)+Math.max(0,car.r||0)+.2){
          if(!Number.isFinite(car.y))return undefined;
          top=Math.max(top??-Infinity,car.y+(car.h>3?4:2.4));
        }
      }
      return top;
    }
    return {
      get bounds(){return game.D?.bounds;},
      ground:surface,
      roof(x,z){
        const b=game.buildingAt(x,z),o=obstacles(x,z);
        if(o===undefined||b!==null&&!Number.isFinite(b?.top))return undefined;
        return b===null?o:o===null?b.top:Math.max(b.top,o);
      },
      landing:(x,z)=>pad(x,z)===true&&obstacles(x,z)===null
    };
  }
  function canSpawn(x,z,yaw,env){return !!F?.canExit({x,z,yaw,alt:0,v:0},env);}
  function step(p,controls,dt,env){
    const next=F?.stepPilot(p,controls,dt,env);
    if(!next)return null;
    return {...next,thrust:next.alt>.15||controls?.ascend===true&&dt>0?1:0,boost:false};
  }
  function place(mesh,p,surface){
    if(![p.x,p.z,p.yaw,p.alt??0].every(Number.isFinite))return false;
    const y=surface(p.x,p.z);
    if(!Number.isFinite(y))return false;
    mesh.position.set(p.x,y+(p.alt??0),p.z);mesh.rotation.set(0,p.yaw,0);return true;
  }
  return Object.freeze({available,environment,canSpawn,step,place});
})();
