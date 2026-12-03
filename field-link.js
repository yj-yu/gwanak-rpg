/* GPS 모드 연결 (field-link.js): 3D 본체와 별도 시작 모드인 GPS 모드(field.html)를 잇는다. 본체 코드는 바꾸지 않는다.
   - 시작 화면(#gm-title) 메뉴에 「GPS 모드」를 넣는다.
   - 휴대폰에서는 로딩 화면 아래에 GPS 모드로 바로 가는 줄을 띄운다(3D가 다 뜨기를 기다리지 않게).
   - GPS 모드가 이 브라우저에 남긴 결과("gwanak-field-v1")를 읽어 칭호를 준다. 보상은 칭호뿐이다(레벨, 능력치 없음).
   - index.html?mode=field 는 맨 위 한 줄에서 field.html로 넘긴다.
   - 실제 위치 연동(2026-11-29, 사용자 결정 "언제든 3D 모드 할 수 있도록, 기존 게임 활용할 수 있게"):
     3D 안에서 내 아바타가 실제 GPS 위치를 따라간다. 걸어서 명소에 가면 기존 게임의 스탬프, 빛알, 탐험, 조우, 전설이 그대로 일어난다.
     켜는 길: HUD 「📍 GPS」 버튼, 또는 GPS 모드의 「🎮 3D」 버튼(index.html?at=x,z&gps=1). 화면 위 띠의 ✕로 언제든 끈다.
     정확도 50m보다 나쁜 값은 버리고, 지도 밖이면 움직이지 않는다. 건물 안으로는 끌고 들어가지 않는다(가장 가까운 바깥 자리).
     좌표는 서버로 보내지 않는다(함께하기를 켜 두면 게임 속 아바타 위치는 평소처럼 다른 사람에게 보인다는 점을 켤 때 알린다).
   외부 API: window.FieldLink = {read(), sync(), addTitleButton(), menu(), gps:{on, start(), stop(), feed(fix), state()}}, 테스트 tests/fieldtest.js */
(function(){
"use strict";
const FKEY="gwanak-field-v1",KEY="gwanak-field-link-v1";
const TEST=!!navigator.webdriver&&!/[?&]fieldlink=1/.test(location.search);
const read=()=>{try{const j=JSON.parse(localStorage.getItem(FKEY)||"null");return j&&j.v===1?j:null;}catch(_){return null;}};
const seen=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"[]");}catch(_){return [];}};

function addTitleButton(){const nav=document.querySelector("#gm-title nav");if(!nav||nav.querySelector("[data-field]"))return false;
  const f=read(),n=f?Object.keys(f.stamps||{}).length:0;
  const a=document.createElement("a");a.className="gm-big";a.href="field.html";a.dataset.field="1";a.style.textDecoration="none";
  a.innerHTML=`GPS 모드 <small>${n?"현장 도장 "+n+"개":"실제 캠퍼스"}</small>`;
  const before=nav.querySelector('[data-a="settings"]');nav.insertBefore(a,before||null);return true;}
// #gm-title은 body에 붙는다. body가 아직 없을 때 불려도 되게 나중에 다시 건다
function watchBody(){if(!document.body)return setTimeout(watchBody,50);try{new MutationObserver(()=>addTitleButton()).observe(document.body,{childList:true});}catch(_){}addTitleButton();}
watchBody();

