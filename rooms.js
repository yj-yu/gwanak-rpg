/* 작은 실내 공간 엔진 (rooms.js) — window.Rooms
   동방, 연구실 같은 작은 방은 캠퍼스 지도에 넣지 않고 방마다 따로 떨어진 3D 공간으로 만든다(사용자 결정 2026-12-11).
   이유: 캠퍼스 장면에 그리기 호출과 충돌 계산을 보태지 않고, 들어갈 때만 만들었다가 나오면 지워서 메모리가 남지 않는다.
   방 하나는 "자료 + build(c) 함수"로 등록한다. 엔진이 화면, 걷기, 충돌, 카메라, 둘러보기(E), 입구(건물 카드, 문 앞 표지판, 실내 공간 목록)를 맡는다.

   등록: Rooms.register(id,{n,sub,icon,dong,floor,bounds:{x0,x1,z0,z1},h,spawn:{x,z,yaw},cams:[{id,n,pos,look}],build(c),onOpen(),onClose()})
     build(c)가 받는 도구: c.TH, c.scene, c.low, c.mat(색,거칠기,추가), c.tex(w,h,그리기,반복), c.box/cyl/panel(…,x,y,z,{ry,to,cast}), c.group,
       c.solid(x0,x1,z0,z1) 못 지나가는 곳, c.spot({id,x,z,r,n,d,fn}) 둘러볼 곳(fn이 글을 돌려주면 그 글을 띄움), c.anim(fn(t,dt)), c.shell({floor,wall,ceil,lights})
   다른 모듈이 만든 실내(138동 snupi-lab.js)는 Rooms.link(id,{n,sub,icon,dong,open})로 목록에만 올린다.
   열려 있는 동안 window.__indoor=true (index.html 본 장면 그리기를 쉰다). 쉬는 틈 로드(idle-mods.js), ?rooms=0 끄기.
   API: window.Rooms = {ready, off, defs, register, link, open, close, isOpen, state, use(spotId), note, list} */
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
const LOW=()=>MOB||T(()=>window.GFX.tier==="low",false);

const DEFS=API.defs;
let ov=null,cv=null,renderer=null,camera=null,ray=null,ndc=null;
let cur=null,ro=null,openFlag=false,viewMode="third",freeCam=null;
let rafId=0,lastT=0,animT=0,hintT=0,noteTimer=0;
let camYaw=0.3,camPitch=0.12,camDist=2.6;
const av={x:0,z:0,yaw:0,tx:null,tz:null,bob:0};
let keys={},dragging=false,dragMoved=false,lx=0,ly=0,kd=null,ku=null,rs=null;

