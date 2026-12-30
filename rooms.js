/* 작은 실내 공간 엔진 (rooms.js) — window.Rooms
   동방, 연구실 같은 작은 방은 캠퍼스 지도에 넣지 않고 방마다 따로 떨어진 3D 공간으로 만든다(사용자 결정 2026-12-11).
   이유: 캠퍼스 장면에 그리기 호출과 충돌 계산을 보태지 않고, 들어갈 때만 만들었다가 나오면 지워서 메모리가 남지 않는다.
   방 하나는 "자료 + build(c) 함수"로 등록한다. 엔진이 화면, 걷기, 충돌, 카메라, 둘러보기(E), 입구(건물 카드, 문 앞 표지판, 실내 공간 목록)를 맡는다.

   등록: Rooms.register(id,{n,sub,icon,dong,floor,bounds:{x0,x1,z0,z1},h,spawn:{x,z,yaw},cams:[{id,n,pos,look}],kits:[부품 묶음],build(c),onOpen(),onClose()})
     build 가 function* 이면 yield 마다 끊어 가며 만들어 화면이 멈추지 않는다. 부품, 표면 결, 창과 등, 구운 빛은 rooms-look.js
     build(c)가 받는 도구: c.TH, c.scene, c.low, c.mat(색,거칠기,추가), c.tex(w,h,그리기,반복), c.box/cyl/panel(…,x,y,z,{ry,to,cast}), c.group,
       c.solid(x0,x1,z0,z1) 못 지나가는 곳, c.spot({id,x,z,r,n,d,fn}) 둘러볼 곳(fn이 글을 돌려주면 그 글을 띄움), c.anim(fn(t,dt)), c.shell({floor,wall,ceil,lights})
   다른 모듈이 만든 실내(138동 snupi-lab.js)는 Rooms.link(id,{n,sub,icon,dong,open})로 목록에만 올린다.
   열려 있는 동안 window.__indoor=true (index.html 본 장면 그리기를 쉰다). 쉬는 틈 로드(idle-mods.js), ?rooms=0 끄기.
   API: window.Rooms = {ready, off, defs, register, link, prepare(def) 미리 만들어 두기, open, close, isOpen, state, use(spotId), note, list} */
(function(){
"use strict";
if(window.Rooms)return;
const API=window.Rooms={ready:false,defs:{}};
if(typeof document==="undefined"||/[?&]rooms=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("rooms.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);
const MOB=Math.min(window.innerWidth||9999,window.innerHeight||9999)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
// 작은 창의 렌더링 예산과 실제 조작 버튼의 표시 조건은 다르다.
const stickQuery="(max-width:880px),(pointer:coarse)",stickLayout=window.matchMedia?.(stickQuery);
let showStick=stickLayout?.matches??MOB;
const LOW=()=>MOB||window.RoomPreview?.low||T(()=>["low","ultralow"].includes(window.GFX.tier),false);

const DEFS=API.defs;
let ov=null,cv=null,renderer=null,camera=null,ray=null,ndc=null,chase=null;
let cur=null,ro=null,openFlag=false,viewMode="third",freeCam=null;
let rafId=0,lastT=0,animT=0,hintT=0,noteTimer=0;
let camYaw=0.3,camPitch=0.12,camDist=2.6;
const av={x:0,z:0,yaw:0,tx:null,tz:null,bob:0};
let keys={},dragging=false,dragMoved=false,lx=0,ly=0,kd=null,ku=null,rs=null;
let host=null,lookId=null,dragLength=0,route=[],waitSpot=null;
const stick={id:null,x:0,z:0};
function stopWalk(){if(waitSpot?.guide)hintT=0;route.length=0;waitSpot=null;av.tx=av.tz=null;av.aim=null;}
function releaseInput(){
  keys={};dragging=false;lookId=null;stick.id=null;stick.x=stick.z=0;
  const nub=$("rmNub");if(nub)nub.style.transform="";
  stopWalk();
}
function cancelOnHide(){if(document.hidden)releaseInput();else lastT=performance.now();}
function batchStatic(r,TH){
  // Each instance keeps its complete transform, including nested rotations.
  // Moving props, transparent panes with independent ordering and floors stay separate.
  const jobs=new Map(),scene=r.scene;
  scene.updateMatrixWorld(true);
  function collect(o){
    if(!o.visible||o.userData.live)return;
    if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.children.length&&!r.floors.includes(o)&&
       !Array.isArray(o.material)&&(!o.material.transparent||!o.material.depthWrite)&&o.matrixWorld.determinant()>0){
      const key=[o.geometry.id,o.material.id,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask].join("/");
      let a=jobs.get(key);if(!a)jobs.set(key,a=[]);a.push(o);
    }
    for(const child of o.children)collect(child);
  }
  collect(scene);r.saved=0;
  for(const a of jobs.values()){
    if(a.length<2)continue;
    const m=a[0],batch=new TH.InstancedMesh(m.geometry,m.material,a.length);
    batch.castShadow=m.castShadow;batch.receiveShadow=m.receiveShadow;
    batch.renderOrder=m.renderOrder;batch.layers.mask=m.layers.mask;
    for(let i=0;i<a.length;i++){batch.setMatrixAt(i,a[i].matrixWorld);a[i].removeFromParent();}
    batch.computeBoundingSphere();scene.add(batch);r.saved+=a.length-1;
  }
}

/* ───────── 방 만들기 도구 ───────── */
function build(def){const steps=assemble(def,null);let s;do s=steps.next();while(!s.done);return s.value;}
function* assemble(def,pre){
  const TH=window.THREE,scene=pre?.scene||new TH.Scene();scene.background=new TH.Color(def.bg||0x14161b);
  const r={def,scene,colliders:[],spots:[],anims:[],floors:[]},low=LOW(),mats=new Map();
  const units=new Map();
  function unit(key,make){if(!units.has(key))units.set(key,make());return units.get(key);}
  // Share small interaction flags between floors of a single visit. Do not
  // keep any old scenes, textures or references to campus save objects here.
  // A passage explicitly links two indoor doors within this visit.
  const linked=ro&&def.passageFrom&&def.passageFrom===cur.id;
  r.visitData=ro&&def.dong&&(cur.dong===def.dong||linked)?ro.visitData:Object.create(null);
  const c={TH,scene,low,def,visitData:r.visitData,
    mat(col,rough,extra){const k=extra&&extra.map?null:col+"|"+rough+"|"+(extra?JSON.stringify(extra):"");let m=k&&mats.get(k);
      if(!m){m=new TH.MeshStandardMaterial(Object.assign({color:col,roughness:rough==null?0.82:rough},extra||{}));if(k)mats.set(k,m);}return m;},
    tex(w,h,draw,rx,ry){const cn=document.createElement("canvas");cn.width=w;cn.height=h;draw(cn.getContext("2d"),w,h);
      const t=new TH.CanvasTexture(cn);window.MemDiet?.roomTexture?.(t);
      t.colorSpace=TH.SRGBColorSpace||t.colorSpace;
      if(def.batch)t.anisotropy=low?2:4;
      if(rx){t.wrapS=t.wrapT=TH.RepeatWrapping;t.repeat.set(rx,ry||rx);}return t;},
    // 입구 그림을 기다리는 동안 다른 층으로 이동할 수 있다.
    doorView(m,url,anisotropy){
      let active=true;
      const close=()=>{active=false;};
      m.addEventListener("dispose",close);
      const t=new TH.TextureLoader().load(url,pic=>{
        m.removeEventListener("dispose",close);
        if(!active){pic.dispose();return;}
        pic.colorSpace=TH.SRGBColorSpace;pic.anisotropy=anisotropy;
        m.map=pic;m.needsUpdate=true;
      },undefined,()=>m.removeEventListener("dispose",close));
      if(t)window.MemDiet?.roomTexture?.(t);
    },
    add(m,x,y,z,o){o=o||{};m.position.set(x,y,z);if(o.ry)m.rotation.y=o.ry;if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;
      if(m.isMesh){m.castShadow=o.cast!==false&&!low;m.receiveShadow=!low;}(o.to||scene).add(m);return m;},
    box(w,h,d,m,x,y,z,o){
      if(!def.batch)return c.add(new TH.Mesh(new TH.BoxGeometry(w,h,d),m),x,y,z,o);
      const part=new TH.Mesh(unit("box",()=>new TH.BoxGeometry()),m);
      part.scale.set(w,h,d);return c.add(part,x,y,z,o);
    },
    cyl(rt,rb,h,m,x,y,z,o){
      const n=(o&&o.seg)||(low?10:18);
      if(!def.batch)return c.add(new TH.Mesh(new TH.CylinderGeometry(rt,rb,h,n),m),x,y,z,o);
      const rad=Math.max(rt,rb)||1,a=rt/rad,b=rb/rad;
      const shape=unit("cyl/"+[a,b,n].join("/"),()=>new TH.CylinderGeometry(a,b,1,n));
      const part=new TH.Mesh(shape,m);part.scale.set(rad,h,rad);return c.add(part,x,y,z,o);
    },
    panel(w,h,m,x,y,z,o){
      const geo=def.batch?unit("panel",()=>new TH.PlaneGeometry()):new TH.PlaneGeometry(w,h);
      const part=new TH.Mesh(geo,m);if(def.batch)part.scale.set(w,h,1);
      return c.add(part,x,y,z,Object.assign({cast:false},o));
    },
    group(x,y,z,ry,to){const g=new TH.Group();g.position.set(x||0,y||0,z||0);g.rotation.y=ry||0;(to||scene).add(g);return g;},
    solid(x0,x1,z0,z1){r.colliders.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1)});},
    // Full-height walls also shorten the third-person camera boom.
    partition(x0,x1,z0,z1){
      c.solid(x0,x1,z0,z1);
      (r.walls??=[]).push(r.colliders[r.colliders.length-1]);
    },
    spot(o){
      o=Object.assign({r:1.1},o);
      // Optional world-space hit box for a prop, independent of its walk-up
      // point. Retain it even when its meshes are merged into static batches.
      if(o.pick){
        const [x,y,z,w,h,d]=o.pick;
        o.hitBox=new TH.Box3().setFromCenterAndSize(new TH.Vector3(x,y,z),new TH.Vector3(w,h,d));
      }
      r.spots.push(o);return o;
    },
    // Keep walkable meshes in the tap raycast and out of static batches.
    floor(mesh){r.floors.push(mesh);return mesh;},
    anim(fn){r.anims.push(fn);},
    // A room may supply a close-up at an interaction point. Keep the
    // walking controls and suspend the covered WebGL scene until departure.
    inspect(canvas,action,draw){
      if(ro!==r||!openFlag)return;
      stopWalk();dropView();
      canvas.id="rmInspect";cv.after(canvas);
      freeCam={canvas,action,draw};header();hintT=0;
      $("rmNote").classList.remove("show");updateUse(action);
      return ()=>{if(freeCam?.action===action)resume();};
    },
    // Moving room camera. Reuse E, tap and the walk button, and let
    // movement, changing views or leaving cancel the activity immediately.
    follow(action,track,stop){
      if(ro!==r||!openFlag)return;
      stopWalk();dropView();
      freeCam={action,track,stop};header();hintT=0;
      $("rmNote").classList.remove("show");updateUse(action);
      return ()=>{if(freeCam?.action===action)resume();};
    },
    // Read just the next completed 3D frame on request. No HUD, extra
    // render target or preserveDrawingBuffer. A floor change drops the request.
    snapshot(draw){if(ro===r&&openFlag)r.snapshot=draw;},
    host(spec){r.person=spec;},
    // 바닥, 네 벽, 천장, 천장 등. floor/wall/ceil은 색(숫자)이나 재질
    shell(o){o=o||{};const b=def.bounds,W=b.x1-b.x0,D=b.z1-b.z0,H=def.h||2.6,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
      const M=v=>v&&v.isMaterial?v:c.mat(v==null?0x8a8f96:v,0.9);
      const fl=c.panel(W,D,M(o.floor),cx,0,cz,{rx:-Math.PI/2});fl.name="floor";c.floor(fl);
      const wm=M(o.wall);
      if(!o.openFront)c.panel(W,H,wm,cx,H/2,b.z0);
      c.panel(W,H,wm,cx,H/2,b.z1,{ry:Math.PI});
      c.panel(D,H,wm,b.x0,H/2,cz,{ry:Math.PI/2});c.panel(D,H,wm,b.x1,H/2,cz,{ry:-Math.PI/2});
      c.panel(W,D,M(o.ceil==null?0xd9d6cf:o.ceil),cx,H,cz,{rx:Math.PI/2});
      scene.add(new TH.HemisphereLight(o.sky||0xfff4e6,o.ground||0x9a8d80,o.amb==null?1.0:o.amb));
      const lamp=c.mat(0xfffbef,0.4,{emissive:0xfff2cf,emissiveIntensity:1.4});
      (o.lights||[[cx,cz]]).forEach((l,i)=>{c.box(1.1,0.05,0.22,lamp,l[0],H-0.03,l[1],{cast:false});
        const p=new TH.PointLight(l[2]||0xfff1dc,l[3]||0.7,10,1.5);p.position.set(l[0],H-0.3,l[1]);
        if(i===0&&!low){p.castShadow=true;p.shadow.mapSize.set(512,512);p.shadow.bias=-0.004;}scene.add(p);});}
  };
  if(window.RoomLook)window.RoomLook.tools(c,r,pre,low);
  else{// 부품 층을 못 받았어도 방은 열린다: 부품은 빠지고 표면은 단색
    const nop={set(){},hide(){}};c.part=()=>nop;c.partMesh=(id,o)=>new TH.Mesh(new TH.BoxGeometry(.01,.01,.01),c.mat(0x888888));c.surf=(n,o)=>c.mat(o?.c??0xbdb8ae,.8);c.window=c.lamp=()=>{};c.baked=false;
  }
  try{
    const steps=def.build(c);if(steps?.next)yield* steps;
    if(def.batch)batchStatic(r,TH);yield;
    window.RoomLook?.finish(r,def,low);
    r.avatar=buildAvatar(TH,low);scene.add(r.avatar.grp);
  }catch(err){dispose(r);throw err;}
  return r;
}
function dispose(r){if(!r)return;r.disposed=true;waitingRooms.delete(r);
  // 층을 옮길 때는 close를 거치지 않는다. 이 방을 담은 준비 기록만 놓는다.
  if(r.def?._pre?.room===r)r.def._pre=null;
  window.RoomLook?.release(r);
  r.actor?.release();r.person?.actor?.release();
  const seen=new Set();
  r.scene.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose();}
    const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
    for(const m of ms){if(seen.has(m))continue;seen.add(m);for(const v of Object.values(m)){
        if(v?.isTexture&&!seen.has(v)){seen.add(v);v.dispose();}
      }m.dispose();}
    if(o.isInstancedMesh)o.dispose();
    if(o.shadow?.dispose)o.shadow.dispose();else if(o.shadow?.map)o.shadow.map.dispose();});
  // Three detaches listeners from released resources. Keep only the ones
  // still attached to shared assets or to another room being prepared.
  let n=0;
  for(const pair of ears){
    const [ref,f]=pair;
    if(ref.deref()?.hasEventListener("dispose",f))ears[n++]=pair;
  }
  ears.length=n;
}

