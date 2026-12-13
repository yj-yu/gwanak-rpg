// KoreaWorld citizen engine on Gwanak's existing routes and interaction objects.
// No KoreaWorld map coordinates or population data are imported.
import { setNpcTemplates, hashString, pickCitizenArchetype, realSpd, realHs, planAt, stepNeighborGreeting } from './npc/core.js';
import { citizenAvatar } from './npc/citizen-avatar.js';
import { dailyNeeds, planOutings } from './npc/daily-life.js';
import { schedulePace, streetPace } from './npc/pace.js';
import { idleCue, stepGait } from './npc/gait.js';
import { pedestrianFlow } from './npc/walking.js';
import { createNearAvatars } from './npc/npc-avatars.js';
import { WIDTH } from './avatar/look.js';

const getJson=async p=>{const r=await fetch(new URL(p,import.meta.url));if(!r.ok)throw Error('NPC data '+r.status);return r.json();};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const roles={fresh:[19,22,'대학생'],senior:[22,25,'대학생'],grad:[24,32,'대학원생'],prof:[38,65,'교수'],club:[20,26,'대학생'],staff:[30,62,'직원'],tour:[22,74,'방문객']};
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function planOf(n){
 const classify=b=>b===n.home?['home_rest','home',1]:b==='LUNCH'||b===n.pref?['lunch_local','work',1]:b==='WANDER'?['park_leisure','leisure',0]:b===n.lab||b===n.office?['work_focus','work',1]:['work_focus','work',1];
 return (n.sched||[]).filter(s=>Number.isFinite(s.h0)&&Number.isFinite(s.h1)&&s.h1>s.h0).map(s=>{const [activity,key,inside]=classify(s.b);return [s.h0,s.h1,activity,key,1,inside,activity];}).sort((a,b)=>a[0]-b[0]);
}
export async function createCampusNpc(G,{THREE=window.THREE,Loader=THREE.GLTFLoader}={}){
 const [tpl,cfg]=await Promise.all([getJson('./data/npc/templates.json'),getJson('./data/avatar-ui.json')]);
 setNpcTemplates(tpl);
 const env={get renderer(){return G.renderer;},get env(){const h=G.hourOf();return {tod:h<6||h>=19?'night':h>=17?'sunset':'day'};},get weather(){return {mode:weather()};},get hourSeconds(){return 600/Math.max(1,G.speed||1);}};
 function weather(){const w=G.weather?.mode||window.Weather?.mode;return typeof w==='string'?w:G.RAIN?.visible?'rain':'clear';}
 globalThis.__gwanakKoopEnv=env;
 globalThis.__gwanakKoopLib={
  THREE,GLTFLoader:Loader,getSh:()=>cfg,
  lruG:(m,k)=>{const v=m.get(k);if(v!==undefined){m.delete(k);m.set(k,v);}return v;},
  mkEl:(tag,props,parent)=>{const e=document.createElement(tag);Object.assign(e,props||{});parent?.appendChild(e);return e;},
  ldJ:()=>null,svJ:()=>{},
  makeGeo:pk=>{const g=new THREE.BufferGeometry();for(const [k,a,n] of cfg.ui.stS.ga)if(pk[k])g.setAttribute(a,new THREE.BufferAttribute(pk[k],n));if(pk.idx)g.setIndex(new THREE.BufferAttribute(pk.idx,1));g.computeBoundingSphere();return g;}
 };
 const AV=await import('./avatar/avatar.js');
 await AV.loadAvatarMeta();AV.setAvatarUi(cfg.avatarUi);
 const assetUrl=p=>new URL(p==='avatar-assets/manifest.json'?'./data/avatar-manifest.json':'../'+p,import.meta.url).href;
 const mgr=AV.createAvatarManager({st:{},skins:{},assetUrl,headless:true});
 if(!await mgr.ensureReady())throw Error('KoreaWorld avatar manifest');
 const agents=new WeakMap(),fallbacks=new Map(),rendered=new Map(),slots=new Map(),scratch=new THREE.Vector3();
 let seconds=0,active=[],disposed=false;
 const canStep=(x,z,a)=>Number.isFinite(x)&&Number.isFinite(z)&&G.walkable(x,z)&&!G.buildingAt(x,z);
 const flow=pedestrianFlow(canStep);
 const near=createNearAvatars({scene:G.scene,low:false,THREE,slots,avatarManager:()=>mgr});
 function agent(n){
  let a=agents.get(n);
  if(a)return a;
  const uid='gwanak-campus-'+n.id,seed=hashString(uid),[lo,hi,occupation]=roles[n.arch]||roles.tour;
  const npc={uuid:uid,sex:seed%2?tpl.ch.sx[1]:tpl.ch.sx[0],age:lo+(seed>>>4)%(hi-lo+1),occupation,districtShort:'Gwanak',plan:[]};
  const arch=pickCitizenArchetype(npc),hM=realHs(npc,seed,1.68)*1.68,avatar=citizenAvatar(npc,arch,seed,hM);
  a={n,npc,arch,avatar,hM,hs:hM/1.68,wf:WIDTH[avatar.bw+2]||1,hs0:seed,spd:realSpd(npc),p:(seed%1000)/1000,ph:seed%3!==0,gu:'campus:'+n.arch,gesture:'none',wt:0,grT:0,hdY:0,pq:.5};
  agents.set(n,a);return a;
 }
 function beginFrame(npcs,dt){
  if(disposed||!(dt>0))return;
  seconds+=dt;
  const hour=G.hourOf(),day=G.dayIdx?.()||0,wet=/rain|snow/.test(weather());
  active=[];
  for(const n of npcs){
   if(!n.vis||n.loc||n.contactActive||!n.obj||Math.hypot(n.x-G.P.x,n.z-G.P.z)>260)continue;
   const a=agent(n);
   if(a.sched!==n.sched||a.day!==day){a.sched=n.sched;a.day=day;a.npc.plan=planOutings(planOf(n),a.hs0,day,a.npc.age);}
   if(a.minute!==Math.floor(hour*60)){
    a.minute=Math.floor(hour*60);a.row=planAt(a.npc,hour);a.needs=dailyNeeds(a.npc,hour);
    a.pq=clamp(.48+(.5-a.needs.ene)*.35,0,1);
    const p=n.path?.at(-1),dist=p?Math.hypot(p[0]-n.x,p[1]-n.z):0;
    schedulePace(a,a.row,hour,dist);
   }
   a.x=n.x;a.z=n.z;a.y=n._hy??n.obj.position.y;a.yaw=n.obj.rotation.y;
   a.activity=n.path?.length?'commute_transit':a.row?.[2]||'park_leisure';
   a.wt=n.path?.length?0:100;a.talkT=n.bubT>0?1:0;a._wet=wet;
   active.push(a);
  }
  flow.frame(active,dt);stepNeighborGreeting(active,seconds,dt,{maxDistM:2.3,maxPairs:2});
 }
 function walk(n,dt){
  if(disposed||!(dt>0)||!n.path?.length)return false;
  const a=agents.get(n);if(!a?._walk||!active.includes(a))return false;
  if(a.grT>0)return true;
  const [tx,tz]=n.path[0],dx=tx-n.x,dz=tz-n.z,d=Math.hypot(dx,dz);
  if(d<.001){n.x=tx;n.z=tz;n.path.shift();return true;}
  const fx=dx/d,fz=dz/d;a._tx=tx;a._tz=tz;
  const speed=streetPace(a,dt,a._wet,Math.hypot(n.x-G.P.x,n.z-G.P.z)<2.6,fx,fz);
  if(speed*dt>=d){n.x=tx;n.z=tz;n.path.shift();return true;}
  // Route endpoints may be building doors. Only apply a lateral detour where
  // the campus geometry approves it. The original route remains authoritative.
  const w=flow.steer(a,fx,fz,speed,dt);
  const s=Math.min(d,speed*dt*w.scale),x=n.x+w.fx*s,z=n.z+w.fz*s;
  if(d>1&&s>0&&canStep(x,z,a)&&Math.hypot(tx-x,tz-z)<d){n.x=x;n.z=z;return true;}
  if(w.scale<.05&&!w.yielding)return true;
  const step=Math.min(d,speed*dt*(w.yielding?.3:Math.max(.1,w.scale)));
  n.x+=fx*step;n.z+=fz*step;return true;
 }
 function restoreFallbacks(){
  for(const [a,o] of rendered){if(o.parent)o.visible=true;}
  rendered.clear();fallbacks.clear();
 }
 function render(dt,dressed,low){
  if(disposed)return;
  restoreFallbacks();
  const all=[],hour=G.hourOf(),wet=/rain|snow/.test(weather());
  for(const rec of dressed.values()){
   if(rec.kind!=='npc'||!rec.host?.visible||!rec.inst?.wrapper?.parent||rec.obj.contactActive)continue;
   const n=rec.obj,a=agent(n);if(!n.vis)continue;
   rec.host.getWorldPosition(scratch);
   if(!Number.isFinite(scratch.y))continue;
   const d=a.rx==null?0:Math.hypot(scratch.x-a.rx,scratch.z-a.rz);
   a.rx=a.x=scratch.x;a.rz=a.z=scratch.z;a._gy=scratch.y;a.yaw=rec.host.rotation.y;
   const moving=dt>0&&d>0.001&&d<Math.max(.5,dt*6)&&!!n.path?.length;
   a.wt=moving?0:100;a.talkT=n.bubT>0?1:0;a.wv=a.grT>.8?1:0;
   a.gesture=idleCue(a,dt,moving||!!a.talkT||a.grT>0,wet,hour);
   stepGait(a,moving?d:0,dt,moving);
   let target=0;
   if(a.grW)target=clamp(angle(Math.atan2(a.grW.x-a.x,a.grW.z-a.z),a.yaw),-1.05,1.05);
   else if(Math.hypot(G.P.x-a.x,G.P.z-a.z)<4){const h=angle(Math.atan2(G.P.x-a.x,G.P.z-a.z),a.yaw);if(Math.abs(h)<1.25)target=h;}
   a.hdY+=(target-a.hdY)*Math.min(1,dt*3.5);
   a._idx=all.length;all.push(a);fallbacks.set(a,rec.inst.wrapper);
   if(!slots.has(a.arch))slots.set(a.arch,{m:{setMatrixAt(i){const who=allRef[i],o=fallbacks.get(who);if(o){o.visible=false;rendered.set(who,o);}}}});
  }
  allRef=all;
  try{near.step(dt,all,G.P.x,G.P.z,null,low);}catch(e){near.hideAll();restoreFallbacks();console.warn('[KOOP NPC render]',e);dispose();}
 }
 let allRef=[];
 function dispose(){if(disposed)return;disposed=true;restoreFallbacks();near.dispose();}
 return {beginFrame,walk,render,dispose,profileFor:n=>agent(n).avatar,get count(){return near.count;},get built(){return near.built;},get status(){return disposed?'failed':'ready';}};
}