/* ───────── 방 만들기 도구 ───────── */
function build(def){
  const TH=window.THREE,scene=new TH.Scene();scene.background=new TH.Color(def.bg||0x14161b);
  const r={def,scene,colliders:[],spots:[],anims:[],floors:[]},low=LOW(),mats=new Map();
  const c={TH,scene,low,def,
    mat(col,rough,extra){const k=extra&&extra.map?null:col+"|"+rough+"|"+(extra?JSON.stringify(extra):"");let m=k&&mats.get(k);
      if(!m){m=new TH.MeshStandardMaterial(Object.assign({color:col,roughness:rough==null?0.82:rough},extra||{}));if(k)mats.set(k,m);}return m;},
    tex(w,h,draw,rx,ry){const cn=document.createElement("canvas");cn.width=w;cn.height=h;draw(cn.getContext("2d"),w,h);
      const t=new TH.CanvasTexture(cn);t.colorSpace=TH.SRGBColorSpace||t.colorSpace;
      if(rx){t.wrapS=t.wrapT=TH.RepeatWrapping;t.repeat.set(rx,ry||rx);}return t;},
    add(m,x,y,z,o){o=o||{};m.position.set(x,y,z);if(o.ry)m.rotation.y=o.ry;if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;
      if(m.isMesh){m.castShadow=o.cast!==false&&!low;m.receiveShadow=!low;}(o.to||scene).add(m);return m;},
    box(w,h,d,m,x,y,z,o){return c.add(new TH.Mesh(new TH.BoxGeometry(w,h,d),m),x,y,z,o);},
    cyl(rt,rb,h,m,x,y,z,o){return c.add(new TH.Mesh(new TH.CylinderGeometry(rt,rb,h,(o&&o.seg)||(low?10:18)),m),x,y,z,o);},
    panel(w,h,m,x,y,z,o){return c.add(new TH.Mesh(new TH.PlaneGeometry(w,h),m),x,y,z,Object.assign({cast:false},o));},
    group(x,y,z,ry,to){const g=new TH.Group();g.position.set(x||0,y||0,z||0);g.rotation.y=ry||0;(to||scene).add(g);return g;},
    solid(x0,x1,z0,z1){r.colliders.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1)});},
    spot(o){o=Object.assign({r:1.1},o);r.spots.push(o);return o;},
    anim(fn){r.anims.push(fn);},
    // 바닥, 네 벽, 천장, 천장 등. floor/wall/ceil은 색(숫자)이나 재질
    shell(o){o=o||{};const b=def.bounds,W=b.x1-b.x0,D=b.z1-b.z0,H=def.h||2.6,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
      const M=v=>v&&v.isMaterial?v:c.mat(v==null?0x8a8f96:v,0.9);
      const fl=c.panel(W,D,M(o.floor),cx,0,cz,{rx:-Math.PI/2});fl.name="floor";r.floors.push(fl);
      const wm=M(o.wall);
      c.panel(W,H,wm,cx,H/2,b.z0);c.panel(W,H,wm,cx,H/2,b.z1,{ry:Math.PI});
      c.panel(D,H,wm,b.x0,H/2,cz,{ry:Math.PI/2});c.panel(D,H,wm,b.x1,H/2,cz,{ry:-Math.PI/2});
      c.panel(W,D,M(o.ceil==null?0xd9d6cf:o.ceil),cx,H,cz,{rx:Math.PI/2});
      scene.add(new TH.HemisphereLight(o.sky||0xfff4e6,o.ground||0x9a8d80,o.amb==null?1.0:o.amb));
      const lamp=c.mat(0xfffbef,0.4,{emissive:0xfff2cf,emissiveIntensity:1.4});
      (o.lights||[[cx,cz]]).forEach((l,i)=>{c.box(1.1,0.05,0.22,lamp,l[0],H-0.03,l[1],{cast:false});
        const p=new TH.PointLight(l[2]||0xfff1dc,l[3]||0.7,10,1.5);p.position.set(l[0],H-0.3,l[1]);
        if(i===0&&!low){p.castShadow=true;p.shadow.mapSize.set(512,512);p.shadow.bias=-0.004;}scene.add(p);});}
  };
  def.build(c);
  r.avatar=buildAvatar(TH,low);scene.add(r.avatar.grp);
  return r;
}
function dispose(r){if(!r)return;const seen=new Set();
  r.scene.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose();}
    const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
    for(const m of ms){if(seen.has(m))continue;seen.add(m);if(m.map)m.map.dispose();if(m.emissiveMap)m.emissiveMap.dispose();m.dispose();}
    if(o.shadow&&o.shadow.map)o.shadow.map.dispose();});}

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
#rooms-ov{position:fixed;inset:0;z-index:120;background:#101216;overflow:hidden;user-select:none;font-family:inherit}
#rooms-cv{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.rm-top{position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;pointer-events:none}
.rm-pill{pointer-events:auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 11px;border-radius:14px;background:rgba(16,18,24,.8);backdrop-filter:blur(10px);color:#f3f5f8;border:1px solid rgba(255,255,255,.16);box-shadow:0 8px 28px rgba(0,0,0,.35);font-size:12.5px}
.rm-pill b{font-size:13.5px}
.rm-pill button{font:inherit;font-size:12px;font-weight:600;padding:5px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#f3f5f8;cursor:pointer}
.rm-pill button:hover{background:rgba(255,255,255,.18)}
.rm-pill button.exit{background:#e9776b;color:#fff;border-color:#e9776b}
.rm-sub{font-size:11.5px;color:#cbd5e1}
.rm-bot{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:7px;width:max-content;max-width:95vw;pointer-events:none}
.rm-note{padding:8px 14px;border-radius:12px;background:rgba(16,18,24,.86);color:#fef3c7;border:1px solid rgba(254,243,199,.28);font-size:13px;max-width:min(520px,92vw);text-align:center;line-height:1.5;opacity:0;transition:opacity .25s}
.rm-note.show{opacity:1}
.rm-use{pointer-events:auto;font:inherit;font-size:13px;font-weight:700;padding:8px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:#f2b84b;color:#221a08;cursor:pointer}
.rm-use[hidden]{display:none}`;document.head.appendChild(s);}

function note(msg,ms){const el=$("rmNote");if(!el||!msg)return;el.textContent=tr(msg);el.classList.add("show");
  clearTimeout(noteTimer);noteTimer=setTimeout(()=>el.classList.remove("show"),ms||4200);}
API.note=note;

function header(){if(!ov||!cur)return;
  $("rmTitle").textContent=`${cur.icon||"🚪"} ${tr(cur.n)}`;$("rmSub").textContent=tr(cur.sub||"");
  $("rmView").textContent=viewMode==="first"?tr(L("👁️ 1인칭","👁️ 1st person")):tr(L("🚶 3인칭","🚶 3rd person"));
  const w=$("rmCams");w.innerHTML=(cur.cams||[]).map((c,i)=>`<button type="button" data-cam="${E(c.id)}">[${i+1}] ${E(tr(c.n))}</button>`).join("");
  w.querySelectorAll("[data-cam]").forEach(b=>b.onclick=()=>setCam(b.dataset.cam));}

function overlay(){if(ov)return;css();
  ov=document.createElement("div");ov.id="rooms-ov";ov.hidden=true;
  ov.innerHTML=`<canvas id="rooms-cv"></canvas>
<div class="rm-top"><div class="rm-pill"><b id="rmTitle"></b><span class="rm-sub" id="rmSub"></span></div>
<div class="rm-pill"><button type="button" id="rmView"></button><button type="button" class="exit" id="rmExit">🚪 ${E(tr(L("나가기","Exit")))}</button></div></div>
<div class="rm-bot"><div class="rm-note" id="rmNote"></div><button type="button" class="rm-use" id="rmUse" hidden></button>
<div class="rm-pill"><span id="rmCams" style="display:flex;gap:5px;flex-wrap:wrap"></span><span class="rm-sub">${E(tr(MOB?L("바닥을 눌러 걷기, 끌어서 둘러보기","Tap the floor to walk, drag to look around"):L("WASD 걷기, 끌어서 둘러보기, E 살펴보기, Esc 나가기","WASD walk, drag to look, E inspect, Esc exit")))}</span></div></div>`;
  document.body.appendChild(ov);cv=$("rooms-cv");
  $("rmView").onclick=()=>{viewMode=viewMode==="third"?"first":"third";freeCam=null;header();};
  $("rmExit").onclick=()=>close();
  $("rmUse").onclick=()=>useNear(null);
  cv.addEventListener("pointerdown",e=>{dragging=true;dragMoved=false;lx=e.clientX;ly=e.clientY;try{cv.setPointerCapture(e.pointerId);}catch(_){}});
  cv.addEventListener("pointermove",e=>{if(!dragging)return;const dx=e.clientX-lx,dy=e.clientY-ly;if(Math.hypot(dx,dy)>3)dragMoved=true;
    lx=e.clientX;ly=e.clientY;freeCam=null;camYaw-=dx*0.0065;camPitch=Math.max(-0.3,Math.min(1.0,camPitch+dy*0.005));});
  cv.addEventListener("pointerup",e=>{dragging=false;if(!dragMoved)tap(e);});
  cv.addEventListener("pointercancel",()=>{dragging=false;});
  cv.addEventListener("wheel",e=>{e.preventDefault();freeCam=null;camDist=Math.max(1.4,Math.min(6,camDist+e.deltaY*0.004));},{passive:false});
}
function ensureRenderer(){if(renderer)return;const TH=window.THREE,low=LOW();
  renderer=new TH.WebGLRenderer({canvas:cv,antialias:!low,powerPreference:low?"default":"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,low?1.25:2));
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=TH.PCFSoftShadowMap;
  if(TH.ACESFilmicToneMapping){renderer.toneMapping=TH.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;}
  camera=new TH.PerspectiveCamera(60,16/9,0.08,60);ray=new TH.Raycaster();ndc=new TH.Vector2();}
function resize(){if(!renderer||!ov||ov.hidden)return;const w=window.innerWidth||960,h=window.innerHeight||600;
  renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();}

/* ───────── 걷기, 충돌, 둘러보기 ───────── */
const PAD=0.3;
function blocked(x,z){const b=cur.bounds;if(x<b.x0+PAD||x>b.x1-PAD||z<b.z0+PAD||z>b.z1-PAD)return true;
  for(const c of ro.colliders)if(x>c.x0-0.25&&x<c.x1+0.25&&z>c.z0-0.25&&z<c.z1+0.25)return true;return false;}
function nearest(px,pz,loose){let best=null,bd=99;for(const s of ro.spots){const d=Math.hypot(px-s.x,pz-s.z);if(d<(loose?s.r+0.9:s.r)&&d<bd){bd=d;best=s;}}return best;}
function fire(s){if(!s)return false;K.snd("click");let msg=null;
  try{msg=s.fn?s.fn(s):null;}catch(e){console.warn("Rooms spot",e);}
  if(msg===false)return true;
  note(typeof msg==="string"?msg:(s.d?`${tr(s.n)}: ${tr(s.d)}`:tr(s.n)));return true;}
function useNear(pt){if(!ro)return false;return fire(pt?nearest(pt.x,pt.z,false):nearest(av.x,av.z,true));}
API.use=id=>{if(!ro)return false;return fire(ro.spots.find(s=>s.id===id));};
function tap(e){if(!ro)return;const r=cv.getBoundingClientRect();
  ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);
  const hit=ray.intersectObjects(ro.floors,false)[0];if(!hit)return;freeCam=null;
  const s=nearest(hit.point.x,hit.point.z,false);
  // 멀리 있는 것을 누르면 그 앞까지 걸어가고, 가까이 있으면 바로 살펴본다
  if(s&&Math.hypot(av.x-s.x,av.z-s.z)<s.r+1.2){fire(s);return;}
  const b=cur.bounds;av.tx=Math.max(b.x0+PAD,Math.min(b.x1-PAD,hit.point.x));av.tz=Math.max(b.z0+PAD,Math.min(b.z1-PAD,hit.point.z));}
function thirdCam(){const TH=window.THREE,b=cur.bounds,H=cur.h||2.6;
  const ox=Math.sin(camYaw)*Math.cos(camPitch)*camDist,oz=Math.cos(camYaw)*Math.cos(camPitch)*camDist,oy=Math.sin(camPitch)*camDist;
  let k=1;const m=0.12;
  if(ox<0&&av.x+ox<b.x0+m)k=Math.min(k,(b.x0+m-av.x)/ox);if(ox>0&&av.x+ox>b.x1-m)k=Math.min(k,(b.x1-m-av.x)/ox);
  if(oz<0&&av.z+oz<b.z0+m)k=Math.min(k,(b.z0+m-av.z)/oz);if(oz>0&&av.z+oz>b.z1-m)k=Math.min(k,(b.z1-m-av.z)/oz);
  k=Math.max(0.2,Math.min(1,k));
  return {pos:new TH.Vector3(av.x+ox*k,Math.max(0.9,Math.min(H-0.15,1.6+oy*k)),av.z+oz*k),
    look:new TH.Vector3(av.x-Math.sin(camYaw)*2.4,Math.max(0.6,1.45-Math.sin(camPitch)*1.6),av.z-Math.cos(camYaw)*2.4)};}
function setCam(id){const c=(cur.cams||[]).find(x=>x.id===id);if(!c)return;const TH=window.THREE;
  freeCam={pos:new TH.Vector3(...c.pos),look:new TH.Vector3(...c.look)};camera.position.copy(freeCam.pos);camera.lookAt(freeCam.look);note("🎥 "+tr(c.n),1800);}
API.setCam=setCam;

function tick(now){if(!openFlag)return;rafId=requestAnimationFrame(tick);if(document.hidden){lastT=now;return;}
  const dt=Math.min(0.05,(now-lastT)/1000);lastT=now;animT+=dt;
  let ix=0,iz=0;if(keys.w||keys.arrowup)iz++;if(keys.s||keys.arrowdown)iz--;if(keys.a||keys.arrowleft)ix--;if(keys.d||keys.arrowright)ix++;
  let vx=0,vz=0;
  if(ix||iz){freeCam=null;av.tx=av.tz=null;const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw);vx=fx*iz-fz*ix;vz=fz*iz+fx*ix;}
  else if(av.tx!=null){const dx=av.tx-av.x,dz=av.tz-av.z,d=Math.hypot(dx,dz);if(d<0.15)av.tx=av.tz=null;else{vx=dx/d;vz=dz/d;}}
  const vl=Math.hypot(vx,vz),moving=vl>0.01;
  if(moving){vx/=vl;vz/=vl;const nx=av.x+vx*2.6*dt,nz=av.z+vz*2.6*dt;let moved=false;
    if(!blocked(nx,av.z)){av.x=nx;moved=true;}if(!blocked(av.x,nz)){av.z=nz;moved=true;}
    if(!moved)av.tx=av.tz=null;av.yaw=Math.atan2(vx,vz);av.bob+=dt*10;}
  const a=ro.avatar;a.grp.visible=viewMode!=="first"&&!freeCam&&Math.hypot(camera.position.x-av.x,camera.position.z-av.z)>0.75;
  a.grp.position.set(av.x,moving?Math.abs(Math.sin(av.bob))*0.035:0,av.z);a.grp.rotation.y=av.yaw;
  const sw=moving?Math.sin(av.bob)*0.45:0;a.legL.rotation.x=sw;a.legR.rotation.x=-sw;a.armL.rotation.x=-sw*0.7;a.armR.rotation.x=sw*0.7;
  if(freeCam){camera.position.lerp(freeCam.pos,Math.min(1,dt*6));camera.lookAt(freeCam.look);}
  else if(viewMode==="first"){camera.position.set(av.x,1.56,av.z);const ch=Math.cos(camPitch);
    camera.lookAt(av.x-Math.sin(camYaw)*ch*6,1.56-Math.sin(camPitch)*6,av.z-Math.cos(camYaw)*ch*6);}
  else{const c=thirdCam();camera.position.lerp(c.pos,Math.min(1,dt*10));camera.lookAt(c.look);}
  for(const fn of ro.anims)fn(animT,dt);
  // 가까운 것 안내 단추는 0.2초마다만 고친다
  if((hintT-=dt)<=0){hintT=0.2;const s=nearest(av.x,av.z,true),u=$("rmUse");
    if(u){const t=s?(MOB?"":"E  ")+tr(s.n):"";if(u.textContent!==t)u.textContent=t;u.hidden=!s;}}
  renderer.render(ro.scene,camera);}

function bind(){if(kd)return;
  kd=e=>{if(!openFlag)return;const k=(e.key||"").toLowerCase();
    if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","e","v","escape","1","2","3","4"," "].includes(k)){e.preventDefault();e.stopImmediatePropagation();}
    if(k==="escape"){close();return;}if(k==="e"||k===" "){if(!e.repeat)useNear(null);return;}
    if(k==="v"){$("rmView").onclick();return;}
    if(/^[1-4]$/.test(k)){const c=(cur.cams||[])[+k-1];if(c)setCam(c.id);return;}
    keys[k]=true;};
  ku=e=>{keys[(e.key||"").toLowerCase()]=false;};rs=()=>resize();
  addEventListener("keydown",kd,true);addEventListener("keyup",ku,true);addEventListener("resize",rs);}
function unbind(){if(kd)removeEventListener("keydown",kd,true);if(ku)removeEventListener("keyup",ku,true);if(rs)removeEventListener("resize",rs);kd=ku=rs=null;keys={};}

/* ───────── 열기, 닫기 ───────── */
function open(id){const def=DEFS[id];if(!def)return false;
  if(def.link){try{def.open();}catch(e){console.warn("Rooms link",e);}return true;}
  if(!window.THREE){K.toast(L("3D 엔진이 준비 중이에요","3D engine is loading"));return false;}
  overlay();ensureRenderer();
  if(ro){T(()=>cur.onClose&&cur.onClose(true));dispose(ro);ro=null;}
  cur=def;ro=build(def);
  const sp=def.spawn||{x:0,z:0,yaw:0};av.x=sp.x;av.z=sp.z;av.yaw=sp.yaw||0;av.tx=av.tz=null;
  freeCam=null;camYaw=sp.cam==null?(sp.yaw||0)+Math.PI:sp.cam;camPitch=0.2;camDist=2.2;
  ov.hidden=false;openFlag=true;window.__indoor=true;resize();header();
  const c=thirdCam();camera.position.copy(c.pos);camera.lookAt(c.look);
  bind();lastT=performance.now();hintT=0;if(!rafId)rafId=requestAnimationFrame(tick);
  note(`${tr(def.n)}. ${tr(def.sub||"")}`,3600);
  T(()=>def.onOpen&&def.onOpen());return true;}
function close(){if(!openFlag)return;openFlag=false;window.__indoor=false;
  if(rafId){cancelAnimationFrame(rafId);rafId=0;}unbind();if(ov)ov.hidden=true;
  const d=cur;dispose(ro);ro=null;cur=null;if(renderer)renderer.renderLists&&renderer.renderLists.dispose();
  K.snd("click");T(()=>d&&d.onClose&&d.onClose(false));}
API.open=open;API.close=close;API.isOpen=()=>openFlag;
// 점검용: 시작 자리가 막혔는지, 다가갈 수 없는 둘러볼 곳이 있는지
API.check=()=>{if(!ro)return null;const sp=cur.spawn||{x:0,z:0},bad=[];
  for(const s of ro.spots){let ok=false;for(let i=0;i<24&&!ok;i++)for(const d of [0,0.4,0.8,1.2,1.6]){const rr=Math.min(d,s.r+0.85),x=s.x+Math.cos(i/24*6.283)*rr,z=s.z+Math.sin(i/24*6.283)*rr;if(!blocked(x,z)){ok=true;break;}}
    if(!ok)bad.push(s.id);}
  return {spawnBlocked:blocked(sp.x,sp.z),unreachable:bad,colliders:ro.colliders.length};};
API.state=()=>({open:openFlag,room:cur&&cur.id,view:viewMode,avatar:{x:av.x,z:av.z},spots:ro?ro.spots.map(s=>s.id):[],meshes:ro?ro.scene.children.length:0});

/* ───────── 입구: 문 앞 표지판, 건물 카드, 실내 공간 목록 ───────── */
let G=null;
function wire(def){if(!G||def._wired)return;def._wired=1;
  if(!def.dong||def.link||def.hidden)return;
  try{const b=G.BYDONG.get(String(def.dong));if(!b)return;
    const dn=T(()=>G.NODES[b.door],null),bx=dn?dn[0]:b.c[0],bz=dn?dn[1]:b.c[1];
    const sp=T(()=>G.freeSpot(bx+2,bz+2,b.c[0],b.c[1]),[bx+2,bz+2]);def.signPos={x:sp[0],z:sp[1]};
    K.sign(sp[0],sp[1],def.sign||[def.n,def.sub||""],{bg:"#3a2418",fg:"#ffd9a0"});
    K.spot(()=>!openFlag&&!G.P.inside&&!G.P.riding&&Math.hypot(G.P.x-sp[0],G.P.z-sp[1])<5.5,()=>open(def.id),()=>def.enter||L("{s} 들어가기","Enter {s}",def.n));
  }catch(e){console.warn("Rooms wire",e);}}
function register(id,def){def.id=id;DEFS[id]=def;wire(def);return def;}
function link(id,def){def.id=id;def.link=true;DEFS[id]=def;return def;}
API.register=register;API.link=link;
function list(){const ds=Object.values(DEFS).filter(d=>!d.hidden);
  K.card(L("🚪 실내 공간","🚪 Indoor spaces"),L("건물 안의 작은 방으로 바로 들어가요","Step straight into small rooms inside buildings"),
    `<p class="note">${E(tr(L("동방과 연구실 같은 작은 방은 캠퍼스와 따로 떨어진 공간이에요. 그 건물 카드나 문 앞 표지판에서도 들어갈 수 있어요.","Small rooms such as club rooms and labs are spaces of their own. You can also enter from the building card or the sign by the door.")))}</p>`);
  ds.forEach((d,i)=>K.act(`${d.icon||"🚪"} ${d.n}`,()=>{T(()=>G.closeCard());open(d.id);},i===0));}
API.list=list;

K.ready(g=>{G=g;
  for(const d of Object.values(DEFS))wire(d);
  const X=K.X();
  if(X&&!X._rooms){X._rooms=1;const bb=X.bcard;
    X.bcard=(b,...a)=>{const res=bb?bb(b,...a):undefined;
      try{const dg=b&&String(b.dong||"");for(const d of Object.values(DEFS))if(!d.link&&!d.hidden&&dg&&String(d.dong)===dg)
        K.act(`${d.icon||"🚪"} `+(d.enter||L("{s} 들어가기","Enter {s}",d.n)),()=>{G.closeCard();open(d.id);});}catch(_){}
      return res;};}
  // 138동 SNUPI 연구실은 snupi-lab.js가 따로 만든 실내라 목록에만 올린다(나중에 읽혀도 되게 열 때 찾는다)
  if(!DEFS.snupi512)link("snupi512",{icon:"🤖",dong:"138",n:L("138동 SNUPI 연구실 512호","Bldg 138 SNUPI Lab Rm 512"),sub:L("5층 연구실과 6층 민상렬 홀","5F lab and 6F Min Sang-ryul Hall"),
    open:()=>{if(window.SnupiLab&&SnupiLab.open)SnupiLab.open("512");else K.toast(L("연구실을 불러오는 중이에요. 잠시 뒤에 다시 눌러 주세요","The lab is still loading. Try again in a moment"));}});
  K.entry("rooms",{icon:"🚪",label:L("실내 공간","Indoor spaces"),sub:L("36동 단풍 동방, 138동 SNUPI 연구실","Bldg 36 Danfung club room, Bldg 138 SNUPI Lab"),fn:list,badge:()=>"3D"});
  API.ready=true;console.log("[ROOMS] ready");
});
})();
