// Local campus pedestrians keep their own paths. Only people in an encounter
// leave the normal walking animation. A shared moving vehicle uses its replica.
(function(){
"use strict";
const g=window.__g,P=g.P;
const active=new Map(),health=new WeakMap(),tracks=new WeakMap();
const L=(ko,en)=>window.I18N?.L(ko,en)||ko;
let swing=0,left=false,nextPunch=0,flight=null;
const onFoot=()=>!P.inside&&!P.riding&&!window.Vehicles?.riding()&&!window.Taxi?.riding()&&
  !window.Vitals?.fainting()&&!window.Vehicles?.pulling(P.obj)&&!document.body.classList.contains("smash");
const rigModel=obj=>obj?.userData.model||obj;
const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
function posePunch(obj,phase,useLeft=false){
  const body=rigModel(obj),r=body?.userData.rig;if(!r)return;
  const hand=useLeft?r.aL:r.aR,other=useLeft?r.aR:r.aL;
  const wind=Math.sin(Math.PI*limit(phase/.32,0,1));
  const reach=Math.sin(Math.PI*limit((phase-.23)/.77,0,1))**.8;
  hand.rotation.x=wind*.43-reach*1.66;hand.rotation.z=(useLeft?-1:1)*(.31*wind+.10*reach);
  other.rotation.x=-(.30*wind+.54*reach);r.torso.rotation.y=(useLeft?-1:1)*(.22*wind-.28*reach);
  if(!phase){r.aL.rotation.z=-.08;r.aR.rotation.z=.08;}
  body.userData.contactPose=phase>0&&phase<1;
}
function* civilians(){
  for(const n of g.npcs)if(n.vis&&!n.loc&&n.obj.visible)yield n;
  for(const w of window.Crowd?.walkers||[])if(w.st&&(w.vis||w.contactActive))yield w;
  for(const h of window.ASSETS?.hikers||[])if(h.o.visible)yield h;
}
const point=a=>active.get(a)?.body.position||a.o?.position||a;
function acquire(a){
  let s=active.get(a);if(s)return s;
  let body=a.obj||a.o;
  if(!body){
    const clothes=a.lk.c.map(rgb=>"#"+new THREE.Color().fromArray(rgb).getHexString());
    body=ASSETS.makePerson(a.arch,{top:clothes[0],bot:clothes[1],skin:clothes[2],hair:clothes[3],h:a.lk.h,lite:true},a.i+19);
    body.position.set(a.x,g.standingHeight(a.x,a.z),a.z);body.rotation.y=a.yaw;g.scene.add(body);
  }
  s={a,body,home:body.position.clone(),yaw:body.rotation.y,anger:0,punch:0,rest:.48,flinch:0,down:0,flight:null};
  a.contactActive=true;active.set(a,s);return s;
}
function release(s){
  const {a,body}=s;delete a.contactActive;active.delete(a);
  posePunch(body,0);body.rotation.x=body.rotation.z=0;
  if(a.lk){body.removeFromParent();ASSETS.disposeCharacter(body);}
  else if(a.o){body.position.copy(s.home);body.rotation.y=s.yaw;}
  else{a._hx=null;a._hz=null;}
}
function canCross(x,z,nx,nz){
  return g.walkable(nx,nz)&&!g.buildingAt(nx,nz,.18)&&
    Math.abs(g.standingHeight(nx,nz)-g.standingHeight(x,z))<1.15;
}
function inReach(a,b,reach){
  const dx=b.x-a.x,dz=b.z-a.z;
  if(dx*dx+dz*dz>reach*reach||Math.abs(g.standingHeight(a.x,a.z)-g.standingHeight(b.x,b.z))>1.35)return false;
  return [.25,.5,.75].every(t=>!g.buildingAt(a.x+dx*t,a.z+dz*t,.10));
}
function walking(s,to,dt,speed){
  const p=s.body.position,dx=to.x-p.x,dz=to.z-p.z,d=Math.hypot(dx,dz);
  if(d<.08)return;
  const step=Math.min(speed*dt,d),nx=p.x+step*dx/d,nz=p.z+step*dz/d;
  if(canCross(p.x,p.z,nx,nz)){p.x=nx;p.z=nz;p.y=g.standingHeight(nx,nz);}
  s.body.rotation.y=Math.atan2(dx,dz);
}
function canPunch(){
  return window.__rpg?.started&&g.speed>0&&onFoot()&&!flight&&!window.GameMenu?.isOpen&&
    !document.querySelector('#gm-title,#gm-pause,#card:not([hidden]),#mapModal:not([hidden]),.ph-sheet');
}
function punch(){
  if(!canPunch()||nextPunch>0)return false;
  left=!left;swing=.001;nextPunch=.55;return true;
}
function landedPunch(){
  let best=null,minimum=Infinity;
  for(const a of civilians()){
    const p=point(a),s=active.get(a);if(s?.down||s?.flight||!inReach(P,p,1.85))continue;
    const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);
    const ahead=(Math.sin(P.yaw)*dx+Math.cos(P.yaw)*dz)/(d||1);
    if(d>.20&&ahead<.25)continue;
    const score=d+.3*(1-ahead);if(score<minimum){best=a;minimum=score;}
  }
  if(!best)return;
  const s=acquire(best),hp=Math.max(0,(health.get(best)??100)-22);
  health.set(best,hp);s.flinch=.32;s.rest=.43;s.anger=9;s.punch=0;
  if(!hp){s.down=4;s.anger=0;}
  g.toast(L("주먹이 닿았어요. 시민 HP","Punch connected. Civilian HP")+" "+hp+"/100");
  window.Vehicles?.reportWanted?.("assault",s.body.position);
}
function impulse(dx,dz,speed){
  const length=Math.hypot(dx,dz)||1,push=Math.min(16,speed*.72+1.4);
  return {vx:dx/length*push,vz:dz/length*push,vy:speed<4.5?1.0:Math.min(8.8,speed*.38+1.9),height:0,age:0};
}
function shovePlayer(dx,dz,power){
  if(!onFoot()||flight)return;
  flight=impulse(dx,dz,power);P.contactActive=true;P.mt=null;P.route=[];P.mtB=null;
  if(swing){swing=0;posePunch(P.obj,0);}
}
function moveFlight(hit,pos,dt){
  hit.age+=dt;
  const steps=Math.max(1,Math.ceil(Math.hypot(hit.vx,hit.vz)*dt/.4));
  for(let i=0;i<steps;i++){
    const x=pos.x+hit.vx*dt/steps,z=pos.z+hit.vz*dt/steps;
    if(!canCross(pos.x,pos.z,x,z)){hit.vx=0;hit.vz=0;break;}
    pos.x=x;pos.z=z;
  }
  hit.height+=hit.vy*dt-7.5*dt*dt;hit.vy-=15*dt;
  if(hit.height<=0){hit.height=0;return false;}
  return true;
}
function updateCivilian(s,dt){
  const {a,body}=s,p=body.position;
  s.rest=Math.max(0,s.rest-dt);s.anger=Math.max(0,s.anger-dt);
  if(s.flight){
    const flying=moveFlight(s.flight,p,dt);
    p.y=g.standingHeight(p.x,p.z)+s.flight.height;
    body.rotation.z=Math.min(1.35,.17+s.flight.age*2.8);
    if(!flying){s.flight=null;s.down=(health.get(a)===0?3.5:1.15);}
  }else if(s.down>0){
    s.down=Math.max(0,s.down-dt);
    body.rotation.z=1.35*Math.min(1,s.down/.4);
    p.y=g.standingHeight(p.x,p.z)+.20*Math.min(1,s.down/.4);
    if(!s.down&&health.get(a)===0)health.delete(a);
  }else if(s.flinch>0){
    s.flinch=Math.max(0,s.flinch-dt);
    body.rotation.x=-.22*Math.sin(s.flinch/.32*Math.PI);
  }else if(s.punch){
    const old=s.punch;s.punch+=dt;
    posePunch(body,Math.min(1,s.punch/.56),s.left);
    if(old<.26&&s.punch>=.26&&onFoot()&&!flight&&inReach(p,P,1.75)){
      window.Vitals?.hurt(8,{src:"citizen",why:L("시민의 반격","Civilian counterpunch")});
    }
    if(s.punch>=.56){s.punch=0;s.rest=.88;posePunch(body,0);}
  }else if(s.anger&&onFoot()&&Math.hypot(p.x-P.x,p.z-P.z)<14){
    const dx=P.x-p.x,dz=P.z-p.z;
    body.rotation.y=Math.atan2(dx,dz);
    if(inReach(p,P,1.48)){if(!s.rest){s.punch=.001;s.left=!s.left;}}
    else walking(s,P,dt,2.7);
  }else{
    // Restore the walker's own path and the existing conversation/quest entity.
    if(!a.o||Math.hypot(p.x-s.home.x,p.z-s.home.z)<.45){release(s);return;}
    walking(s,s.home,dt,2.5);
    if((s.returnTime=(s.returnTime||0)+dt)>8){release(s);return;}
  }
  if(!a.o){a.x=p.x;a.z=p.z;}
}
function struck(a,dx,dz,speed,mine){
  const damage=Math.round(limit((speed-1.6)*1.75,2,70));
  if(a===P){
    if(flight||!onFoot())return;
    window.Vitals?.hurt(damage,{src:"traffic",why:L("지나가는 차에 부딪힘","Struck by a passing vehicle")});
    shovePlayer(dx,dz,speed);return;
  }
  const s=acquire(a);if(s.flight||s.down)return;
  s.flight=impulse(dx,dz,speed);s.anger=s.punch=s.flinch=0;
  posePunch(s.body,0);s.body.rotation.x=0;s.body.rotation.y=Math.atan2(dx,dz);
  const hp=Math.max(0,(health.get(a)??100)-damage);health.set(a,hp);
  if(mine){
    g.toast(L("보행자 충돌. 시민 HP","Pedestrian struck. Civilian HP")+" "+hp+"/100");
    window.Vehicles?.reportWanted?.("pedestrian",s.body.position);
  }
}
function traffic(dt){
  if(window.Vehicles?._R.on)return; // The event closes its circuit to ordinary traffic and pedestrians.
  const walking=onFoot();
  let actors;
  function nearbyActors(){
    if(actors)return actors;
    actors=walking?[P]:[];
    for(const a of civilians()){const p=point(a);if(Math.abs(p.x-P.x)<34&&Math.abs(p.z-P.z)<34)actors.push(a);}
    return actors;
  }
  if(!walking&&!nearbyActors().length)return;
  const seen=new Set();
  function check(mesh,id,mine=false,alt=0){
    if(seen.has(mesh))return;
    if(!mesh?.visible||!mesh.parent||alt>2){if(mesh)tracks.delete(mesh);return;}
    seen.add(mesh);
    const p=mesh.position;
    if(Math.abs(P.x-p.x)>56||Math.abs(P.z-p.z)>56){tracks.delete(mesh);return;}
    let t=tracks.get(mesh);
    if(!t){tracks.set(mesh,{x:p.x,z:p.z,contacts:null});return;}
    const dx=p.x-t.x,dz=p.z-t.z,dist=Math.hypot(dx,dz),speed=dist/dt;
    const spec=FleetSpecs[id];if(!spec)return;
    const sin=Math.sin(mesh.rotation.y),cos=Math.cos(mesh.rotation.y);
    const sx=dx*cos-dz*sin,sz=dx*sin+dz*cos,len=spec.length/2+.28,wid=spec.width/2+.29;
    let current=null,axle;
    if(speed<78&&dist<7){
      for(const a of nearbyActors()){
        if(a===P&&mine)continue;
        const pos=point(a),x=pos.x-(p.x+t.x)/2,z=pos.z-(p.z+t.z)/2;
        const cx=x*cos-z*sin,cz=x*sin+z*cos;
        if(Math.abs(cx)>wid+Math.abs(sx)/2||Math.abs(cz)>len+Math.abs(sz)/2||
           Math.abs(cx*sz-cz*sx)>wid*Math.abs(sz)+len*Math.abs(sx))continue;
        const ground=g.standingHeight(pos.x,pos.z);
        axle??=g.standingHeight(p.x,p.z);
        if(Math.abs(ground-axle)>1.7)continue;
        // A stopped car remains a resting contact. Leaving its footprint re-arms a hit.
        (current??=new Set()).add(a);
        if(speed>=2.7&&!t.contacts?.has(a))struck(a,dx,dz,speed,mine);
      }
    }
    t.x=p.x;t.z=p.z;t.contacts=current;
  }
  const d=window.Vehicles?._D;
  if(d?.on)check(d.mesh,d.id,d.role==="driver",d.alt);
  for(const car of window.Vehicles?.coastingCars?.()||[])check(car.mesh,car.model);
  const rides=window.__net?.rides;
  if(rides?.enabled())for(const c of rides.cars())if(c.driver||c.npcDriver||c.coast)check(rides.meshOf(c.id),c.model,false,c.alt);
  for(const c of window.FleetTransit?.patrolCars()||[])check(c.mesh,c.model);
  for(const t of window.ASSETS?.traffic||[])if(!t.taken)check(t.o,t.o.name);
  for(const b of g.buses)if(!b.taken)check(b.mesh,"shuttle");
  const taxi=window.Taxi?.obj?.();if(taxi)check(taxi,taxi.userData.fleetId||taxi.userData.body?.userData.fleetId||"sonata");
}
function frame(dt){
  if(document.body.classList.contains("touch")){
    const hide=!window.__rpg?.started||!onFoot()||!!flight||!g.speed;
    if(button.hidden!==hide)button.hidden=hide;
  }
  if(dt<=0)return;
  nextPunch=Math.max(0,nextPunch-dt);
  if(swing){const old=swing;swing+=dt;
    if(!onFoot()||swing>=.49){posePunch(P.obj,0);swing=0;}
    else{posePunch(P.obj,swing/.49,left);if(old<.23&&swing>=.23)landedPunch();}
  }
  traffic(dt);
  for(const s of active.values())updateCivilian(s,dt);
  if(flight){
    const flying=onFoot()&&moveFlight(flight,P,dt);
    P.obj.position.set(P.x,g.standingHeight(P.x,P.z)+flight.height,P.z);
    P.obj.rotation.z=flying?Math.min(1.25,flight.age*3):0;
    if(!flying){flight=null;delete P.contactActive;P.obj.position.y=g.standingHeight(P.x,P.z);}
  }
}
const button=document.createElement("button");
button.type="button";button.id="ped-punch";button.hidden=true;button.textContent=L("주먹","Punch");button.onclick=punch;
const css=document.createElement("style");
css.textContent="#ped-punch{display:none}body.touch:not(.smash):not(.ph-sheet):has(#card[hidden]) #ped-punch:not([hidden]){display:block;position:fixed;z-index:8;right:calc(112px + env(safe-area-inset-right));bottom:calc(var(--hud-bar-h,62px) + 79px + env(safe-area-inset-bottom));min-height:44px;touch-action:none}";
document.head.append(css);document.body.append(button);
addEventListener("keydown",e=>{
  if(e.code==="KeyF"&&!e.defaultPrevented&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.isComposing&&
    !e.target?.isContentEditable&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))punch();
});
window.CampusContact={frame,punch,posePunch,shovePlayer};
})();