// 보통 입구와 임시 통로 모두 방문하거나 정리하기 전까지만 보관한다.
const waitingRooms=new Set(),ears=[];

// A room owns a separate rig. It never reparents the outdoor player or releases shared assets.
function prepareActor(r){
  if(r.requested||!window.CampusAvatar?.roomActor||!window.CampusAvatar.attached)return;
  r.requested=true;
  window.CampusAvatar.roomActor(undefined,()=>!r.disposed).then(actor=>{
    if(!actor)return;
    if(r.disposed){actor.release();return;}
    r.actor=actor;r.scene.add(actor.obj);r.avatar.grp.visible=false;
  }).catch(e=>console.warn("[rooms] avatar",e));
}
function contactShade(r){
  const TH=window.THREE;
  const cn=document.createElement("canvas");cn.width=cn.height=64;
  const ctx=cn.getContext("2d"),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,"rgba(33,17,6,.57)");g.addColorStop(1,"rgba(33,17,6,0)");
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const shade=new TH.Mesh(new TH.PlaneGeometry(1.08,.62),new TH.MeshBasicMaterial({
    map:new TH.CanvasTexture(cn),transparent:true,depthWrite:false,toneMapped:false
  }));
  shade.rotation.x=-Math.PI/2;r.scene.add(shade);return shade;
}
// Load at most one resident per room, reusing the campus outfit pool.
function hostStep(r,dt){
  const p=r.person;if(!p)return;
  if(!p.actor){
    if(p.requested||!window.CampusAvatar?.roomActor||!window.CampusAvatar.attached)return;
    p.requested=true;
    window.CampusAvatar.roomActor(p,()=>!r.disposed).then(actor=>{
      if(!actor)return;
      if(r.disposed){actor.release();return;}
      p.actor=actor;p.yaw=p.dir;p.time=0;p.wave=0;p.line=0;
      r.scene.add(actor.obj);
      const shade=contactShade(r);
      p.base=r.def.level?.(p.x,p.z)??0;
      shade.position.set(p.x,p.base+.009,p.z);
      actor.pose(p.x,p.z,p.dir,false,true,1/60);
      if(p.base)actor.obj.position.y=p.base;
      r.spots.push({id:"talk",n:p.name,x:p.tx??p.x,z:p.tz??p.z,r:.91,fn(){
        p.wave=1.25;return tr(p.lines[p.line++%p.lines.length]);
      }});
    }).catch(e=>console.warn("[rooms] host",e));
    return;
  }
  p.time+=dt;if(p.time<1/32)return;
  const dx=av.x-p.x,dz=av.z-p.z;
  const facing=dx*dx+dz*dz<10||p.wave>0?Math.atan2(dx,dz):p.dir;
  p.yaw+=Math.atan2(Math.sin(facing-p.yaw),Math.cos(facing-p.yaw))*(-Math.expm1(-5*p.time));
  p.wave=Math.max(0,p.wave-p.time);
  p.actor.pose(p.x,p.z,p.yaw,false,true,p.time,p.wave>0);p.time=0;
  if(p.base)p.actor.obj.position.y=p.base;
}
function buildAvatar(TH,low){
  const g=new TH.Group();let shirt="#c8553d";
  try{const col=window.__g.P.obj.children[0].material.color;if(col)shirt="#"+col.getHexString();}catch(_){}
  const mk=(c,r)=>new TH.MeshStandardMaterial({color:c,roughness:r});
  const skin=mk(0xf3d1b0,0.7),sh=mk(shirt,0.65),pants=mk(0x2b3445,0.8),hair=mk(0x222024,0.85);
  const P=(geo,m,x,y,z)=>{const o=new TH.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!low;g.add(o);return o;};
  const legG=new TH.CylinderGeometry(0.085,0.075,0.68,8),armG=new TH.CylinderGeometry(0.065,0.055,0.48,8);
  const legL=P(legG,pants,-0.11,0.34,0),legR=P(legG,pants,0.11,0.34,0);
  P(new TH.BoxGeometry(0.42,0.56,0.24),sh,0,0.95,0);
  const armL=P(armG,sh,-0.27,0.92,0),armR=P(armG,sh,0.27,0.92,0);
  P(new TH.SphereGeometry(0.19,14,12),skin,0,1.42,0);
  P(new TH.SphereGeometry(0.2,14,10,0,Math.PI*2,0,Math.PI*0.58),hair,0,1.45,0);
  return {grp:g,legL,legR,armL,armR};
}

