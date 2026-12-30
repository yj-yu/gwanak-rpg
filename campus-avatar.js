/* 사람 캐릭터 (campus-avatar.js)
   플레이어, NPC, 등산객, 함께하기 상대, 실내 손님이 모두 KO-OP(yj-yu/koreaworld-rpg) 아바타를 쓴다.
   koop/campus.js가 모델, 동작과 꾸미기 창을 캠퍼스에 연결한다. 출처와 라이선스는 koop/NOTICE.txt와 koop/LICENSE.txt에 있다.
   이 파일은 그 모듈을 불러오고 window.CampusAvatar를 다른 모듈에 내준다. 꾸미기 창은 V 키. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const SRC=document.currentScript&&document.currentScript.src||location.href;
const low=()=>!!(window.RoomPreview?.low||["low","ultralow"].includes(window.GFX?.tier)||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));
let core=null,status="loading",error="";
let waitingOpen=null;
// 첫 모델 받기가 실패해도 아바타 모듈이 자체 재시도로 복구할 수 있다.
function currentStatus(){
 if(status==="failed"&&core?.mgr.ready)status="ready";
 return status;
}
function loadGltf(){
 if(T.GLTFLoader)return Promise.resolve();
 return new Promise((ok,fail)=>{const s=document.createElement("script");s.src=new URL("gltf-loader.js",SRC).href;s.onload=ok;s.onerror=()=>fail(Error("gltf-loader"));document.head.appendChild(s);});
}
function start(G,preview){
 status="loading";error="";
 loadGltf().then(()=>import(new URL("./koop/campus.js?v=3",SRC).href)).then(m=>m.createCampusAvatars(G,{THREE:T,low,preview})).then(c=>{
  core=c;return c.mgr.ensureReady();
 }).then(ok=>{
  status=ok?"ready":"failed";if(core&&!preview)window.KoopCampusNPC={beginFrame:core.beginFrame,walk:core.walk};
 }).catch(e=>{status="failed";error=String(e?.message||e);console.warn("[CampusAvatar]",error);})
 .then(()=>{const f=waitingOpen;waitingOpen=null;if(f)whenReady(f);});
}
function whenReady(f){
 if(currentStatus()==="ready"){f();return;}
 if(status==="loading"){waitingOpen=f;return;}
 const L=(ko,en)=>window.I18N?.L?.(ko,en)??ko;
 window.__g?.toast?.(L("아직 캐릭터를 불러오지 못했어요. 잠시 뒤 옷장을 다시 열어 주세요.","Your character hasn't loaded yet. Try opening the wardrobe again in a moment."));
}
const busyUi=()=>!!document.querySelector("dialog[open]")||!!window.GameMenu?.isOpen;

window.CampusAvatar={
 get status(){return currentStatus();},get error(){return error;},
 get attached(){return currentStatus()==="ready";},
 get profile(){return core?.mgr.profile||null;},
 get clip(){return core?.mgr.clip||null;},
 get isOpen(){return !!core?.mgr.wardrobeOpen;},
 get wardrobeOpen(){return !!core?.mgr.wardrobeOpen;},
 get dressed(){return core?core.dressed:[];},
 get presets(){return core?.mgr.presets||[];},get parts(){return core?.mgr.parts||[];},
 // 함께하기: KO-OP 꾸미기 토큰 하나(16자)를 av1에 싣는다. 서버는 [a-z0-9]{2,16}만 받는다
 netLook(){
   const t=core?.mgr.onlineToken?.();if(!t)return null;
   const acc=window.Titles?.positionToken?.();
   return acc?{av1:t,acc}:{av1:t};
 },
 decode(t){return core?.mgr.untok(t)||null;},
 step(dt){core?.step?.(dt);},
 frameCamera(cam){core?.frameCamera?.(cam);},
 roomActor(visitor,stillNeeded){return core?core.roomActor(visitor,stillNeeded):Promise.resolve(null);},
 apply(raw){return core?core.mgr.apply(raw,true):Promise.resolve(false);},
 // 전체 복원은 착용 외형이 없는 경우까지 반영한다. 부분 복원은 해당 키가 있을 때만.
 async restoreLook(keys){
   if(!core||keys&&!keys.includes(core.profileKey))return;
   try{await core.mgr.restoreLook();}catch(e){console.warn("[CampusAvatar]",e);}
 },
 open(){
   if(busyUi())try{window.GameMenu?.close?.();}catch(_){}
   // 초기 UI, NPC 목록이나 메타데이터 요청이 끊겼다면 다음 옷장 열기에서만 다시 시도한다.
   if(!core&&status==="failed"&&(window.__g||window.RoomPreview))start(window.__g||{},!!window.RoomPreview);
   whenReady(()=>{
     if(core.mgr.wardrobeOpen||document.querySelector("#gm-title,#gm-pause,dialog[open],#wl-turn:not([hidden])"))return;
     window.__g?.clearWalkKeys?.();
     core.mgr.toggleWardrobe(true);
   });
 },
 close(){if(core?.mgr.wardrobeOpen)core.mgr.toggleWardrobe(false);},
 toggle(){if(core?.mgr.wardrobeOpen)this.close();else this.open();},
 wave(){core?.mgr.wave();}
};
// 옷장은 전체 화면을 가린다. 닫기 키와 이동, 메뉴 키가 뒤의 게임에도 전달되지 않게 한다.
addEventListener("keydown",e=>{
 if(!core?.mgr.wardrobeOpen||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
 const k=e.key.toLowerCase();
 if(k==="escape"||(k==="v"&&!/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||"")&&!e.target?.isContentEditable)){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat)window.CampusAvatar.close();
 }else if(!/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||"")&&!e.target?.isContentEditable){
   e.stopImmediatePropagation();
 }
},true);
addEventListener("keydown",e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key.toLowerCase()!=="v")return;
 if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||"")||document.activeElement?.isContentEditable)return;
 if(window.Vehicles?.wantsV?.(e)||!window.__g||document.getElementById("loading")?.hidden===false)return;
 e.preventDefault();window.CampusAvatar.toggle();
});
if(window.RoomPreview){start({},true);return;}
const wait=setInterval(()=>{const G=window.__g;if(G&&G.P&&G.P.obj&&G.scene&&G.camera){clearInterval(wait);start(G,false);}},150);
})();