/* 로딩 화면 지름길: 손가락으로 쓰는 기기에서만 */
function loadingLink(){if(TEST||!document.body)return;if(!(window.matchMedia&&matchMedia("(pointer:coarse)").matches))return;
  const L=document.getElementById("loading");if(!L||L.hidden)return;
  const a=document.createElement("a");a.id="field-jump";a.href="field.html";a.textContent="GPS 모드로 이동";
  a.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:60;background:#1b2733f2;border:1px solid #ffffff33;color:#eef1f4;border-radius:8px;padding:12px 16px;font:500 13px system-ui,sans-serif;text-decoration:none;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis";
  document.body.appendChild(a);const t=setInterval(()=>{const l=document.getElementById("loading");if(!l||l.hidden||getComputedStyle(l).display==="none"){clearInterval(t);a.remove();}},400);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",loadingLink);else loadingLink();

/* 현장에서 얻은 칭호를 본체에 반영: 역할을 고르고 게임이 시작된 뒤 한 번 */
function sync(){const f=read();if(!f||!Array.isArray(f.titles)||!f.titles.length)return 0;
  const st=window.RPGX&&window.RPGX._story;if(!st||!st.giveTitle)return -1;
  const done=seen();const fresh=f.titles.filter(t=>!done.includes(t));if(!fresh.length)return 0;
  const keep=st.S&&st.S.title;// 지금 달고 있는 칭호는 그대로 둔다
  for(const t of fresh){try{st.giveTitle(t);}catch(_){}}
  if(keep&&st.S){st.S.title=keep;try{st.setTag&&st.setTag();}catch(_){}}
  try{localStorage.setItem(KEY,JSON.stringify(done.concat(fresh)));}catch(_){}
  try{window.__g&&window.__g.toast("📍 GPS 모드 기록 반영: 현장 도장 "+Object.keys(f.stamps||{}).length+"개");}catch(_){}
  return fresh.length;}
let tries=0;const wait=setInterval(()=>{if(++tries>600)return clearInterval(wait);const r=window.__rpg;if(!r||!r.started)return;if(sync()!==-1)clearInterval(wait);},1000);


/* ───────── 실제 위치 연동: 3D 아바타가 GPS를 따라간다 ───────── */
const Q=new URLSearchParams(location.search),ACC_OK=50;
const GPS={on:false,watch:null,tgt:null,acc:0,timer:0,bar:null,wl:null};
const G=()=>window.__g;
const toXZ=(lat,lon)=>{const o=G().D.origin;return [(lon-o[0])*111320*Math.cos(o[1]*Math.PI/180),-(lat-o[1])*110574];};
const inMap=(x,z)=>{const b=G().D.bounds;return x>b[0]&&x<b[2]&&z>b[1]&&z<b[3];};
const say=t=>{try{G().toast(t);}catch(_){}};
function place(x,z,snap){const g=G(),P=g.P;if(P.riding){P.riding=null;P.busDest=null;}if(P.inside){try{g.exitBuilding();}catch(_){P.inside=null;}}
  let b=null;try{b=g.buildingAt(x,z,0);}catch(_){}
  if(b){try{const f=g.freeSpot(x,z,b.c?b.c[0]:x,b.c?b.c[1]:z);x=f[0];z=f[1];}catch(_){return;}}// 건물 안이면 가장 가까운 바깥 자리
  const d=Math.hypot(x-P.x,z-P.z);if(snap||d>120){P.x=x;P.z=z;}else if(d>0.3){const k=Math.min(1,Math.max(1.6,d*0.22)/d);P.yaw=Math.atan2(x-P.x,z-P.z);P.x+=(x-P.x)*k;P.z+=(z-P.z)*k;}}
function bar(){if(GPS.bar)return GPS.bar;const el=document.createElement("div");el.id="field-gps";
  el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top,0px));z-index:25;display:flex;align-items:center;gap:8px;background:#1b2733f2;border:1px solid #5ec2b0;color:#f3ecd9;border-radius:999px;padding:0 6px 0 14px;min-height:40px;font:600 13px system-ui,sans-serif;white-space:nowrap";
  el.innerHTML='<span id="field-gps-t">📍 실제 위치 찾는 중…</span><button type="button" aria-label="실제 위치 연동 끄기" style="min-width:36px;min-height:36px;border:0;border-radius:50%;background:#0006;color:#f3ecd9;font-size:16px;cursor:pointer">✕</button>';
  el.querySelector("button").onclick=()=>gpsStop(true);document.body.appendChild(el);GPS.bar=el;return el;}