/* ───────── 화면 ───────── */
function css(){if($("rooms-css"))return;const s=document.createElement("style");s.id="rooms-css";s.textContent=`
#rooms-ov{position:fixed;inset:0;z-index:2147483001;background:#10161b;overflow:hidden;user-select:none;font-family:inherit;isolation:isolate;--rx:max(14px,env(safe-area-inset-left));--ry:max(14px,env(safe-area-inset-top));--rb:max(16px,env(safe-area-inset-bottom));--rr:max(14px,env(safe-area-inset-right))}
#rooms-ov[hidden],#rooms-ov [hidden]{display:none!important}
#rmWait{position:fixed;top:35%;left:50%;transform:translateX(-50%);z-index:11;pointer-events:none;background:#111e29ed;color:white;border-radius:12px;padding:6px 12px;width:max-content;max-width:86vw;font-size:13px}
#rooms-cv{width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none}
#rmInspect{position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;padding:64px 0 113px;object-fit:contain;background:#030712;pointer-events:none}
@media(max-height:530px){#rmInspect{padding:12px 0 60px}}
#rooms-cv:active{cursor:grabbing}
#rooms-ov button{font:inherit;font-size:13px;font-weight:600;padding:9px 13px;border:0;line-height:1.3;border-radius:9px;background:#ffffff10;color:inherit;cursor:pointer;white-space:nowrap;touch-action:manipulation}
#rooms-ov button:focus-visible{outline:2px solid #ffc865}
@media(hover:hover){#rooms-ov button:hover{background:#ffffff20}}
.rm-top{position:absolute;top:var(--ry);left:var(--rx);right:var(--rr);display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none}
#rooms-ov .rm-glass{pointer-events:auto;color:#fff;background:#111e29d9;backdrop-filter:blur(12px);border:1px solid #ffffff29;border-radius:14px;box-shadow:0 3px 16px #0003}
#rooms-ov .rm-name{padding:10px 15px;overflow:hidden;line-height:1.45;pointer-events:none}
#rmTitle,#rmSub{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#rmTitle{font-size:14px}#rmSub{font-size:12px;color:#d0dbe2;margin-top:2px}#rmSub:empty{display:none}
.rm-actions{display:flex;gap:4px;padding:4px}
#rooms-ov #rmExit{color:#172734;background:#f4f2ea}
#rooms-ov .rm-tools{display:flex;align-items:center;position:absolute;right:var(--rr);bottom:var(--rb);padding:4px;font-size:12px;gap:6px}
#rmCams{display:flex;gap:4px}
#rooms-ov #rmCams button{font-size:12px;padding:8px 10px}
#rmCams button[aria-pressed=true]{color:#fbc879;background:#ffc96525}
#rmKeys{position:absolute;bottom:var(--rb);left:var(--rx);font-size:12px;padding:9px 13px;user-select:none}
#rooms-ov .rm-bot{position:absolute;bottom:calc(66px + var(--rb));left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;width:max-content;max-width:min(520px,85vw);pointer-events:none}
#rooms-ov .rm-note{padding:9px 15px;text-align:center;line-height:1.55;font-size:13px;opacity:0;transition:opacity .2s;pointer-events:none;word-break:keep-all;overflow-wrap:anywhere}
#rooms-ov .rm-note.show{opacity:1}
#rooms-ov #rmUse,#rooms-ov #rmStop{background:#ffd086;color:#19252a;box-shadow:0 4px 16px #1b110c40;pointer-events:auto;padding:12px 18px}
#rooms-ov #rmStop{color:white;background:#182635ee;border:1px solid #ffffff66;max-width:100%;white-space:normal;overflow-wrap:anywhere}
#rmStick{display:none;position:absolute;bottom:calc(var(--rb) + 4px);left:calc(var(--rx) + 4px);width:106px;height:106px;place-items:center;background:#1c304460;border:1px solid #fff7;border-radius:50%;box-shadow:inset 0 0 30px #14293855;touch-action:none}
#rmNub{width:45%;height:45%;background:#fffc;box-shadow:0 1px 10px #10182045;border-radius:50%;pointer-events:none}
#rooms-ov .rm-mobile{display:none}
@media${stickQuery}{
 #rmKeys,#rmSub{display:none}
 #rooms-ov .rm-actions button{font-size:12px;padding:9px 10px;min-height:38px}
 #rooms-ov .rm-name{padding:9px 11px;align-self:center;max-width:50vw}
 #rmTitle{font-size:13px}
 #rmStick{display:grid}
 #rooms-ov .rm-mobile{display:block}
 #rooms-ov #rmCams{position:absolute;bottom:calc(100% + 5px);right:0;flex-direction:column;max-height:calc(100dvh - 95px);overflow-y:auto;background:#101c27ef;padding:5px;border-radius:12px;box-shadow:0 5px 20px #0004}
 #rooms-ov #rmCams:not(.expanded){display:none}
 #rooms-ov #rmCams button{min-height:40px}
 @media(min-width:520px) and (max-height:470px){
  #rooms-ov #rmCams.expanded:has(>button:nth-child(6)){
    display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:min(332px,calc(100vw - 165px));gap:4px;
  }
  #rooms-ov #rmCams.expanded:has(>button:nth-child(6)) button{white-space:normal;overflow-wrap:anywhere}
 }
 #rooms-ov .rm-bot{left:auto;right:var(--rr);bottom:calc(62px + var(--rb));transform:none;align-items:flex-end;max-width:calc(100% - 158px)}
 #rooms-ov .rm-note{font-size:12px;text-align:left}
 #rooms-ov #rmUse,#rooms-ov #rmStop{min-height:46px;white-space:normal}
}
@media(max-width:520px){
 .rm-top{flex-wrap:wrap;gap:6px}
 #rooms-ov .rm-name{max-width:calc(100vw - 38px);padding:8px 11px}
 #rooms-ov .rm-actions{margin-left:auto}
 #rooms-ov .rm-actions button{padding:8px}
}
@media(max-height:470px){#rmStick{width:92px;height:92px}#rooms-ov .rm-note{max-width:54vw}}
`;document.head.appendChild(s);}

function note(msg,ms){const el=$("rmNote");if(!el||!msg)return;el.textContent=tr(msg);el.classList.add("show");
  clearTimeout(noteTimer);noteTimer=setTimeout(()=>el.classList.remove("show"),ms||4200);}
API.note=note;

const stickHint=()=>L("왼쪽 스틱으로 걷고 화면을 끌어 둘러보세요","Use the left stick to walk, drag to look around");
stickLayout?.addEventListener?.("change",e=>{
  showStick=e.matches;
  if(!openFlag)return;
  header();
  const el=$("rmNote");
  if(!showStick&&el?.textContent===tr(stickHint()))el.classList.remove("show");
});
function header(){if(!ov||!cur)return;
  $("rmTitle").textContent=tr(cur.n);$("rmSub").textContent=tr(cur.sub||"");
  $("rmView").textContent=freeCam?tr(L("걷기","Walk")):viewMode==="first"?tr(L("3인칭","3rd person")):tr(L("1인칭","1st person"));
  $("rmMenu").hidden=!host;
  $("rmAngles").textContent=tr(cur.cams?.some(c=>c.walk)?L("걸어가기","Walk to"):L("둘러보기","Views"));
  const w=$("rmCams");w.classList.remove("expanded");$("rmScenes").hidden=!(cur.cams||[]).length;
  w.innerHTML=(cur.cams||[]).map((c,i)=>`<button type="button" data-cam="${E(c.id)}" aria-pressed="${freeCam?.id===c.id}">${showStick?"":(i+1)+"  "}${E(tr(c.n))}</button>`).join("");
  w.querySelectorAll("[data-cam]").forEach(b=>b.onclick=()=>setCam(b.dataset.cam));}

function dropView(){
  if(freeCam?.track){freeCam.stop?.();$("rmNote").classList.remove("show");}
  freeCam?.canvas?.remove();freeCam=null;
}
function resume(){if(freeCam){dropView();hintT=0;const c=thirdCam();camera.position.copy(c.pos);header();}}
function overlay(){if(ov)return;css();
  ov=document.createElement("div");ov.id="rooms-ov";ov.hidden=true;
  ov.innerHTML=`<canvas id="rooms-cv" tabindex="-1"></canvas>
<div class="rm-top"><div class="rm-name rm-glass"><b id="rmTitle"></b><span id="rmSub"></span></div>
<div class="rm-actions rm-glass"><button type="button" id="rmView"></button><button type="button" id="rmMenu">${E(tr(L("건물 메뉴","Building")))}</button><button type="button" id="rmExit">${E(tr(L("나가기","Exit")))}</button></div></div>
<div id="rmStick"><div id="rmNub"></div></div>
<div class="rm-bot"><div class="rm-note rm-glass" role="status" id="rmNote"></div><button type="button" id="rmUse" hidden></button><button type="button" id="rmStop" hidden></button></div>
<div class="rm-glass" id="rmKeys">W A S D  /  ${E(tr(L("걷기","Walk")))}　 E  /  ${E(tr(L("살펴보기","Inspect")))}　 V  /  ${E(tr(L("시점","View")))}</div>
<div class="rm-tools rm-glass" id="rmScenes"><span id="rmCams"></span><button class="rm-mobile" id="rmAngles" type="button">${E(tr(L("둘러보기","Views")))}</button></div>`;
  document.body.appendChild(ov);cv=$("rooms-cv");
  $("rmView").onclick=()=>{if(freeCam){resume();return;}viewMode=viewMode==="third"?"first":"third";
    if(viewMode==="third"){prepareActor(ro);camera.position.copy(thirdCam().pos);}
    header();};
  $("rmMenu").onclick=()=>close(true);
  $("rmExit").onclick=()=>close();
  $("rmUse").onclick=()=>useNear();
  // A separate button prevents a late tap on Stop from activating the
  // destination (especially an exit) when the walker arrives mid-tap.
  $("rmStop").onclick=()=>{if(waitSpot?.guide)stopWalk();};
  $("rmAngles").onclick=()=>$("rmCams").classList.toggle("expanded");
  listen();
  const pad=$("rmStick"),nub=$("rmNub");
  function steer(e){
    if(e.pointerId!==stick.id)return;
    const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=r.top+r.height/2-e.clientY;
    const len=Math.hypot(x,z),radius=r.width*.32,k=len<4?0:1/Math.max(radius,len);
    stick.x=x*k;stick.z=z*k;nub.style.transform="translate("+stick.x*radius+"px,"+(-stick.z*radius)+"px)";
  }
  pad.addEventListener("pointerdown",e=>{if(stick.id!=null)return;stick.id=e.pointerId;pad.setPointerCapture(e.pointerId);steer(e);});
  pad.addEventListener("pointermove",steer);
  function center(e){if(e.pointerId===stick.id){stick.id=null;stick.x=stick.z=0;nub.style.transform="";}}
  for(const type of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(type,center);
}
function listen(){
  cv.addEventListener("pointerdown",e=>{
    if(lookId!=null)return;lookId=e.pointerId;dragging=true;dragMoved=false;dragLength=0;lx=e.clientX;ly=e.clientY;
    $("rmCams").classList.remove("expanded");cv.focus?.({preventScroll:true});
    try{cv.setPointerCapture(e.pointerId);}catch(_){}
  });
  cv.addEventListener("pointermove",e=>{if(!dragging||e.pointerId!==lookId)return;const dx=e.clientX-lx,dy=e.clientY-ly;
    dragLength+=Math.hypot(dx,dy);if(dragLength>5)dragMoved=true;
    lx=e.clientX;ly=e.clientY;if(!dragMoved)return;
    resume();av.aim=null;camYaw-=dx*0.0065;camPitch=Math.max(-1.15,Math.min(1.25,camPitch+dy*0.005));});
  cv.addEventListener("pointerup",e=>{if(lookId!==e.pointerId)return;dragging=false;lookId=null;if(!dragMoved)tap(e);});
  cv.addEventListener("lostpointercapture",e=>{if(lookId===e.pointerId){dragging=false;lookId=null;}});
  cv.addEventListener("wheel",e=>{e.preventDefault();resume();camDist=Math.max(1.4,Math.min(6,camDist+e.deltaY*0.004));},{passive:false});
}
/* 나온 뒤 잠시 있다가 실내용 그래픽 문맥을 통째로 돌려준다. 문맥은 비어 있어도 화면 크기 버퍼와 셰이더를 쥐고 있고, 휴대폰은 문맥 둘을 오래 들고 있으면 먼저 닫힌다. 다시 들어가면 새로 만든다 */
let retireT=0,late=false;
/* 렌더러는 처음 그리는 모양, 재질, 그림마다 'dispose' 를 듣는다. 가구와 그림은 여러 방이 함께 쓰며 오래 남으므로, 듣던 것을 떼지 않으면 치운 렌더러와 그 문맥이 통째로 매달려 드나들 때마다 하나씩 쌓인다 */
let hearing=0;
const trackRoomResource=typeof WeakRef==="function"?o=>new WeakRef(o):o=>({deref:()=>o});
function overhear(r){const P=window.THREE.EventDispatcher.prototype;
  if(!P.__rooms){P.__rooms=true;const add=P.addEventListener;P.addEventListener=function(t,f){
    if(hearing&&t==="dispose"&&!this.hasEventListener(t,f))ears.push([trackRoomResource(this),f]);
    return add.call(this,t,f);};}
  for(const k of ["render","compile","initTexture"]){const f=r[k];r[k]=function(...a){hearing++;try{return f.apply(this,a);}finally{hearing--;}};}}
function retire(wait=6000){clearTimeout(retireT);retireT=setTimeout(retireIdle,wait);}
function retireIdle(){
  if(openFlag||!renderer||preparingCount)return;
  clearTimeout(retireT);
  // 미리 만들어 두고 들어가지 않은 방은 조금 더 기다렸다가 함께 놓는다
  if(waitingRooms.size&&!late){late=true;retire(40000);return;}late=false;
  for(const r of waitingRooms)try{dispose(r);}catch(e){}
  const r=renderer,old=cv;renderer=null;camera=null;cv=old.cloneNode(false);cv.width=cv.height=1;old.replaceWith(cv);listen();try{r.dispose();r.forceContextLoss();}catch(e){}
  for(const [w,f] of ears)w.deref()?.removeEventListener("dispose",f);ears.length=0;
}
// A suspended tab may not run its grace timer. Keep pending visits intact.
if(window.__lean)window.document?.addEventListener?.("visibilitychange",()=>{
  if(window.document.hidden&&!window.RoomPreview&&!waitingRooms.size)retireIdle();
});
function ensureRenderer(){clearTimeout(retireT);if(renderer)return;const TH=window.THREE,low=LOW();
  renderer=new TH.WebGLRenderer({canvas:cv,antialias:!low,powerPreference:low?"default":"high-performance"});overhear(renderer);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,low?1.25:2));
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=TH.PCFSoftShadowMap;
  if(TH.ACESFilmicToneMapping){renderer.toneMapping=TH.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;}
  chase={pos:new TH.Vector3(),look:new TH.Vector3()};
  camera=new TH.PerspectiveCamera(60,16/9,0.08,60);ray=new TH.Raycaster();ndc=new TH.Vector2();}
function resize(){if(!renderer||!ov||ov.hidden)return;const w=window.innerWidth||960,h=window.innerHeight||600;
  renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);
  // More horizontal context on tall phones, without distorting desktop views.
  camera.far=cur?.far||60;camera.fov=camera.aspect<.8?74:60;camera.updateProjectionMatrix();}