const barText=t=>{bar();const e=document.getElementById("field-gps-t");if(e)e.textContent=t;};
function gpsFeed(f){if(!GPS.on||!G())return false;const acc=f.acc==null?30:f.acc;GPS.acc=acc;
  if(acc>ACC_OK){barText("📍 신호 약함 ±"+Math.round(acc)+"m");return false;}
  const p=toXZ(f.lat,f.lon);if(!inMap(p[0],p[1])){barText("📍 관악 지도 밖이에요");GPS.tgt=null;return false;}
  const first=!GPS.tgt;GPS.tgt=p;barText("📍 실제 위치 연동 중 ±"+Math.round(acc)+"m");if(first)place(p[0],p[1],true);return true;}
function gpsStart(silent){if(GPS.on||!G())return false;GPS.on=true;GPS.tgt=null;bar();
  GPS.timer=setInterval(()=>{if(GPS.tgt)place(GPS.tgt[0],GPS.tgt[1],false);},100);
  if("geolocation" in navigator&&window.isSecureContext){try{GPS.watch=navigator.geolocation.watchPosition(p=>{const c=p.coords;gpsFeed({lat:c.latitude,lon:c.longitude,acc:c.accuracy});},
      e=>{if(e.code===1){say("위치 권한이 꺼져 있어요. 주소창의 자물쇠 → 위치 → 허용으로 바꿔 주세요.");gpsStop();}else barText("📍 위치를 못 잡았어요, 하늘이 보이는 곳으로");},{enableHighAccuracy:true,maximumAge:3000,timeout:30000});}catch(_){}}
  else if(!navigator.webdriver){say("이 브라우저에서는 위치를 쓸 수 없어요(https 주소의 휴대폰 브라우저에서 열어 주세요).");gpsStop();return false;}
  try{navigator.wakeLock&&navigator.wakeLock.request("screen").then(w=>{GPS.wl=w;}).catch(()=>{});}catch(_){}
  if(!silent)say("📍 실제 위치 연동 켬. 이제 내가 걷는 대로 아바타가 움직여요. 차도, 계단에서는 화면 대신 앞을 봐 주세요.");return true;}
function gpsStop(tell){if(!GPS.on)return;GPS.on=false;clearInterval(GPS.timer);if(GPS.watch!=null){try{navigator.geolocation.clearWatch(GPS.watch);}catch(_){}GPS.watch=null;}
  if(GPS.wl){try{GPS.wl.release();}catch(_){}GPS.wl=null;}if(GPS.bar){GPS.bar.remove();GPS.bar=null;}if(tell)say("실제 위치 연동을 껐어요. 다시 조작으로 움직여요.");}
/* HUD 「📍 GPS」: 실제 위치 연동 켜고 끄기, 2D GPS 모드로 가기 */
function menu(){const g=G();if(!g)return;const f=read(),n=f?Object.keys(f.stamps||{}).length:0;
  g.cardOpen("GPS 모드","실제 위치 연동",`<p><b>실제 위치 연동</b>을 켜면 3D 안의 내가 진짜 내 위치를 따라가요. 걸어서 가면 스탬프, 빛알, 탐험, 조우 같은 기존 게임이 그대로 일어납니다.</p><p><b>GPS 모드</b>는 배터리를 덜 쓰는 2D 지도예요. 폰을 주머니에 넣고 걸을 때 좋아요${n?" (현장 도장 "+n+"개)":""}.</p><p class="note">위치 좌표는 서버로 보내지 않아요. 함께하기에서도 연동 중에는 내 아바타 위치를 다른 사람에게 보내지 않아요(연동을 켜기 전 자리에 서 있는 것으로 보여요). 보이게 하려면 🌐 로비의 「실제 위치 보이기」를 켜세요.</p>`);
  g.act(GPS.on?"실제 위치 연동 끄기":"📍 실제 위치 연동 켜기",()=>{g.closeCard();GPS.on?gpsStop(true):gpsStart();},true);
  g.act("GPS 모드(2D 지도)로",()=>{location.href="field.html";});}