/* ───────── 걷기, 충돌, 둘러보기 ───────── */
const PAD=0.3,CLEARANCE=0.25;
function blocked(x,z){const b=cur.bounds;if(x<b.x0+PAD||x>b.x1-PAD||z<b.z0+PAD||z>b.z1-PAD)return true;
  for(const c of ro.colliders)if(x>c.x0-CLEARANCE&&x<c.x1+CLEARANCE&&z>c.z0-CLEARANCE&&z<c.z1+CLEARANCE)return true;return false;}
function reach(s){return s.id==="exit"?s.r+.32:s.r+.9;}
function nearest(px,pz,loose){let best=null,bd=99;for(const s of ro.spots){const d=Math.hypot(px-s.x,pz-s.z);if(d<(loose?reach(s):s.r)&&d<bd){bd=d;best=s;}}return best;}
function fire(s){if(!s)return false;K.snd("click");let msg=null;
  try{msg=s.fn?s.fn(s):null;}catch(e){console.warn("Rooms spot",e);}
  if(s===freeCam?.action)updateUse(s);
  if(msg===false)return true;
  note(typeof msg==="string"?msg:(s.d?`${tr(s.n)}: ${tr(s.d)}`:tr(s.n)));return true;}
function useNear(){
  if(!ro)return false;
  if(freeCam?.action)return fire(freeCam.action);
  if(freeCam?.focus)return fire(freeCam.focus);
  if(waitSpot?.guide){stopWalk();return true;}
  return fire(nearest(av.x,av.z,true));
}
API.use=id=>{if(!ro)return false;return fire(ro.spots.find(s=>s.id===id));};
// Anchor the grid on the walker to avoid snapping at narrow gaps. Both taps
// and diagnostics visit only connected cells, reusing storage within this room.
function scanFloor({x,z},visit){
  if(blocked(x,z))return null;
  const b=cur.bounds,cell=.18,x0=Math.ceil((x-b.x0)/cell),z0=Math.ceil((z-b.z0)/cell);
  const nx=x0+Math.ceil((b.x1-x)/cell)+1,nz=z0+Math.ceil((b.z1-z)/cell)+1;
  const X=i=>x+(i%nx-x0)*cell,Z=i=>z+(Math.floor(i/nx)-z0)*cell;
  const from=z0*nx+x0,size=nx*nz;
  if(!ro.grid||ro.grid.prev.length<size)ro.grid={prev:new Int32Array(size),queue:new Int32Array(size)};
  const {prev,queue}=ro.grid,steps=[1,-1,nx,-nx,nx+1,nx-1,1-nx,-1-nx];
  prev.fill(-1,0,size);queue[0]=from;prev[from]=from;
  let n=1;
  for(let q=0;q<n;q++){
    const i=queue[q];
    if(visit(i,X(i),Z(i)))break;
    for(let k=0;k<steps.length;k++){
      const j=i+steps[k];
      if(j<0||j>=size||prev[j]!==-1)continue;
      // Cardinal neighbours have already been tested. A diagonal requires
      // both sides open. Cache blocked cells too, including the outer border.
      if(k>=4){
        const side=k%2===0?1:-1;
        if(prev[i+side]<0||prev[j-side]<0)continue;
      }
      if(blocked(X(j),Z(j))){prev[j]=-2;continue;}
      prev[j]=i;queue[n++]=j;
    }
  }
  return {from,prev,X,Z};
}
// A floor tap in open space should not trigger a grid search or zigzag to
// a cell centre. Intersect the whole segment with each padded collider.
function clearSegment(x,z,sx=av.x,sz=av.z){
  if(blocked(x,z)||blocked(sx,sz))return false;
  return segmentLimit(x,z,ro.colliders,CLEARANCE,sx,sz)>1;
}
// First intersection fraction along the segment from the walker. Use the
// interpolated camera endpoint too, so turns at door jambs cannot cut through.
function segmentLimit(x,z,boxes,pad,startX=av.x,startZ=av.z){
  let limit=Infinity;
  const dx=x-startX,dz=z-startZ;
  for(const c of boxes){
    let start=0,end=1;
    if(dx){
      const a=(c.x0-pad-startX)/dx,b=(c.x1+pad-startX)/dx;
      start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
    }else if(startX<=c.x0-pad||startX>=c.x1+pad)continue;
    if(dz){
      const a=(c.z0-pad-startZ)/dz,b=(c.z1+pad-startZ)/dz;
      start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
    }else if(startZ<=c.z0-pad||startZ>=c.z1+pad)continue;
    if(start<=end)limit=Math.min(limit,start);
  }
  return limit;
}
function walkTo(x,z,spot){
  stopWalk();
  if(clearSegment(x,z)){
    av.tx=x;av.tz=z;waitSpot=spot;
    return;
  }
  let best,d2=Infinity;
  const grid=scanFloor(av,(i,px,pz)=>{
    const d=(px-x)**2+(pz-z)**2;
    if(d<d2){d2=d;best=i;}
    return d<.018;
  });
  if(!grid)return;
  const {from,prev,X,Z}=grid;
  if(spot&&d2<reach(spot)**2)waitSpot=spot;
  // Finish on the requested point instead of the nearest grid centre. Only
  // append a short, clear final segment. Keep counter and wall fallbacks.
  if(d2>1e-10&&d2<.018&&!blocked(x,z)&&
     segmentLimit(x,z,ro.colliders,CLEARANCE,X(best),Z(best))>1)route.push({x,z});
  // Only retain turning points. Never cut across the corner of a solid.
  for(let j=best,direction=0;j!==from;j=prev[j]){
    if(j===best||prev[j]-j!==direction)route.push({x:X(j),z:Z(j)});
    direction=prev[j]-j;
  }
  trimRoute(av.x,av.z);
  nextStep();
}
function trimRoute(x,z){
  // The grid alternates straight and diagonal runs around furniture. Walk
  // to the furthest visible bend without ever cutting a padded corner.
  for(let i=0;i<route.length-1;i++){
    if(clearSegment(route[i].x,route[i].z,x,z)){route.length=i+1;break;}
  }
}
// Resolve one leg ahead so the camera sees the same turn as the walker.
// Each bend still needs only one visibility search.
function nextStep(){
  const step=route.pop();
  if(step){av.tx=step.x;av.tz=step.z;trimRoute(step.x,step.z);return;}
  av.tx=av.tz=null;
  const s=waitSpot;waitSpot=null;
  if(s&&Math.hypot(av.x-s.x,av.z-s.z)<reach(s))fire(s);
}
// Test a handful of boxes only on tap. A solid partition wins over a prop
// on the far side. Guided walks still require confirmation on arrival.
function pickProp(line,limit){
  let picked=null,point;
  for(const s of ro.spots){
    if(!s.hitBox)continue;
    const p=line.intersectBox(s.hitBox,point??=s.hitBox.min.clone());
    if(!p)continue;
    const dist=line.origin.distanceTo(p);
    if(dist>=limit||ro.walls&&segmentLimit(p.x,p.z,ro.walls,0,line.origin.x,line.origin.z)<=1)continue;
    limit=dist;picked=s;
  }
  return picked;
}
function tap(e){if(!ro)return;if(freeCam?.action){fire(freeCam.action);return;}const r=cv.getBoundingClientRect();
  ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);
  const hit=ray.intersectObjects(ro.floors,false)[0];
  const prop=pickProp(ray.ray,hit?.distance??Infinity);
  if(prop){
    if(freeCam?.focus===prop){fire(prop);return;}
    resume();
    const cam=cur.cams?.find(c=>c.walk===prop.id);
    if(cam)setCam(cam.id);
    else if(Math.hypot(av.x-prop.x,av.z-prop.z)<reach(prop)){stopWalk();fire(prop);}
    else walkTo(prop.x,prop.z,prop);
    return;
  }
  if(!hit)return;resume();
  const s=nearest(hit.point.x,hit.point.z,false);
  // 멀리 있는 것을 누르면 그 앞까지 걸어가고, 가까이 있으면 바로 살펴본다
  if(s&&Math.hypot(av.x-s.x,av.z-s.z)<reach(s)){stopWalk();fire(s);return;}
  walkTo(s?s.x:hit.point.x,s?s.z:hit.point.z,s);}
function thirdCam(base=cur.level?.(av.x,av.z,true)??0){const b=cur.bounds,H=cur.h||2.6;
  const ox=Math.sin(camYaw)*Math.cos(camPitch)*camDist,oz=Math.cos(camYaw)*Math.cos(camPitch)*camDist,oy=Math.sin(camPitch)*camDist;
  let k=1;const m=0.12;
  if(ox<0&&av.x+ox<b.x0+m)k=Math.min(k,(b.x0+m-av.x)/ox);if(ox>0&&av.x+ox>b.x1-m)k=Math.min(k,(b.x1-m-av.x)/ox);
  if(oz<0&&av.z+oz<b.z0+m)k=Math.min(k,(b.z0+m-av.z)/oz);if(oz>0&&av.z+oz>b.z1-m)k=Math.min(k,(b.z1-m-av.z)/oz);
  k=Math.max(0,Math.min(1,k));
  const eye=Math.max(.9,Math.min(H-.15,(cur.first?1.96:1.6)+oy*k));
  let target=Math.max(.6,1.45-Math.sin(camPitch)*1.6);
  if(cur.first){
    // Entrance walls shorten the boom. Frame the shoes with a small margin at
    // neutral pitch, fading out the correction as the player looks around.
    const range=Math.max(1.48,Math.cos(camPitch)*camDist*k);
    const down=Math.atan2(eye,range)-Math.atan(.87*Math.tan(camera.fov*Math.PI/360));
    const floorTarget=eye-(range+2.4)*Math.tan(down);
    target+=Math.min(0,floorTarget-target)*Math.max(0,1-Math.abs(camPitch-.03)*2.4);
  }
  chase.pos.set(av.x+ox*k,base+eye,av.z+oz*k);
  chase.look.set(av.x-Math.sin(camYaw)*2.4,base+target,av.z-Math.cos(camYaw)*2.4);
  return chase;}
function setCam(id){const c=(cur.cams||[]).find(x=>x.id===id);if(!c)return;
  if(c.walk){
    const spot=ro.spots.find(s=>s.id===c.walk);if(!spot)return;
    $("rmCams").classList.remove("expanded");resume();
    if(Math.hypot(av.x-spot.x,av.z-spot.z)<.32){stopWalk();fire(spot);return;}
    // Arrive facing the activity. Never trigger a timed action or leave the
    // building just because a navigation button was pressed.
    walkTo(spot.x,spot.z,{...spot,guide:c,fn(){
      if(av.aim)av.yaw=(c.yaw??0)+Math.PI;
      hintT=0;return false;
    }});
    if(waitSpot?.guide){
      av.aim=c;hintT=0;
      $("rmNote").classList.remove("show");
      // Adjacent controls usually share a counter. Sidestep along it
      // instead of looking away and immediately turning back.
      av.sidestep=!route.length&&Math.hypot(spot.x-av.x,spot.z-av.z)<3.6&&
        Math.cos((c.yaw??0)-camYaw)>.76;
    }
    return;
  }
  if(c.use){$("rmCams").classList.remove("expanded");API.use(c.use);return;}
  const TH=window.THREE;
  stopWalk();dropView();
  // Keep keyboard and touch on the object in this close-up, even when
  // the walker is standing next to another activity.
  const target=c.viewSpot?.(ro.visitData);
  const focus=target?ro.spots.find(s=>s.id===target):null;
  freeCam={id,focus,pos:new TH.Vector3(...c.pos),look:new TH.Vector3(...c.look)};
  header();camera.position.copy(freeCam.pos);camera.lookAt(freeCam.look);
  updateUse(focus);note("🎥 "+tr(c.n),1800);}
API.setCam=setCam;

// Keep collision steps at most 13 cm even on slow phones. Simulate only
// the walker at this rate, never repeat a render, NPC update or room timer.
function walkStep(dt){
  let ix=stick.x,iz=stick.z;if(keys.w||keys.arrowup)iz++;if(keys.s||keys.arrowdown)iz--;if(keys.a||keys.arrowleft)ix--;if(keys.d||keys.arrowright)ix++;
  let vx=0,vz=0;
  if(ix||iz){resume();stopWalk();const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw);vx=fx*iz-fz*ix;vz=fz*iz+fx*ix;}
  else while(av.tx!=null){
    const dx=av.tx-av.x,dz=av.tz-av.z,d=Math.hypot(dx,dz);
    if(d>=.02){vx=dx/d;vz=dz/d;break;}
    av.x=av.tx;av.z=av.tz;nextStep();if(!ro)return;
  }
  const vl=Math.hypot(vx,vz);let moving=vl>.01;
  if(moving){vx/=vl;vz/=vl;
    const step=Math.min(2.6*dt*Math.min(1,vl),av.tx==null?Infinity:Math.hypot(av.x-av.tx,av.z-av.tz));
    const x=av.x,z=av.z,nx=x+vx*step,nz=z+vz*step;
    if(av.tx!=null&&!blocked(nx,nz)){av.x=nx;av.z=nz;}
    else{
      if(nx!==x&&!blocked(nx,z))av.x=nx;
      if(nz!==z&&!blocked(av.x,nz))av.z=nz;
    }
    if(av.x===x&&av.z===z){if(step!==0)stopWalk();moving=false;}
    else{
      // Face the actual slide along a wall rather than the blocked input.
      av.yaw=Math.atan2(av.x-x,av.z-z);av.bob+=Math.hypot(av.x-x,av.z-z)*3.86;
    }
  }
  return moving;
}
// Take the shortest arc, including across the +/- pi boundary. Limit
// large turns in radians per second and ease into the last few degrees.
function turnBy(angle,dt,limit,gain){
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
  if(Math.abs(delta)<.001&&Math.abs(delta)<=limit*dt)return delta;
  return Math.max(-limit*dt,Math.min(limit*dt,delta*(-Math.expm1(-gain*dt))));
}
function guideView(dt){
  const dest=av.aim;
  if(!dest||dragging)return;
  const arrived=av.tx==null;
  let yaw=dest.yaw??0,pitch=dest.pitch??0;
  if(!arrived){
    const focus=dest.focus;
    const dx=av.tx-av.x,dz=av.tz-av.z,d=Math.hypot(dx,dz);
    const lastLeg=route.length===1?Math.hypot(route[0].x-av.tx,route[0].z-av.tz):0;
    const approaching=route.length<=1&&d+lastLeg<=1.85;
    if(focus&&Math.hypot(waitSpot.x-av.x,waitSpot.z-av.z)<=(focus.within??Infinity)){
      yaw=Math.atan2(av.x-focus.x,av.z-focus.z);
      pitch=Math.atan2((cur.level?.(av.x,av.z,true)??0)+1.56-focus.y,Math.hypot(av.x-focus.x,av.z-focus.z));
    }else if(!av.sidestep&&!approaching){
      // Look a short distance along the next leg before reaching the
      // corner. This changes the view only, never the collision path.
      let x=dx,z=dz;
      if(route.length&&d<1.25){
        const next=route[route.length-1],nx=next.x-av.tx,nz=next.z-av.tz;
        const f=Math.min(1,(1.25-d)/Math.max(.001,Math.hypot(nx,nz)));
        x+=nx*f;z+=nz*f;
      }
      yaw=Math.atan2(-x,-z);pitch=.09;
      if(cur.level){
        const rise=cur.level(av.x-3*Math.sin(yaw),av.z-3*Math.cos(yaw),true)-cur.level(av.x,av.z,true);
        pitch-=Math.atan2(rise,3);
      }
    }
  }
  camYaw+=turnBy(yaw-camYaw,dt,5,10);
  camPitch+=turnBy(pitch-camPitch,dt,3,10);
  if(arrived&&Math.cos(yaw-camYaw)>.99999999&&Math.abs(pitch-camPitch)<.0001)av.aim=null;
}
function advanceWalk(seconds){
  const count=Math.max(1,Math.ceil(seconds/.05));
  let moving=false;
  for(let i=0;i<count;i++){
    const room=ro;
    moving=walkStep(seconds/count);
    // Arrival can inspect an object, transfer floors or exit synchronously.
    if(ro!==room)break;
    const dt=moving?seconds/count:(count-i)*seconds/count;
    guideView(dt);
    if(av.bodyYaw!==av.yaw){
      av.bodyYaw+=turnBy(av.yaw-av.bodyYaw,dt,8,15);
      if(Math.cos(av.yaw-av.bodyYaw)>.99999999)av.bodyYaw=av.yaw;
    }
    if(!moving)break;
  }
  return moving;
}
function tick(now){if(!openFlag)return;rafId=requestAnimationFrame(tick);if(document.hidden){lastT=now;return;}
  const elapsed=Math.max(0,(now-lastT)/1000),dt=Math.min(.05,elapsed);lastT=now;animT+=dt;
  // Discard the backlog after a stall. At 8 fps and up a second of
  // uninterrupted input covers the same distance as at 60 fps.
  const walkTime=Math.min(.125,elapsed);
  const moving=advanceWalk(walkTime);
  if(!ro)return;
  if(freeCam?.draw){
    freeCam.draw(dt);
    return;
  }
  // Feet rest on individual stair treads. The camera follows the slope
  // continuously to avoid jolting on each riser. Flat rooms have no level.
  const feet=cur.level?.(av.x,av.z)??0,base=cur.level?.(av.x,av.z,true)??0;
  if(freeCam?.track)freeCam.track(Math.min(.25,elapsed),camera);
  else if(freeCam){camera.position.lerp(freeCam.pos,Math.min(1,dt*6));camera.lookAt(freeCam.look);}
  else if(viewMode==="first"){camera.position.set(av.x,base+1.56,av.z);const ch=Math.cos(camPitch);
    camera.lookAt(av.x-Math.sin(camYaw)*ch*6,base+1.56-Math.sin(camPitch)*6,av.z-Math.cos(camYaw)*ch*6);}
  else{
    const c=thirdCam(base),p=camera.position;
    p.lerp(c.pos,1-Math.exp(-11*walkTime));
    if(ro.walls){
      const k=segmentLimit(p.x,p.z,ro.walls,.16);
      if(k<=1){
        p.x=av.x+(p.x-av.x)*k;p.z=av.z+(p.z-av.z)*k;
        p.y=base+1.56+(p.y-base-1.56)*k;
      }
    }
    if(cur.level)p.y=Math.max(p.y,cur.level(p.x,p.z,true)+.55);
    camera.lookAt(c.look);
  }
  const showing=viewMode!=="first"&&!freeCam&&Math.hypot(camera.position.x-av.x,camera.position.z-av.z)>.75;
  if(viewMode!=="first"&&!freeCam)prepareActor(ro);
  if(showing&&cur.batch&&!ro.shade)ro.shade=contactShade(ro);
  if(ro.shade){ro.shade.visible=showing;ro.shade.position.set(av.x,feet+.009,av.z);}
  if(ro.actor){
    ro.actor.pose(av.x,av.z,av.bodyYaw,moving,showing,walkTime);
    if(cur.level&&showing)ro.actor.obj.position.y=feet;
  }
  const a=ro.avatar;a.grp.visible=showing&&!ro.actor;
  a.grp.position.set(av.x,feet+(moving?Math.abs(Math.sin(av.bob))*0.035:0),av.z);a.grp.rotation.y=av.bodyYaw;
  const sw=moving?Math.sin(av.bob)*0.45:0;a.legL.rotation.x=sw;a.legR.rotation.x=-sw;a.armL.rotation.x=-sw*0.7;a.armR.rotation.x=sw*0.7;
  hostStep(ro,dt);
  if(ro.dyn)window.RoomLook.frame(ro,av.x,feet,av.z);
  for(const fn of ro.anims)fn(animT,dt);
  // 가까운 것 안내 단추는 0.2초마다만 고친다
  if(freeCam?.track){
    if(freeCam.label!==freeCam.action.n){freeCam.label=freeCam.action.n;updateUse(freeCam.action);}
  }else if((hintT-=dt)<=0){hintT=0.2;updateUse(freeCam?freeCam.focus:nearest(av.x,av.z,true));}
  renderer.render(ro.scene,camera);
  if(ro.snapshot){
    const draw=ro.snapshot;ro.snapshot=null;
    try{draw(cv);}catch(e){console.warn("[rooms] snapshot",e);}
  }
}
function updateUse(s){
    const u=$("rmUse"),stop=$("rmStop"),guide=waitSpot?.guide;
    if(guide){
      const text=(showStick?"":"E  ")+tr(L("멈추기","Stop"))+"  /  "+tr(guide.n);
      if(stop.textContent!==text)stop.textContent=text;
      stop.hidden=false;u.hidden=true;return;
    }
    stop.hidden=true;
    if(u){const t=s?(showStick?"":"E  ")+tr(s.n):"";if(u.textContent!==t)u.textContent=t;u.hidden=!s;}}