function addHud(){const btns=document.querySelector("#hud .btns");if(!btns)return false;if(document.getElementById("fieldBtn"))return true;const b=document.createElement("button");b.type="button";b.id="fieldBtn";b.textContent="📍 GPS";b.title="실제 위치 연동, GPS 모드";b.onclick=menu;btns.appendChild(b);return true;}
/* 갤러리는 저장된 진행을 불러오거나 입학을 마친 뒤 실제 게임 카메라로 같은 건물을 비춘다. */
function coordinates(key,count){
  const raw=Q.get(key);
  if(!raw)return null;
  const parts=raw.split(",");
  if(parts.length!==count||parts.some(p=>!p.trim()))return null;
  const values=parts.map(Number);
  return values.every(Number.isFinite)?values:null;
}
function photoPose(at){
  const coords=coordinates("view",7);
  if(!at||!coords)return null;
  const [x,y,z,tx,ty,tz,fov]=coords;
  const g=G();
  if(!g.walkable(...at)||!g.walkable(x,z)||!g.walkable(tx,tz)||fov<10||fov>120)return null;
  // A walkway can be raised above sloping terrain, and the photographed subject can be on a roof.
  const nearTerrain=(x,y,z,maxHeight)=>y>=g.hAt(x,z)-12&&y<=g.hAt(x,z)+maxHeight;
  const distance=Math.hypot(tx-x,ty-y,tz-z);
  if(!nearTerrain(x,y,z,1200)||!nearTerrain(tx,ty,tz,250)||distance<.05||distance>1200)return null;
  const ratio=Number(Q.get("aspect"));
  return {eye:[x,y,z],lookAt:[tx,ty,tz],fov,aspect:ratio>=.5&&ratio<=4?ratio:1.6,
    exhibit:Q.get("exhibit")==="snu80"&&Math.hypot(tx+56,tz-136)<48?"snu80":null};
}
let view=null,normalFov=0;
function openView(pose){
  view=pose;normalFov=G().camera.fov;
  const p=G().P;p.mt=null;p.mtB=null;p.route=[];
  const button=document.getElementById("photoWalk");
  document.body.classList.add("gallery-view");
  button.hidden=false;button.onclick=stopView;
  window.dispatchEvent(new Event("gwanak:galleryview"));
}
function stopView(){
  if(!view)return;
  view=null;document.body.classList.remove("gallery-view");
  const g=G();g.camera.fov=normalFov;g.camera.updateProjectionMatrix();
  document.getElementById("photoWalk").hidden=true;
  window.dispatchEvent(new Event("gwanak:galleryview"));
}
/* 게임이 시작되면: HUD 버튼, ?at=x,z 자리에서 시작, ?gps=1이면 연동 켜기 */
let t2=0;const w2=setInterval(()=>{
  if(++t2>1200&&!Q.has("view"))return clearInterval(w2);
  const r=window.__rpg;if(!r||!r.started||!G())return;
  const at=coordinates("at",2),shot=photoPose(at),face=coordinates("face",2);
  if((shot||face)&&(document.getElementById("gm-title")||window.Custom?.isOpen||!document.getElementById("card").hidden||
    document.querySelector("#gm-menu:not([hidden]),#gw-mode-pick")))return;
  if(!addHud())return;clearInterval(w2);
  if(at&&inMap(at[0],at[1])){
    place(at[0],at[1],true);
    if(face&&inMap(...face)){
      const g=G(),dx=face[0]-g.P.x,dz=face[1]-g.P.z;
      if(Math.hypot(dx,dz)>.1)g.faceTrail(dx,dz,14);
    }
  }
  if(shot)openView(shot);
  if(Q.get("gps")==="1"&&!TEST)gpsStart();
},500);
// Release the photo before an interaction shortcut or menu opens. The same keypress
// still reaches the game's normal handlers, including movement.
window.addEventListener("keydown",e=>{
  if(view&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&
    (e.key.length===1||["Escape","Tab","Enter","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)))stopView();
},true);
window.addEventListener("pagehide",()=>gpsStop());

window.FieldLink={read,sync,addTitleButton,menu,addHud,get view(){return view;},stopView,
  gps:{get on(){return GPS.on;},start:gpsStart,stop:gpsStop,feed:gpsFeed,place,state:()=>({on:GPS.on,tgt:GPS.tgt,acc:GPS.acc,bar:GPS.bar?GPS.bar.textContent:null})}};

})();