API.input=e=>{
  if(e.key==="Tab"){
    if(e.type==="keydown"){
      const items=[cv,...Array.from(ov.querySelectorAll("button")).filter(b=>b.offsetWidth&&!b.disabled)];
      const i=items.indexOf(document.activeElement);
      e.preventDefault();items[(i+(e.shiftKey?-1:1)+items.length)%items.length].focus({preventScroll:true});
    }
    return;
  }
  (e.type==="keydown"?kd:ku)?.(e);
};
function bind(){if(kd)return;
  const key=e=>/^Key[A-Z]$/.test(e.code)&&/^[\u3131-\u318e\uac00-\ud7a3]$/.test(e.key)?e.code.slice(3).toLowerCase():(e.key||"").toLowerCase();
  kd=e=>{if(!openFlag)return;const k=key(e),number=/^[1-8]$/.test(k);
    if(number||["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","e","v","escape"," "].includes(k)){e.preventDefault();e.stopImmediatePropagation();}
    if(k==="escape"){close();return;}if(k==="e"||k===" "){if(!e.repeat)useNear();return;}
    if(k==="v"){if(!e.repeat)$("rmView").onclick();return;}
    if(number){const c=(cur.cams||[])[+k-1];if(c&&!e.repeat)setCam(c.id);return;}
    keys[k]=true;};
  ku=e=>{keys[key(e)]=false;};rs=()=>resize();
  if(!window.IndoorAccess){addEventListener("keydown",kd,true);addEventListener("keyup",ku,true);}
  addEventListener("resize",rs);addEventListener("blur",releaseInput);addEventListener("visibilitychange",cancelOnHide);}
function unbind(){if(kd)removeEventListener("keydown",kd,true);if(ku)removeEventListener("keyup",ku,true);if(rs)removeEventListener("resize",rs);kd=ku=rs=null;removeEventListener("blur",releaseInput);removeEventListener("visibilitychange",cancelOnHide);releaseInput();}

/* ───────── 열기, 닫기 ───────── */
// 방을 보이기 전에 다 해 둔다: 부품과 구운 빛 받기, 방 만들기(8ms 씩 끊어서), 결 올리기, 셰이더 컴파일. 그동안 지금 화면은 계속 움직인다
const breathe=()=>new Promise(k=>setTimeout(k,0));
// 통로나 계단 입구를 위해 한 번만 만든 정의는 방 목록에 없다.
// 다음 요청이 함께 쓰는 일반 입구나 이미 방문한 방은 놓지 않는다.
API.discard=def=>{
  const p=def?._pre;
  if(p?.room&&!p.used&&p.room.def===def&&DEFS[def.id]!==def)dispose(p.room);
};
const preparing=new WeakMap();
const entering=new WeakMap();
let retryId,retryNote;
let preparingCount=0;
API.prepare=async def=>{
  if(!def||def.link||!window.THREE||!window.RoomLook||def._pre&&!def._pre.used)return def;
  // 같은 입구를 거듭 눌러도 준비 중인 방은 하나만 만든다.
  const active=preparing.get(def);if(active)return active;
  const job=prepareRoom(def);preparing.set(def,job);preparingCount++;
  try{return await job;}finally{
    preparing.delete(def);preparingCount--;
    // 준비 도중 나갔거나 입장이 취소되면 마지막 요청이 끝난 뒤 다시 정리한다.
    if(!preparingCount&&!openFlag&&renderer&&!window.RoomPreview)retire();
  }
};
async function prepareRoom(def){
  overlay();ensureRenderer();const low=LOW(),pre=await window.RoomLook.prepare(def,renderer,low),steps=assemble(def,pre);
  for(let t=performance.now();;){const s=steps.next();if(s.done){pre.room=s.value;break;}if(performance.now()-t>8){await breathe();t=performance.now();}}
  const r=pre.room;
  try{
    await r.ready;await window.RoomLook.reflect(r,renderer,def);
    const seen=new Set();r.scene.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k of ["map","normalMap","roughnessMap","emissiveMap","alphaMap"]){const t=m[k];if(t?.image&&!seen.has(t))seen.add(t);}});
    for(const t of seen){renderer.initTexture(t);await breathe();}
    if(renderer.compileAsync)await renderer.compileAsync(r.scene,camera);
  }catch(e){console.warn("[rooms] 준비",e);}
  waitingRooms.add(r);def._pre=pre;return def;}
function open(id){return visit(DEFS[id],null);}
function visit(def,building){if(!def)return false;
  if(def.link){try{def.open();}catch(e){console.warn("Rooms link",e);}return true;}
  if(!window.THREE){K.toast(L("3D 엔진이 준비 중이에요","3D engine is loading"));return false;}
  overlay();ensureRenderer();
  // A failed builder must leave the existing view and campus controls intact.
  const pre=def._pre;
  if((!pre?.room||pre.used)&&def.kits?.length&&window.RoomLook){
    const from=ro;
    if(entering.get(def)===from)return true;
    entering.set(def,from);
    if(retryId!=null){window.Notify?.dismiss?.(retryId);retryId=null;}
    if(retryNote&&$("rmNote")?.textContent===retryNote)$("rmNote").classList.remove("show");
    retryNote="";
    let label;
    const timer=setTimeout(()=>{
      if(ro!==from||$("rmWait"))return;
      label=document.createElement("div");label.id="rmWait";label.setAttribute("role","status");
      label.textContent=tr(L("실내를 준비하고 있어요","Preparing the room"));
      (from?ov:document.body).appendChild(label);
    },500);
    API.prepare(def).finally(()=>{
      clearTimeout(timer);label?.remove();
      if(entering.get(def)===from)entering.delete(def);
    }).then(()=>{if(ro===from)visit(def,building);}).catch(e=>{
      console.warn("[rooms] 준비",e);
      if(ro!==from)return;
      const msg=L("실내를 불러오지 못했어요. 다시 눌러 주세요.","Could not load this room. Tap to retry.");
      if(from){note(msg);retryNote=tr(msg);}
      else if(window.Notify?.push)retryId=window.Notify.push({title:tr(msg),priority:2,icon:"⚠️",silent:true});
      else K.toast(msg);
    });
    return true;
  }
  let next;if(pre?.room&&!pre.used){pre.used=true;next=pre.room;waitingRooms.delete(next);}else next=build(def);
  if(ro){T(()=>cur.onClose&&cur.onClose(true));dispose(ro);}
  else{host=building;const g=window.__g;g?.clearWalkKeys?.();if(g?.P){g.P.mt=null;g.P.route=[];if(g.joy)g.joy.on=false;}}
  $("rmWait")?.remove();
  releaseInput();cur=def;ro=next;viewMode=def.first?"first":"third";animT=0;
  const sp=def.spawn||{x:0,z:0,yaw:0};av.x=sp.x;av.z=sp.z;av.yaw=sp.yaw||0;av.tx=av.tz=null;
  dropView();camYaw=sp.cam==null?(sp.yaw||0)+Math.PI:sp.cam;camPitch=sp.pitch??def.pitch??.2;camDist=def.camDist??2.2;
  if(def.first)av.yaw=camYaw+Math.PI;
  av.bodyYaw=av.yaw;
  ov.hidden=false;openFlag=true;window.__indoor=true;resize();header();
  const c=thirdCam();camera.position.copy(c.pos);camera.lookAt(c.look);
  bind();lastT=performance.now();hintT=0;if(!rafId)rafId=requestAnimationFrame(tick);
  $("rmNote").classList.remove("show");$("rmUse").hidden=true;$("rmStop").hidden=true;
  cv.focus?.({preventScroll:true});
  if(!def.first)note(`${tr(def.n)}. ${tr(def.sub||"")}`,3600);
  else if(showStick)note(stickHint(),2300);
  T(()=>def.onOpen&&def.onOpen());return true;}
function close(menu=false,door){if(!openFlag)return;$("rmWait")?.remove();openFlag=false;window.__indoor=false;
  if(rafId){cancelAnimationFrame(rafId);rafId=0;}unbind();if(ov)ov.hidden=true;
  const d=cur;dropView();dispose(ro);ro=null;cur=null;if(d?._pre?.used)d._pre=null;/* 만들 때 쓴 것(렌더러까지)을 붙들지 않는다 */if(renderer)renderer.renderLists&&renderer.renderLists.dispose();if(!window.RoomPreview)retire();
  clearTimeout(noteTimer);const b=host;host=null;const g=window.__g;
  if(b&&g?.P.inside===b){if(menu===true)g.renderBuildingCard(b);else g.exitBuilding(door);}
  K.snd("click");T(()=>d&&d.onClose&&d.onClose(false));
  window.RoomPreview?.leave();
}
API.visit=visit;API.open=open;API.close=close;API.isOpen=()=>openFlag;
// 점검용: 시작 자리가 막혔는지, 다가갈 수 없는 둘러볼 곳이 있는지
API.check=()=>{if(!ro)return null;
  const pending=ro.spots.slice();
  const grid=scanFloor(cur.spawn||{x:0,z:0},(i,x,z)=>{
    for(let j=pending.length-1;j>=0;j--){
      const s=pending[j];
      if((s.x-x)**2+(s.z-z)**2<reach(s)**2)pending.splice(j,1);
    }
    return !pending.length;
  });
  return {spawnBlocked:!grid,unreachable:pending.map(s=>s.id),colliders:ro.colliders.length};};
API.live=()=>ro;// 점검과 빛 굽기(tools/room-bake)용: 지금 방의 속
API.state=()=>({open:openFlag,room:cur&&cur.id,view:viewMode,avatar:{x:av.x,z:av.z},spots:ro?ro.spots.map(s=>s.id):[],meshes:ro?ro.scene.children.length:0,saved:ro?.saved||0,calls:freeCam?.canvas?0:renderer?.info?.render.calls||0,actor:!!ro?.actor,resident:!!ro?.person?.actor});

/* ───────── 입구: 문 앞 표지판, 건물 카드, 실내 공간 목록 ───────── */
let G=null;
function wire(def){if(!G||def._wired)return;def._wired=1;
  if(!def.dong||def.link||def.hidden||def.batch)return;
  try{const b=G.BYDONG.get(String(def.dong));if(!b)return;
    const dn=T(()=>G.NODES[b.door],null),bx=dn?dn[0]:b.c[0],bz=dn?dn[1]:b.c[1];
    const sp=T(()=>G.freeSpot(bx+2,bz+2,b.c[0],b.c[1]),[bx+2,bz+2]);def.signPos={x:sp[0],z:sp[1]};
    const marker=K.sign(sp[0],sp[1],def.sign||[def.n,def.sub||""],{bg:"#3a2418",fg:"#ffd9a0"});
    // A surveyed sign site depends on the original approach. Leave the
    // entrance at sp, even if the road finishes grading after registration.
    const site=def.signSite,roads=window.Roads;
    if(site&&marker&&roads&&!roads.off&&Math.hypot(sp[0]-site.from[0],sp[1]-site.from[1])<.05){
      roads.whenReady?.(()=>{
        const {x,z,ry}=site,y=roads.groundHeight?.(x,z);
        if(!Number.isFinite(y)||roads.isRoad?.(x,z)||G.buildingAt?.(x,z,.35))return;
        marker.position.set(x,y-.015,z);
        marker.rotation.y=ry;
        def.signPos={x,z};
      });
    }
    K.spot(()=>!openFlag&&!G.P.inside&&!G.P.riding&&Math.hypot(G.P.x-sp[0],G.P.z-sp[1])<5.5,()=>open(def.id),()=>def.enter||L("{s} 들어가기","Enter {s}",def.n));
  }catch(e){console.warn("Rooms wire",e);}}
function register(id,def){def.id=id;DEFS[id]=def;wire(def);return def;}
function link(id,def){def.id=id;def.link=true;DEFS[id]=def;return def;}
API.register=register;API.link=link;
function list(){const ds=Object.values(DEFS).filter(d=>!d.hidden&&!d.batch);
  K.card(L("🚪 실내 공간","🚪 Indoor spaces"),L("직접 걸어 보는 3D 캠퍼스","Explore campus interiors on foot"),
    `<p class="note">${E(tr(L("여기서 미리 둘러보거나 건물 앞에서 E를 누르고 3D 둘러보기를 선택하세요. 실내 배치는 게임용으로 재구성했어요.","Preview a room here, or press E outside a building and choose Explore in 3D. Interiors are designed for the game.")))}</p>`);
  window.IndoorAccess?.picks(G);
  ds.forEach((d,i)=>K.act(`${d.icon||"🚪"} ${d.n}`,()=>{T(()=>G.closeCard());open(d.id);},i===0));}
API.list=list;

if(window.RoomPreview){API.ready=true;return;}
K.ready(g=>{G=g;
  for(const d of Object.values(DEFS))wire(d);
  const X=K.X();
  if(X&&!X._rooms){X._rooms=1;const bb=X.bcard;
    X.bcard=(b,...a)=>{const res=bb?bb(b,...a):undefined;
      try{const dg=b&&String(b.dong||"");for(const d of Object.values(DEFS))if(!d.link&&!d.hidden&&!d.batch&&dg&&String(d.dong)===dg)
        K.act(`${d.icon||"🚪"} `+(d.enter||L("{s} 들어가기","Enter {s}",d.n)),()=>{G.closeCard();open(d.id);});}catch(_){}
      return res;};}
  // 138동 SNUPI 연구실은 snupi-lab.js가 따로 만든 실내라 목록에만 올린다(나중에 읽혀도 되게 열 때 찾는다)
  if(!DEFS.snupi512)link("snupi512",{icon:"🤖",dong:"138",n:L("138동 SNUPI 연구실 512호","Bldg 138 SNUPI Lab Rm 512"),sub:L("5층 연구실과 6층 민상렬 홀","5F lab and 6F Min Sang-ryul Hall"),
    open:()=>{if(window.SnupiLab&&SnupiLab.open)SnupiLab.open("512");else K.toast(L("연구실을 불러오는 중이에요. 잠시 뒤에 다시 눌러 주세요","The lab is still loading. Try again in a moment"));}});
  K.entry("rooms",{icon:"🚪",label:L("실내 공간","Indoor spaces"),sub:L("중앙도서관, 학생회관, 강의실과 동아리방","Library, cafeteria, lecture halls and club rooms"),fn:list,badge:()=>"3D"});
  API.ready=true;console.log("[ROOMS] ready");
});
})();
